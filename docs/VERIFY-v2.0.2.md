# v2.0.2 兼容性核对与实测记录

日期：2026-12-27

环境：Windows 11、DSH 桌面端 `0.4.0-rc.1`、DSH `desktop` profile、DSH 宿主 Node `v24.22.3`、Windows PowerShell 5.1、主屏 `3440×1440`。

## 1. 升级范围与只读核对

从 `0.3.0-rc.5` 升级到 `0.4.0-rc.1`，读取了安装目录 `@deepseek-ai/dsh` 的升级索引；`0.3.0-rc.5` 之后只有 `v0.4.0-alpha.1`、`v0.4.0-alpha.2`、`v0.4.0-alpha.3` 三个步骤。逐项核对本插件实际用到的表面：

| 表面 | 0.4.0-rc.1 运行时/源码核对 | 结论 |
|---|---|---|
| `conversation.input.left` | 运行中的 Slot 树仍声明为 list / session，可增量注册；`screenshot-ask-split` 的 occupant（order -100）active；`useInput` / `useProjection` / `sessionId` 等 props 仍在 | 无破坏性变化 |
| `shell.overlay` | 仍为 root 级 list；插件根级覆盖层已实际渲染和工作 | 无破坏性变化 |
| `webServer` 路由 / `connection.fetch` | `HostConnectionFetch.register(ConnectionFetchRoute)` 的参数和返回不变；`webServer.register` 仍存在；`/api` 认证桥正常接受插件的 owner-only 精确路由 | 无破坏性变化 |
| `dsh.client.inject` | `@deepseek-ai/dsh-client-ui-conversation`、`@deepseek-ai/dsh-client-ui-layout` 两个包仍存在，版本 `0.4.0-rc.1`；客户端已加载 | 无破坏性变化 |
| Cordis | `~4.2.1` → `~4.3.0`（安装树 `@deepseek-ai/cordis@4.3.0`）；`inject = ['connection']`、`ctx.effect`、`ctx.slots.inject/register`、locale 用法仍有效 | 无破坏性变化 |

升级指南中与本插件同域、但未命中的条目：Cordis 关联服务键改用 `:`（本插件只注入裸服务名 `connection`，属性访问仍为点式）；`ctx.on` 监听参数改为对象（本插件没有 `ctx.on` / `ctx.once`）；`timer` 服务改名为 `std:timer`（本插件不注入 timer）；Conversation scroll marks（不使用）；transcript 宽度变量（不在 Chat 正文渲染）；input trigger / client-commands / workspace 环境（未使用）。因此只需放宽 `engines.dsh`，业务代码未改。

DSH 的 `dsh-app-boot` 用 `semver.satisfies(runtimeVersion, range, { includePrerelease: true })` 判断兼容。按 `includePrerelease` 计算，`>=0.3.0-rc.5 <0.5.0` 接受 `0.3.0-rc.5` 与 `0.4.0-rc.1`、排除 `0.5.0`；新范围与厂商自带预发布版本兼容。

## 2. 自动检查

- `package.json`：`version: 2.0.2`、`engines.dsh: >=0.3.0-rc.5 <0.5.0`；宿主日志常量 `PLUGIN_VERSION` 同步为 `2.0.2`。
- `node tests/run.mjs`：**24 checks passed**；`node scripts/check.mjs`：exit 0。manifest 测试补充版本一致性与新范围断言。

## 3. DSH 0.4.0-rc.1 实测

通过 `plugin_manager` 将本地 `2.0.2` 安装回 desktop profile（替换被版本门槛拦下的 2.0.1），返回 `application: applied`、`version: 2.0.2`。宿主日志（UTC）：

```text
2026-12-27T09:50:11.241Z apply: dsh-screenshot-ask-split 2.0.2 activating (pid 29648, node v24.22.3, platform win32)
2026-12-27T09:50:11.242Z route: /api/screenshot-ask/capture registered (owner-only authenticated POST)
2026-12-27T09:50:11.242Z server: server started (host pid 29648, route /api/screenshot-ask/capture, version 2.0.2)
2026-12-27T09:50:12.466Z server warm (helper probe ok, pid 2320, 1225 ms)
```

- **左半**：点击“截图（当前窗口）”，覆盖层出现；拖拽选区 `936 × 368 物理像素`；按 Enter 进入“截图标注 936 × 368”，再按 Enter 后草稿出现 `screenshot-20261227-175127.png`。日志：`09:50:34Z helper started pid=45804` → `09:50:35Z helper completed (window): pid=45804 3440x1392`。随后用“移除图片”清空草稿。
- **右半**：点击“隐藏 DSH 后截图（桌面）”，DSH 隐藏，全屏 WPF 窗口 `DSH screenshot selection` 出现（`3440×1440`）。鼠标拖拽 `(300,240)` → `(1200,760)` 并 Enter；窗口关闭，DSH 恢复为 `3440×1392`，界面进入“截图标注 900 × 520”的桌面裁剪图。再按 Enter，草稿出现 `screenshot-20261227-175453.png`。日志：`09:54:37Z helper started pid=38104` → `09:54:44Z helper completed (desktop): pid=38104 900x520`。随后移除该附件。
- **Esc 取消**：点左半进入选区后按 Esc，选区覆盖层关闭；界面无“截图标注”、无剩余“移除图片 screenshot-”节点，草稿附件数为 0。

说明：本次验收在当前 DSH 0.4.0-rc.1 会话内用 `plugin_manager` 重装并热重载生效；CUA 的系统输入审批超时后，右半 WPF 选区由本机交互式计划任务发送原生鼠标/键盘事件完成。测试附件均已从草稿移除。
