# 更新记录

## 2.0.2 — DSH 0.4 兼容

- 将 `engines.dsh` 从 `^0.3.0-rc.5` 放宽为 `>=0.3.0-rc.5 <0.5.0`，解除 DSH 0.4.0-rc.1 的 `incompatible-version` 拦截；仍支持 0.3.0-rc.5 起至 0.4.x。DSH 的兼容检查使用 semver `includePrerelease: true`，该范围在 0.4.0-rc.1 上可正确匹配。
- 只读兼容核对（0.3.0-rc.5 → 0.4.0-rc.1）：`conversation.input.left`、`shell.overlay` 仍可用，`connection.fetch.register` / `webServer` 路由接口、`dsh.client.inject` 两个客户端包名均保留；Cordis 4.2.x → 4.3.0 的升级条目未触及本插件的 `inject = ['connection']`、`ctx.effect`、slot 或 locale 用法。业务代码无需改动，仅更新宿主日志版本常量。
- 在本机 DSH 0.4.0-rc.1 / desktop profile 上安装 2.0.2 后实测：宿主日志 `version 2.0.2` 与 `server warm` 正常；左半框选 `936 × 368` → Enter 标注 → Enter 后草稿出现 `screenshot-20261227-175127.png`；右半隐藏 DSH、WPF 框选 `900 × 520` → Enter 恢复 → 标注 → 草稿出现 `screenshot-20261227-175453.png`；左半选区按 Esc 关闭覆盖层且无附件（两个测试附件均已移除）。
- 自动检查仍为 24 项通过；兼容与实测记录见 `docs/VERIFY-v2.0.2.md`。

## 2.0.1 — 宿主加载与可诊断性修复

- **根因修复**：2.0.0 的宿主 `apply` 只调用一次 `ctx.get('connection')`，拿不到就静默 `return`，又没有声明对 `connection` 的依赖；重装/重载时 Cordis 还没把该服务标为 active，于是路由永不注册，客户端按钮却仍在。2.0.1 导出 `inject = ['connection']`，由 Cordis 等服务就绪后再注册 `/api/screenshot-ask/capture`。
- 澄清旧日志：`%TEMP%\dsh-plugin-screenshot-ask.log` 中的 `server started / server warm`、`capture-region` 来自旧包 `dsh-plugin-screenshot-ask@0.2.10`；2.0.0 自身没有任何日志代码。2.0.1 的每条新日志以 `dsh-screenshot-ask-split 2.0.1 activating` 开头。
- 宿主每次激活追加 UTF-8 日志：apply、绝对模块/helper 路径、路由注册、`server started`、启动探针 `server warm`、请求与 helper 结果；失败写明具体原因，取消失败（含 `cancelled(user)` / `cancelled(timeout)` 等）。
- helper 启动更稳健：`helper.ps1` 与 `powershell.exe` 都用绝对路径，`spawn` 只传参数数组、不经过 shell/命令行拼接，支持中文、空格目录；新增 `probe` 动作，在启动时实际编译 WPF 类型并自检。`server warm` 是一次性探针成功，不是常驻服务。
- 界面不再一律显示“截图失败，请重试”：404 未注册、宿主初始化失败、helper 不可用/报错/异常退出/超时等都有对应提示，并附带宿主返回的具体原因和日志路径。
- 宿主初始化失败仍注册降级路由，返回 `HOST_APPLY_FAILED` 与原因（同时写日志）；无 Web `connection` 的非界面组合由 Cordis 等待依赖，不再静默假装已启动。
- 客户端请求路径改为绝对 `/api/screenshot-ask/capture`，读取 JSON 错误的 `message/logFile`，并补齐中英文提示；修复 `engines.dsh` 与测试/文档不一致（统一为 `^0.3.0-rc.5`）。
- 测试由 20 项扩为 24 项，新增 connection 注入与缺服务不静默、warm 探针成功/失败日志、宿主初始化失败可回报、中文+空格绝对路径 argv 与 spawn 失败原因、helper 缺失路径等回归用例。
- 已从界面「添加插件 → 包名或地址」填写纯英文本地路径 `D:\dsh\plugins\dsh-screenshot-ask-split` 重装并启用；profile 仍由 pnpm 规范化成 `link:D:/dsh/plugins/dsh-screenshot-ask-split`，运行时代码不依赖该字符串。
- 验证记录见 `docs/VERIFY-v2.0.1.md`；发布快照 `../releases/dsh-screenshot-ask-split-v2.0.1.zip`。

## 2.0.0 — 标注版

- 选区确认后进入 canvas 标注编辑器；不丢失选区裁剪尺寸，导出尺寸 = 选区物理像素。
- 形状：矩形、椭圆、自由画笔。
- 颜色：红 `#ff453a`、黄 `#ffd60a`、蓝 `#0a84ff`，工具栏为三个圆形色块。
- 线宽：细 / 中 / 粗（原始像素 4 / 9 / 18）。
- 历史：撤销、重做、清空全部标注；清空本身可撤销恢复。
- 取消（`Esc` / 右键 / 按钮）不产出；完成（`Enter` / 按钮）把底图与标注合成一张 PNG。
- 两条路径都先进入标注态（含隐藏 DSH 的桌面路径：WPF 选区确认 → DSH 恢复 → 标注）。
- 修复上下文菜单在右键取消后弹出的风险（窗口级 contextmenu 捕获并阻止默认）。
- 标注覆盖层使用不透明深色背景，避免主题透明背景让 DSH 底层内容与截图混淆。
- 完善上限校验（像素、PNG 实际字节、附件数量）及自动检查；20 项检查通过。
- 独立 UX 审查后的修正：高对比主按钮、Tab 焦点圈定与取消后焦点归还、标注态 resize 保留笔划、preparing/committing Esc 取消、WPF 右键 / 光标改进、更有区分度的认证错误提示。
- v2.0.0 快照：`releases/dsh-screenshot-ask-split-v2.0.0.zip`（校验值见 `releases/SHA256SUMS.txt`）。

## 1.0.0 — 最小可用版

- 官方 `conversation.input.left` split 按钮（order -100），位于「工作区内修改」右侧。
- 左半：抓当前 DSH 客户区，React 覆盖层框选、八把手缩放、框内拖动移位、物理像素尺寸。
- 右半：隐藏 DSH → 等待 → 抓主屏 → WPF 全屏选区（同样八把手 / 移位 / 180 秒）→ 恢复 DSH。
- 合成 paste（DataTransfer）经 DSH 原生附件链路进入当前会话草稿。
- 单流程互斥（409 + 正在进行）、取消 / 超限 / 上下文校验；无插件临时截图文件。
- v1.0.0 快照：`releases/dsh-screenshot-ask-split-v1.0.0.zip`，SHA-256 `767281BC756DF7FF4035F91F936CE0BA3C48ED5266C95D9880BDF6EE1DA9BD95`。
