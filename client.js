window.__ModuleLoader__.load({
  id: 'dsh-screenshot-ask-split',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useEffect, useLayoutEffect, useMemo, useRef, useState } = React;

    const NS = 'screenshotAskSplit';
    const ROUTE = '/api/screenshot-ask/capture';
    const DEFAULT_MAX_BYTES = 50 * 1024 * 1024;
    const DEFAULT_MAX_PIXELS = 64_000_000;
    const DEFAULT_MAX_IMAGES = 20;
    const IDLE_LIMIT_MS = 180_000;
    const MIN_SELECTION = 4;
    const COLOR_OPTIONS = [
      { id: 'red', value: '#ff453a', key: 'color.red' },
      { id: 'yellow', value: '#ffd60a', key: 'color.yellow' },
      { id: 'blue', value: '#0a84ff', key: 'color.blue' },
    ];
    const WIDTH_OPTIONS = [
      { id: 'thin', value: 4, key: 'width.thin' },
      { id: 'medium', value: 9, key: 'width.medium' },
      { id: 'thick', value: 18, key: 'width.thick' },
    ];

    const ZH = {
      'button.group': '截图提问',
      'button.window': '截图（当前窗口）',
      'button.desktop': '隐藏 DSH 后截图（桌面）',
      'button.windowShort': '截图',
      'button.windowsOnly': '仅支持 Windows',
      'select.hint': '拖动鼠标框选区域 · 松手后用八个把手调整，框内可拖动移位 · Enter 确认并标注 · Esc / 右键取消',
      'select.confirm': '标注',
      'select.confirmTitle': '确认选区并进入标注（Enter）',
      'select.unit': '物理像素',
      'select.moveTitle': '拖动可移动选区',
      'action.cancel': '取消',
      'action.cancelTitle': '取消截图（Esc 或右键）',
      'action.done': '完成',
      'action.doneTitle': '完成并加入草稿（Enter）',
      'action.undo': '撤销',
      'action.undoTitle': '撤销上一笔（Ctrl+Z）',
      'action.redo': '重做',
      'action.redoTitle': '重做（Ctrl+Shift+Z 或 Ctrl+Y）',
      'action.clear': '清空',
      'action.clearTitle': '清空全部标注',
      'tool.rect': '矩形',
      'tool.ellipse': '椭圆',
      'tool.pen': '画笔',
      'tool.group': '标注形状',
      'color.group': '标注颜色',
      'color.red': '红色',
      'color.yellow': '黄色',
      'color.blue': '蓝色',
      'width.group': '线宽',
      'width.thin': '细',
      'width.medium': '中',
      'width.thick': '粗',
      'annotate.title': '截图标注',
      'annotate.meta': '{width} × {height} 物理像素',
      'annotate.tip': '在截图上拖动绘制 · 可在同一张图上叠加多个标注',
      'stage.preparing.window': '正在抓取当前窗口…',
      'stage.preparing.desktop': '正在准备桌面截图…',
      'stage.committing': '正在生成截图…',
      'notice.busy': '正在进行',
      'notice.unsupported': '截图提问仅支持 Windows，当前平台暂不可用。',
      'notice.network': '无法连接截图服务，请确认插件已启用后重试。',
      'notice.unauthorized': '截图服务需要重新认证，请刷新页面后重试。',
      'notice.forbidden': '截图服务拒绝了请求（来源校验失败），请刷新页面后重试。',
      'notice.captureFailed': '截图失败，请重试。',
      'notice.routeMissing': '截图插件的后台服务没有就绪。请完全退出 DSH 再打开；如果仍失败，请查看日志 {log}。',
      'notice.hostFailed': '截图插件的后台启动失败：{reason}。请查看日志 {log}。',
      'notice.helperUnavailableDetail': '截图辅助程序不可用：{reason}。请检查 Windows PowerShell 5.1 与 helper.ps1。',
      'notice.helperFailed': '截图小助手没有成功完成：{reason}。详情已写入日志 {log}。',
      'notice.captureDetail': '截图失败：{reason}。详情见日志 {log}。',
      'notice.httpError': '截图服务返回了错误（HTTP {status}）。请查看日志 {log}。',
      'notice.windowNotFound': '找不到 DSH 窗口，截图已取消。',
      'notice.helperUnavailable': '截图辅助程序不可用，请检查 Windows PowerShell 5.1 是否可用。',
      'notice.imageDecode': '截图图片解析失败，请重试。',
      'notice.tooLarge': '图片过大：超过 {mb} MiB 单图上限，未添加到草稿。',
      'notice.tooManyPixels': '图片过大：超过 {pixels} 像素的单图上限，未添加到草稿。',
      'notice.tooManyImages': '草稿附件已达上限（{count} 张），未添加截图。',
      'notice.targetLost': '当前输入框已不可用，截图未添加。',
      'notice.targetChanged': '会话已切换，截图未添加。',
      'notice.attachFailed': '无法把截图放入草稿，请重试。',
      'notice.exportFailed': '生成截图失败，请重试。',
      'notice.timeout': '截图已取消：180 秒无操作。',
      'notice.resized': '窗口尺寸已变化，截图已取消。',
    };

    const EN = {
      'button.group': 'Screenshot ask',
      'button.window': 'Screenshot (current window)',
      'button.desktop': 'Hide DSH and screenshot (desktop)',
      'button.windowShort': 'Capture',
      'button.windowsOnly': 'Windows only',
      'select.hint': 'Drag to select an area. Adjust it with the eight handles, drag inside to move. Enter confirms and opens annotation; Esc or right-click cancels.',
      'select.confirm': 'Annotate',
      'select.confirmTitle': 'Confirm the selection and annotate (Enter)',
      'select.unit': 'physical pixels',
      'select.moveTitle': 'Drag to move the selection',
      'action.cancel': 'Cancel',
      'action.cancelTitle': 'Cancel screenshot (Esc or right-click)',
      'action.done': 'Done',
      'action.doneTitle': 'Done and add to the draft (Enter)',
      'action.undo': 'Undo',
      'action.undoTitle': 'Undo the last stroke (Ctrl+Z)',
      'action.redo': 'Redo',
      'action.redoTitle': 'Redo (Ctrl+Shift+Z or Ctrl+Y)',
      'action.clear': 'Clear',
      'action.clearTitle': 'Clear all annotations',
      'tool.rect': 'Rectangle',
      'tool.ellipse': 'Ellipse',
      'tool.pen': 'Pen',
      'tool.group': 'Annotation shape',
      'color.group': 'Annotation color',
      'color.red': 'Red',
      'color.yellow': 'Yellow',
      'color.blue': 'Blue',
      'width.group': 'Line width',
      'width.thin': 'Thin',
      'width.medium': 'Medium',
      'width.thick': 'Thick',
      'annotate.title': 'Annotate screenshot',
      'annotate.meta': '{width} × {height} physical pixels',
      'annotate.tip': 'Drag on the screenshot to draw. You can layer multiple annotations.',
      'stage.preparing.window': 'Capturing the current window…',
      'stage.preparing.desktop': 'Preparing the desktop screenshot…',
      'stage.committing': 'Generating screenshot…',
      'notice.busy': 'Already in progress',
      'notice.unsupported': 'Screenshot ask is available on Windows only.',
      'notice.network': 'Cannot reach the screenshot service. Check that the plugin is enabled and try again.',
      'notice.unauthorized': 'The screenshot service needs a fresh sign-in. Refresh the page and try again.',
      'notice.forbidden': 'The screenshot service refused the request (origin check failed). Refresh the page and try again.',
      'notice.captureFailed': 'Screenshot capture failed. Please try again.',
      'notice.routeMissing': 'The screenshot plugin backend is not ready. Fully quit and reopen DSH; if it still fails, read {log}.',
      'notice.hostFailed': 'The screenshot plugin backend failed to start: {reason}. See {log}.',
      'notice.helperUnavailableDetail': 'The screenshot helper is unavailable: {reason}. Check Windows PowerShell 5.1 and helper.ps1.',
      'notice.helperFailed': 'The screenshot helper did not finish: {reason}. Details were written to {log}.',
      'notice.captureDetail': 'Screenshot capture failed: {reason}. See {log} for details.',
      'notice.httpError': 'The screenshot service returned an error (HTTP {status}). See {log}.',
      'notice.windowNotFound': 'The DSH window was not found, so capture was cancelled.',
      'notice.helperUnavailable': 'The screenshot helper is unavailable. Check that Windows PowerShell 5.1 is installed.',
      'notice.imageDecode': 'The screenshot image could not be decoded. Please try again.',
      'notice.tooLarge': 'Image is too large: the PNG exceeds the {mb} MiB limit, so nothing was added to the draft.',
      'notice.tooManyPixels': 'Image is too large: it exceeds the {pixels}-pixel limit, so nothing was added to the draft.',
      'notice.tooManyImages': 'The draft already has the maximum of {count} attachments, so the screenshot was not added.',
      'notice.targetLost': 'The composer is no longer available, so the screenshot was not added.',
      'notice.targetChanged': 'The conversation changed, so the screenshot was not added.',
      'notice.attachFailed': 'The screenshot could not be added to the draft. Please try again.',
      'notice.exportFailed': 'The screenshot image could not be generated. Please try again.',
      'notice.timeout': 'Screenshot cancelled after 180 seconds of inactivity.',
      'notice.resized': 'The window was resized, so the screenshot was cancelled.',
    };

    const CSS = `
.sa-anchor{display:inline-flex;align-items:center;gap:8px;flex:none;min-width:0;font-size:13px;line-height:20px}
.sa-split-wrap{position:relative;display:inline-flex;flex:none}
.sa-split{display:inline-flex;align-items:stretch;height:28px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.36));border-radius:var(--dsw-radius-sm,8px);background:transparent;overflow:hidden}
.sa-btn{appearance:none;border:0;margin:0;background:transparent;color:var(--dsw-alias-label-secondary,#a2a2a7);font:inherit;font-size:13px;line-height:20px;font-weight:500;height:26px;display:inline-flex;align-items:center;justify-content:center;gap:4px;cursor:pointer;white-space:nowrap}
.sa-btn-main{min-width:62px;padding:0 8px 0 9px}
.sa-btn-arrow{width:24px;padding:0;border-left:1px solid var(--dsw-alias-border-l2,rgba(128,128,128,.36))}
.sa-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.14));color:var(--dsw-alias-label-primary,#f2f2f3)}
.sa-btn:active:not(:disabled){background:var(--dsw-alias-interactive-bg-active,rgba(127,127,127,.2))}
.sa-btn:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary,#4c9dff));outline-offset:-2px}
.sa-btn:disabled{opacity:.5;cursor:default}
.sa-icon{display:block;flex:none}
.sa-label{display:inline-block}
.sa-busy-catcher{position:absolute;inset:0;z-index:4;cursor:not-allowed;border-radius:8px}
.sa-platform-tag{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,#999);white-space:nowrap}
.sa-spinner{width:12px;height:12px;box-sizing:border-box;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;display:inline-block;flex:none;animation:sa-spin .8s linear infinite}
@keyframes sa-spin{to{transform:rotate(360deg)}}
.sa-layer{position:fixed;inset:0;z-index:2147483000;box-sizing:border-box;color:var(--dsw-alias-label-primary,#f5f5f5);font-family:inherit;-webkit-user-select:none;user-select:none}
.sa-select-layer{background:#000;overflow:hidden;touch-action:none;cursor:crosshair;outline:none}
.sa-stage-image{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:fill;pointer-events:none;-webkit-user-drag:none;user-select:none}
.sa-dim{position:absolute;background:rgba(0,0,0,.52);pointer-events:none;z-index:1}
.sa-selection{position:absolute;box-sizing:border-box;border:2px solid #5aa9ff;box-shadow:0 0 0 1px rgba(0,0,0,.4);cursor:move;z-index:2;touch-action:none}
.sa-handle{position:absolute;width:24px;height:24px;transform:translate(-50%,-50%);display:grid;place-items:center;z-index:3;touch-action:none}
.sa-handle::after{content:'';width:8px;height:8px;box-sizing:border-box;background:#fff;border:1.5px solid #2f80ed;border-radius:2px;box-shadow:0 0 0 1px rgba(0,0,0,.25)}
.sa-toolbar{position:absolute;z-index:5;display:flex;align-items:center;flex-wrap:wrap;gap:8px;max-width:calc(100vw - 16px);box-sizing:border-box;padding:6px 8px;border-radius:12px;background:var(--dsw-alias-bg-overlay,rgba(28,30,36,.96));border:1px solid var(--dsw-alias-border-l2,rgba(255,255,255,.16));color:var(--dsw-alias-label-primary,#fff);box-shadow:0 8px 26px rgba(0,0,0,.36);font-size:13px;line-height:20px;animation:sa-toolbar-in .12s ease-out}
@keyframes sa-toolbar-in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.sa-size{font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap}
.sa-unit{font-size:12px;color:var(--dsw-alias-label-tertiary,#aaa);white-space:nowrap;margin-right:2px}
.sa-action{appearance:none;height:28px;padding:0 10px;box-sizing:border-box;border-radius:7px;border:1px solid transparent;cursor:pointer;font:inherit;font-size:13px;line-height:20px;display:inline-flex;align-items:center;gap:4px;color:var(--dsw-alias-label-primary,#fff);background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.18));white-space:nowrap}
.sa-action:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-active,rgba(127,127,127,.27))}
.sa-action:disabled{opacity:.4;cursor:default}
.sa-action-primary{background:#2563eb;color:#fff}
.sa-action-primary:hover:not(:disabled){background:#1d4ed8}
.sa-action:focus-visible{outline:2px solid var(--dsw-focus-ring-color,#7bb7ff);outline-offset:2px}
.sa-hint{position:absolute;z-index:5;top:18px;left:50%;transform:translateX(-50%);max-width:calc(100vw - 24px);box-sizing:border-box;padding:8px 14px;border-radius:10px;background:var(--dsw-alias-bg-overlay,rgba(28,30,36,.94));border:1px solid var(--dsw-alias-border-l2,rgba(255,255,255,.16));color:var(--dsw-alias-label-primary,#fff);box-shadow:0 5px 18px rgba(0,0,0,.32);font-size:13px;line-height:1.45;text-align:center;pointer-events:none}
.sa-loading-layer{z-index:2147483100;display:grid;place-items:center;background:rgba(9,11,15,.36);cursor:progress}
.sa-loading-card{display:flex;align-items:center;gap:10px;max-width:calc(100vw - 32px);box-sizing:border-box;padding:12px 16px;border-radius:12px;background:var(--dsw-alias-bg-overlay,rgba(28,30,36,.97));border:1px solid var(--dsw-alias-border-l2,rgba(255,255,255,.16));color:var(--dsw-alias-label-primary,#fff);box-shadow:0 8px 28px rgba(0,0,0,.38);font-size:13px;line-height:20px}
.sa-loading-card .sa-spinner{width:16px;height:16px;border-width:2px}
.sa-notice{position:fixed;z-index:2147483600;top:18px;left:50%;transform:translateX(-50%);max-width:min(720px,calc(100vw - 24px));box-sizing:border-box;padding:9px 14px;border-radius:10px;background:var(--dsw-alias-bg-overlay,rgba(28,30,36,.97));border:1px solid var(--dsw-alias-border-l2,rgba(255,255,255,.18));color:var(--dsw-alias-label-primary,#fff);box-shadow:0 7px 24px rgba(0,0,0,.35);font-size:13px;line-height:1.45;text-align:center;pointer-events:none}
.sa-annotate-layer{display:flex;align-items:center;justify-content:center;padding:56px 24px 96px;box-sizing:border-box;background:#090b10;color:#f5f5f5;overflow:hidden}
.sa-anno-meta{position:absolute;z-index:7;top:12px;left:50%;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px 10px;max-width:calc(100vw - 32px);box-sizing:border-box;padding:6px 13px;border-radius:12px;background:var(--dsw-alias-bg-overlay,rgba(28,30,36,.95));border:1px solid var(--dsw-alias-border-l2,rgba(255,255,255,.16));color:var(--dsw-alias-label-secondary,#c4c4cc);box-shadow:0 4px 16px rgba(0,0,0,.28);font-size:12px;line-height:18px;text-align:center;pointer-events:none}
.sa-anno-meta strong{color:var(--dsw-alias-label-primary,#fff);font-size:13px;font-weight:600}
.sa-anno-tip{color:var(--dsw-alias-label-tertiary,#aaa)}
.sa-anno-stage{position:relative;flex:none;box-sizing:content-box;background:#000;cursor:crosshair;touch-action:none;outline:none;box-shadow:0 0 0 1px var(--dsw-alias-border-l2,rgba(255,255,255,.28)),0 12px 40px rgba(0,0,0,.38)}
.sa-anno-stage:focus-visible{outline:2px solid var(--dsw-focus-ring-color,#6bb2ff);outline-offset:3px}
.sa-anno-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;user-select:none}
.sa-anno-toolbar{position:absolute;z-index:8;left:50%;bottom:14px;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:5px;max-width:calc(100vw - 20px);box-sizing:border-box;padding:7px 9px;border-radius:14px;background:var(--dsw-alias-bg-overlay,rgba(28,30,36,.97));border:1px solid var(--dsw-alias-border-l2,rgba(255,255,255,.18));box-shadow:0 8px 28px rgba(0,0,0,.38);color:var(--dsw-alias-label-primary,#fff);font-size:13px;line-height:20px}
.sa-toolgroup{display:inline-flex;align-items:center;gap:3px;flex:none}
.sa-sep{flex:none;width:1px;height:22px;margin:0 3px;background:var(--dsw-alias-border-l2,rgba(255,255,255,.2))}
.sa-tool-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:4px;height:28px;padding:0 8px;box-sizing:border-box;border-radius:7px;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary,#c6c6cd);font:inherit;font-size:12px;line-height:18px;cursor:pointer;white-space:nowrap}
.sa-tool-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.18));color:var(--dsw-alias-label-primary,#fff)}
.sa-tool-btn[aria-pressed="true"]{background:var(--dsw-alias-brand-primary-soft,rgba(76,157,255,.22));color:var(--dsw-alias-label-primary,#fff);border-color:var(--dsw-alias-border-l2,rgba(255,255,255,.22))}
.sa-tool-btn:focus-visible,.sa-color:focus-visible{outline:2px solid var(--dsw-focus-ring-color,#79b8ff);outline-offset:2px}
.sa-tool-btn:disabled{opacity:.36;cursor:default}
.sa-width-btn{min-width:32px;padding:0 7px}
.sa-color{appearance:none;width:26px;height:26px;padding:0;display:grid;place-items:center;border-radius:50%;border:2px solid transparent;background:transparent;cursor:pointer;box-sizing:border-box}
.sa-color i{display:block;width:18px;height:18px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.25)}
.sa-color:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.18))}
.sa-color[aria-pressed="true"]{border-color:var(--dsw-alias-label-primary,#fff)}
.sa-anno-toolbar .sa-action{height:28px;padding:0 10px}
.sa-anno-toolbar .sa-action-primary{font-weight:600}
.sa-anno-toolbar .sa-icon{width:14px;height:14px}
@media (max-width: 760px){.sa-anno-tip{display:none}.sa-anno-toolbar{gap:3px;padding:5px 6px}.sa-tool-btn{padding:0 6px}.sa-sep{margin:0 1px}.sa-annotate-layer{padding:54px 10px 150px}}
`;

    function isWindowsPlatform() {
      const ua = typeof navigator === 'undefined' ? '' : String(navigator.userAgent || '');
      const platform = typeof navigator === 'undefined' ? '' : String(navigator.platform || '');
      return /Windows/i.test(platform) || /Windows/i.test(ua);
    }

    function clamp(value, minimum, maximum) {
      return Math.max(minimum, Math.min(maximum, value));
    }

    function overlayFocusables(root) {
      if (!root) return [];
      return Array.from(root.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), '
        + 'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )).filter((element) => element.getClientRects().length > 0 && !element.hasAttribute('disabled'));
    }

    function trapOverlayTab(event, root) {
      if (event.key !== 'Tab' || !root) return false;
      const focusables = overlayFocusables(root);
      if (focusables.length === 0) {
        event.preventDefault();
        event.stopPropagation();
        root.focus({ preventScroll: true });
        return true;
      }
      const current = focusables.indexOf(document.activeElement);
      let next;
      if (event.shiftKey) next = current <= 0 ? focusables[focusables.length - 1] : focusables[current - 1];
      else next = current < 0 || current === focusables.length - 1 ? focusables[0] : focusables[current + 1];
      event.preventDefault();
      event.stopPropagation();
      next.focus({ preventScroll: true });
      return true;
    }

    function normalizeLimits(raw) {
      const pick = (value, fallback) => (Number.isFinite(value) && value > 0 ? value : fallback);
      return {
        maxBytes: pick(raw?.maxImageBytes, DEFAULT_MAX_BYTES),
        maxPixels: pick(raw?.maxImagePixels, DEFAULT_MAX_PIXELS),
        maxImages: pick(raw?.maxImagesPerMessage, DEFAULT_MAX_IMAGES),
      };
    }

    function classifyLimit(width, height, byteLength, limits) {
      if (width * height > limits.maxPixels) return 'tooManyPixels';
      if (Number.isFinite(byteLength) && byteLength > limits.maxBytes) return 'tooLarge';
      return null;
    }

    function createHistory() {
      return { past: [], present: [], future: [] };
    }

    function historyAdd(history, stroke) {
      return {
        past: history.past.concat([history.present]),
        present: history.present.concat([stroke]),
        future: [],
      };
    }

    function historyUndo(history) {
      if (history.past.length === 0) return history;
      return {
        past: history.past.slice(0, -1),
        present: history.past[history.past.length - 1],
        future: [history.present].concat(history.future),
      };
    }

    function historyRedo(history) {
      if (history.future.length === 0) return history;
      return {
        past: history.past.concat([history.present]),
        present: history.future[0],
        future: history.future.slice(1),
      };
    }

    function historyClear(history) {
      if (history.present.length === 0) return history;
      return {
        past: history.past.concat([history.present]),
        present: [],
        future: [],
      };
    }

    function pointDistance(a, b) {
      return Math.hypot(a[0] - b[0], a[1] - b[1]);
    }

    function polylineLength(points) {
      let total = 0;
      for (let index = 1; index < points.length; index += 1) total += pointDistance(points[index - 1], points[index]);
      return total;
    }

    function finishShapeStroke(tool, start, end, color, width) {
      const x = Math.min(start.x, end.x);
      const y = Math.min(start.y, end.y);
      const shapeWidth = Math.abs(end.x - start.x);
      const shapeHeight = Math.abs(end.y - start.y);
      if (shapeWidth < 3 || shapeHeight < 3) return null;
      return {
        type: tool === 'ellipse' ? 'ellipse' : 'rect',
        x: Math.round(x), y: Math.round(y),
        w: Math.round(shapeWidth), h: Math.round(shapeHeight),
        color, lineWidth: width,
      };
    }

    function finishPenStroke(points, color, width) {
      if (points.length < 2 || polylineLength(points) < 4) return null;
      return {
        type: 'pen', points: points.map((point) => [point[0], point[1]]), color, lineWidth: width,
      };
    }

    function drawAnnotation(context, stroke) {
      if (!stroke) return;
      context.save();
      context.strokeStyle = stroke.color;
      context.lineWidth = stroke.lineWidth;
      context.lineCap = 'round';
      context.lineJoin = 'round';
      if (stroke.type === 'rect') {
        context.strokeRect(stroke.x, stroke.y, stroke.w, stroke.h);
      } else if (stroke.type === 'ellipse') {
        const radiusX = Math.abs(stroke.w) / 2;
        const radiusY = Math.abs(stroke.h) / 2;
        if (radiusX > 0 && radiusY > 0) {
          context.beginPath();
          context.ellipse(
            stroke.x + stroke.w / 2, stroke.y + stroke.h / 2,
            radiusX, radiusY, 0, 0, Math.PI * 2,
          );
          context.stroke();
        }
      } else if (stroke.type === 'pen' && stroke.points.length > 0) {
        context.beginPath();
        context.moveTo(stroke.points[0][0], stroke.points[0][1]);
        if (stroke.points.length === 1) {
          context.lineTo(stroke.points[0][0] + 0.01, stroke.points[0][1]);
        } else {
          for (let index = 1; index < stroke.points.length; index += 1) {
            context.lineTo(stroke.points[index][0], stroke.points[index][1]);
          }
        }
        context.stroke();
      }
      context.restore();
    }

    function drawAnnotations(context, strokes) {
      for (const stroke of strokes) drawAnnotation(context, stroke);
    }

    function renderCompositeCanvas(baseCanvas, strokes) {
      const output = document.createElement('canvas');
      output.width = baseCanvas.width;
      output.height = baseCanvas.height;
      const context = output.getContext('2d');
      if (context === null) throw new Error('2d context unavailable');
      context.imageSmoothingEnabled = false;
      context.drawImage(baseCanvas, 0, 0);
      drawAnnotations(context, strokes);
      return output;
    }

    function createFlowStore() {
      const idle = {
        status: 'idle', token: 0, mode: null, sessionId: null,
        sourceImage: null, baseCanvas: null,
        shotWidth: 0, shotHeight: 0, viewWidth: 0, viewHeight: 0,
        limits: null, notice: null,
      };
      let state = idle;
      let active = null;
      let noticeSeq = 0;
      const listeners = new Set();
      const inputBySession = new Map();

      const emit = () => {
        for (const listener of [...listeners]) listener();
      };
      const setState = (next) => {
        state = next;
        emit();
      };
      const showNotice = (key, params) => {
        if (!key) return;
        setState({ ...state, notice: { key, params: params ?? null, seq: ++noticeSeq } });
      };
      const restoreTriggerFocus = (previousActive) => {
        const anchor = previousActive?.target?.anchor;
        const trigger = anchor && typeof anchor.querySelector === 'function'
          ? anchor.querySelector('[data-dsh-screenshot-ask="main"]')
          : null;
        if (!trigger || typeof trigger.focus !== 'function' || trigger.isConnected === false) return;
        setTimeout(() => {
          try { trigger.focus({ preventScroll: true }); } catch {}
        }, 0);
      };

      return {
        get: () => state,
        subscribe(listener) {
          listeners.add(listener);
          return () => { listeners.delete(listener); };
        },
        notify: showNotice,
        clearNotice(seq) {
          if (state.notice?.seq === seq) setState({ ...state, notice: null });
        },
        clearAll() {
          active = null;
          listeners.clear();
          inputBySession.clear();
          state = { ...idle, token: state.token + 1 };
        },
        getInput(sessionId) {
          return inputBySession.get(sessionId) ?? null;
        },
        setInput(sessionId, info) {
          inputBySession.set(sessionId, info);
        },
        forgetInput(sessionId) {
          inputBySession.delete(sessionId);
        },
        getTarget() {
          return active?.target ?? null;
        },
        begin(mode, sessionId, anchor, limits) {
          if (state.status !== 'idle') {
            showNotice('notice.busy');
            return null;
          }
          const token = state.token + 1;
          const controller = new AbortController();
          const card = anchor && typeof anchor.closest === 'function'
            ? anchor.closest('[data-composer-card]')
            : null;
          active = { controller, target: { sessionId, anchor, card } };
          setState({
            ...idle, token, status: 'preparing', mode, sessionId, limits,
            viewWidth: Math.max(1, window.innerWidth), viewHeight: Math.max(1, window.innerHeight),
            notice: state.notice,
          });
          return { token, signal: controller.signal };
        },
        isCurrent(token) {
          return state.token === token && state.status !== 'idle';
        },
        setPhase(token, status, patch) {
          if (state.token !== token || state.status === 'idle') return false;
          setState({ ...state, ...patch, status });
          return true;
        },
        cancel(key) {
          if (state.status === 'idle') return false;
          const previous = active;
          const controller = previous?.controller;
          active = null;
          try { controller?.abort(); } catch {}
          setState({
            ...idle, token: state.token + 1, notice: state.notice,
            ...(key ? { notice: { key, params: null, seq: ++noticeSeq } } : {}),
          });
          restoreTriggerFocus(previous);
          return true;
        },
        fail(token, key, params) {
          if (state.token !== token) return;
          const previous = active;
          active = null;
          setState({
            ...idle, token: state.token + 1,
            notice: { key, params: params ?? null, seq: ++noticeSeq },
          });
          restoreTriggerFocus(previous);
        },
        finish(token) {
          if (state.token !== token) return;
          active = null;
          setState({ ...idle, token: state.token + 1, notice: state.notice });
        },
        finishWithNotice(token, key, params) {
          if (state.token !== token) return;
          const previous = active;
          active = null;
          setState({
            ...idle, token: state.token + 1,
            notice: { key, params: params ?? null, seq: ++noticeSeq },
          });
          restoreTriggerFocus(previous);
        },
      };
    }

    function useFlowState(flow) {
      const [snapshot, setSnapshot] = useState(() => flow.get());
      useEffect(() => {
        let active = true;
        const refresh = () => { if (active) setSnapshot(flow.get()); };
        const unsubscribe = flow.subscribe(refresh);
        refresh();
        return () => { active = false; unsubscribe(); };
      }, [flow]);
      return snapshot;
    }

    function formatMiB(maxBytes) {
      const value = maxBytes / (1024 * 1024);
      return Number.isInteger(value) ? String(value) : value.toFixed(1);
    }

    function formatPixels(maxPixels) {
      try { return Number(maxPixels).toLocaleString(); } catch { return String(maxPixels); }
    }

    async function routeRequest(body, signal) {
      let response;
      try {
        response = await fetch(new URL(ROUTE, document.baseURI).href, {
          method: 'POST',
          credentials: 'include',
          cache: 'no-store',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
          signal,
        });
      } catch {
        return { ok: false, status: 0, code: 'NETWORK', cancelled: false };
      }
      let raw = '';
      try { raw = await response.text(); } catch {}
      let value = null;
      try { value = raw ? JSON.parse(raw) : null; } catch {}
      const code = value && typeof value.code === 'string' ? value.code : '';
      const message = value && typeof value.message === 'string' ? value.message : '';
      const logFile = value && typeof value.logFile === 'string' ? value.logFile : '';
      return {
        ok: response.ok && value?.ok === true,
        status: response.status,
        code,
        message,
        logFile,
        cancelled: value?.cancelled === true,
        reason: typeof value?.reason === 'string' ? value.reason : '',
        value,
      };
    }

    function failureKey(result) {
      const code = typeof result.code === 'string' ? result.code : '';
      const message = typeof result.message === 'string' ? result.message.trim() : '';
      if (code === 'BUSY') return 'notice.busy';
      if (code === 'UNSUPPORTED_PLATFORM') return 'notice.unsupported';
      if (code === 'WINDOW_NOT_FOUND') return 'notice.windowNotFound';
      if (code === 'HELPER_UNAVAILABLE') return message ? 'notice.helperUnavailableDetail' : 'notice.helperUnavailable';
      if (code === 'HOST_APPLY_FAILED' || code === 'HOST_INIT_FAILED') return 'notice.hostFailed';
      if (code.startsWith('HELPER_')) return 'notice.helperFailed';
      if (code === 'NETWORK' || result.status === 0) return 'notice.network';
      if (result.status === 401) return 'notice.unauthorized';
      if (result.status === 403) return 'notice.forbidden';
      if (result.status === 404) return 'notice.routeMissing';
      if (message) return 'notice.captureDetail';
      if (result.status >= 500) return 'notice.httpError';
      return 'notice.captureFailed';
    }

    function failureNotice(result) {
      const key = failureKey(result);
      if (!['notice.routeMissing', 'notice.hostFailed', 'notice.helperUnavailableDetail',
        'notice.helperFailed', 'notice.captureDetail', 'notice.httpError'].includes(key)) {
        return { key, params: null };
      }
      const message = typeof result.message === 'string'
        ? result.message.replace(/\s+/g, ' ').trim().slice(0, 360)
        : '';
      const logFile = typeof result.logFile === 'string' && result.logFile.trim()
        ? result.logFile.trim().slice(0, 360)
        : '%TEMP%\\dsh-plugin-screenshot-ask.log';
      return { key, params: { reason: message || '未知错误', log: logFile, status: result.status } };
    }

    function decodeImage(dataUrl) {
      return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('image decode failed'));
        image.src = dataUrl;
      });
    }

    function makeBaseCanvas(image, sx, sy, width, height) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (context === null) throw new Error('2d context unavailable');
      context.imageSmoothingEnabled = false;
      context.clearRect(0, 0, width, height);
      if (sx === 0 && sy === 0 && width === image.naturalWidth && height === image.naturalHeight) {
        context.drawImage(image, 0, 0, width, height);
      } else {
        context.drawImage(image, sx, sy, width, height, 0, 0, width, height);
      }
      return canvas;
    }

    function canvasToPngBlob(canvas) {
      return new Promise((resolve, reject) => {
        try {
          canvas.toBlob((blob) => {
            if (blob === null) reject(new Error('PNG encoding returned no blob'));
            else resolve(blob);
          }, 'image/png');
        } catch (error) {
          reject(error);
        }
      });
    }

    function screenshotFileName() {
      const now = new Date();
      const pad = (value) => String(value).padStart(2, '0');
      return `screenshot-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`
        + `-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.png`;
    }

    function pasteFileIntoComposer(target, file) {
      const { card, anchor, sessionId } = target ?? {};
      if (!card || !anchor || !card.isConnected || !anchor.isConnected) return false;
      if (anchor.getAttribute('data-screenshot-session') !== sessionId) return false;
      if (card.closest('[inert], [hidden]') !== null) return false;
      try {
        card.focus({ preventScroll: true });
        if (document.activeElement !== card) {
          card.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
        }
        const transfer = new DataTransfer();
        transfer.items.add(file);
        let event;
        try {
          event = new ClipboardEvent('paste', {
            bubbles: true, cancelable: true, clipboardData: transfer,
          });
        } catch {
          event = new Event('paste', { bubbles: true, cancelable: true });
        }
        if (!event.clipboardData || event.clipboardData.files.length === 0) {
          Object.defineProperty(event, 'clipboardData', { value: transfer });
        }
        card.dispatchEvent(event);
        return event.defaultPrevented === true;
      } catch {
        return false;
      }
    }

    function waitForAttachment(flow, sessionId, beforeCount, timeoutMs = 3000) {
      return new Promise((resolve) => {
        const started = Date.now();
        const tick = () => {
          const info = flow.getInput(sessionId);
          if (info !== null && info.attachmentCount > beforeCount) {
            resolve(true);
            return;
          }
          if (Date.now() - started >= timeoutMs) {
            resolve(false);
            return;
          }
          setTimeout(tick, 40);
        };
        tick();
      });
    }

    async function commitCanvas({ flow, token, canvas, limits, t }) {
      if (!flow.isCurrent(token)) return;
      const width = canvas.width;
      const height = canvas.height;
      if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
        flow.fail(token, 'notice.exportFailed');
        return;
      }
      if (classifyLimit(width, height, null, limits) === 'tooManyPixels') {
        flow.fail(token, 'notice.tooManyPixels', { pixels: formatPixels(limits.maxPixels) });
        return;
      }
      const target = flow.getTarget();
      if (!target) {
        flow.fail(token, 'notice.targetLost');
        return;
      }
      const input = flow.getInput(target.sessionId);
      if (input !== null && (input.phase === 'adjudicating' || input.phase === 'submitting' || input.phase === 'sending')) {
        flow.fail(token, 'notice.attachFailed');
        return;
      }
      const beforeCount = input?.attachmentCount ?? 0;
      if (beforeCount + 1 > limits.maxImages) {
        flow.fail(token, 'notice.tooManyImages', { count: limits.maxImages });
        return;
      }
      flow.setPhase(token, 'committing', {});
      try {
        const blob = await canvasToPngBlob(canvas);
        if (!flow.isCurrent(token)) return;
        if (classifyLimit(width, height, blob.size, limits) === 'tooLarge') {
          flow.fail(token, 'notice.tooLarge', { mb: formatMiB(limits.maxBytes) });
          return;
        }
        if (target.anchor.getAttribute('data-screenshot-session') !== target.sessionId) {
          flow.fail(token, 'notice.targetChanged');
          return;
        }
        const file = new File([blob], screenshotFileName(), { type: 'image/png' });
        const dispatched = pasteFileIntoComposer(target, file);
        if (!flow.isCurrent(token)) return;
        const added = dispatched && await waitForAttachment(flow, target.sessionId, beforeCount);
        if (!flow.isCurrent(token)) return;
        if (added) flow.finish(token);
        else flow.fail(token, 'notice.attachFailed');
      } catch {
        if (flow.isCurrent(token)) flow.fail(token, 'notice.exportFailed');
      }
    }

    function IconCapture() {
      return h('svg', {
        className: 'sa-icon', viewBox: '0 0 16 16', width: 14, height: 14,
        'aria-hidden': 'true', focusable: 'false',
      },
      h('path', {
        d: 'M2.2 5.3V3.7c0-.8.7-1.5 1.5-1.5h1.6M10.7 2.2h1.6c.8 0 1.5.7 1.5 1.5v1.6M2.2 10.7v1.6c0 .8.7 1.5 1.5 1.5h1.6M13.8 10.7v1.6c0 .8-.7 1.5-1.5 1.5h-1.6',
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round',
      }),
      h('path', {
        d: 'M4.2 5.7h2l.75-1.05h2.1l.75 1.05h2v5.7h-7.6z',
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinejoin: 'round',
      }),
      h('circle', { cx: 8, cy: 8.55, r: 1.55, fill: 'none', stroke: 'currentColor', strokeWidth: 1.4 }));
    }

    function IconChevron() {
      return h('svg', {
        className: 'sa-icon', viewBox: '0 0 12 12', width: 12, height: 12,
        'aria-hidden': 'true', focusable: 'false',
      }, h('path', {
        d: 'M3 4.5 6 7.5 9 4.5',
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.4,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      }));
    }

    function IconRect() {
      return h('svg', { className: 'sa-icon', viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': 'true', focusable: 'false' },
        h('rect', { x: 2.5, y: 3.5, width: 11, height: 9, rx: 1, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 }));
    }

    function IconEllipse() {
      return h('svg', { className: 'sa-icon', viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': 'true', focusable: 'false' },
        h('ellipse', { cx: 8, cy: 8, rx: 5.5, ry: 4.4, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 }));
    }

    function IconPen() {
      return h('svg', { className: 'sa-icon', viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': 'true', focusable: 'false' },
        h('path', {
          d: 'M2.8 13.2 4 9.8l6.1-6.1 2.2 2.2-6.1 6.1zM9.3 4.5l2.2 2.2M4 9.8l2.2 2.2',
          fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
        }));
    }

    function IconUndo({ mirrored = false } = {}) {
      return h('svg', {
        className: 'sa-icon', viewBox: '0 0 16 16', width: 14, height: 14,
        'aria-hidden': 'true', focusable: 'false',
        style: mirrored ? { transform: 'scaleX(-1)' } : undefined,
      }, h('path', {
        d: 'M5.8 3.8 2.8 6.8l3 3M3.2 6.8h5a3.6 3.6 0 0 1 0 7.2H6.3',
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
      }));
    }

    function ScreenshotButton({ flow, capture, t, sessionId, useInput, useProjection }) {
      const snap = useFlowState(flow);
      const wrapRef = useRef(null);
      const inputPhase = useInput((state) => state.phase);
      const attachmentCount = useInput((state) => state.attachmentIds.length);
      const imageLimits = useProjection('imageLimits');
      const limits = useMemo(() => normalizeLimits(imageLimits), [imageLimits]);
      const busy = snap.status !== 'idle';
      const supported = isWindowsPlatform();
      const disabled = busy || !supported;

      useEffect(() => {
        flow.setInput(sessionId, { phase: inputPhase, attachmentCount });
      }, [flow, sessionId, inputPhase, attachmentCount]);

      useEffect(() => () => { flow.forgetInput(sessionId); }, [flow, sessionId]);

      const notifyUnavailable = () => {
        if (!supported) flow.notify('notice.unsupported');
        else flow.notify('notice.busy');
      };
      const start = (mode) => {
        if (!supported) {
          flow.notify('notice.unsupported');
          return;
        }
        if (busy) {
          flow.notify('notice.busy');
          return;
        }
        void capture(mode, wrapRef.current, limits);
      };

      return h(React.Fragment, null,
        h('style', null, CSS),
        h('div', {
          ref: wrapRef,
          className: 'sa-anchor',
          'data-dsh-screenshot-ask': 'split',
          'data-screenshot-session': sessionId,
          'data-busy': busy ? 'true' : 'false',
        },
        h('div', { className: 'sa-split-wrap' },
          h('div', { className: 'sa-split', role: 'group', 'aria-label': t('button.group') },
            h('button', {
              type: 'button',
              className: 'sa-btn sa-btn-main',
              'data-dsh-screenshot-ask': 'main',
              'aria-label': t('button.window'),
              title: t('button.window'),
              'aria-busy': busy ? 'true' : 'false',
              disabled,
              onClick: () => start('window'),
            },
            busy && snap.mode === 'window'
              ? h('span', { className: 'sa-spinner', 'aria-hidden': 'true' })
              : h(IconCapture),
            h('span', { className: 'sa-label' }, t('button.windowShort'))),
            h('button', {
              type: 'button',
              className: 'sa-btn sa-btn-arrow',
              'data-dsh-screenshot-ask': 'desktop',
              'aria-label': t('button.desktop'),
              title: t('button.desktop'),
              'aria-busy': busy ? 'true' : 'false',
              disabled,
              onClick: () => start('desktop'),
            }, busy && snap.mode === 'desktop'
              ? h('span', { className: 'sa-spinner', 'aria-hidden': 'true' })
              : h(IconChevron))),
          busy
            ? h('span', {
              className: 'sa-busy-catcher',
              role: 'status',
              'aria-label': t('notice.busy'),
              title: t('notice.busy'),
              onClick: (event) => {
                event.preventDefault();
                event.stopPropagation();
                notifyUnavailable();
              },
              onPointerDown: (event) => { event.stopPropagation(); },
            })
            : null),
        !supported ? h('span', { className: 'sa-platform-tag', role: 'status' }, t('button.windowsOnly')) : null));
    }

    function Notice({ flow, notice, t }) {
      const alert = notice !== null
        && !['notice.busy', 'notice.timeout', 'notice.resized'].includes(notice.key);
      useEffect(() => {
        if (!notice) return undefined;
        const seq = notice.seq;
        const timer = setTimeout(() => flow.clearNotice(seq), alert ? 6500 : 4200);
        return () => clearTimeout(timer);
      }, [flow, notice, alert]);
      if (!notice) return null;
      return h('div', {
        className: 'sa-notice',
        role: alert ? 'alert' : 'status',
        'aria-live': alert ? 'assertive' : 'polite',
      },
        t(notice.key, notice.params ?? undefined));
    }

    function LoadingOverlay({ status, mode, t }) {
      // Never paint a loading layer while the window helper is taking its
      // screenshot: that layer would become part of the frozen picture.
      if (status !== 'committing') return null;
      const text = t('stage.committing');
      return h('div', { className: 'sa-layer sa-loading-layer', role: 'status', 'aria-live': 'polite' },
        h('div', { className: 'sa-loading-card' },
          h('span', { className: 'sa-spinner', 'aria-hidden': 'true' }),
          h('span', null, text)));
    }

    function SelectionOverlay({ flow, snap, t }) {
      const W = snap.shotWidth;
      const H = snap.shotHeight;
      const token = snap.token;
      const viewW = snap.viewWidth || Math.max(1, window.innerWidth);
      const viewH = snap.viewHeight || Math.max(1, window.innerHeight);
      const rootRef = useRef(null);
      const gestureRef = useRef(null);
      const selectionRef = useRef(null);
      const confirmRef = useRef(() => {});
      const [selection, setSelection] = useState(null);

      const changeSelection = (next) => {
        selectionRef.current = next;
        setSelection(next);
      };
      const toPixel = (clientX, clientY) => {
        const rect = rootRef.current.getBoundingClientRect();
        return {
          x: clamp((clientX - rect.left) * W / Math.max(1, rect.width), 0, W),
          y: clamp((clientY - rect.top) * H / Math.max(1, rect.height), 0, H),
        };
      };

      useEffect(() => {
        changeSelection(null);
        gestureRef.current = null;
        rootRef.current?.focus({ preventScroll: true });
      }, [token]);

      useEffect(() => {
        let lastActivity = Date.now();
        const touch = () => { lastActivity = Date.now(); };
        const events = ['pointermove', 'pointerdown', 'pointerup', 'keydown', 'wheel', 'touchstart'];
        for (const name of events) window.addEventListener(name, touch, { capture: true, passive: true });
        const idleTimer = setInterval(() => {
          if (Date.now() - lastActivity >= IDLE_LIMIT_MS) flow.cancel('notice.timeout');
        }, 500);
        const onResize = () => flow.cancel('notice.resized');
        const onContextMenu = (event) => {
          event.preventDefault();
          event.stopPropagation();
          flow.cancel();
        };
        const onKeyDown = (event) => {
          if (event.isComposing) return;
          if (event.key === 'Tab') {
            trapOverlayTab(event, rootRef.current);
            return;
          }
          const editable = event.target instanceof Element
            && event.target.closest('button,input,textarea,select,[contenteditable="true"]') !== null;
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            flow.cancel();
            return;
          }
          if (event.key === 'Enter' && !editable) {
            event.preventDefault();
            event.stopPropagation();
            confirmRef.current();
            return;
          }
          if (!editable) event.stopPropagation();
        };
        window.addEventListener('keydown', onKeyDown, true);
        window.addEventListener('contextmenu', onContextMenu, true);
        window.addEventListener('resize', onResize);
        return () => {
          clearInterval(idleTimer);
          for (const name of events) window.removeEventListener(name, touch, true);
          window.removeEventListener('keydown', onKeyDown, true);
          window.removeEventListener('contextmenu', onContextMenu, true);
          window.removeEventListener('resize', onResize);
        };
      }, [flow, token]);

      const equalsTiny = (rect) => !rect || rect.width < MIN_SELECTION || rect.height < MIN_SELECTION;

      const onPointerDown = (event) => {
        if (event.button !== 0) return;
        if (event.target instanceof Element && event.target.closest('[data-sa-ui]') !== null) return;
        event.preventDefault();
        event.stopPropagation();
        const point = toPixel(event.clientX, event.clientY);
        gestureRef.current = { kind: 'draw', start: point, pointerId: event.pointerId };
        try { rootRef.current.setPointerCapture(event.pointerId); } catch {}
        changeSelection(null);
      };

      const onPointerMove = (event) => {
        const gesture = gestureRef.current;
        if (!gesture) return;
        event.preventDefault();
        const point = toPixel(event.clientX, event.clientY);
        if (gesture.kind === 'draw') {
          const x1 = Math.min(gesture.start.x, point.x);
          const y1 = Math.min(gesture.start.y, point.y);
          const x2 = Math.max(gesture.start.x, point.x);
          const y2 = Math.max(gesture.start.y, point.y);
          changeSelection({
            x: Math.round(x1), y: Math.round(y1),
            width: Math.round(x2 - x1), height: Math.round(y2 - y1),
          });
        } else if (gesture.kind === 'move') {
          const width = gesture.startSelection.width;
          const height = gesture.startSelection.height;
          changeSelection({
            x: Math.round(clamp(gesture.startSelection.x + point.x - gesture.start.x, 0, W - width)),
            y: Math.round(clamp(gesture.startSelection.y + point.y - gesture.start.y, 0, H - height)),
            width, height,
          });
        } else if (gesture.kind === 'resize') {
          const start = gesture.startSelection;
          let left = start.x;
          let top = start.y;
          let right = start.x + start.width;
          let bottom = start.y + start.height;
          const handle = gesture.handle;
          if (handle.includes('w')) left = clamp(Math.round(point.x), 0, right - MIN_SELECTION);
          if (handle.includes('e')) right = clamp(Math.round(point.x), left + MIN_SELECTION, W);
          if (handle.includes('n')) top = clamp(Math.round(point.y), 0, bottom - MIN_SELECTION);
          if (handle.includes('s')) bottom = clamp(Math.round(point.y), top + MIN_SELECTION, H);
          changeSelection({ x: left, y: top, width: right - left, height: bottom - top });
        }
      };

      const endGesture = (event) => {
        const gesture = gestureRef.current;
        if (!gesture) return;
        gestureRef.current = null;
        try { rootRef.current?.releasePointerCapture(event.pointerId); } catch {}
        if (gesture.kind === 'draw' && equalsTiny(selectionRef.current)) changeSelection(null);
      };

      const onSelectionPointerDown = (event) => {
        if (event.button !== 0 || !selectionRef.current) return;
        event.preventDefault();
        event.stopPropagation();
        gestureRef.current = {
          kind: 'move', start: toPixel(event.clientX, event.clientY),
          startSelection: { ...selectionRef.current }, pointerId: event.pointerId,
        };
        try { rootRef.current.setPointerCapture(event.pointerId); } catch {}
      };

      const onHandlePointerDown = (handle) => (event) => {
        if (event.button !== 0 || !selectionRef.current) return;
        event.preventDefault();
        event.stopPropagation();
        gestureRef.current = {
          kind: 'resize', handle, startSelection: { ...selectionRef.current }, pointerId: event.pointerId,
        };
        try { rootRef.current.setPointerCapture(event.pointerId); } catch {}
      };

      const confirmSelection = () => {
        const rect = selectionRef.current;
        if (!flow.isCurrent(token) || equalsTiny(rect)) return;
        const limits = snap.limits;
        if (classifyLimit(rect.width, rect.height, null, limits) === 'tooManyPixels') {
          flow.fail(token, 'notice.tooManyPixels', { pixels: formatPixels(limits.maxPixels) });
          return;
        }
        let canvas;
        try {
          canvas = makeBaseCanvas(snap.sourceImage, rect.x, rect.y, rect.width, rect.height);
        } catch {
          flow.fail(token, 'notice.exportFailed');
          return;
        }
        flow.setPhase(token, 'annotating', {
          baseCanvas: canvas, sourceImage: null,
          shotWidth: rect.width, shotHeight: rect.height,
        });
      };
      confirmRef.current = confirmSelection;

      const valid = selection !== null && selection.width >= 1 && selection.height >= 1;
      const leftPct = valid ? selection.x / W * 100 : 0;
      const topPct = valid ? selection.y / H * 100 : 0;
      const widthPct = valid ? selection.width / W * 100 : 0;
      const heightPct = valid ? selection.height / H * 100 : 0;
      const showBox = valid && selection.width >= MIN_SELECTION && selection.height >= MIN_SELECTION;

      const handles = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
      const handlePoints = {
        nw: [0, 0], n: [50, 0], ne: [100, 0], e: [100, 50],
        se: [100, 100], s: [50, 100], sw: [0, 100], w: [0, 50],
      };
      const handleCursor = {
        nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize',
        n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize',
      };
      const dimRects = showBox ? [
        { left: 0, top: 0, width: '100%', height: `${topPct}%` },
        { left: 0, top: `${topPct}%`, width: `${leftPct}%`, height: `${heightPct}%` },
        { left: `${leftPct + widthPct}%`, top: `${topPct}%`, width: `${Math.max(0, 100 - leftPct - widthPct)}%`, height: `${heightPct}%` },
        { left: 0, top: `${topPct + heightPct}%`, width: '100%', height: `${Math.max(0, 100 - topPct - heightPct)}%` },
      ] : [{ left: 0, top: 0, width: '100%', height: '100%' }];

      const selLeftPx = valid ? selection.x / W * viewW : 0;
      const selTopPx = valid ? selection.y / H * viewH : 0;
      const selBottomPx = valid ? (selection.y + selection.height) / H * viewH : 0;
      const toolbarLeft = clamp(selLeftPx, 8, Math.max(8, viewW - 410));
      const toolbarTop = selTopPx > 58
        ? selTopPx - 44
        : clamp(selBottomPx + 10, 8, Math.max(8, viewH - 48));

      return h('div', {
        ref: rootRef,
        className: 'sa-layer sa-select-layer',
        'data-sa-overlay': 'select',
        role: 'region',
        'aria-label': t('button.window'),
        tabIndex: -1,
        onPointerDown,
        onPointerMove,
        onPointerUp: endGesture,
        onPointerCancel: () => { gestureRef.current = null; flow.cancel(); },
        onContextMenu: (event) => { event.preventDefault(); event.stopPropagation(); flow.cancel(); },
      },
      h('img', {
        className: 'sa-stage-image', src: snap.sourceImage.src,
        alt: '', draggable: false, 'aria-hidden': 'true',
      }),
      dimRects.map((rect, index) => h('div', { key: index, className: 'sa-dim', style: rect })),
      showBox ? h('div', {
        className: 'sa-selection',
        'data-sa-selection': 'true',
        title: t('select.moveTitle'),
        style: { left: `${leftPct}%`, top: `${topPct}%`, width: `${widthPct}%`, height: `${heightPct}%` },
        onPointerDown: onSelectionPointerDown,
      }, handles.map((handle) => h('span', {
        key: handle,
        className: `sa-handle sa-handle-${handle}`,
        'data-sa-handle': handle,
        'aria-hidden': 'true',
        style: {
          left: `${handlePoints[handle][0]}%`,
          top: `${handlePoints[handle][1]}%`,
          cursor: handleCursor[handle],
        },
        onPointerDown: onHandlePointerDown(handle),
      }))) : null,
      showBox ? h('div', {
        className: 'sa-toolbar',
        'data-sa-ui': 'select-toolbar',
        onPointerDown: (event) => event.stopPropagation(),
        style: { left: toolbarLeft, top: toolbarTop },
      },
      h('span', { className: 'sa-size', 'aria-label': `${selection.width} × ${selection.height} ${t('select.unit')}` },
        `${selection.width} × ${selection.height}`),
      h('span', { className: 'sa-unit' }, t('select.unit')),
      h('span', { style: { flex: '1 1 auto' } }),
      h('button', {
        type: 'button', className: 'sa-action sa-action-primary',
        'data-sa-action': 'confirm-selection', title: t('select.confirmTitle'),
        onClick: confirmSelection,
      }, t('select.confirm')),
      h('button', {
        type: 'button', className: 'sa-action',
        'data-sa-action': 'cancel-selection', title: t('action.cancelTitle'),
        onClick: () => flow.cancel(),
      }, t('action.cancel'))) : null,
      !showBox ? h('div', { className: 'sa-hint', 'data-sa-ui': 'select-hint' }, t('select.hint')) : null);
    }

    function AnnotationEditor({ flow, snap, t }) {
      const token = snap.token;
      const base = snap.baseCanvas;
      const W = snap.shotWidth;
      const H = snap.shotHeight;
      const [viewport, setViewport] = useState(() => ({
        w: Math.max(1, window.innerWidth), h: Math.max(1, window.innerHeight),
      }));
      const vw = viewport.w;
      const vh = viewport.h;
      const availableW = Math.max(120, vw - 48);
      const availableH = Math.max(120, vh - 174);
      const displayScale = Math.min(2, availableW / W, availableH / H);
      const displayW = Math.max(1, Math.floor(W * displayScale));
      const displayH = Math.max(1, Math.floor(H * displayScale));
      const rootRef = useRef(null);
      const stageRef = useRef(null);
      const baseRef = useRef(null);
      const overlayRef = useRef(null);
      const gestureRef = useRef(null);
      const draftRef = useRef(null);
      const historyRef = useRef(null);
      const doneRef = useRef(() => {});
      const undoRef = useRef(() => {});
      const redoRef = useRef(() => {});
      const [tool, setTool] = useState('rect');
      const [colorId, setColorId] = useState('red');
      const [widthId, setWidthId] = useState('medium');
      const [history, setHistory] = useState(() => createHistory());
      const [draft, setDraft] = useState(null);

      historyRef.current = history;
      const selectedColor = COLOR_OPTIONS.find((item) => item.id === colorId) ?? COLOR_OPTIONS[0];
      const selectedWidth = WIDTH_OPTIONS.find((item) => item.id === widthId) ?? WIDTH_OPTIONS[1];

      const changeDraft = (next) => {
        draftRef.current = next;
        setDraft(next);
      };
      const applyHistory = (next) => {
        historyRef.current = next;
        setHistory(next);
      };
      const toPhysicalPoint = (clientX, clientY) => {
        const rect = stageRef.current.getBoundingClientRect();
        return {
          x: clamp((clientX - rect.left) * W / Math.max(1, rect.width), 0, W),
          y: clamp((clientY - rect.top) * H / Math.max(1, rect.height), 0, H),
        };
      };

      useEffect(() => {
        stageRef.current?.focus({ preventScroll: true });
      }, [token]);

      useEffect(() => {
        const onResize = () => setViewport({
          w: Math.max(1, window.innerWidth), h: Math.max(1, window.innerHeight),
        });
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
      }, []);

      useLayoutEffect(() => {
        const canvas = baseRef.current;
        if (!canvas || !base) return;
        const context = canvas.getContext('2d');
        if (context === null) return;
        context.clearRect(0, 0, W, H);
        context.imageSmoothingEnabled = false;
        context.drawImage(base, 0, 0);
      }, [base, W, H]);

      useLayoutEffect(() => {
        const canvas = overlayRef.current;
        if (!canvas) return;
        const context = canvas.getContext('2d');
        if (context === null) return;
        context.clearRect(0, 0, W, H);
        drawAnnotations(context, history.present);
        if (draft !== null) drawAnnotation(context, draft);
      }, [history.present, draft, W, H]);

      const finish = () => {
        if (!flow.isCurrent(token) || !base || gestureRef.current !== null) return;
        let output;
        try {
          output = renderCompositeCanvas(base, historyRef.current.present);
        } catch {
          flow.fail(token, 'notice.exportFailed');
          return;
        }
        void commitCanvas({ flow, token, canvas: output, limits: snap.limits, t });
      };
      const undo = () => {
        const next = historyUndo(historyRef.current);
        if (next !== historyRef.current) applyHistory(next);
      };
      const redo = () => {
        const next = historyRedo(historyRef.current);
        if (next !== historyRef.current) applyHistory(next);
      };
      const clear = () => {
        const next = historyClear(historyRef.current);
        if (next !== historyRef.current) applyHistory(next);
      };
      doneRef.current = finish;
      undoRef.current = undo;
      redoRef.current = redo;

      useEffect(() => {
        let lastActivity = Date.now();
        const touch = () => { lastActivity = Date.now(); };
        const events = ['pointermove', 'pointerdown', 'pointerup', 'keydown', 'wheel', 'touchstart'];
        for (const name of events) window.addEventListener(name, touch, { capture: true, passive: true });
        const idleTimer = setInterval(() => {
          if (Date.now() - lastActivity >= IDLE_LIMIT_MS) flow.cancel('notice.timeout');
        }, 500);
        const onContextMenu = (event) => {
          event.preventDefault();
          event.stopPropagation();
          flow.cancel();
        };
        const onKeyDown = (event) => {
          if (event.isComposing) return;
          if (event.key === 'Tab') {
            trapOverlayTab(event, rootRef.current);
            return;
          }
          const interactive = event.target instanceof Element
            && event.target.closest('button,input,textarea,select,[contenteditable="true"]') !== null;
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            flow.cancel();
            return;
          }
          if (event.key === 'Enter') {
            if (interactive) return;
            event.preventDefault();
            event.stopPropagation();
            doneRef.current();
            return;
          }
          const modifier = event.ctrlKey || event.metaKey;
          if (modifier && event.key.toLowerCase() === 'z') {
            event.preventDefault();
            event.stopPropagation();
            if (event.shiftKey) redoRef.current();
            else undoRef.current();
            return;
          }
          if (modifier && event.key.toLowerCase() === 'y') {
            event.preventDefault();
            event.stopPropagation();
            redoRef.current();
            return;
          }
          if (!interactive) event.stopPropagation();
        };
        window.addEventListener('keydown', onKeyDown, true);
        window.addEventListener('contextmenu', onContextMenu, true);
        return () => {
          clearInterval(idleTimer);
          for (const name of events) window.removeEventListener(name, touch, true);
          window.removeEventListener('keydown', onKeyDown, true);
          window.removeEventListener('contextmenu', onContextMenu, true);
        };
      }, [flow, token]);

      const onStagePointerDown = (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        stageRef.current.focus({ preventScroll: true });
        try { stageRef.current.setPointerCapture(event.pointerId); } catch {}
        const point = toPhysicalPoint(event.clientX, event.clientY);
        if (tool === 'pen') {
          const stroke = {
            type: 'pen', points: [[point.x, point.y]],
            color: selectedColor.value, lineWidth: selectedWidth.value,
          };
          gestureRef.current = { kind: 'pen', pointerId: event.pointerId, stroke };
          changeDraft(stroke);
        } else {
          gestureRef.current = {
            kind: 'shape', pointerId: event.pointerId, start: point,
            tool, color: selectedColor.value, lineWidth: selectedWidth.value,
          };
          changeDraft({
            type: tool, x: point.x, y: point.y, w: 0, h: 0,
            color: selectedColor.value, lineWidth: selectedWidth.value,
          });
        }
      };

      const onStagePointerMove = (event) => {
        const gesture = gestureRef.current;
        if (gesture === null || gesture.pointerId !== event.pointerId) return;
        event.preventDefault();
        if (gesture.kind === 'pen') {
          const current = draftRef.current;
          if (current === null || current.type !== 'pen') return;
          const points = current.points.slice();
          const nativeEvent = event.nativeEvent;
          let samples = nativeEvent && typeof nativeEvent.getCoalescedEvents === 'function'
            ? Array.from(nativeEvent.getCoalescedEvents())
            : [];
          if (samples.length === 0) samples = [event];
          else {
            const last = samples[samples.length - 1];
            if (last.clientX !== event.clientX || last.clientY !== event.clientY) samples.push(event);
          }
          for (const sample of samples) {
            const point = toPhysicalPoint(sample.clientX, sample.clientY);
            const previous = points[points.length - 1];
            if (previous === undefined || pointDistance(previous, [point.x, point.y]) >= 1.25) {
              points.push([point.x, point.y]);
            }
          }
          changeDraft({ ...current, points });
        } else {
          const point = toPhysicalPoint(event.clientX, event.clientY);
          changeDraft({
            type: gesture.tool,
            x: Math.min(gesture.start.x, point.x), y: Math.min(gesture.start.y, point.y),
            w: Math.abs(point.x - gesture.start.x), h: Math.abs(point.y - gesture.start.y),
            color: gesture.color, lineWidth: gesture.lineWidth,
          });
        }
      };

      const onStagePointerUp = (event) => {
        const gesture = gestureRef.current;
        if (gesture === null) return;
        gestureRef.current = null;
        try { stageRef.current?.releasePointerCapture(event.pointerId); } catch {}
        const finalDraft = draftRef.current;
        changeDraft(null);
        let stroke = null;
        if (gesture.kind === 'pen') {
          let points = finalDraft?.points ?? [];
          const upPoint = toPhysicalPoint(event.clientX, event.clientY);
          const lastPoint = points[points.length - 1];
          if (lastPoint !== undefined && pointDistance(lastPoint, [upPoint.x, upPoint.y]) >= 1.25) {
            points = points.concat([[upPoint.x, upPoint.y]]);
          }
          stroke = finishPenStroke(points, gesture.stroke.color, gesture.stroke.lineWidth);
        } else {
          const point = toPhysicalPoint(event.clientX, event.clientY);
          stroke = finishShapeStroke(gesture.tool, gesture.start, point, gesture.color, gesture.lineWidth);
        }
        if (stroke !== null) applyHistory(historyAdd(historyRef.current, stroke));
        event.preventDefault();
      };

      const onStagePointerCancel = () => {
        gestureRef.current = null;
        changeDraft(null);
      };

      const shapeButton = (id, icon) => h('button', {
        key: id, type: 'button', className: 'sa-tool-btn',
        'data-sa-tool': id, 'aria-pressed': tool === id ? 'true' : 'false',
        'aria-label': t(`tool.${id}`), title: t(`tool.${id}`),
        onClick: () => setTool(id),
      }, icon, h('span', null, t(`tool.${id}`)));

      return h('div', {
        ref: rootRef,
        className: 'sa-layer sa-annotate-layer',
        'data-sa-overlay': 'annotate',
        role: 'region',
        'aria-label': t('annotate.title'),
        tabIndex: -1,
        onContextMenu: (event) => { event.preventDefault(); event.stopPropagation(); flow.cancel(); },
      },
      h('div', { className: 'sa-anno-meta', 'data-sa-ui': 'annotate-meta' },
        h('strong', null, t('annotate.title')),
        h('span', null, t('annotate.meta', { width: W, height: H })),
        h('span', { className: 'sa-anno-tip' }, `· ${t('annotate.tip')}`)),
      h('div', {
        ref: stageRef,
        className: 'sa-anno-stage',
        'data-sa-stage': 'true',
        role: 'group',
        'aria-label': `${t('annotate.title')} ${W} × ${H}`,
        tabIndex: 0,
        style: { width: displayW, height: displayH },
        onPointerDown: onStagePointerDown,
        onPointerMove: onStagePointerMove,
        onPointerUp: onStagePointerUp,
        onPointerCancel: onStagePointerCancel,
      },
      h('canvas', {
        ref: baseRef, className: 'sa-anno-canvas', width: W, height: H,
        'aria-hidden': 'true', 'data-sa-canvas': 'base',
      }),
      h('canvas', {
        ref: overlayRef, className: 'sa-anno-canvas', width: W, height: H,
        'aria-hidden': 'true', 'data-sa-canvas': 'annotations',
      })),
      h('div', {
        className: 'sa-anno-toolbar', 'data-sa-ui': 'annotate-toolbar',
        role: 'toolbar', 'aria-label': t('annotate.title'),
        onPointerDown: (event) => event.stopPropagation(),
        onMouseDown: (event) => event.preventDefault(),
      },
      h('div', { className: 'sa-toolgroup', role: 'group', 'aria-label': t('tool.group') },
        shapeButton('rect', h(IconRect)),
        shapeButton('ellipse', h(IconEllipse)),
        shapeButton('pen', h(IconPen))),
      h('span', { className: 'sa-sep', 'aria-hidden': 'true' }),
      h('div', { className: 'sa-toolgroup', role: 'group', 'aria-label': t('color.group') },
        COLOR_OPTIONS.map((item) => h('button', {
          key: item.id, type: 'button', className: 'sa-color',
          'data-sa-color': item.id, 'aria-label': t(item.key), title: t(item.key),
          'aria-pressed': colorId === item.id ? 'true' : 'false',
          onClick: () => setColorId(item.id),
        }, h('i', { style: { background: item.value }, 'aria-hidden': 'true' })))),
      h('span', { className: 'sa-sep', 'aria-hidden': 'true' }),
      h('div', { className: 'sa-toolgroup', role: 'group', 'aria-label': t('width.group') },
        WIDTH_OPTIONS.map((item) => h('button', {
          key: item.id, type: 'button', className: 'sa-tool-btn sa-width-btn',
          'data-sa-width': item.id, 'aria-label': t(item.key), title: t(item.key),
          'aria-pressed': widthId === item.id ? 'true' : 'false',
          onClick: () => setWidthId(item.id),
        }, t(item.key)))),
      h('span', { className: 'sa-sep', 'aria-hidden': 'true' }),
      h('div', { className: 'sa-toolgroup', role: 'group' },
        h('button', {
          type: 'button', className: 'sa-tool-btn', 'data-sa-action': 'undo',
          'aria-label': t('action.undo'), title: t('action.undoTitle'),
          disabled: history.past.length === 0, onClick: undo,
        }, h(IconUndo, {}), h('span', null, t('action.undo'))),
        h('button', {
          type: 'button', className: 'sa-tool-btn', 'data-sa-action': 'redo',
          'aria-label': t('action.redo'), title: t('action.redoTitle'),
          disabled: history.future.length === 0, onClick: redo,
        }, h(IconUndo, { mirrored: true }), h('span', null, t('action.redo'))),
        h('button', {
          type: 'button', className: 'sa-tool-btn', 'data-sa-action': 'clear',
          'aria-label': t('action.clear'), title: t('action.clearTitle'),
          disabled: history.present.length === 0, onClick: clear,
        }, h('span', null, t('action.clear')))),
      h('span', { className: 'sa-sep', 'aria-hidden': 'true' }),
      h('button', {
        type: 'button', className: 'sa-action',
        'data-sa-action': 'cancel-annotation', 'aria-label': t('action.cancel'),
        title: t('action.cancelTitle'), onClick: () => flow.cancel(),
      }, t('action.cancel')),
      h('button', {
        type: 'button', className: 'sa-action sa-action-primary',
        'data-sa-action': 'finish-annotation', 'aria-label': t('action.done'),
        title: t('action.doneTitle'), onClick: finish,
      }, t('action.done'))));
    }

    function ScreenshotLayer({ flow, t }) {
      const snap = useFlowState(flow);
      useEffect(() => {
        if (snap.status !== 'preparing' && snap.status !== 'committing') return undefined;
        const onKeyDown = (event) => {
          if (event.isComposing || event.key !== 'Escape') return;
          event.preventDefault();
          event.stopPropagation();
          flow.cancel();
        };
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
      }, [flow, snap.status]);
      return h(React.Fragment, null,
        h('style', null, CSS),
        snap.status === 'selecting' && snap.sourceImage
          ? h(SelectionOverlay, { flow, snap, t })
          : null,
        snap.status === 'annotating' && snap.baseCanvas
          ? h(AnnotationEditor, { flow, snap, t })
          : null,
        h(LoadingOverlay, { status: snap.status, mode: snap.mode, t }),
        h(Notice, { flow, notice: snap.notice, t }));
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN }), 'screenshot-ask-split: dictionaries');
      const locale = ctx.locale.bind(NS);
      const flow = createFlowStore();
      let disposed = false;

      const capture = async (mode, sessionId, anchor, limits) => {
        if (disposed) return;
        const started = flow.begin(mode, sessionId, anchor, limits);
        if (started === null) return;
        const { token, signal } = started;
        const labels = {
          hint: locale('select.hint'),
          confirm: locale('select.confirm'),
          cancel: locale('action.cancel'),
          unit: locale('select.unit'),
        };
        const result = await routeRequest({
          action: mode, windowTitle: String(document.title || ''), labels,
        }, signal);
        if (!flow.isCurrent(token)) return;
        if (!result.ok) {
          const notice = failureNotice(result);
          flow.fail(token, notice.key, notice.params);
          return;
        }
        if (mode === 'desktop' && result.cancelled) {
          if (result.reason === 'timeout') flow.finishWithNotice(token, 'notice.timeout');
          else flow.finish(token);
          return;
        }
        if (result.value?.kind !== 'window' && result.value?.kind !== 'desktop') {
          flow.fail(token, 'notice.captureFailed');
          return;
        }
        const width = Number(result.value.width);
        const height = Number(result.value.height);
        if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) {
          flow.fail(token, 'notice.captureFailed');
          return;
        }
        let image;
        try {
          image = await decodeImage(result.value.dataUrl);
        } catch {
          if (flow.isCurrent(token)) flow.fail(token, 'notice.imageDecode');
          return;
        }
        if (!flow.isCurrent(token)) return;
        if (classifyLimit(width, height, null, limits) === 'tooManyPixels') {
          flow.fail(token, 'notice.tooManyPixels', { pixels: formatPixels(limits.maxPixels) });
          return;
        }
        if (mode === 'window') {
          flow.setPhase(token, 'selecting', {
            sourceImage: image, shotWidth: width, shotHeight: height,
            viewWidth: Math.max(1, window.innerWidth), viewHeight: Math.max(1, window.innerHeight),
          });
          return;
        }
        let canvas;
        try {
          canvas = makeBaseCanvas(image, 0, 0, width, height);
        } catch {
          flow.fail(token, 'notice.exportFailed');
          return;
        }
        flow.setPhase(token, 'annotating', {
          baseCanvas: canvas, sourceImage: null,
          shotWidth: width, shotHeight: height,
        });
      };

      ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
        name: 'conversation.input.left',
        id: 'screenshot-ask-split',
        order: -100,
        locale: NS,
        inject: (sessionId) => ({
          flow,
          capture: (mode, anchor, limits) => capture(mode, sessionId, anchor, limits),
        }),
      }, ScreenshotButton));

      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay',
        id: 'screenshot-ask-split',
        order: -100,
        locale: NS,
        inject: () => ({ flow }),
      }, ScreenshotLayer));

      ctx.effect(() => () => {
        disposed = true;
        flow.cancel();
        flow.clearAll();
      }, 'screenshot-ask-split: client cleanup');
    }

    return {
      inject: ['slots', 'locale'],
      apply,
      __test: {
        createFlowStore,
        normalizeLimits,
        formatMiB,
        formatPixels,
        failureKey,
        failureNotice,
        clamp,
        classifyLimit,
        createHistory,
        historyAdd,
        historyUndo,
        historyRedo,
        historyClear,
        pointDistance,
        polylineLength,
        finishShapeStroke,
        finishPenStroke,
        drawAnnotation,
        drawAnnotations,
        renderCompositeCanvas,
        commitCanvas,
        COLOR_OPTIONS,
        WIDTH_OPTIONS,
        IDLE_LIMIT_MS,
        ZH,
        EN,
      },
    };
  },
});
