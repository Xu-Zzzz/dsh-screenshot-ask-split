# 截图提问（Split）— DSH 插件

> 版本 **2.0.2**：split 截图按钮 + 两种截图路径 + 八把手框选 + 矩形 / 椭圆 / 自由画笔标注 + 原生草稿附件。Windows only，无构建步骤。2.0.2 放宽 DSH 兼容范围到 0.4.x，在 DSH 0.4.0-rc.1 上继续可用。
>
> 发布快照：[v2.0.2 兼容版](../releases/dsh-screenshot-ask-split-v2.0.2.zip)（当前目录内容）；历史版本 [v2.0.1 稳定版](../releases/dsh-screenshot-ask-split-v2.0.1.zip)、[v2.0.0 标注版](../releases/dsh-screenshot-ask-split-v2.0.0.zip)、[v1.0.0 最小可用版](../releases/dsh-screenshot-ask-split-v1.0.0.zip)。
>
> 发布说明：[RELEASE-v2.0.2.md](RELEASE-v2.0.2.md)。

在 DeepSeek Harness 输入框工具行中，「工作区内修改」右侧新增一个一体两半的截图按钮：

- **左半（较宽）**：`截图（当前窗口）`。DSH 保持可见，抓取当前 DSH 客户区，在该窗口内冻结并框选。
- **右半（窄箭头）**：`隐藏 DSH 后截图（桌面）`。先隐藏 DSH、等待窗口动画/合成结束，再冻结主屏并在全屏 WPF 选区层框选；选择结束后自动把 DSH 恢复到原来的显示状态。
- 选区可调整（八个把手 + 框内拖动移位）；确认后进入 **canvas 标注**：矩形、椭圆、自由画笔，红 / 黄 / 蓝三色，细 / 中 / 粗三档线宽，撤销 / 重做 / 清空，取消 / 完成。
- 完成后把底图与标注合成为一张选区物理像素尺寸的 PNG，通过 **DSH 原生附件链路** 进入当前会话草稿，不自动发送，不改输入文字。

![标注编辑器实际截图](docs/demo/annotation-editor.png)

![实际导出的标注 PNG](docs/demo/annotated-window.png)

界面细节（均为本机实测截图的原始分辨率 / 局部放大）：

| split 按钮（在「工作区内修改」右侧） | 选区 + 八把手 + 物理像素工具条 | 浮动标注工具条 |
|---|---|---|
| ![split 按钮](docs/demo/split-button.png) | ![选区工具条](docs/demo/selection.png) | ![标注工具条放大](docs/demo/annotation-toolbar.png) |

## 环境要求

| 项目 | 要求 |
|---|---|
| 操作系统 | **仅 Windows 10 / 11**。macOS、Linux 不支持；在 macOS 上按钮会显示「仅支持 Windows」并处于禁用态，宿主接口也返回 `UNSUPPORTED_PLATFORM`，不会静默失败。 |
| DSH | 需要 DSH 0.3.0-rc.5 及以上；已在 0.3.0-rc.5 与 0.4.0-rc.1 上验证（`engines.dsh: >=0.3.0-rc.5 <0.5.0`），按实际运行的官方插槽与 Connection / attachment API 适配。 |
| 截图辅助 | 系统自带 **Windows PowerShell 5.1**（`powershell.exe`）+ WPF；无需 .NET SDK、Node 依赖或编译步骤。 |
| 权限 | 当前交互式 Windows 桌面会话的屏幕抓取。无需管理员 / UAC；不修改系统执行策略。 |

## 安装

需要 DSH 0.3.0-rc.5 及以上；在 0.3.0-rc.5 与 0.4.0-rc.1 上验证。

### 方式一：npm 安装（推荐）

包地址：[dsh-screenshot-ask-split on npm](https://www.npmjs.com/package/dsh-screenshot-ask-split)

**DSH 界面**：DSH → **设置** → **插件** → **添加插件** → 在「包名或地址」填 `dsh-screenshot-ask-split` → **安装** → **重启 DSH**。

**命令行**：

```powershell
dsh plugin --profile desktop add dsh-screenshot-ask-split
```

安装完成后在 DSH 插件页确认 **截图提问（Split）** 已启用，并重启 DSH。

### 方式二：GitHub 源码安装

适合跟随 `main` 最新源码或测试尚未发布到 npm 的改动；本机访问 GitHub 不稳定时请优先用上面的 npm 方式。

1. **DSH 界面**：**设置 → 插件 → 添加插件**，在「包名或地址」填 `github:Xu-Zzzz/dsh-screenshot-ask-split`，点 **安装**，完成后**重启 DSH**。
2. **命令行**：
   ```powershell
   dsh plugin --profile desktop add github:Xu-Zzzz/dsh-screenshot-ask-split
   ```

### 方式三：本地路径安装（开发 / 离线）

二选一：

1. **DSH 插件页**：**设置 → 插件 → 添加插件**，在「包名或地址」填本目录的绝对路径（含 `package.json` 的那一层），点 **安装**，安装完成后点 **立即启用**并重启 DSH。当前源码目录是 `D:\dsh\plugins\dsh-screenshot-ask-split`。
2. **DSH CLI**：
   ```powershell
   dsh plugin --profile desktop add link:D:\dsh\plugins\dsh-screenshot-ask-split
   ```
   路径有空格时整体加引号。随后在 DSH 插件页确认 **截图提问（Split）** 已启用。

2.0.2 已在本机 **DSH 桌面端 0.4.0-rc.1 / desktop profile** 以本地路径安装并启用（2.0.1 曾在 0.3.0-rc.5 上验证）。pnpm 会把依赖规范化成 `link:D:/dsh/plugins/dsh-screenshot-ask-split`（正斜杠只存在于这个安装字段；运行时代码不解析它，而是用 Node 加载到的真实模块目录定位 `helper.ps1`）。本地 `link:` 目录改了 `client.js` 后刷新 DSH 页面即可加载更新；改了宿主 `index.js` 需要 profile 重载 / 重启 DSH。

### 日志与故障定位（2.0.1+）

- 日志：`%TEMP%\dsh-plugin-screenshot-ask.log`，每次激活追加 UTF-8 行。2.0.2 新日志以 `apply: dsh-screenshot-ask-split 2.0.2 activating` 开头（2.0.1 为 `2.0.1`）；旧包里同名的 `server started / server warm / capture-region` 行属于 `dsh-plugin-screenshot-ask@0.2.10`，**不是本插件**。
- 正常激活会写 `route: /api/screenshot-ask/capture registered`、`server: server started (host pid …)`，随后 helper 探针成功写 `server warm (helper probe ok, pid …, … ms)`。这里的 `server` 指宿主路由已就绪；`server warm` 是启动自检（helper 启动后编译 WPF 类型并返回 probe 结果），不是另起了常驻 HTTP 服务，实际截图仍是每次按需启动 helper。
- `request:` / `helper:` 行记录每次请求、启动、尺寸、退出、取消原因（如 `cancelled(user)`、`cancelled(timeout)`）或具体错误；界面的失败提示会带上宿主/helper 返回的原因与日志文件位置，而不是只显示“截图失败，请重试”。

### 启用 / 停用 / 卸载

- **插件** 页面用插件的整体开关启用或停用（等价于 bundle 级 `plugin_manager set_bundle(target='dsh-screenshot-ask-split', enabled=...)`）；插件行标识为 `screenshot-ask-split`。
  - 注意：当前 DSH 里只关 Host 行（`set_plugin(target='include:screenshot-ask-split', enabled=false)`）会停掉宿主服务，但已选择的 bundle 浏览器半仍可留在页面中。要完整停用请关 bundle 开关或直接卸载。
- 插件详情 → **移除**；或 `plugin_manager remove_bundle`（目标 `dsh-screenshot-ask-split`）。
- 停用/卸载时，宿主会取消正在进行的辅助进程；WPF 选区层监听父进程退出会在其消失时恢复 DSH 窗口并退出；客户端 store 与覆盖层随组件卸载清空。不会在 profile 里留下插件自己的状态文件。
- v1.0.0、v2.0.0、v2.0.1、v2.0.2 压缩包都在 [releases](../releases) 中。

## 使用

### 1. 左半：当前窗口

1. 点 **截图**（tooltip：`截图（当前窗口）`）。
   - 按钮立即禁用并显示 spinner，但**不会在抓屏前给窗口加整屏 loading 遮罩**（否则遮罩会被拍进图里）。
   - 约 1–3 秒（首次需编译 PowerShell 的内嵌 WPF 类型）后画面定格，全窗口覆盖层出现。
2. **拖动**框选一块区域；松手进入可调整态：
   - 八个白色把手：拖动可改大小；
   - 在蓝色选框内部拖动可移位；
   - 工具条显示 `宽 × 高 物理像素`；`Enter` 或「标注」确认进入标注态；`Esc` / 右键取消整个截图。
3. 标注态（详见下文）。
4. `完成`（`Enter`）后：PNG 写入当前会话草稿附件栏，缩略图可见，可点开查看、点移除按钮删除；输入文字不受影响、不会自动发送。标注态的 `Esc` / 右键 / 取消按钮直接取消，不产生附件。

### 2. 右半：隐藏 DSH 后抓桌面

1. 点 **▾**（tooltip：`隐藏 DSH 后截图（桌面）`）。
2. 插件隐藏 DSH 顶层窗口，等待约 350 ms 并 `DwmFlush()`，然后抓取 **主屏物理像素**；此时 DSH 不在窗口列表 / 桌面上。
   - 全屏 topmost 的 WPF 定格画面就是该桌面图；可以拖动框选、八把手缩放、框内移位，工具条同样显示物理像素尺寸。
   - `Enter` /「标注」确认选区；`Esc` / 右键取消。
   - 无论确认、取消、超时或异常，辅助进程都会在 `finally` 中恢复 DSH 窗口（保留原最大化状态，并 `SetForegroundWindow` 还原焦点）。
3. 确认后 DSH 恢复，浏览器进入标注态，底图就是刚才选区的桌面裁剪；其后的标注 / 取消 / 完成同左半。
4. 导出的 PNG 中只有桌面画面与标注，不包含 DSH 窗口、任务栏选区层或 PowerShell 窗口。

### 3. 标注

进入标注态后，深色工作区中央显示选区裁剪后的原图，底部是浮动工具条：

| 分组 | 控件 | 说明 |
|---|---|---|
| 形状 | **矩形 / 椭圆 / 画笔** | 矩形、椭圆按拖出的包围框绘制；画笔为自由折线（含合并的 pointer 采样点）。每个标注样式（颜色 / 线宽）在起笔时确定。 |
| 颜色 | 三个圆形色块：**红 / 黄 / 蓝** | `#ff453a` / `#ffd60a` / `#0a84ff`；`aria-pressed` 表示选中。 |
| 线宽 | **细 / 中 / 粗** | 原始物理像素线宽 4 / 9 / 18（带圆形端点与圆角连接），显示缩放不改变导出线宽。 |
| 历史 | **撤销 / 重做 / 清空** | 基于快照历史：撤销/重做可跨多步；清空本身也可以撤销恢复。 |
| 结束 | **取消 / 完成** | 取消 = `Esc` 或右键，任何阶段都不产出；完成 = `Enter` 或完成按钮，合成并写入草稿。 |

键盘：`Esc` 取消；`Enter` 完成（当焦点在工具条按钮上时按按钮本身行为处理）；`Ctrl/Cmd+Z` 撤销，`Ctrl/Cmd+Shift+Z` 或 `Ctrl+Y` 重做。鼠标点击工具条不夺走画布焦点（`mousedown` 阻止默认聚焦），因此点选工具后直接按 `Enter` 仍可完成。

- 标注绘制在**独立的 canvas 叠加层**上；导出时新建与选区同尺寸的输出 canvas，先 `drawImage(baseCanvas)`，再以原始物理像素重绘所有标注矢量，最后只 `toBlob('image/png')` 这一张合成图。不会导出/附加单独的标注图层。
- 剪切与缩放链路：选区确认时按选区物理像素 `drawImage(image, sx, sy, w, h, 0, 0, w, h)` 生成底 canvas；标注坐标由 `getBoundingClientRect()` 比例映射回原始像素。显示区缩放（CSS）不影响输出像素尺寸。实测窗口路径选区 `902 × 426` → 导出 PNG `902 × 426`；桌面路径选区 `945 × 429` → 导出 PNG `945 × 429`。
- 选中工具 / 颜色 / 线宽只影响之后的新标注，不修改已有标注。

### 4. 取消、互斥、自动取消

- 选择态或标注态：`Esc` 或右键取消；不创建 `File` / Blob 上传 / 草稿附件。实测标注态 `Esc` 与右键都关闭覆盖层且没有上下文菜单残留。
- 覆盖层 **180 秒无操作**自动取消：React 选择/标注覆盖层每 500 ms 检查自上次 pointer / 键盘 / 滚轮 / touch 活动是否已过 180,000 ms；WPF 选区层用约 250 ms 的 DispatcherTimer 每同样检查 UI 活动。React 层超时后显示「截图已取消：180 秒无操作。」提示（若之后仍可见）；WPF 超时后取消并恢复 DSH。
- 窗口尺寸改变（resize）会取消当前选择 / 标注，避免选区与画面错位。
- 截图流程进行中：两半按钮都真正带 `disabled` 属性，外层有忙碌捕获层（`role=status`），再次点击会显示「正在进行」；宿主用单一活动辅助进程状态拒绝并发，第二个请求返回 `409 BUSY`。按钮的 `title` / `aria-label` 分别保持为 `截图（当前窗口）` 和 `隐藏 DSH 后截图（桌面）`。

### 5. 单图上限

- 上限来自 DSH 当前部署的 `imageLimits` 投影（`useProjection('imageLimits')`）；默认值与 `dsh-attachment-local` 一致：**50 MiB（52,428,800 字节）/ 64,000,000 像素**。
- 在抓取后立即检查总图像像素；确认选区 / 进入标注前再检查；导出 PNG 编码后检查实际字节数；任何一项超限都会关闭当前流程并提示「图片过大…」，**不会创建草稿附件 / 文件 / 上传**。
- 另外遵循 DSH 原生单条消息图片数量 / 总字节上限（默认 20 张 / 200 MiB）。插件在粘贴前检查已观察到的草稿图片数量，原生 composer 仍会做最终校验。
- 上述限制的纯函数路径和 `commitCanvas` 实际前置守卫由 `tests/run.mjs` 覆盖（像素超限 → `notice.tooManyPixels`，编码后字节超限 → `notice.tooLarge`，附件数超限 → `notice.tooManyImages`，均不调用 `toBlob` / 上传 / finish）。

## 官方 UI 扩展点与实现

### 挂载位置（`0.3.0-rc.5` 首次实测，`0.4.0-rc.1` 复核）

- `cordis_inspect` 查到官方 `conversation.composer.bar`（single，`session-maybe`）声明：
  - `conversation.input.permission`（single，供权限控件占位，**不能追加**）；
  - `conversation.input.left`（**list，`session` 作用域**，输入框工具行左侧紧凑控件）；
  - 以及 `conversation.input.plan`（single）等。
- 官方 `InputBar.tsx` 的渲染顺序：`+` → `conversation.input.permission`（即「工作区内修改」）→ `conversation.input.plan` → **`conversation.input.left`**。
- 本插件用官方 `ctx.slots.inject('conversation.input.left', ...)` 注册 **`id: 'screenshot-ask-split'`, `order: -100`**。因此按钮自然出现在权限控件右侧、同一行；高度 28px，与权限控件一致，字体 13px / 500，沿用主题 token。
- 全屏覆盖层注册到根级官方 **`shell.overlay`**（list），不向 `document.body` 追加应用；没有 DOM 位置猜测、MutationObserver、样式覆盖或宿主源码修改。
- 两个插槽都懒挂载；如果 slot 不存在，`inject` 回调不会运行，插件只是不显示，不报错。
- 实测 occupied 列表中出现 `screenshot-ask-split`（order -100、active）；无障碍树中两半名称准确。**本版本没有使用兼容方案，因为官方 slot 存在并满足位置。**

### 宿主服务与准入

- 宿主注册一个 **DSH Connection 精确 Fetch 路由**：`/api/screenshot-ask/capture`（仅 `POST`，`application/json`，请求体上限 8 KiB）。
- 2.0.1 起宿主插件声明 `inject = ['connection']`：Cordis 会等 Connection 服务 active 后才调用 `apply` 注册路由（2.0.0 正是在这里只 `ctx.get` 一次后静默返回，重装/重载时路由没注册而客户端照常显示）。
- 2.0.1 起 `helper.ps1` 与 `powershell.exe` 都取绝对路径；`spawn` 用独立参数数组、`windowsHide`，不拼命令行/不经 shell，因此中文和空格路径都按 Windows Unicode argv 传递。`probe` 动作只用于启动自检，不接受来自界面的拍照请求。
- 该路由只位于 DSH `/api` 认证桥后：DSH WebServer 的 `/api` 使用 `auth: 'required'`；Connection 在校验 Host / Origin / `sec-fetch-site` 后检查凭据，并在精确路由分发前要求 `peer.principal.kind === 'owner'`。没有新增监听端口，也没有绕过认证的独立 HTTP 入口。
- 实测无凭据请求 → `401 Unauthorized`；带 `Origin: http://evil.example` → `403 Forbidden`；未认证 GET 也被 `/api` 入口拒绝。
- 当前版本 Connection 服务没有 `requestRejection` 方法（`cordis_inspect` 核对过服务面）；这里使用的是 DSH 当前官方、受支持的等价准入入口：认证 `/api` + owner-only 精确 Fetch 路由，而不是伪造一个不存在的 API。
- 每个宿主实例最多一个活动辅助进程；`stopActive` 和请求 abort 通过辅助进程 stdin 的 `cancel` 通知 WPF 退出并恢复窗口，超时则强制清理。
- 宿主传入的界面标签限长 180 字符；windowTitle 限长 300；辅助输出上限 256 MiB；body 8 KiB。

### 窗口抓取 vs 桌面抓取

- **当前窗口**：辅助脚本用 `EnumWindows` / 窗口标题匹配 DSH 顶层窗口（精确标题、带 DSH 后缀的标题、或标题含 `DeepSeek Harness` 的最大窗口；否则当前前台窗口），用 `GetClientRect` + `ClientToScreen` 读取客户区在屏幕上的位置，抓该区域像素为 PNG；**不隐藏 DSH**。因为抓的是屏幕像素，如果有别的窗口盖在 DSH 上，遮挡像素会入镜；要抓被 DSH 挡住的桌面，请用右半。
- **桌面**：匹配并记录 DSH 窗口，`ShowWindow(SW_HIDE)` → `DwmFlush()` → 等待 350 ms → `Graphics.CopyFromScreen` 抓主屏完整物理像素 → 在内存中生成 `BitmapSource` → 显示 WPF `SelectionWindow`（先抓图，后创建 WPF 窗口，所以 WPF 自身不入镜）→ `ShowDialog` 等待选择。
  - 鼠标拖拽 / 八把手缩放 / 框内移位 / 工具条尺寸都按原图物理像素保存；WPF 窗口 topmost、无边框、覆盖主屏。
  - 窗口在 `finally` 恢复：原最大化状态用 `SW_SHOWMAXIMIZED`，否则 `SW_SHOWNORMAL`，随后 `SetForegroundWindow`。
  - 辅助退出路径包括正常确认、`Esc`、右键、180 秒无操作、父进程退出轮询和宿主 stdin cancel；所有路径都经过恢复逻辑。
- **导出**：
  - React 路径：选区确认生成裁剪 canvas（物理像素）；标注历史矢量再画到同尺寸输出 canvas；`canvas.toBlob('image/png')`。
  - 桌面路径：WPF 确认后直接 `Bitmap.Clone(selectedRect)` → 内存 PNG base64 → DSH 恢复；前端进入标注态，同样按选区裁剪尺寸处理。
- **无截图落盘**：辅助脚本只在 `MemoryStream` 中编码 PNG，通过 stdout JSON data URL 给宿主；没有 `WriteAllBytes`、文件输出或临时截图目录。PowerShell 自身编译程序集可能在系统临时目录生成一次性类型缓存（.NET/PS 进程行为，不是截图）；插件不写自己的临时文件。
- 原生附件副作用：进入草稿时 DSH 会立即调用 `ctx.fileUpload.uploadImage`，由 DSH 附件服务把原图规范化并持久化到 `DSH_HOME/attachments/v1/objects`（默认 `~/.dsh/attachments/v1/objects`）。这是 DSH 现有附件系统的持久存储，不是插件临时文件；DSH 附件存储不会因草稿移除/进程结束自动删除。若截图有敏感内容，请按 DSH 的附件管理方式处理；不要发送不信任的截图。

### 原生附件链路（不绕过附件系统）

- 插件不写 DSH 附件库、不调用私有 session / conversation API，也不在 DOM 里修改附件栏。
- 完成时：前端将合成 canvas 编码为 `Blob` → `new File([blob], 'screenshot-YYYYMMDD-HHmmss.png', { type: 'image/png' })` → 构造 `DataTransfer` → 合成一个 `ClipboardEvent('paste', { clipboardData })` 派发到当前 composer 的 `[data-composer-card]`。
- 先让该 composer（按钮所属的 `closest('[data-composer-card]')`）获得焦点，DSH 的 `createComposerFileIntake` 文档级 paste 路由按焦点选中它；事件由原生 `intakeFiles` → `addFiles` → `conversation.createDrafts` → `ctx.fileUpload.uploadImage` 接收。这正是粘贴图片 / `+` 选图的同一条路径。
- 插件通过 `useInput` 观察该会话 `attachmentIds.length` 实际增加才判定成功；没有增加则提示失败，不重试、不自动切换别的会话。若截图期间切换会话（按钮上的 `data-screenshot-session` 变化）或 composer 已断开，会提示会话已切换/输入框不可用且不添加。

## 验证

### 自动检查

```powershell
node tests/run.mjs
```

v2.0.2 当前 **24 项通过**，覆盖：bundle / client manifest、版本与兼容范围、文件存在、中英展示元数据、官方插槽的逐项注册；tooltip 精确文案；默认上限；单活动流程与「正在进行」；取消 abort 与旧 token 忽略；三种形状 / 三色 / 三档线宽；历史 add/undo/redo/clear/undo-clear；手势规范化与最小尺寸；canvas 绘制调用；合成导出调用；超限不进入草稿；`connection` 依赖注入与缺服务不静默、warm 探针成功/失败日志、宿主初始化失败可回报给界面、中文/空格绝对路径 argv 与 spawn 失败原因、helper 缺失路径；活动辅助单例和 stopActive；`helper.ps1` 的 ASCII、DPI、WPF、内存流、180 秒与无落盘检查。

### 手工验收（已实测）

2.0.2 当前实测记录见 [docs/VERIFY-v2.0.2.md](docs/VERIFY-v2.0.2.md)，2.0.1 记录见 [docs/VERIFY-v2.0.1.md](docs/VERIFY-v2.0.1.md)。下文是 v2.0.0 的历史手工脚本，仅作参考；v2.0.0 记录中关于宿主加载成功的断言已由 2.0.1 的根因分析纠正，旧记录见 [docs/VERIFY-v2.md](docs/VERIFY-v2.md)，v1 见 [docs/VERIFY-v1.md](docs/VERIFY-v1.md)。

1. 找到「工作区内修改」右侧的 `截图 | ▾`；tooltip / 无障碍名称分别为 `截图（当前窗口）`、`隐藏 DSH 后截图（桌面）`。
2. 左半：点击 → 等定格 → 拖框 → 拖右下把手 / 拖框内 → `Enter` /「标注」→ 标注工具条出现 → 分别选矩形 + 红、椭圆 + 黄、画笔 + 蓝 + 粗并各画一笔。
3. 依次点撤销（蓝笔消失、重做可用）、重做（恢复）、清空（全部消失）、撤销（清空被撤销，全部恢复）。
4. 按 `Enter` 完成：草稿出现 `screenshot-20261225-233755.png`；原生附件对象核对为 PNG `902 × 426`，红 / 黄 / 蓝色像素数量分别约 3748 / 2998 / 4303，说明合成图确实带三种标注且尺寸等于选区；用草稿的移除按钮清理。
5. 右半：点 ▾ → DSH 从 `cua.listApps()` 消失，WPF 选区窗口出现 → 拖框、拖右下把手 `1031 × 481 → 893 × 395`、框内拖动（尺寸不变）→ 确认后 DSH 回到窗口列表，恢复 `0,0,3440,1392` → 标注态出现桌面裁剪图 → 画红矩形 → `Enter` → 草稿出现 `screenshot-20261225-233825.png`。
6. 核对桌面导出的原生 PNG：`945 × 429`、红色像素约 3781，画面是桌面内容，无 DSH；用移除按钮清理。
7. 再次进入标注态后按 `Esc`：关闭且没有草稿附件；再次进入后右键：关闭且没有草稿 / 上下文菜单残留。
8. 右半 WPF 选区按 `Esc`：DSH 自动恢复，无标注态、无附件。
9. 截图准备期间读取按钮树：两半均为 `Button disabled`；有一个 `正在进行` 的忙碌捕获层，触发它后页面出现 `正在进行` 状态文本；随后等选区出现并 `Esc`，不产生附件。
10. 刷新页面：按钮 / 覆盖层 / 草稿状态回到干净初始；随后再做安装 / 停用 / 启用 / 卸载 / 重装验证（见验证记录）。
11. 无凭据和跨源路由拒绝：
    ```powershell
    curl.exe -i -X POST -H "Content-Type: application/json" -d '{"action":"window"}' http://127.0.0.1:63651/api/screenshot-ask/capture
    # 401 Unauthorized
    curl.exe -i -X POST -H "Content-Type: application/json" -H "Origin: http://evil.example" -d '{"action":"window"}' http://127.0.0.1:63651/api/screenshot-ask/capture
    # 403 Forbidden
    ```

## 已知限制

- **仅 Windows**；macOS / Linux 仅按钮上的明确平台提示与宿主 501，不提供截图。
- 桌面路径（右半）当前抓取并覆盖 **主屏**，不支持副屏 / 多显示器虚拟桌面 / 混合 DPI 的多屏选区；本机实测单屏 3440×1440、系统缩放 100%。当前窗口路径可抓 DSH 当前所在客户区，但也是屏幕像素，遮挡物会入镜。
- 当前窗口抓取的是 DSH **客户区内容**，不包含 Windows 原生标题栏；浏览器的 `dsh web` 只能用于当前窗口路径，隐藏窗口会提示找不到 DSH。
- WPF 选区层的最长等待是 180 秒无操作；若你持续移动鼠标，它会被视为活动而继续等待（与「无操作」定义一致）。
- 标注为固定像素线宽的矢量重绘；不支持文字标注、箭头、马赛克、移动/单独编辑已画标注、导出前重选裁剪区域。撤销/重做基于整张标注列表快照，极大标注数量时会占用更多内存。
- 依赖 DSH 0.3.0-rc.5–0.4.x 的 `conversation.input.left`、`shell.overlay`、Connection 精确 Fetch 路由和 composer paste 入口（已在 `0.4.0-rc.1` 复核）；升级到 `0.5.x` 前需重新验证。
- `helper.ps1` 通过子进程 `-ExecutionPolicy Bypass` 加载脚本，不更改系统/用户执行策略，不需要管理员权限。
- 其他截图插件可能同时存在；本插件不读取或修改它们，多个插件若都绑全局快捷键则可能相互影响。
- 图片存储遵循 DSH 原生附件系统（规范化保存到 `DSH_HOME`），插件本身不负责清除 DSH 附件库。
- **键盘范围**：`Esc` / `Enter` / 撤销 / 重做 / `Tab` 焦点圈定都可用，按钮也有可访问名称；但拖出矩形选区、移动 / 缩放把手和画标注需要鼠标 / 触控笔，未提供纯键盘框选或 WPF AutomationPeer 替代操作（WPF 选区工具条按钮可被 UIA 调用，画布本身不可键盘拖选）。
- 标注完成后的“粘贴并等待草稿附件计数增加”观察窗口为 3 秒；若本地状态更新更慢会被视为失败并退出编辑态（不会重试 / 重复投递）。正常 DSH 原生附件链路在本机几十毫秒内完成计数更新；只有 PNG 编码 / 上传阶段耗时较长，不在此 3 秒判定内。窗口 resize 时标注态会重新布局并保留笔划；选区调整态 resize 会取消当前选区。

## 安全与权限

- 不联网、不下载代码、不发起外部请求、无遥测。
- 截图仅在本机 DSH 宿主 / 辅助进程间经认证 owner `/api` 路由与 stdout JSON 传递；不写插件临时截图文件。
- 路由准入由 DSH WebServer + Connection 的 Host、Origin、`sec-fetch-site` 与凭据校验提供；精确 Fetch 路由只接受 owner。请求体 8 KiB、输出 256 MiB 上限，单流程。
- 抓屏、隐藏/恢复窗口由宿主以当前用户权限启动本地进程完成；无需管理员 / UAC，无系统级常驻服务，不写注册表 / 系统策略。
- 截图内容可能包含敏感信息；确认后的图片会由 DSH 原生附件服务保存，并可能随消息发送给模型。仅在信任的会话中使用。

## 文件结构

| 路径 | 作用 |
|---|---|
| `package.json` | 标准 DSH bundle manifest（`dsh.bundle` + `dsh.client`、exports、files、engines） |
| `cordis.patch.yml` | 插入宿主 + 客户端插件行 `screenshot-ask-split` |
| `index.js` | 宿主：owner-only Connection Fetch 路由、单流程、PowerShell 辅助进程管理 |
| `client.js` | 前端：官方插槽注册、split 按钮、React / canvas 选区与标注编辑器、PNG 合成、原生 paste 入草稿 |
| `helper.ps1` | Windows PowerShell 5.1 + WPF：抓当前窗口 / 隐藏恢复 DSH / 桌面选择、八把手、内存 PNG |
| `locale/{zh,en}.json`、`icon.svg` | 插件管理元数据与原创图标 |
| `docs/demo/` | 实测截图与导出示例：`annotation-editor.png`、`annotated-window.png`、`annotated-desktop.png` |
| `docs/VERIFY-v1.md`、`docs/VERIFY-v2.md` | 两版的实际验证记录 |
| `tests/run.mjs` | 无外部依赖自动检查 |
| `CHANGELOG.md` | 版本说明 |
| `LICENSE` | MIT |

## 许可

MIT
