# dsh-screenshot-ask-split v2.0.1 发布说明

发布日期：2026-12-26

## 版本

**2.0.1** — 宿主加载与可诊断性修复版。

## 修复内容

- **修复宿主路由不注册**：2.0.0 的宿主 `apply` 只在启动时读取一次 `connection` 服务，服务未就绪就静默返回，也没有声明依赖。2.0.1 改为通过 Cordis 的 `inject = ['connection']` 等待连接服务就绪后，再注册受 owner 认证保护的 `POST /api/screenshot-ask/capture` 路由；重装、重载或重启后客户端按钮不再对应一个不存在的服务端。
- **错误提示具体化**：界面不再把所有失败都显示成“截图失败，请重试”。路由未注册（404）、宿主初始化失败、helper 不可用/启动失败/异常退出/超时等都有对应提示，并附带宿主或 helper 返回的原因以及日志路径。
- **迁移到英文路径并强化路径处理**：插件安装目录迁移到 `D:\dsh\plugins\dsh-screenshot-ask-split`；`helper.ps1` 与 `powershell.exe` 都使用由模块位置推导的绝对路径，`spawn` 只传独立参数数组、不拼接命令行，中文或带空格的路径也能正确启动。
- **增加诊断信息**：每次激活向 `%TEMP%\dsh-plugin-screenshot-ask.log` 追加 UTF-8 日志，记录 apply、路由注册、`server started`、启动探针 `server warm`、每次请求和 helper 结果/取消原因；旧包的同名历史日志已与 2.0.1 条目区分。
- 服务器启动时的 helper `probe` 自检会实际编译 WPF 类型；`server warm` 是一次性探针成功，不是常驻服务。
- 自动检查扩展为 24 项并全部通过；验证记录见 [docs/VERIFY-v2.0.1.md](docs/VERIFY-v2.0.1.md)。

## 安装方式

需要 DSH 0.3.0-rc.5 及以上；在 0.3.0-rc.5 上验证。

### npm（推荐）

npm 包：[dsh-screenshot-ask-split](https://www.npmjs.com/package/dsh-screenshot-ask-split)

- **界面**：DSH → **设置** → **插件** → **添加插件** → 填 `dsh-screenshot-ask-split` → **安装** → **重启 DSH**。
- **命令行**：

  ```powershell
  dsh plugin --profile desktop add dsh-screenshot-ask-split
  ```

### GitHub

- **界面**：DSH → **设置** → **插件** → **添加插件** → 填 `github:Xu-Zzzz/dsh-screenshot-ask-split` → **安装** → **重启 DSH**。
- **命令行**：

  ```powershell
  dsh plugin --profile desktop add github:Xu-Zzzz/dsh-screenshot-ask-split
  ```

仓库地址：[github.com/Xu-Zzzz/dsh-screenshot-ask-split](https://github.com/Xu-Zzzz/dsh-screenshot-ask-split)

## 发布包与 SHA-256

- 文件：`dsh-screenshot-ask-split-v2.0.1.zip`
- 本地路径：`D:\dsh\plugins\releases\dsh-screenshot-ask-split-v2.0.1.zip`
- **SHA-256**：`5E518832FC9C6CC5F314141F2CBB9B4448DD2FF37A9E9AA4F8AB3D34C4F55943`

ZIP 包含插件完整源码、资源、测试和文档；不含 `.git`、`node_modules`。本发布说明单独放在仓库和 `releases` 目录中，不放入 ZIP，因为它需要记录 ZIP 自身的 SHA-256，放入会造成自引用校验不一致。

## 限制

- **仅 Windows 10 / 11**。macOS、Linux 不支持；按钮会提示仅支持 Windows，宿主返回 `UNSUPPORTED_PLATFORM`。
- **右半（隐藏 DSH 后截图）仅抓取主屏**，不支持副屏或多显示器拼接；当前窗口路径抓取 DSH 当前所在客户区。
- 需要当前的 DSH 0.3.0-rc.5 官方插槽、`connection` Fetch 路由与附件/粘贴接口；升级 DSH 后需重新验证。
- 标注编辑器依赖鼠标或触控笔完成框选、拖动与绘制。
- 截图经 DSH 原生附件系统持久化；插件本身不负责清理 `DSH_HOME/attachments`。
