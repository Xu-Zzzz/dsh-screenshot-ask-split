# v2.0.1 实测与回归记录

日期：2026-12-26（Asia/Shanghai）

环境：Windows 11、DSH 桌面端 `0.3.0-rc.5`、DSH `desktop` profile、Node `v24.22.3`（DSH 宿主运行时）、Windows PowerShell 5.1、主屏 `3440×1440`。DSH 窗口当时为 `1282×821`（客户区截图 `1280×820`）。

## 1. 修复前复现（v2.0.0）

- 运行时状态：`list_bundles` 中 `dsh-screenshot-ask-split` 为 `version: 2.0.0 / enabled: true / installed: true`；`list_plugins` 里 `include:screenshot-ask-split` 为 `enabled: true / fiberPhase: active`。`cordis.patch.yml` 只有插入 `screenshot-ask-split` 一项，`package.json` 没有依赖项。
- profile 的 `link:D:/dsh/工作区1/dsh-screenshot-ask-split` 经 `realpath`/Node 解析到真实中文目录；链接目录内 `index.js`、`client.js`、`helper.ps1`、`package.json`、`cordis.patch.yml` 与源码 SHA-256 全一致。直接以绝对路径从该中文目录调用 `powershell.exe -File helper.ps1`：`capture-window` 返回有效 PNG `1280×820`，耗时约 1.0 s；未知动作返回 `HELPER_ERROR` JSON。说明 helper 与中文路径本身可启动。
- 当时界面点左半，约 **335 ms** 就出现“截图失败，请重试。”；同时段没有新 PowerShell helper 进程。`v2.0.0 index.js` 没有日志代码，只有 `ctx.get('connection')` 后 `return` 的静默分支（没有 `inject`），随后 HTTP 请求在 `/api` 桥后找不到 `POST /api/screenshot-ask/capture`。
- `%TEMP%\dsh-plugin-screenshot-ask.log` 末尾 23:00 的 `server started / server warm / capture-region` 经插件管理器日志与 pnpm store 中的源码确认属于旧包 `dsh-plugin-screenshot-ask@0.2.10`（22:57 安装、23:00:15 卸载）；split 1.0.0 到 23:30 才安装，split 2.0.0 到 23:45 才安装。

## 2. 修复后首轮激活（仍位于中文路径）

修改后经 DSH 重载，`%TEMP%\dsh-plugin-screenshot-ask.log` 新增（UTC）：

```text
2026-12-25T18:23:53.286Z apply: dsh-screenshot-ask-split 2.0.1 activating (pid 50364, node v24.22.3, platform win32)
2026-12-25T18:23:53.287Z route: /api/screenshot-ask/capture registered (owner-only authenticated POST)
2026-12-25T18:23:53.287Z server: server started (host pid 50364, route /api/screenshot-ask/capture, version 2.0.1)
2026-12-25T18:23:53.457Z helper: spawning (warmup): powershell=C:\WINDOWS\System32\WindowsPowerShell\v1.0\powershell.exe; script=D:\dsh\工作区1\dsh-screenshot-ask-split\helper.ps1
2026-12-25T18:23:54.517Z helper: completed (warmup): pid=46552
2026-12-25T18:23:54.517Z server warm (helper probe ok, pid 46552, 1231 ms)
```

左半实测：

1. 点“截图（当前窗口）”，约 2 s 后出现冻结的 React 选区覆盖层，默认提示与 Esc/Enter 文案正常；无错误提示。
2. 用鼠标拖拽出 `350 × 150 物理像素`，出现八把手与“标注 / 取消”按钮。
3. 按 `Enter` 进入“截图标注 350 × 150”编辑器，所有形状、颜色、线宽、撤销/重做/清空与完成按钮都出现；再按 `Enter`，草稿栏出现 `screenshot-20261226-022450.png` 及“移除图片”按钮。
4. 点“移除图片 screenshot-20261226-022450.png”，草稿栏清空。
5. 再次点左半进入选区后按 `Esc`，覆盖层关闭；草稿无新增附件（“移除图片 screenshot-”节点数为 0）。

宿主的 `window` 请求日志：`18:24:06Z request: window capture requested` → `helper started pid=22244` → `helper completed (window): pid=22244 1280x820`。

## 3. 界面本地路径重装（迁到纯英文路径）

- 将仓库搬到 `D:\dsh\plugins\dsh-screenshot-ask-split`（复制后 24 个工作区文件和 `.git` 元数据齐全，无插件依赖缺口）。
- 在 DSH 界面打开“插件 → 截图提问（Split）详情 → 卸载”，确认；随后点“添加插件”，在“包名或地址”输入 `D:\dsh\plugins\dsh-screenshot-ask-split`，点“安装”。界面显示“已安装 / 版本 2.0.1”，安装流程结束后条目为启用状态。
- 结果：`C:\Users\徐哲\.dsh\profiles\desktop\package.json` 的 bundle 列表再次包含 `dsh-screenshot-ask-split`，依赖为 `link:D:/dsh/plugins/dsh-screenshot-ask-split`；`node_modules\dsh-screenshot-ask-split` 是 Junction，目标为 `D:\dsh\plugins\dsh-screenshot-ask-split`；目标目录存在 `package.json`（2.0.1）与全部运行时文件。
- 新路径激活日志（UTC）：

```text
2026-12-25T18:30:49.300Z apply: dsh-screenshot-ask-split 2.0.1 activating (pid 50364, node v24.22.3, platform win32)
2026-12-25T18:30:49.300Z apply: module D:\dsh\plugins\dsh-screenshot-ask-split: helper=D:\dsh\plugins\dsh-screenshot-ask-split\helper.ps1; powershell=C:\WINDOWS\System32\WindowsPowerShell\v1.0\powershell.exe
2026-12-25T18:30:49.301Z server: server started (host pid 50364, route /api/screenshot-ask/capture, version 2.0.1)
2026-12-25T18:30:50.514Z server warm (helper probe ok, pid 16556, 1215 ms)
```

重装后的新路径下再次实测左半：`18:42:03Z request: window capture requested` → helper `pid=29496` 完成 `1280x820`；界面选区 `380 × 230 物理像素` → `Enter` 进入「截图标注 380 × 230」→ 再 `Enter`，草稿出现 `screenshot-20261226-024213.png` → 点“移除图片”后草稿归零。此前 18:40:09Z 还验证了：新路径下打开左半选区后按 `Esc`，覆盖层关闭、草稿仍为 0 个附件。

## 4. 右半（隐藏 DSH → WPF 选区 → Enter → 恢复）与 Esc

- 18:35:47Z 点右半“▾”：日志 `request: desktop capture requested` → `helper: started (desktop): pid=48072`；DSH 立即从 CUA 可见应用列表消失，顶部全屏 WPF 窗口 `DSH screenshot selection` 出现（`3440×1440`，foreground=true）。
- CUA 对独立 PowerShell 窗口的应用访问授权等待超时、未获授权，因此该临时 helper 窗口的鼠标/键盘验收使用本地验证脚本发送真实 Win32 鼠标拖拽和按键（不是修改插件实现；脚本不进入发布包）。在 WPF 窗口从 `(300,240)` 拖到 `(1000,640)`，出现选中框后按 `Enter`；窗口关闭，DSH 从隐藏状态恢复为 `1282×821 / isOnScreen=true`。
- 恢复后界面进入“截图标注 700 × 400 物理像素”（裁剪自桌面图，不含 DSH/WPF 覆盖层）；再按 `Enter`，草稿栏出现 `screenshot-20261226-023600.png`，随后用“移除图片”清空。日志：`18:35:54.684Z helper: completed (desktop): pid=48072 700x400`。
- 18:36:11Z 再次点右半，WPF 选区出现后按 `Esc`：窗口关闭、DSH 恢复，界面无选区/标注层、无“移除图片 screenshot-”附件；日志：`18:36:15.274Z helper: completed (desktop): pid=45272 cancelled(user)`。
- 左半 Esc 已在 §2 验证；窗口路径的选区草稿清理、右键/标注取消由同一 `flow.cancel()`/`onContextMenu` 路径沿用原 v2 实现。

## 5. 全新 DSH 进程冷启动验证

为避免终止正在承载本次修复会话的桌面主实例（PID 50732 / Host PID 50364），另建隔离 `DSH_HOME` 副本（不含运行中锁），用 DSH 自带 CLI 新建 `coldweb` profile、从本地新路径安装固定版本，并用独立 Node/DSH 进程冷启动该宿主：

```text
2026-12-25T18:39:35.225Z apply: dsh-screenshot-ask-split 2.0.1 activating (pid 47048, node v24.22.3, platform win32)
2026-12-25T18:39:35.226Z route: /api/screenshot-ask/capture registered (owner-only authenticated POST)
2026-12-25T18:39:35.226Z server: server started (host pid 47048, route /api/screenshot-ask/capture, version 2.0.1)
2026-12-25T18:39:36.400Z server warm (helper probe ok, pid 47620, 1175 ms)
```

这是独立的新进程（Host PID 47048，区别于当时桌面 Host 50364），无旧进程内存状态，证明正常冷启动同样会 apply、注册路由、起 helper 探针；验证后已结束该临时宿主并清理隔离副本。

## 6. 自动检查与冲突排查

- `node tests/run.mjs`：**24 checks passed**；`node scripts/check.mjs`：exit 0。覆盖新增的 `connection` 注入/缺服务不静默、warm 成功与失败日志、宿主初始化失败降级路由、`helper.ps1`/`powershell.exe` 绝对路径与 Unicode/空格 argv、spawn 失败原因和 helper 缺失路径。
- 修复/重装后运行时：`dsh-dream-skin@12.19.0`（`include:dream-skin`）、`@xrn1997/dsh-session-delete@0.24.2`（`include:xrn1997-session-delete`）、实验性市场 bundle（`include:plugin-market` + `include:ui-plugin-market`）与 `include:screenshot-ask-split` 的 `fiberPhase` 均为 `active`，bundle 各自 enabled。只有一个截图插件版本（`list_bundles` 中无旧 `dsh-plugin-screenshot-ask`）。未改动其他插件文件或配置；它们在本插件生效后的左右半截图中未报错、按钮和页面正常。
- 旧的 `dsh-plugin-screenshot-ask@0.2.10` 日志文件未被删除；2.0.1 日志按时间戳追加在后面。查看是否新版本生效应以 `apply: dsh-screenshot-ask-split 2.0.1 activating (pid …, node …, platform win32)` 开头的新时间戳块为准。
