# dsh-screenshot-ask-split — 项目简报

最后更新：2026-12-27（Asia/Shanghai）

## 当前版本

- **版本**：`2.0.2`
- **兼容范围**：`engines.dsh: >=0.3.0-rc.5 <0.5.0`（继续支持 0.3.0-rc.5 起至 0.4.x；高于 0.5.0 不支持）
- **源码/兼容修复提交**：`610e3a414700146c1da99d391b212cab5f223ae3`
- **标签**：`v2.0.2`（annotated tag，发布在 `main` 的最终发布文档提交上）
- **发布 ZIP**：`D:\dsh\plugins\releases\dsh-screenshot-ask-split-v2.0.2.zip`
- **ZIP SHA-256**：`B227713AD9BBC7B092F7448327AEB604275CD8233D87B7BB20ACB1F5E7B8E586`
- **npm 包**：`dsh-screenshot-ask-split`（<https://www.npmjs.com/package/dsh-screenshot-ask-split>）
- **仓库**：<https://github.com/Xu-Zzzz/dsh-screenshot-ask-split>

## 项目做什么

Windows-only 的 DSH 输入框 split 截图按钮：左半抓当前 DSH 窗口并在 React 选区/标注编辑器里框选、标注、合成 PNG；右半先隐藏 DSH，在 WPF 全屏选区里框选主屏，再恢复 DSH 进入标注；完成后通过 DSH 原生附件/粘贴链路进入当前会话草稿，不自动发送。

## 2.0.2 兼容修复摘要

- 仅改 `engines.dsh` 为 `>=0.3.0-rc.5 <0.5.0`、版本号（package/宿主日志常量）及相关文档/测试；业务代码未改动。
- DSH 0.4.0-rc.1 仍提供 `conversation.input.left`（list/session）、`shell.overlay`（list/root）、`connection.fetch.register` 与 `webServer` 路由、`dsh.client.inject` 的两个包；Cordis 约 `4.2.1` → `4.3.0`（安装版本 `4.3.0`）的变更未触及本插件使用的 API。
- 实测（DSH 桌面端 0.4.0-rc.1 / Windows 11）：日志出现 `dsh-screenshot-ask-split 2.0.2 activating`、路由注册、`server started`、`server warm`；左半 `936×368` 完成并生成草稿 `screenshot-20261227-175127.png`；右半 WPF `900×520` 完成后 DSH 恢复并生成草稿 `screenshot-20261227-175453.png`；左半选区按 Esc 无附件。测试附件均已移除。
- 自动检查 `node tests/run.mjs`：24 项通过。

## 关键文件

- `index.js`：宿主半边（`inject = ['connection']`，owner-only `/api/screenshot-ask/capture` 精确路由，PowerShell helper 管理与日志）。
- `client.js`：React 客户端（split 按钮、选区/标注编辑器、原生粘贴入草稿）。
- `helper.ps1`：ASCII PowerShell 5.1 + WPF，截当前窗口 / 隐藏 DSH 抓主屏并框选；内存 PNG。
- `package.json`：DSH bundle/client manifest、版本、支持范围。
- `docs/VERIFY-v2.0.2.md`：本次兼容核对与实测。
- `RELEASE-v2.0.2.md`：发布说明；历史 `RELEASE-v2.0.1.md` 保留。
- `docs/VERIFY-v2.0.1.md`：2.0.1 宿主加载修复的实测记录。

## 维护注意

- 版本或日志文案变化时同步 `package.json` 的 `version` 与 `index.js` 的 `PLUGIN_VERSION`（测试会校验一致）。
- 本机 profile：`C:\Users\徐哲\.dsh\profiles\desktop`，当前以本地路径安装 2.0.2；日志 `%TEMP%\dsh-plugin-screenshot-ask.log`。
- 发布 ZIP 不包含 `.git`、`node_modules`，也不包含本简报与 `RELEASE-v2.0.2.md`（它们记录 ZIP 的 SHA-256，避免自引用）。
- 仅 Windows；右半仅主屏。
