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
import { appendFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const HELPER_PATH = path.join(HERE, 'helper.ps1');
const CAPTURE_ROUTE = '/api/screenshot-ask/capture';
const PLUGIN_VERSION = '2.0.2';
const LOG_FILE_NAME = 'dsh-plugin-screenshot-ask.log';
const LOG_PATH = process.env.DSH_SCREENSHOT_ASK_LOG
  ? path.resolve(process.env.DSH_SCREENSHOT_ASK_LOG)
  : path.join(os.tmpdir(), LOG_FILE_NAME);
const MAX_REQUEST_BYTES = 8 * 1024;
const MAX_HELPER_OUTPUT_BYTES = 256 * 1024 * 1024;
const SELECTION_IDLE_MS = 180_000;
const HIDE_DELAY_MS = 350;
const WINDOW_CAPTURE_TIMEOUT_MS = 30_000;
const DESKTOP_CAPTURE_TIMEOUT_MS = SELECTION_IDLE_MS + 30_000;
const IS_WINDOWS = process.platform === 'win32';
const POWERSHELL = path.join(
  process.env.SystemRoot || process.env.windir || 'C:\\Windows',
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

function failure(code, status, message, logFile) {
  const body = { ok: false, code, message };
  if (typeof logFile === 'string' && logFile.length > 0) body.logFile = logFile;
  return json(body, status);
}

function cleanText(value, maxLength) {
  return typeof value === 'string' ? value.slice(0, maxLength) : '';
}

function cleanLogText(value, maxLength = 1200) {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function errorText(error) {
  if (error instanceof Error) {
    const code = typeof error.code === 'string' && !error.message.includes(error.code)
      ? ` (${error.code})`
      : '';
    return cleanLogText(`${error.message || error.name}${code}`, 800);
  }
  return cleanLogText(error, 800) || '未知错误';
}

/** Append one timestamped UTF-8 line. Logging must never break a capture. */
export function createLogger(logFile = LOG_PATH) {
  const file = path.resolve(logFile);
  return {
    file,
    write(message, detail = '') {
      const head = cleanLogText(message, 400);
      const tail = cleanLogText(detail, 1200);
      const line = tail ? `${head}: ${tail}` : head;
      try {
        appendFileSync(file, `${new Date().toISOString()} ${line}\n`, 'utf8');
      } catch {
        // If the temp directory is unavailable, the original capture error is
        // still returned to the UI; do not turn a logging failure into a crash.
      }
    },
  };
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

/** Resolve both executables from absolute paths; never depend on cwd or PATH. */
export function inspectHelper(options = {}) {
  const helperPath = options.helperPath ?? HELPER_PATH;
  const powershellPath = options.powershellPath ?? POWERSHELL;
  const missing = [];
  if (!existsSync(powershellPath)) missing.push(`找不到 Windows PowerShell 5.1：${powershellPath}`);
  if (!existsSync(helperPath)) missing.push(`找不到截图辅助脚本：${helperPath}`);
  return missing.length === 0
    ? { ok: true, message: '', helperPath, powershellPath }
    : { ok: false, message: missing.join('；'), helperPath, powershellPath };
}

/**
 * Build the PowerShell argv. Each value is a separate CreateProcessW argument:
 * no shell parsing, no string interpolation of user data, and no dependency
 * on the profile's `link:` spelling. This keeps CJK and space-containing paths
 * intact end to end.
 */
export function buildHelperArgs(requestBase64, helperPath = HELPER_PATH) {
  return [
    '-NoLogo', '-NoProfile', '-NonInteractive', '-STA',
    '-ExecutionPolicy', 'Bypass', '-File', helperPath,
    '-RequestBase64', requestBase64,
  ];
}

function outputTail(...values) {
  const combined = values.filter(Boolean).join('\n').trim();
  return cleanLogText(combined.slice(-800), 500);
}

/**
 * Start the helper and settle with either its JSON result or a bounded error.
 * The returned handle supports `cancel()` for the desktop picker (stdin tells
 * the WPF helper to restore DSH and close) and for short capture helpers.
 */
export function launchHelper(helperRequest, kind, signal, options = {}) {
  const logger = options.logger ?? createLogger();
  const helperPath = options.helperPath ?? HELPER_PATH;
  const powershellPath = options.powershellPath ?? POWERSHELL;
  const spawnProcess = options.spawn ?? spawn;
  const requestArg = Buffer.from(JSON.stringify(helperRequest), 'utf8').toString('base64');
  const args = buildHelperArgs(requestArg, helperPath);
  let child;
  let settled = false;
  let stdout = '';
  let stderr = '';
  let outputBytes = 0;
  let timeout;
  let forceKill;
  let finishTimer;
  let resolveDone;

  const done = new Promise((resolve) => { resolveDone = resolve; });

  const finish = (value) => {
    if (settled) return;
    settled = true;
    clearTimeout(timeout);
    clearTimeout(forceKill);
    clearTimeout(finishTimer);
    resolveDone(value);
  };

  try {
    child = spawnProcess(powershellPath, args, {
      cwd: HERE,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  } catch (error) {
    const detail = errorText(error);
    logger.write(`helper: spawn failed (${kind})`, `${detail}; powershell=${powershellPath}; script=${helperPath}`);
    return {
      kind,
      done: Promise.resolve({
        ok: false, code: 'HELPER_SPAWN_FAILED',
        message: `无法启动 Windows 截图助手：${detail}`,
      }),
      cancel() {},
      cancelAndWait: async () => {},
      child: null,
    };
  }

  logger.write(`helper: spawning (${kind})`, `powershell=${powershellPath}; script=${helperPath}`);
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdin?.on('error', () => {});
  child.on('spawn', () => {
    logger.write(`helper: started (${kind})`, `pid=${child.pid}`);
  });
  child.stdout.on('data', (chunk) => {
    outputBytes += Buffer.byteLength(chunk, 'utf8');
    if (outputBytes > MAX_HELPER_OUTPUT_BYTES) {
      try { child.kill(); } catch {}
      logger.write(`helper: output too large (${kind})`, `bytes=${outputBytes}`);
      finish({ ok: false, code: 'HELPER_OUTPUT_TOO_LARGE', message: '截图小助手输出超过安全上限。' });
      return;
    }
    stdout += chunk;
  });
  child.stderr.on('data', (chunk) => {
    stderr = (stderr + chunk).slice(-8_000);
  });
  child.on('error', (error) => {
    if (settled) return;
    const detail = errorText(error);
    logger.write(`helper: process error (${kind})`, `${detail}; powershell=${powershellPath}; script=${helperPath}`);
    finish({
      ok: false, code: 'HELPER_SPAWN_FAILED',
      message: `无法启动 Windows 截图助手：${detail}`,
    });
  });
  child.on('close', (code, signalName) => {
    if (settled) return;
    const lines = stdout.replace(/^\uFEFF/, '').trim().split(/\r?\n/).filter(Boolean);
    let result;
    try {
      result = JSON.parse(lines.at(-1) ?? '');
    } catch {
      const detail = outputTail(stderr, stdout);
      const exit = code === null
        ? `被终止${signalName ? `（${signalName}）` : ''}`
        : `退出码 ${String(code)}`;
      const message = detail
        ? `截图小助手没有返回有效结果（${exit}）：${detail}`
        : `截图小助手没有返回有效结果（${exit}）。`;
      logger.write(`helper: invalid output (${kind})`, message);
      finish({ ok: false, code: 'HELPER_FAILED', message });
      return;
    }
    if (result === null || typeof result !== 'object') {
      logger.write(`helper: invalid result (${kind})`, 'JSON result was not an object');
      finish({ ok: false, code: 'HELPER_FAILED', message: '截图小助手返回了无效结果。' });
      return;
    }
    if (result.ok === true && result.cancelled !== true && (kind === 'window' || kind === 'desktop')
      && typeof result.dataUrl !== 'string') {
      logger.write(`helper: missing image (${kind})`, 'helper returned ok without a dataUrl');
      finish({ ok: false, code: 'HELPER_FAILED', message: '截图小助手没有返回图片数据。' });
      return;
    }
    if (result.ok === true && typeof result.dataUrl === 'string'
      && !result.dataUrl.startsWith('data:image/png;base64,')) {
      logger.write(`helper: invalid image (${kind})`, `dataUrlPrefix=${result.dataUrl.slice(0, 32)}`);
      finish({ ok: false, code: 'HELPER_FAILED', message: '截图小助手返回了无效的图片数据。' });
      return;
    }
    if (result.ok === true) {
      logger.write(`helper: completed (${kind})`, [
        `pid=${child.pid}`,
        result.dataUrl ? `${String(result.width)}x${String(result.height)}` : '',
        result.cancelled ? `cancelled(${String(result.reason ?? 'unknown')})` : '',
      ].filter(Boolean).join(' '));
    } else {
      logger.write(`helper: returned error (${kind})`, `${String(result.code ?? 'HELPER_ERROR')}: ${String(result.message ?? '')}`);
    }
    finish(result);
  });

  timeout = setTimeout(() => {
    logger.write(`helper: timeout (${kind})`, `after ${kind === 'desktop' ? DESKTOP_CAPTURE_TIMEOUT_MS : WINDOW_CAPTURE_TIMEOUT_MS} ms`);
    if (kind === 'desktop') cancel();
    else { try { child.kill(); } catch {} }
    forceKill = setTimeout(() => { try { child.kill(); } catch {} }, 2_000);
    // Give the helper a moment to emit its own cancellation result after close.
    finishTimer = setTimeout(() => finish({
      ok: false, code: 'HELPER_TIMEOUT',
      message: '截图小助手超时未返回结果。',
    }), 2_500);
  }, kind === 'desktop' ? DESKTOP_CAPTURE_TIMEOUT_MS : WINDOW_CAPTURE_TIMEOUT_MS);

  const cancel = () => {
    if (settled || child === undefined) return;
    logger.write(`helper: cancel requested (${kind})`);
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
  const logger = options.logger ?? createLogger();
  const platformSupported = options.isWindows ?? IS_WINDOWS;
  const helperCheck = options.helperStatus ?? (() => {
    if (typeof options.helperAvailable === 'function') {
      return options.helperAvailable()
        ? { ok: true, message: '' }
        : { ok: false, message: 'The Windows screenshot helper is unavailable.' };
    }
    return inspectHelper({ helperPath: options.helperPath, powershellPath: options.powershellPath });
  });
  const launch = options.launchHelper ?? ((request, kind, signal) =>
    launchHelper(request, kind, signal, {
      logger,
      helperPath: options.helperPath,
      powershellPath: options.powershellPath,
      spawn: options.spawn,
    }));
  let active = null;

  const stopActive = async () => {
    const job = active;
    active = null;
    if (job === null) return;
    await job.cancelAndWait();
  };

  const handle = async (request) => {
    if (!platformSupported) {
      logger.write('request: rejected (unsupported platform)', process.platform);
      return failure('UNSUPPORTED_PLATFORM', 501, 'Screenshot capture is available on Windows only.', logger.file);
    }
    let available;
    try {
      available = helperCheck();
      if (available === true) available = { ok: true, message: '' };
      if (available === false) available = { ok: false, message: '' };
    } catch (error) {
      available = { ok: false, message: errorText(error) };
    }
    if (!available?.ok) {
      const reason = cleanLogText(available?.message, 800) || 'The Windows screenshot helper is unavailable.';
      logger.write('request: helper unavailable', reason);
      return failure('HELPER_UNAVAILABLE', 503, reason, logger.file);
    }
    const body = await readJsonBody(request);
    if (body === null) {
      logger.write('request: rejected (invalid JSON body)');
      return failure('INVALID_REQUEST', 400, 'Expected a small JSON request.', logger.file);
    }
    const action = body.action;
    if (action !== 'window' && action !== 'desktop') {
      logger.write('request: rejected (invalid action)', String(action).slice(0, 80));
      return failure('INVALID_REQUEST', 400, 'action must be "window" or "desktop".', logger.file);
    }
    if (active !== null) {
      logger.write('request: rejected (another capture is active)');
      return failure('BUSY', 409, 'A screenshot capture is already in progress.', logger.file);
    }

    const kind = action === 'window' ? 'window' : 'desktop';
    const helperRequest = {
      action: kind === 'window' ? 'capture-window' : 'select-desktop',
      windowTitle: cleanText(body.windowTitle, 300),
      labels: cleanLabels(body.labels),
      idleMs: SELECTION_IDLE_MS,
      hideDelayMs: HIDE_DELAY_MS,
      parentPid: process.pid,
    };
    logger.write(`request: ${kind} capture requested`);
    const job = launch(helperRequest, kind, request.signal);
    active = job;
    try {
      const result = await job.done;
      if (result?.ok === true) return json(result, 200);
      const code = typeof result?.code === 'string' ? result.code : 'HELPER_FAILED';
      const message = typeof result?.message === 'string' && result.message.trim().length > 0
        ? result.message.slice(0, 800)
        : 'Screenshot capture failed.';
      logger.write(`request: ${kind} capture failed`, `${code}: ${message}`);
      return failure(code, 502, message, logger.file);
    } finally {
      if (active === job) active = null;
    }
  };

  return { handle, stopActive, isBusy: () => active !== null };
}

/**
 * Internal activation entry. DSH calls `apply`; tests can pass a logger and a
 * fake warm-up without touching the user's temp directory or starting WPF.
 */
export function activateHost(ctx, options = {}) {
  const logger = options.logger ?? createLogger();
  const startedAt = Date.now();
  logger.write(`apply: dsh-screenshot-ask-split ${PLUGIN_VERSION} activating (pid ${process.pid}, node ${process.version}, platform ${process.platform})`);
  logger.write(`apply: module ${HERE}`, `helper=${HELPER_PATH}; powershell=${POWERSHELL}`);

  let capture = null;
  let initError = null;
  try {
    capture = (options.createCapture ?? createCaptureHandler)({ logger });
  } catch (error) {
    initError = errorText(error);
    logger.write('apply: capture handler initialization failed', initError);
  }

  let connection;
  try {
    connection = ctx.get('connection');
  } catch (error) {
    logger.write('apply: FAILED to read connection service', errorText(error));
    throw error;
  }
  if (connection === undefined || typeof connection?.fetch?.register !== 'function') {
    const reason = '截图插件的宿主连接服务还没有就绪（connection.fetch.register 不可用）。';
    logger.write('apply: FAILED', reason);
    throw new Error(reason);
  }

  try {
    ctx.effect(() => connection.fetch.register({
      path: CAPTURE_ROUTE,
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: initError === null
        ? capture.handle
        : async () => failure(
          'HOST_APPLY_FAILED', 503,
          `截图插件的宿主初始化失败：${initError}`,
          logger.file,
        ),
    }), 'screenshot-ask-split: authenticated capture route');
    logger.write(`route: ${CAPTURE_ROUTE} registered (owner-only authenticated POST)`);
  } catch (error) {
    logger.write('apply: FAILED to register capture route', errorText(error));
    throw error;
  }

  if (initError !== null) {
    logger.write('server: server NOT started (host initialization failed)');
    return;
  }

  const availability = inspectHelper();
  if (!availability.ok) logger.write('apply: helper availability check failed', availability.message);
  logger.write(`server: server started (host pid ${process.pid}, route ${CAPTURE_ROUTE}, version ${PLUGIN_VERSION})`);

  let disposed = false;
  let probe = null;
  const shouldProbe = options.forceProbe === true || (options.forceProbe !== false && IS_WINDOWS);
  if (shouldProbe) {
    try {
      const launchProbe = options.launchProbe ?? ((request, kind, signal) =>
        launchHelper(request, kind, signal, { logger }));
      probe = launchProbe({ action: 'probe' }, 'warmup', undefined);
    } catch (error) {
      logger.write('server: warm probe failed to start', errorText(error));
    }
  }

  ctx.effect(() => () => {
    disposed = true;
    if (probe !== null) {
      try { probe.cancel(); } catch {}
    }
    logger.write('server: server stopped');
  }, 'screenshot-ask-split: startup probe cleanup');
  ctx.effect(() => () => {
    if (capture !== null) capture.stopActive().catch((error) => logger.write('server: helper cleanup failed', errorText(error)));
  }, 'screenshot-ask-split: helper cleanup');

  if (probe !== null) {
    Promise.resolve(probe.done).then((result) => {
      if (disposed) return;
      if (result?.ok === true) {
        logger.write(`server warm (helper probe ok, pid ${String(probe.child?.pid ?? 'n/a')}, ${Date.now() - startedAt} ms)`);
      } else {
        logger.write('server: warm probe failed', `${String(result?.code ?? 'HELPER_FAILED')}: ${String(result?.message ?? 'unknown')}`);
      }
    }).catch((error) => {
      if (!disposed) logger.write('server: warm probe rejected', errorText(error));
    });
  }
}

/** Declaring the dependency makes Cordis wait for `connection`, then re-run apply when it changes. */
export const inject = ['connection'];

/**
 * Activate the Host half. The route exists only while DSH's Connection fetch
 * registry is present; Cordis holds activation until the injected service is ready.
 */
export function apply(ctx) {
  return activateHost(ctx);
}

export const __test = Object.freeze({
  cleanLabels,
  cleanText,
  readJsonBody,
  CAPTURE_ROUTE,
  SELECTION_IDLE_MS,
  HIDE_DELAY_MS,
  HELPER_PATH,
  POWERSHELL,
  LOG_PATH,
  LOG_FILE_NAME,
  PLUGIN_VERSION,
  buildHelperArgs,
  inspectHelper,
  createLogger,
  launchHelper,
  activateHost,
});
