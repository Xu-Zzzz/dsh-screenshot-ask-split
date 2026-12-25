/**
 * Host half of dsh-screenshot-ask-split.
 *
 * The route is an exact Connection fetch route. DSH mounts all exact routes
 * behind its authenticated owner-only `/api` bridge: WebServer applies the
 * Connection source/Host/Origin fence and credential check before this handler
 * can run. There is no separately exposed, unauthenticated HTTP endpoint.
 *
 * The Windows helper is a bundled PowerShell 5.1 + WPF script. It returns PNG
 * bytes in memory as a data URL and never writes screenshots to disk.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const HELPER_PATH = path.join(HERE, 'helper.ps1');
const CAPTURE_ROUTE = '/api/screenshot-ask/capture';
const MAX_REQUEST_BYTES = 8 * 1024;
const MAX_HELPER_OUTPUT_BYTES = 256 * 1024 * 1024;
const SELECTION_IDLE_MS = 180_000;
const HIDE_DELAY_MS = 350;
const WINDOW_CAPTURE_TIMEOUT_MS = 30_000;
const DESKTOP_CAPTURE_TIMEOUT_MS = SELECTION_IDLE_MS + 30_000;
const IS_WINDOWS = process.platform === 'win32';
const POWERSHELL = path.join(
  process.env.SystemRoot || 'C:\\Windows',
  'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe',
);

const DEFAULT_LABELS = Object.freeze({
  hint: 'Drag to select an area. Adjust it with the handles, then press Enter. Esc or right-click cancels.',
  confirm: 'Use screenshot',
  cancel: 'Cancel',
  unit: 'physical pixels',
});

function json(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}

function failure(code, status, message) {
  return json({ ok: false, code, message }, status);
}

function cleanText(value, maxLength) {
  return typeof value === 'string' ? value.slice(0, maxLength) : '';
}

function cleanLabels(value) {
  const source = value !== null && typeof value === 'object' ? value : {};
  const labels = {};
  for (const key of Object.keys(DEFAULT_LABELS)) {
    const candidate = typeof source[key] === 'string' ? source[key].trim().slice(0, 180) : '';
    labels[key] = candidate || DEFAULT_LABELS[key];
  }
  return labels;
}

async function readJsonBody(request) {
  const contentType = request.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase();
  if (contentType !== 'application/json') return null;
  const body = await request.text();
  if (Buffer.byteLength(body, 'utf8') > MAX_REQUEST_BYTES) return null;
  try {
    const value = JSON.parse(body);
    return value !== null && typeof value === 'object' ? value : null;
  } catch {
    return null;
  }
}

/**
 * Start the helper and settle with either its JSON result or a bounded error.
 * The returned handle supports `cancel()` for the desktop picker (stdin tells
 * the WPF helper to restore DSH and close) and for short capture helpers.
 */
function launchHelper(helperRequest, kind, signal) {
  const requestArg = Buffer.from(JSON.stringify(helperRequest), 'utf8').toString('base64');
  let child;
  let settled = false;
  let stdout = '';
  let stderr = '';
  let outputBytes = 0;
  let timeout;
  let forceKill;
  let resolveDone;

  const done = new Promise((resolve) => { resolveDone = resolve; });

  const finish = (value) => {
    if (settled) return;
    settled = true;
    clearTimeout(timeout);
    clearTimeout(forceKill);
    resolveDone(value);
  };

  try {
    child = spawn(POWERSHELL, [
      '-NoLogo', '-NoProfile', '-NonInteractive', '-STA',
      '-ExecutionPolicy', 'Bypass', '-File', HELPER_PATH,
      '-RequestBase64', requestArg,
    ], {
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  } catch (error) {
    return {
      kind,
      done: Promise.resolve({
        ok: false, code: 'HELPER_UNAVAILABLE',
        message: error instanceof Error ? error.message : String(error),
      }),
      cancel() {},
      cancelAndWait: async () => {},
    };
  }

  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    outputBytes += Buffer.byteLength(chunk, 'utf8');
    if (outputBytes > MAX_HELPER_OUTPUT_BYTES) {
      try { child.kill(); } catch {}
      finish({ ok: false, code: 'HELPER_OUTPUT_TOO_LARGE', message: 'Capture helper output exceeded the safety limit.' });
      return;
    }
    stdout += chunk;
  });
  child.stderr.on('data', (chunk) => {
    stderr = (stderr + chunk).slice(-8_000);
  });
  child.on('error', (error) => {
    finish({ ok: false, code: 'HELPER_UNAVAILABLE', message: error.message });
  });
  child.on('close', (code, signalName) => {
    if (settled) return;
    const lines = stdout.replace(/^\uFEFF/, '').trim().split(/\r?\n/).filter(Boolean);
    let result;
    try {
      result = JSON.parse(lines.at(-1) ?? '');
    } catch {
      const detail = (stderr || stdout).trim().slice(-400).replace(/\s+/g, ' ');
      finish({
        ok: false, code: 'HELPER_FAILED',
        message: detail || `Capture helper exited with code ${String(code)}${signalName ? ` (${signalName})` : ''}.`,
      });
      return;
    }
    if (result === null || typeof result !== 'object') {
      finish({ ok: false, code: 'HELPER_FAILED', message: 'Capture helper returned an invalid result.' });
      return;
    }
    if (result.ok === true && typeof result.dataUrl === 'string' && !result.dataUrl.startsWith('data:image/png;base64,')) {
      finish({ ok: false, code: 'HELPER_FAILED', message: 'Capture helper returned an invalid image payload.' });
      return;
    }
    finish(result);
  });

  timeout = setTimeout(() => {
    if (kind === 'desktop') cancel();
    else { try { child.kill(); } catch {} }
    forceKill = setTimeout(() => { try { child.kill(); } catch {} }, 2_000);
    // Give the helper a moment to emit its own cancellation result after close.
    setTimeout(() => finish({ ok: false, code: 'HELPER_TIMEOUT', message: 'Capture helper timed out.' }), 2_500);
  }, kind === 'desktop' ? DESKTOP_CAPTURE_TIMEOUT_MS : WINDOW_CAPTURE_TIMEOUT_MS);

  const cancel = () => {
    if (settled || child === undefined) return;
    if (kind === 'desktop' && child.stdin !== null && !child.stdin.destroyed) {
      try { child.stdin.write('cancel\n'); } catch {}
      if (forceKill === undefined) {
        forceKill = setTimeout(() => { try { child.kill(); } catch {} }, 3_000);
      }
    } else {
      try { child.kill(); } catch {}
    }
  };

  const cancelAndWait = async () => {
    if (settled) return;
    cancel();
    await done;
  };

  if (signal !== undefined) {
    if (signal.aborted) cancel();
    else signal.addEventListener('abort', cancel, { once: true });
  }

  return { kind, done, cancel, cancelAndWait, child };
}

/**
 * Build the host route handler. Exported for unit tests of its owned local
 * state; the real HTTP/Mux admission is DSH's authenticated `/api` bridge.
 */
export function createCaptureHandler(options = {}) {
  const platformSupported = options.isWindows ?? IS_WINDOWS;
  const helperAvailable = options.helperAvailable
    ?? (() => existsSync(HELPER_PATH) && existsSync(POWERSHELL));
  const launch = options.launchHelper ?? launchHelper;
  let active = null;

  const stopActive = async () => {
    const job = active;
    active = null;
    if (job === null) return;
    await job.cancelAndWait();
  };

  const handle = async (request) => {
    if (!platformSupported) {
      return failure('UNSUPPORTED_PLATFORM', 501, 'Screenshot capture is available on Windows only.');
    }
    if (!helperAvailable()) {
      return failure('HELPER_UNAVAILABLE', 503, 'The Windows screenshot helper is unavailable.');
    }
    const body = await readJsonBody(request);
    if (body === null) return failure('INVALID_REQUEST', 400, 'Expected a small JSON request.');
    const action = body.action;
    if (action !== 'window' && action !== 'desktop') {
      return failure('INVALID_REQUEST', 400, 'action must be "window" or "desktop".');
    }
    if (active !== null) return failure('BUSY', 409, 'A screenshot capture is already in progress.');

    const kind = action === 'window' ? 'window' : 'desktop';
    const helperRequest = {
      action: kind === 'window' ? 'capture-window' : 'select-desktop',
      windowTitle: cleanText(body.windowTitle, 300),
      labels: cleanLabels(body.labels),
      idleMs: SELECTION_IDLE_MS,
      hideDelayMs: HIDE_DELAY_MS,
      parentPid: process.pid,
    };
    const job = launch(helperRequest, kind, request.signal);
    active = job;
    try {
      const result = await job.done;
      if (result?.ok === true) return json(result, 200);
      return failure(
        typeof result?.code === 'string' ? result.code : 'HELPER_FAILED',
        502,
        typeof result?.message === 'string' ? result.message.slice(0, 800) : 'Screenshot capture failed.',
      );
    } finally {
      if (active === job) active = null;
    }
  };

  return { handle, stopActive, isBusy: () => active !== null };
}

/**
 * Activate the Host half. The route exists only while DSH's Connection fetch
 * registry is present; the plugin stays quiet in compositions without Web UI.
 */
export function apply(ctx) {
  const connection = ctx.get('connection');
  if (connection === undefined || connection?.fetch === undefined) return;

  const capture = createCaptureHandler();
  ctx.effect(() => connection.fetch.register({
    path: CAPTURE_ROUTE,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: capture.handle,
  }), 'screenshot-ask-split: authenticated capture route');
  ctx.effect(() => () => capture.stopActive(), 'screenshot-ask-split: helper cleanup');
}

export const __test = Object.freeze({
  cleanLabels,
  cleanText,
  readJsonBody,
  CAPTURE_ROUTE,
  SELECTION_IDLE_MS,
  HIDE_DELAY_MS,
});
