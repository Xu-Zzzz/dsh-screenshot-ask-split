import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import * as host from '../index.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');
let passed = 0;

function test(name, callback) {
  try {
    const value = callback();
    if (value && typeof value.then === 'function') {
      return value.then(() => {
        passed += 1;
        process.stdout.write(`ok ${name}\n`);
      });
    }
    passed += 1;
    process.stdout.write(`ok ${name}\n`);
  } catch (error) {
    process.stderr.write(`FAIL ${name}\n${error?.stack ?? error}\n`);
    process.exitCode = 1;
  }
  return Promise.resolve();
}

function memoryLogger(file = 'C:\\Temp\\dsh-plugin-screenshot-ask.log') {
  const entries = [];
  return {
    file,
    entries,
    write(message, detail = '') {
      entries.push(detail ? `${message}: ${detail}` : message);
    },
  };
}

function loadClient() {
  let registration;
  const sandbox = {
    window: {
      innerWidth: 1720,
      innerHeight: 696,
      __ModuleLoader__: {
        load(value) { registration = value; },
      },
    },
    navigator: {
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      platform: 'Win32',
    },
    AbortController,
    URL,
    console,
    setTimeout,
    clearTimeout,
  };
  vm.runInNewContext(read('client.js'), sandbox, { filename: 'client.js' });
  assert.equal(registration.id, 'dsh-screenshot-ask-split');
  const reactStub = {
    createElement() { return null; },
    useEffect() {},
    useLayoutEffect() {},
    useMemo(value) { return value(); },
    useRef(value) { return { current: value }; },
    useState(value) { return [value, () => {}]; },
  };
  const plugin = registration.factory((id) => {
    assert.equal(id, 'react');
    return reactStub;
  });
  return { plugin, sandbox };
}

const { plugin, sandbox } = loadClient();
const client = plugin.__test;

await test('manifest is a standard no-build DSH bundle', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.name, 'dsh-screenshot-ask-split');
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml');
  assert.equal(pkg.dsh.client.platform, 'web');
  assert.equal(pkg.exports['.'], './index.js');
  assert.equal(pkg.exports['./client'], './client.js');
  assert.equal(pkg.exports['./icon'], './icon.svg');
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.version, '2.0.2');
  assert.equal(pkg.engines.dsh, '>=0.3.0-rc.5 <0.5.0');
  assert.equal(host.__test.PLUGIN_VERSION, pkg.version);
  for (const entry of pkg.files) {
    if (entry.includes('*')) continue;
    assert.equal(fs.existsSync(path.join(root, entry)), true, `${entry} must exist`);
  }
  const patch = read('cordis.patch.yml');
  assert.match(patch, /insert:/);
  assert.match(patch, /id: screenshot-ask-split/);
  assert.match(patch, /name: dsh-screenshot-ask-split/);
});

await test('display metadata and icon are present for both baseline locales', () => {
  for (const locale of ['zh', 'en']) {
    const meta = JSON.parse(read(`locale/${locale}.json`));
    assert.ok(meta.meta.title.length > 0);
    assert.ok(meta.meta.description.length > 30);
    assert.ok(meta.meta.description.includes('Windows'));
  }
  const icon = read('icon.svg');
  assert.match(icon, /^<svg /);
  assert.ok(Buffer.byteLength(icon) < 256 * 1024);
  assert.match(icon, /viewBox="0 0 36 36"/);
});

await test('client plugin injects locale + slots and registers both official slots lazily', () => {
  assert.deepEqual(Array.from(plugin.inject), ['slots', 'locale']);
  const registrations = [];
  let dictionaryCalls = 0;
  const ctx = {
    locale: {
      register(namespace, dictionaries) {
        dictionaryCalls += 1;
        assert.equal(namespace, 'screenshotAskSplit');
        assert.ok(dictionaries.zh);
        assert.ok(dictionaries.en);
        return () => {};
      },
      bind() { return (key) => key; },
    },
    slots: {
      inject(slot, callback) {
        assert.ok(slot === 'conversation.input.left' || slot === 'shell.overlay');
        const result = callback();
        registrations.push({ slot, result });
        return () => {};
      },
      register(options) {
        return options;
      },
    },
    effect(callback) {
      const cleanup = callback();
      return cleanup;
    },
  };
  plugin.apply(ctx);
  assert.equal(dictionaryCalls, 1);
  assert.deepEqual(registrations.map((entry) => entry.slot).sort(), [
    'conversation.input.left', 'shell.overlay',
  ]);
  const buttonSeat = registrations.find((entry) => entry.slot === 'conversation.input.left').result;
  assert.equal(buttonSeat.name, 'conversation.input.left');
  assert.equal(buttonSeat.id, 'screenshot-ask-split');
  assert.ok(buttonSeat.order < 0);
  assert.equal(buttonSeat.locale, 'screenshotAskSplit');
  assert.equal(registrations.find((entry) => entry.slot === 'shell.overlay').result.name, 'shell.overlay');
});

await test('localized tooltips are exact and dictionaries have the same key set', () => {
  assert.equal(client.ZH['button.window'], '截图（当前窗口）');
  assert.equal(client.ZH['button.desktop'], '隐藏 DSH 后截图（桌面）');
  assert.equal(client.ZH['notice.busy'], '正在进行');
  assert.deepEqual(Object.keys(client.ZH).sort(), Object.keys(client.EN).sort());
  assert.equal(client.EN['button.window'], 'Screenshot (current window)');
  assert.equal(client.EN['button.desktop'], 'Hide DSH and screenshot (desktop)');
});

await test('default limits and formatting follow the product requirement', () => {
  const defaults = client.normalizeLimits(undefined);
  assert.equal(defaults.maxBytes, 52_428_800);
  assert.equal(defaults.maxPixels, 64_000_000);
  assert.equal(defaults.maxImages, 20);
  assert.equal(client.formatMiB(52_428_800), '50');
  assert.equal(client.formatMiB(1_572_864), '1.5');
  assert.equal(client.normalizeLimits({ maxImageBytes: 12, maxImagePixels: 34, maxImagesPerMessage: 5 }).maxBytes, 12);
  assert.equal(client.clamp(12, 0, 10), 10);
});

await test('flow guards a single active capture and reports 正在进行', () => {
  const flow = client.createFlowStore();
  const anchor = {
    closest(selector) { return selector === '[data-composer-card]' ? {} : null; },
    getAttribute() { return 'session-1'; },
  };
  const limits = client.normalizeLimits(undefined);
  const first = flow.begin('window', 'session-1', anchor, limits);
  assert.ok(first && Number.isInteger(first.token));
  assert.equal(flow.get().status, 'preparing');
  assert.equal(flow.begin('desktop', 'session-1', anchor, limits), null);
  assert.equal(flow.get().status, 'preparing');
  assert.equal(flow.get().notice.key, 'notice.busy');
  flow.finish(first.token);
  assert.equal(flow.get().status, 'idle');
  assert.equal(flow.isCurrent(first.token), false);
});

await test('flow cancel aborts in-flight work and stale tokens are ignored', () => {
  const flow = client.createFlowStore();
  const anchor = {
    closest() { return {}; },
    getAttribute() { return 's'; },
  };
  const second = flow.begin('window', 's', anchor, client.normalizeLimits(undefined));
  assert.equal(flow.cancel(), true);
  assert.equal(second.signal.aborted, true);
  assert.equal(flow.isCurrent(second.token), false);
  flow.fail(second.token, 'notice.attachFailed');
  assert.equal(flow.get().notice, null);
  const third = flow.begin('desktop', 's', anchor, client.normalizeLimits(undefined));
  flow.finishWithNotice(third.token, 'notice.timeout');
  assert.equal(flow.get().status, 'idle');
  assert.equal(flow.get().notice.key, 'notice.timeout');
});

await test('failure keys map errors and keep an actionable server reason', () => {
  assert.equal(client.failureKey({ code: 'BUSY', status: 409 }), 'notice.busy');
  assert.equal(client.failureKey({ code: 'UNSUPPORTED_PLATFORM', status: 501 }), 'notice.unsupported');
  assert.equal(client.failureKey({ code: 'WINDOW_NOT_FOUND', status: 502 }), 'notice.windowNotFound');
  assert.equal(client.failureKey({ code: 'HELPER_UNAVAILABLE', status: 503 }), 'notice.helperUnavailable');
  assert.equal(client.failureKey({ code: 'HELPER_UNAVAILABLE', status: 503, message: 'helper.ps1 missing' }), 'notice.helperUnavailableDetail');
  assert.equal(client.failureKey({ code: 'HELPER_ERROR', status: 502, message: 'boom' }), 'notice.helperFailed');
  assert.equal(client.failureKey({ code: 'HELPER_FAILED', status: 502 }), 'notice.helperFailed');
  assert.equal(client.failureKey({ code: 'HELPER_TIMEOUT', status: 502 }), 'notice.helperFailed');
  assert.equal(client.failureKey({ code: 'HOST_APPLY_FAILED', status: 503 }), 'notice.hostFailed');
  assert.equal(client.failureKey({ code: 'NETWORK', status: 0 }), 'notice.network');
  assert.equal(client.failureKey({ code: '', status: 401 }), 'notice.unauthorized');
  assert.equal(client.failureKey({ code: '', status: 403 }), 'notice.forbidden');
  assert.equal(client.failureKey({ code: '', status: 404 }), 'notice.routeMissing');
  assert.equal(client.failureKey({ code: 'NOPE', status: 502, message: '磁盘已满' }), 'notice.captureDetail');
  assert.equal(client.failureKey({ code: 'NOPE', status: 502 }), 'notice.httpError');
  assert.equal(client.failureKey({ code: 'NOPE', status: 400 }), 'notice.captureFailed');

  const helper = client.failureNotice({ code: 'HELPER_FAILED', status: 502, message: '退出码 1', logFile: 'C:\\Temp\\shot.log' });
  assert.equal(helper.key, 'notice.helperFailed');
  assert.equal(helper.params.reason, '退出码 1');
  assert.equal(helper.params.log, 'C:\\Temp\\shot.log');
  assert.equal(helper.params.status, 502);
  const route = client.failureNotice({ code: '', status: 404 });
  assert.equal(route.key, 'notice.routeMissing');
  assert.match(route.params.log, /dsh-plugin-screenshot-ask\.log$/);
  assert.match(client.ZH['notice.routeMissing'], /\{log\}/);
  assert.match(client.EN['notice.routeMissing'], /\{log\}/);
  assert.match(client.ZH['notice.helperFailed'], /\{reason\}/);
  assert.match(client.EN['notice.helperFailed'], /\{reason\}/);
});

await test('annotation options include three shapes, red/yellow/blue, and three widths', () => {
  assert.deepEqual(Array.from(client.COLOR_OPTIONS, (item) => item.id), ['red', 'yellow', 'blue']);
  assert.deepEqual(Array.from(client.COLOR_OPTIONS, (item) => item.value), ['#ff453a', '#ffd60a', '#0a84ff']);
  assert.deepEqual(Array.from(client.WIDTH_OPTIONS, (item) => item.id), ['thin', 'medium', 'thick']);
  assert.deepEqual(Array.from(client.WIDTH_OPTIONS, (item) => item.value), [4, 9, 18]);
  for (const id of ['rect', 'ellipse', 'pen']) assert.ok(client.ZH[`tool.${id}`]);
  for (const id of ['red', 'yellow', 'blue']) assert.ok(client.ZH[`color.${id}`]);
  for (const id of ['thin', 'medium', 'thick']) assert.ok(client.ZH[`width.${id}`]);
  for (const key of ['action.undo', 'action.redo', 'action.clear', 'action.done', 'action.cancel']) assert.ok(client.ZH[key]);
});

await test('annotation history supports add, undo, redo, clear, and undo-of-clear', () => {
  const first = { type: 'rect', x: 1, y: 2, w: 10, h: 12, color: '#ff453a', lineWidth: 9 };
  const second = { type: 'ellipse', x: 5, y: 6, w: 20, h: 20, color: '#0a84ff', lineWidth: 4 };
  let history = client.createHistory();
  assert.equal(history.present.length, 0);
  assert.equal(client.historyUndo(history), history);
  assert.equal(client.historyRedo(history), history);
  history = client.historyAdd(history, first);
  history = client.historyAdd(history, second);
  assert.equal(history.present.length, 2);
  assert.equal(history.past.length, 2);
  history = client.historyUndo(history);
  assert.equal(history.present.length, 1);
  assert.equal(history.present[0].type, 'rect');
  assert.equal(history.future.length, 1);
  history = client.historyRedo(history);
  assert.equal(history.present.length, 2);
  assert.equal(history.future.length, 0);
  history = client.historyClear(history);
  assert.equal(history.present.length, 0);
  assert.equal(history.future.length, 0);
  history = client.historyUndo(history);
  assert.equal(history.present.length, 2);
  history = client.historyAdd(history, { type: 'pen', points: [[0, 0], [4, 4]], color: '#ffd60a', lineWidth: 18 });
  assert.equal(history.present.length, 3);
  assert.equal(history.future.length, 0);
});

await test('gesture helpers normalize reverse drags and reject tiny marks', () => {
  const rect = client.finishShapeStroke('rect', { x: 40, y: 30 }, { x: 10, y: 5 }, '#ff453a', 9);
  assert.equal(rect.type, 'rect');
  assert.equal(rect.x, 10);
  assert.equal(rect.y, 5);
  assert.equal(rect.w, 30);
  assert.equal(rect.h, 25);
  assert.equal(rect.color, '#ff453a');
  assert.equal(rect.lineWidth, 9);
  assert.equal(client.finishShapeStroke('rect', { x: 1, y: 1 }, { x: 2, y: 2 }, '#fff', 4), null);
  assert.equal(client.finishShapeStroke('ellipse', { x: 10, y: 10 }, { x: 20, y: 16 }, '#ffd60a', 4).type, 'ellipse');
  assert.equal(client.finishPenStroke([[0, 0]], '#0a84ff', 4), null);
  assert.equal(client.finishPenStroke([[0, 0], [1, 1]], '#0a84ff', 4), null);
  const pen = client.finishPenStroke([[0, 0], [3, 4], [6, 8]], '#0a84ff', 18);
  assert.equal(pen.type, 'pen');
  assert.equal(pen.points.length, 3);
  assert.ok(Math.abs(client.polylineLength(pen.points) - 10) < 0.001);
});

await test('canvas annotation renderer emits only strokes for all three shapes', () => {
  const calls = [];
  const target = {
    save() { calls.push(['save']); },
    restore() { calls.push(['restore']); },
    beginPath() { calls.push(['beginPath']); },
    moveTo(...args) { calls.push(['moveTo', ...args]); },
    lineTo(...args) { calls.push(['lineTo', ...args]); },
    stroke() { calls.push(['stroke']); },
    strokeRect(...args) { calls.push(['strokeRect', ...args]); },
    ellipse(...args) { calls.push(['ellipse', ...args]); },
    fill() { calls.push(['fill']); },
    fillRect(...args) { calls.push(['fillRect', ...args]); },
  };
  const context = new Proxy(target, {
    set(store, key, value) { store[key] = value; calls.push(['set', key, value]); return true; },
  });
  const strokes = [
    { type: 'rect', x: 2, y: 3, w: 30, h: 20, color: '#ff453a', lineWidth: 9 },
    { type: 'ellipse', x: 8, y: 9, w: 24, h: 16, color: '#ffd60a', lineWidth: 4 },
    { type: 'pen', points: [[1, 1], [6, 4], [12, 9]], color: '#0a84ff', lineWidth: 18 },
  ];
  client.drawAnnotations(context, strokes);
  assert.deepEqual(calls[0], ['save']);
  assert.deepEqual(calls[calls.length - 1], ['restore']);
  assert.ok(calls.some((call) => call[0] === 'strokeRect' && call[1] === 2 && call[2] === 3 && call[3] === 30 && call[4] === 20));
  assert.ok(calls.some((call) => call[0] === 'ellipse' && call[1] === 20 && call[2] === 17 && call[3] === 12 && call[4] === 8));
  assert.ok(calls.some((call) => call[0] === 'moveTo' && call[1] === 1 && call[2] === 1));
  assert.ok(calls.some((call) => call[0] === 'lineTo' && call[1] === 12 && call[2] === 9));
  assert.ok(calls.some((call) => call[0] === 'set' && call[1] === 'strokeStyle' && call[2] === '#ff453a'));
  assert.ok(calls.some((call) => call[0] === 'set' && call[1] === 'strokeStyle' && call[2] === '#ffd60a'));
  assert.ok(calls.some((call) => call[0] === 'set' && call[1] === 'strokeStyle' && call[2] === '#0a84ff'));
  assert.ok(calls.some((call) => call[0] === 'set' && call[1] === 'lineWidth' && call[2] === 18));
  assert.equal(calls.some((call) => call[0] === 'fill' || call[0] === 'fillRect'), false);
});

await test('composite export draws the cropped base and annotations into one canvas at source pixels', () => {
  const calls = [];
  const exportContext = new Proxy({
    save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {},
    strokeRect() { calls.push('strokeRect'); }, ellipse() { calls.push('ellipse'); },
  }, {
    set(store, key, value) { store[key] = value; calls.push(`set:${key}`); return true; },
  });
  const created = [];
  sandbox.document = {
    createElement(tag) {
      assert.equal(tag, 'canvas');
      const canvas = {
        width: 0, height: 0,
        getContext(kind) { assert.equal(kind, '2d'); return exportContext; },
      };
      created.push(canvas);
      return canvas;
    },
  };
  exportContext.drawImage = (...args) => calls.push(['drawImage', ...args]);
  const base = { width: 718, height: 417 };
  const out = client.renderCompositeCanvas(base, [
    { type: 'rect', x: 1, y: 2, w: 30, h: 20, color: '#ff453a', lineWidth: 9 },
    { type: 'ellipse', x: 4, y: 6, w: 20, h: 10, color: '#0a84ff', lineWidth: 4 },
  ]);
  assert.equal(created.length, 1);
  assert.equal(out.width, 718);
  assert.equal(out.height, 417);
  assert.ok(calls.some((call) => Array.isArray(call) && call[0] === 'drawImage' && call[1] === base));
  assert.equal(calls.filter((call) => call === 'strokeRect').length, 1);
  assert.equal(calls.filter((call) => call === 'ellipse').length, 1);
  delete sandbox.document;
});

await test('limit classifier rejects pixel and byte overflow, and allows exact boundaries', () => {
  const limits = client.normalizeLimits({ maxImagePixels: 100, maxImageBytes: 10 });
  assert.equal(client.classifyLimit(10, 10, 10, limits), null);
  assert.equal(client.classifyLimit(10, 10, 11, limits), 'tooLarge');
  assert.equal(client.classifyLimit(11, 10, 1, limits), 'tooManyPixels');
  assert.equal(client.classifyLimit(1, 1, null, limits), null);
});

await test('commit rejects pixel, byte, and attachment-count overflow before creating a draft', async () => {
  const limits = client.normalizeLimits({ maxImagePixels: 100, maxImageBytes: 100, maxImagesPerMessage: 2 });
  const calls = [];
  let failed = null;
  const baseFlow = {
    isCurrent: () => true,
    getTarget: () => ({ sessionId: 's', anchor: { getAttribute: () => 's' } }),
    getInput: () => ({ phase: 'plain', attachmentCount: 0 }),
    setPhase: () => {},
    fail: (token, key, params) => { failed = { key, params }; },
    finish: () => { calls.push('finish'); },
  };
  const t = (key) => key;

  await client.commitCanvas({
    flow: baseFlow, token: 1, t, limits,
    canvas: { width: 11, height: 10, toBlob() { calls.push('toBlob'); } },
  });
  assert.equal(failed.key, 'notice.tooManyPixels');
  assert.equal(calls.includes('toBlob'), false);

  failed = null;
  calls.length = 0;
  await client.commitCanvas({
    flow: baseFlow, token: 1, t, limits,
    canvas: { width: 10, height: 10, toBlob(callback) { calls.push('toBlob'); callback({ size: 101 }); } },
  });
  assert.equal(failed.key, 'notice.tooLarge');
  assert.equal(calls.includes('toBlob'), true);
  assert.equal(calls.includes('finish'), false);

  failed = null;
  calls.length = 0;
  await client.commitCanvas({
    flow: { ...baseFlow, getInput: () => ({ phase: 'plain', attachmentCount: 2 }) }, token: 1, t, limits,
    canvas: { width: 10, height: 10, toBlob() { calls.push('toBlob'); } },
  });
  assert.equal(failed.key, 'notice.tooManyImages');
  assert.equal(calls.includes('toBlob'), false);
  assert.equal(calls.includes('finish'), false);
  assert.equal(client.IDLE_LIMIT_MS, 180_000);
});

await test('host clean helpers bound text and fill localized label defaults', () => {
  const labels = host.__test.cleanLabels({ hint: '  hello  ', confirm: 'OK' });
  assert.equal(labels.hint, 'hello');
  assert.equal(labels.confirm, 'OK');
  assert.equal(labels.cancel, 'Cancel');
  assert.equal(labels.unit, 'physical pixels');
  assert.equal(host.__test.cleanLabels({ hint: 'x'.repeat(500) }).hint.length, 180);
  assert.equal(host.__test.cleanText(null, 9), '');
  assert.equal(host.__test.cleanText('abcdef', 3), 'abc');
  assert.equal(host.__test.SELECTION_IDLE_MS, 180_000);
  assert.equal(host.__test.HIDE_DELAY_MS, 350);
});

await test('host injects connection, registers its route, and never silently skips a missing service', () => {
  assert.deepEqual(Array.from(host.inject), ['connection']);
  const registrations = [];
  const cleanups = [];
  const logger = memoryLogger();
  const ctx = {
    get(name) {
      assert.equal(name, 'connection');
      return {
        fetch: {
          register(route) {
            registrations.push(route);
            return () => {};
          },
        },
      };
    },
    effect(callback) {
      const cleanup = callback();
      cleanups.push(cleanup);
      return cleanup;
    },
  };
  host.__test.activateHost(ctx, { logger, forceProbe: false });
  assert.equal(registrations.length, 1);
  const route = registrations[0];
  assert.equal(route.path, host.__test.CAPTURE_ROUTE);
  assert.match(route.path, /^\/api\//);
  assert.deepEqual([...route.methods], ['POST']);
  assert.equal(route.requestBody, 'buffered');
  assert.equal(typeof route.fetch, 'function');
  assert.equal(cleanups.length, 3);
  assert.ok(cleanups.every((cleanup) => typeof cleanup === 'function'));
  assert.ok(path.isAbsolute(host.__test.HELPER_PATH));
  assert.ok(path.isAbsolute(host.__test.POWERSHELL));
  assert.ok(logger.entries.some((line) => line.includes('route: /api/screenshot-ask/capture registered')));
  assert.ok(logger.entries.some((line) => line.includes('server: server started')));

  const missingLogger = memoryLogger();
  assert.throws(() => host.__test.activateHost({
    get() { return undefined; },
    effect() {},
  }, { logger: missingLogger, forceProbe: false }), /连接服务|connection/);
  assert.ok(missingLogger.entries.some((line) => line.includes('apply: FAILED')));
});

await test('host logs warm probe success and reports a failed probe', async () => {
  const makeCtx = () => ({
    get() { return { fetch: { register() { return () => {}; } } }; },
    effect(callback) { return callback(); },
  });
  const makeProbe = (result) => {
    let canceled = 0;
    return {
      child: { pid: 4242 },
      cancel() { canceled += 1; },
      done: Promise.resolve(result),
      get canceled() { return canceled; },
    };
  };
  const logger = memoryLogger();
  let probeRequest = null;
  host.__test.activateHost(makeCtx(), {
    logger,
    forceProbe: true,
    launchProbe(request, kind) {
      probeRequest = { request, kind };
      return makeProbe({ ok: true, kind: 'probe', pid: 4242 });
    },
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(probeRequest, { request: { action: 'probe' }, kind: 'warmup' });
  assert.ok(logger.entries.some((line) => line.includes('server warm') && line.includes('pid 4242')));

  const failedLogger = memoryLogger();
  host.__test.activateHost(makeCtx(), {
    logger: failedLogger,
    forceProbe: true,
    launchProbe() { return makeProbe({ ok: false, code: 'HELPER_ERROR', message: '模拟预热失败' }); },
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(failedLogger.entries.some((line) => line.includes('server: warm probe failed') && line.includes('模拟预热失败')));
});

await test('host initialization failure stays reportable to the UI and is written to the log', async () => {
  const registrations = [];
  const logger = memoryLogger();
  const ctx = {
    get() { return { fetch: { register(route) { registrations.push(route); return () => {}; } } }; },
    effect(callback) { return callback(); },
  };
  host.__test.activateHost(ctx, {
    logger,
    forceProbe: false,
    createCapture() { throw new Error('初始化炸了'); },
  });
  assert.equal(registrations.length, 1);
  assert.ok(logger.entries.some((line) => line.includes('capture handler initialization failed') && line.includes('初始化炸了')));
  assert.ok(logger.entries.some((line) => line.includes('server: server NOT started')));
  const response = await registrations[0].fetch(new Request('http://127.0.0.1/api/screenshot-ask/capture', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"action":"window"}',
  }));
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.code, 'HOST_APPLY_FAILED');
  assert.match(body.message, /初始化炸了/);
  assert.equal(body.logFile, logger.file);
});

await test('helper spawn uses an absolute Unicode-safe argv and reports spawn failure with its reason', async () => {
  const helperPath = 'C:\\Users\\张三\\My Plugins\\截图 插件\\helper.ps1';
  const args = host.__test.buildHelperArgs('eA==', helperPath);
  assert.equal(args[args.indexOf('-File') + 1], helperPath);
  assert.equal(args[args.indexOf('-RequestBase64') + 1], 'eA==');
  assert.equal(args.filter((arg) => arg === helperPath).length, 1);

  let seen = null;
  const logger = memoryLogger();
  const job = host.__test.launchHelper({ action: 'probe' }, 'warmup', undefined, {
    logger,
    helperPath,
    powershellPath: 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe',
    spawn(command, spawnArgs, spawnOptions) {
      seen = { command, spawnArgs, spawnOptions };
      throw Object.assign(new Error('模拟 spawn 失败'), { code: 'ENOENT' });
    },
  });
  const result = await job.done;
  assert.equal(seen.command, 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe');
  assert.equal(seen.spawnArgs[seen.spawnArgs.indexOf('-File') + 1], helperPath);
  assert.equal(seen.spawnOptions.shell, undefined);
  assert.equal(seen.spawnOptions.windowsHide, true);
  assert.deepEqual(Array.from(seen.spawnOptions.stdio), ['pipe', 'pipe', 'pipe']);
  assert.equal(result.code, 'HELPER_SPAWN_FAILED');
  assert.match(result.message, /无法启动 Windows 截图助手/);
  assert.match(result.message, /模拟 spawn 失败/);
  assert.ok(logger.entries.some((line) => line.includes('helper: spawn failed') && line.includes(helperPath)));
});

await test('missing helper or PowerShell returns the concrete path in the UI-facing error', async () => {
  const missingHelper = 'C:\\missing-helper-dir\\helper.ps1';
  const logger = memoryLogger();
  const handler = host.createCaptureHandler({ logger, helperPath: missingHelper });
  const response = await handler.handle(new Request('http://127.0.0.1/api/screenshot-ask/capture', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"action":"window"}',
  }));
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.code, 'HELPER_UNAVAILABLE');
  assert.match(body.message, /helper\.ps1/);
  assert.equal(body.logFile, logger.file);
  assert.ok(logger.entries.some((line) => line.includes('helper unavailable') && line.includes('helper.ps1')));
});

await test('host handler rejects non-Windows, malformed content, and invalid actions', async () => {
  const unsupported = host.createCaptureHandler({ isWindows: false, logger: memoryLogger() });
  const unsupportedResponse = await unsupported.handle(new Request('http://127.0.0.1/api/screenshot-ask/capture', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"action":"window"}',
  }));
  assert.equal(unsupportedResponse.status, 501);
  assert.equal((await unsupportedResponse.json()).code, 'UNSUPPORTED_PLATFORM');

  let launched = 0;
  const handler = host.createCaptureHandler({
    isWindows: true, logger: memoryLogger(), helperAvailable: () => true,
    launchHelper() { launched += 1; throw new Error('must not launch'); },
  });
  const wrongType = await handler.handle(new Request('http://127.0.0.1/api/screenshot-ask/capture', {
    method: 'POST', headers: { 'content-type': 'text/plain' }, body: 'hello',
  }));
  assert.equal(wrongType.status, 400);
  const invalidJson = await handler.handle(new Request('http://127.0.0.1/api/screenshot-ask/capture', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{',
  }));
  assert.equal(invalidJson.status, 400);
  const badAction = await handler.handle(new Request('http://127.0.0.1/api/screenshot-ask/capture', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"action":"other"}',
  }));
  assert.equal(badAction.status, 400);
  assert.equal(launched, 0);
});

await test('host handler permits one helper at a time and cleans up after finish', async () => {
  const tick = () => new Promise((resolve) => setImmediate(resolve));
  let launchedRequest;
  let signalSeen;
  let canceled = 0;
  const jobs = [];
  const makeJob = () => {
    let release;
    const job = {
      done: new Promise((resolve) => { release = resolve; }),
      cancel() { canceled += 1; },
      async cancelAndWait() {
        canceled += 1;
        release({ ok: true, kind: 'desktop', cancelled: true, reason: 'host' });
      },
    };
    job.release = release;
    jobs.push(job);
    return job;
  };
  const handler = host.createCaptureHandler({
    isWindows: true,
    logger: memoryLogger(),
    helperAvailable: () => true,
    launchHelper(request, kind, signal) {
      launchedRequest = request;
      signalSeen = signal;
      assert.equal(kind, 'desktop');
      return makeJob();
    },
  });
  const make = (action = 'desktop') => new Request('http://127.0.0.1/api/screenshot-ask/capture', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action, windowTitle: 'A very long title '.repeat(40), labels: { hint: 'h' } }),
  });

  const first = handler.handle(make('desktop'));
  await tick();
  assert.equal(handler.isBusy(), true);
  const second = await handler.handle(make('window'));
  assert.equal(second.status, 409);
  assert.equal((await second.json()).code, 'BUSY');
  assert.equal(launchedRequest.idleMs, 180_000);
  assert.equal(launchedRequest.hideDelayMs, 350);
  assert.equal(launchedRequest.windowTitle.length, 300);
  assert.equal(launchedRequest.labels.hint, 'h');
  assert.ok(signalSeen instanceof AbortSignal);
  jobs[0].release({ ok: true, kind: 'desktop', cancelled: true, reason: 'user' });
  const firstResponse = await first;
  assert.equal(firstResponse.status, 200);
  assert.equal((await firstResponse.json()).cancelled, true);
  assert.equal(handler.isBusy(), false);

  // dispose path cancels and waits for an in-flight helper
  const pending = handler.handle(make('desktop'));
  await tick();
  assert.equal(handler.isBusy(), true);
  await handler.stopActive();
  assert.equal(handler.isBusy(), false);
  assert.equal(canceled > 0, true);
  await pending;
});

await test('helper is a self-contained ASCII PowerShell 5.1 WPF script with no disk image writes', () => {
  const helper = read('helper.ps1');
  assert.equal(/[^\x00-\x7f]/.test(helper), false, 'helper.ps1 must stay ASCII for Windows PowerShell 5.1');
  assert.match(helper, /SetProcessDpiAwarenessContext/);
  assert.match(helper, /SelectionWindow/);
  assert.match(helper, /ShowWindow\(\$handle, 0\)/);
  assert.match(helper, /ShowDialog/);
  assert.match(helper, /MemoryStream/);
  assert.match(helper, /ReadLineAsync/);
  assert.match(helper, /180000/);
  assert.match(helper, /'probe'/);
  assert.equal(/WriteAllBytes|\.Save\([^)]*Path|ImageFormat\.Png.*FileStream/.test(helper), false);
});

if (process.exitCode) {
  process.stderr.write(`\n${passed} checks passed, with failures.\n`);
} else {
  process.stdout.write(`\n${passed} checks passed.\n`);
}
