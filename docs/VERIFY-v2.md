# v2.0.0 实测记录

> **历史记录 / 已被 2.0.1 纠正：** 2.0.1 诊断确认 v2.0.0 的宿主 `apply` 没有声明 `connection` 注入，只 `ctx.get('connection')` 一次，服务尚未 active 时会静默返回，精确路由从未注册。因此本文中“20 项通过”“安装后宿主路由可用”等结论不可作为当前证据；旧的 `server started / server warm` 日志实际属于已卸载的 `dsh-plugin-screenshot-ask@0.2.10`。请以 [VERIFY-v2.0.1.md](VERIFY-v2.0.1.md) 为准。本文其余内容仅保留作历史 UI 说明参考。

环境：DSH `0.3.0-rc.5`、Windows 11、单显示器 `3440×1440`（100% 系统缩放 / WPF 1 DIP = 1 px）、DSH 窗口 `3440×1392`。

## UI 与标注（窗口路径）

1. 刷新页面加载 v2 客户端；split 按钮两半仍为 `截图（当前窗口）` / `隐藏 DSH 后截图（桌面）`。
2. 点击左半 → 等待约 1.2 s 后出现选区覆盖层；拖框得到 `902 × 426 物理像素`，工具条按钮为「标注」「取消」。
3. 点「标注」→ 标注态出现。无障碍树包含：
   - 形状切换按钮 `矩形`（选中 `true`）、`椭圆`、`画笔`；
   - 颜色 `红色`（选中 `true`）、`黄色`、`蓝色`；
   - 线宽 `细`、`中`（选中 `true`）、`粗`；
   - 历史 `撤销`、`重做`、`清空`；
   - 结束 `取消`、`完成`，以及 `截图标注 902 × 426` 的画布 group。
4. 默认矩形 + 红色未单独画（在之前一次尝试里画过）；本轮实际笔划为：
   - 选「椭圆」「黄色」（线宽保持中）→ 拖出一个黄色椭圆；
   - 选「矩形」「红色」→ 拖出红色矩形；
   - 选「画笔」「蓝色」「粗」→ 拖出粗蓝线。
   UI 截图见 [demo/annotation-editor.png](demo/annotation-editor.png)：三种形状与三色同时存在。
5. 撤销：蓝色画笔消失、`重做` 按钮从 disabled 变为可用、`撤销` 仍可用。
6. 重做：蓝色画笔恢复，三笔均在。
7. 清空：三笔全部消失。
8. 撤销（清空操作的撤销）：三笔全部恢复。
9. 点画布内空白处把焦点放回画布（不会留下新笔划），按 `Enter`：覆盖层关闭，约 2 s 后出现草稿 `screenshot-20261225-233755.png`。
10. 打开 DSH 原生附件对象（`DSH_HOME/attachments/v1/objects/1d/1ded...b4ad`）核对：
    - 格式 PNG，`902 × 426`，97,983 字节；
    - 近红像素 3748、近黄 2998、近蓝 4303（Pillow 颜色阈值 ±35）；
    - 画面 = 选区裁剪内容 + 三笔标注；不含工具栏、覆盖层或整张留屏截图。
    保存的样本见 [demo/annotated-window.png](demo/annotated-window.png)。
11. 用草稿的「移除图片 screenshot-20261225-233755.png」删除测试附件，确认草稿栏恢复为空。

## UI 与标注（桌面路径）

1. 点右半 → `cua.listApps()` 中 DSH 消失，只剩 WPF 全屏等待层与桌面应用（Bilibili）；WPF 窗口 `DSH screenshot selection`，bounds `3440×1440`。
2. 在 WPF 选区窗口拖框 → `945 × 429`；`标注` 按钮的 `automationId` 为 `dsh-shot-confirm`。
3. 按 `Enter` → DSH 约 350 ms 内重新出现在窗口列表（bounds 仍 `0,0,3440,1392`），浏览器进入标注态；底图是 945×429 的桌面内容，不含 DSH 或任务栏 UI。
4. 用默认矩形 / 红色 / 中画红色矩形；`Enter` 完成 → 草稿 `screenshot-20261225-233825.png`。
5. 查原生附件对象（`.../48/48c6...19bd`）：PNG `945 × 429`，618,844 字节，近红像素 3781；样本见 [demo/annotated-desktop.png](demo/annotated-desktop.png)。画面是 Bilibili 桌面内容 + 红色矩形，无 DSH，无 WPF 界面。
6. 用草稿的「移除图片 …」删除测试附件。

## WPF 选区微调

直接运行同一个 `helper.ps1`（宿主等价参数）：

- 拖出 `1031 × 481`；
- 拖右下把手到 `(1220,550)` → `893 × 395`；
- 框内拖动 → 尺寸仍为 `893 × 395`，位置改变；
- `Esc` → 输出 `{"ok":true,"cancelled":true,"reason":"user","kind":"desktop"}`，`cua.listApps()` 中 DSH 恢复。
- 另一轮确认导出：`1031 × 516` 桌面 PNG 不含 DSH（v1 记录及 `helper.ps1` 同路径）。

## 取消 / 并发 / 上下文

- **标注态 Esc**：进入标注态后按 `Esc`，覆盖层关闭，草稿无新增附件。
- **标注态右键**：进入标注态后在画布右键，覆盖层关闭，草稿无新增附件，截图无浏览器上下文菜单残留。
- **WPF 选区 Esc**：右半进入 WPF 后按 `Esc`，DSH 恢复，无标注态，无附件。
- **忙碌禁用 / 重复点击**：`dw.invoke` 启动左半后 80 ms 读取无障碍树：两半都是 `Button disabled`；出现 `Other "正在进行"` 忙碌捕获层；触发它后页面出现 `Text "正在进行"`。之后选区出现并按 `Esc` 清理，无附件。
- **自动检查**：`tests/run.mjs` 的 flow 测试验证第二次 `begin` 返回 null 并保留原 token、提示 `notice.busy`；取消会 abort 信号；宿主第二次请求 409；`stopActive` 取消并等待。
- **React 覆盖层 180 秒自动取消（真实等待）**：见 § 180 秒。

## 上限

- 默认 `normalizeLimits`：`52,428,800` 字节 / `64,000,000` 像素 / 20 张；`formatMiB` 输出 `50`。
- `classifyLimit`：边界值通过，像素 101 > 100 → `tooManyPixels`，字节 101 > 100 → `tooLarge`。
- `commitCanvas` 守卫：像素超限直接 `notice.tooManyPixels`（不调用 `toBlob`）；PNG 编码后 101 > 100 字节 → `notice.tooLarge`（不 finish）；草稿已有 2 张、上限 2 → `notice.tooManyImages`（不调用 `toBlob`）。均不创建 File / 草稿。
- 真实宿主环境选区的 902×426 / 945×429 图片远低于默认值；本机显示器无法自然选出 > 6400 万像素区域，因此上限路径用纯函数 / 实际 `commitCanvas` 守卫测试覆盖。

## 安全

用 `curl.exe` 对本机 DSH：

```text
POST /api/screenshot-ask/capture (no credentials, JSON body) → HTTP/1.1 401 Unauthorized
POST /api/screenshot-ask/capture (Origin: http://evil.example) → HTTP/1.1 403 Forbidden
GET  /api/screenshot-ask/capture (no credentials) → HTTP/1.1 401 Unauthorized
```

认证路由的注册方式：`ctx.connection.fetch.register({ path: '/api/screenshot-ask/capture', methods: ['POST'], requestBody: 'buffered', fetch })`。`/api` 的 required auth 判定在 Connection / WebServer；精确路由执行前还要求 owner principal。

## 180 秒

- 15:40:43 UTC 启动左半截图并等待选区覆盖层出现；随后约 3 分钟内没有向 DSH 窗口发送任何鼠标 / 键盘输入（只做了文件读写与等待）。
- 15:43:47 UTC 取窗口截图：已回到正常 DSH 输入框画面，没有定格底图 / 选区 / 标注层；无障碍树中不存在选区提示的 Text 节点、`标注` 确认按钮或模态 group（最初的全文正则误命中对话里的同一句话，已用结构化节点复核排除）。
- 从 15:43:47 的屏幕截图确认覆盖层已自动关闭；15:43:54 UTC 复核仍为干净状态。无新草稿附件。超时提示 toast 只保持 4.2 秒，因此长时间后再观察时已自然消失。
- WPF 选区的自动取消使用同一个 180 秒计时思路（`idleMs` 参数化）；本轮实际确认了 WPF 选区拖拽 / 八把手 / 移位 / Esc restore。React 层自动取消的计时单位/间隔由源码（180,000 ms、500 ms 检查）与真实等待共同验证。

## 安装 / 启用 / 卸载 / 刷新

- 包版本 bump 到 `2.0.0` 后：
  1. `plugin_manager set_bundle(target=dsh-screenshot-ask-split, enabled=false)` → `application: applied`；Ctrl+R 刷新 → 无障碍树中没有 `截图（当前窗口）` / `隐藏 DSH 后截图（桌面）` 按钮，`conversation.input.left` 实时 occupants 只剩 `agent-preset`，无覆盖层 / 草稿残留。
  2. `set_bundle(enabled=true)` → applied；刷新 → 按钮回归，slot occupant `screenshot-ask-split` 恢复（active）。
  3. `plugin_manager remove_bundle(target=dsh-screenshot-ask-split)` → `stage: remove`, `changed: true`, `application: applied`；刷新 → 按钮消失，无覆盖层 / 草稿。
  4. `plugin_manager install_bundle(target=D:\dsh\工作区1\dsh-screenshot-ask-split)` → `application: applied`，返回 `version: 2.0.0`；刷新 → 两半按钮回归，实时 slot occupant 恢复；再点一次左半能重新出现选区并 Esc 干净退出，说明宿主路由与辅助程序在重装后可用。
- 说明：只调用 `set_plugin(target=include:screenshot-ask-split, enabled=false)`（Host 行）时，`Config.listConfigs` 标注该 entry `status: inactive`，但 DSH 仍把 bundle 的浏览器半留在已加载页面中（刷新仍显示按钮，slot occupant 仍 active）。因此停用整个插件要用 **bundle 级** 开关 / `set_bundle`，或直接卸载；README 已注明。重装/停用均不修改宿主源码，也不留插件自有状态文件。

## 自动检查

`node tests/run.mjs` → 20 checks passed（v2 代码，Node 24，DSH 自带运行时；无外部依赖）。

## UI/UX 审查后的跟进（只读审查由独立子智能体完成）

审查指出了一些值得修的问题；已修并复核如下：

- **主按钮对比度**：把「标注」「完成」从 `--dsw-alias-brand-primary` 底白字（实测主题下偏淡紫，约 2.6:1）改为固定的高对比蓝色 `#2563eb` / hover `#1d4ed8` + 白字；最终截图 [demo/annotation-toolbar.png](demo/annotation-toolbar.png) 与 [demo/annotation-editor.png](demo/annotation-editor.png) 为修复后重新捕获。
- **键盘焦点圈定与恢复**：React 选区 / 标注态 Tab 只在覆盖层内可见控件之间循环（没有有效选区时 Tab 留在根容器），不再可能 Tab 到背景 composer 后用 Enter 误触发送；取消 / 失败 / 超时路径会把焦点归还触发的截图按钮（实测焦点恢复到 `Button focused "截图（当前窗口）"`）。覆盖层不再声明误导性的 `role="application"`，改为 `role="region"`。
- **标注态 resize 不丢笔划**：标注覆盖层改为响应窗口 resize 重新计算显示尺寸（原图物理像素不变），不再取消当前标注。选区调整态 resize 仍取消当前选区以避免错位。
- **等待附件状态更宽裕**：`waitForAttachment` 观察窗口由 1.6 秒延长到 3 秒；正常路径仍在本机几十毫秒内完成附件计数更新。未实现“失败后保留标注重试”，作为已知限制写入 README。
- **准备 / 生成阶段可 Esc**：状态为 `preparing` 或 `committing` 时也有窗口级 Esc 取消监听（选区 / 标注态各自已有同样的取消逻辑）。
- **右半的忙碌指示**：被点击的一半显示 spinner（左半窗口模式 / 右半桌面模式），两半仍有 `aria-busy` / `disabled`。
- **WPF 右键与光标**：右键提升为 Window 级 `PreviewMouseRightButtonDown`；实测在 WPF 提示条上右键也能取消并恢复 DSH。悬停在选区内部 / 各把手 / 外侧会切换 `SizeAll` / resize / Cross 光标；把手可见尺寸 12px、命中半径 11px（React 把手命中区 24px）。
- **错误提示**：401 / 403 分别映射为重新认证 / 来源校验提示，不再一律说“无法连接”；错误类 notice 使用 `role="alert"` / `aria-live="assertive"` 并保持 6.5 秒。
- **验证补充**：修复后刷新页面重跑左半：框选、进入标注、画一个红矩形、按 Enter，草稿出现 `screenshot-20261225-234934.png`；用移除按钮删除，无残留。重新运行 `node scripts/check.mjs`，20 checks passed。WPF 修改后通过右半打开选区并用提示条上的右键取消，确认 helper 编译、DSH 恢复、无标注 / 无附件。
- **未修 / 已知**：仍不支持纯键盘拖出选区 / 键盘调整把手 / 键盘画标注；Node 的 shell 等 WPF 控件无完整 AutomationPeer（工具条按钮可 UIA Invoke，画布只能指针绘制）；右半仍是按需求设计的 chevron split 副按钮，点击直接隐藏 DSH。
