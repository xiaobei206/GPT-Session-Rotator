<!-- Current project handoff override: 2026-12-05 -->

## Current implementation state

- Current source version: v0.3.6. The workspace-name form is now a dedicated Electron modal child BrowserWindow, parented to the current main window, so it appears above the embedded native BrowserView.
- v0.3.5 fixed the original no-op caused by Electron not supporting renderer window.prompt(); the follow-up user acceptance exposed that its HTML dialog was still composited underneath BrowserView.
- Root cause of the v0.3.6 issue: BrowserView's native layer is above the main BrowserWindow's web contents; CSS z-index and HTML dialog top-layer cannot cover it.
- New src/workspace-name.html/js uses the existing isolated preload bridge for submit/cancel/validation; main process validates via normalizeProfileName.
- v0.3.5's asynchronous child-process spawn success confirmation remains unchanged.
- v0.3.6 Actions, manifest, syntax, Windows package, and Release results must be checked live after push. Real Windows z-order, Chinese IME, focus restoration, and multi-workspace account isolation remain manual acceptance items.
- Preserve one process per workspace, separate ChatGPT session/userData, and the default workspace's original data paths.

# AI Bootstrap Prompt — GPT Session Rotator

> 给新对话的最短接手入口。更新日期：2026-11-08。仓库状态、版本、Actions 和 Release 都必须在接手时重新核实，不要把本文件中的快照当成永远最新。

## 仓库与接手规则

- 仓库： https://github.com/xiaobei206/GPT-Session-Rotator
- 默认分支：`main`。这是个人项目；在确认工作区和远程状态安全后，优先直接维护 `main`，不要无必要地拆出大量分支/PR。禁止强推、重写已发布历史或盲目覆盖远程变化。
- 用户可能只说“请接手这个项目继续开发”。不要因此只给建议：先调查当前状态，再实际推进最明确的待办；文档已有答案时不要重复询问。
- 先确认当前 `main` HEAD、最新应用版本、Release、最近一次相关 GitHub Actions run、测试与打包结果。以实时远程内容为准，不依赖任何旧对话或过时 SHA。
- 依次阅读 `README.md`、`START-HERE-NEXT-GPT.rd`、`docs/SESSION-HANDOFF.md`、`docs/DEVELOPMENT-RULES.md`、`docs/PROJECT-ARCHITECTURE.md`、`docs/TESTING-AND-RELEASE.md` 和 `docs/DEVELOPMENT-LOG.md` 最新条目。旧版本事故和历史状态只用来了解背景，不能当作当前验证结果。
- 在改代码前运行 `npm test`，并对相关 `.js`/`.cjs` 运行 `node --check`；修改后再次验证，检查 `git diff --check`、完整差异、工作区和远程 HEAD。当前仓库没有 `package-lock.json` 时不要运行 `npm ci`，也不要伪造锁文件。
- 只有在实际查看过 Actions 结果后才能说 CI 通过；只有在实际 Windows 环境构建后才能说本地 Windows 打包通过。没在真实 ChatGPT 登录态中实测时，必须明确标记为未完成端到端验证。

## 当前已知基线（接手时须复核）

- 修复前最新正式版本为 v0.3.4，Release：https://github.com/xiaobei206/GPT-Session-Rotator/releases/tag/v0.3.4。
- 修复前 main 为 `0ef0f16100aaac55dead19ef7fe70bd611f97392`；对应 Windows CI run `46098682752` 已成功。v0.3.5 push 会触发新的 Windows CI/Release 流程，必须实时核验最终结论。
- v0.3.5 的核心修复为应用内工作区名称对话框 + 等待子进程 `spawn` 事件；不允许把 Electron 不支持的 `window.prompt()` 放回 renderer。
- v0.3.0 多工作区隔离要求、默认工作区数据路径兼容性和其他自动化隐私边界继续有效。
- 当前源码仓库没有 `package-lock.json`。不要使用 `npm ci`，也不要凭空生成或伪造锁文件。

## v0.3.0 多工作区开发规则

- 一个工作区对应一个独立 Electron 进程，不能只增加 BrowserWindow 却继续共用 Cookie/session/settings/scheduler。
- 默认工作区必须沿用升级前的 userData 路径和 persist:gpt-session-rotator 分区，升级不能丢失已登录 ChatGPT 账号。
- 新工作区使用独立 userData、sessionData、持久化 partition、settings.json、GitHub Token 和自动化调度；不同工作区不得共享 Cookie、仓库设置或 PAT。
- profiles.json 仅保存 ID 与显示名称，不得写入 Cookie、Token、提示词或回复。
- 用户关闭某一工作区不得影响其他工作区。
- 新增逻辑应保持原单工作区自动化主流程稳定，不要无必要地重构成多 BrowserView 的共享 scheduler。

## 不可破坏的功能和隐私边界

- 自动化在嵌入式 ChatGPT 页面中新建对话、可选 Think、粘贴固定提示词并提交；手动等待始终是最长等待的兜底。
- GitHub 提前轮换监控界面中配置的仓库 `main`（默认 `Arlene206/padavan-4.4-2`），未配置 Token 时轮询间隔可选 90/120/150/180 秒，已保存且未被拒绝的 Token 还可选择 30 秒；仓库更改和轮询间隔均在运行中即时生效。启动时和切换仓库后的 SHA 只建立基线；静默阈值以当前设置为准。探测失败不能触发轮换，也不能暂停手动计时。每次成功查询会留下不含 Token/commit 正文的状态日志。
- 助手完成标记只允许检测当前轮提交相关的助手回复；旧的、提交前已有正文的助手消息不能触发。命中之后须确认生成停止且消息正文不再变化。空标记表示禁用该条件。
- 对话长度警告仅在主对话区域识别，连续确认 5 秒；不得把普通提示、侧栏或无关警报误认为长度警告。
- 助手回复正文只可在进程内用于标记/稳定性判断，不能写日志、保存或上传。不得恢复 CDP 网络捕获、页面正文存档、API 请求/响应正文、SSE/WebSocket 负载记录或诊断 ZIP。
- 每次应用行为变更同步更新 `package.json`、`VERSION`、界面版本、启动日志、`CHANGELOG.md`、`README.md`、必要文档、测试和 `docs/DEVELOPMENT-LOG.md`；按仓库现行规则更新 `SOURCE-MANIFEST.sha256`。版本必须递增，不得发布 FIX/覆盖旧 tag。

## 关键文件

- `src/main.cjs`：主进程、自动化循环、计时与触发器整合。
- `src/assistant-completion.cjs`：助手结束标记与稳定性检测。
- `src/conversation-limit.cjs`：对话长度警告检测。
- `src/github-monitor.cjs`：GitHub SHA 基线和静默时间。
- `src/settings.cjs`、`src/preload.cjs`、`src/renderer.js`、`src/index.html`、`src/style.css`：配置、IPC 和界面。
- `tests/*.test.cjs`：回归测试；`docs/DEVELOPMENT-LOG.md`：按时间保留完整历史；`docs/SESSION-HANDOFF.md`：当前待办和验证状态。

## 接手后第一条回复

先简洁报告你实际核实的 `main` SHA、应用版本/最新 Release、最新 Actions 结论、测试状态和未完成的端到端验证，然后直接开始处理最明确的下一项工作。不要只说“已接手”，也不要承诺后台以后再做。
