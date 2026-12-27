# dsh-screenshot-ask-split v2.0.2 发布说明

发布日期：2026-12-27

## 版本

**2.0.2** — DSH 0.4 兼容版。

## 修复内容

- 将 `engines.dsh` 从 `^0.3.0-rc.5` 放宽为 `>=0.3.0-rc.5 <0.5.0`，解除 DSH 0.4.0-rc.1 的 `incompatible-version` 拦截；继续支持 DSH 0.3.0-rc.5 到 0.4.x。
- DSH 的 `dsh-app-boot` 使用 semver `includePrerelease: true` 判断范围，`0.4.0-rc.1` 可被该范围正确接受，`0.5.0` 则不在支持范围内。
- 只读核对 `conversation.input.left`、`shell.overlay`、`webServer` / `connection.fetch.register`、`dsh.client.inject` 两个客户端包名及 Cordis（约 `4.2.1` → `4.3.0`）升级条目，未发现影响本插件的破坏性变化；无需改业务代码，只同步宿主日志版本常量。
- 在 Windows 11 / DSH 桌面端 `0.4.0-rc.1` 上实测：左半截图、右半隐藏 DSH 后截主屏、`Esc` 取消都正常；详细记录见 [docs/VERIFY-v2.0.2.md](docs/VERIFY-v2.0.2.md)。
- `node tests/run.mjs`：24 项通过；manifest 测试增加版本一致性及新 `engines.dsh` 范围断言。

## 安装方式

需要 DSH 0.3.0-rc.5 及以上；已在 0.3.0-rc.5 与 0.4.0-rc.1 上验证。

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

- 文件：`dsh-screenshot-ask-split-v2.0.2.zip`
- 本地路径：`D:\dsh\plugins\releases\dsh-screenshot-ask-split-v2.0.2.zip`
- **SHA-256**：`B227713AD9BBC7B092F7448327AEB604275CD8233D87B7BB20ACB1F5E7B8E586`
- 源码/兼容修复提交：`610e3a414700146c1da99d391b212cab5f223ae3`

ZIP 包含插件的完整源码、资源、测试和文档，不含 `.git`、`node_modules`。`RELEASE-v2.0.2.md` 与 `PROJECT-BRIEF.md` 放在仓库和发布目录中，不放入 ZIP，因为它们记录 ZIP 自身的校验值。

## 限制

- **仅 Windows 10 / 11**。macOS、Linux 不支持；按钮会提示仅支持 Windows，宿主返回 `UNSUPPORTED_PLATFORM`。
- **右半（隐藏 DSH 后截图）仅抓取主屏**，不支持副屏或多显示器拼接；当前窗口路径抓取 DSH 当前所在客户区。
- 依赖 DSH 0.3.0-rc.5–0.4.x 的官方插槽、`connection` Fetch 路由与附件/粘贴接口；升级到 0.5.x 前需重新验证。
- 标注编辑器依赖鼠标或触控笔完成框选、拖动与绘制。
- 截图经 DSH 原生附件系统持久化；插件本身不负责清理 `DSH_HOME/attachments`。
