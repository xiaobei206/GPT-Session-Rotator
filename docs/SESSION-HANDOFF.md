# 当前会话交接状态

更新日期：2026-12-05

> **当前源码版本：** v0.3.6，将工作区命名表单改为真正的 Electron 原生模态子窗口。v0.3.5 的 HTML 对话框位于主窗口网页层，会被原生 BrowserView 遮挡，因此虽能创建工作区但命名窗口落在浏览器后面。现使用绑定主窗口的 BrowserWindow({ parent, modal:true }) 显示在浏览器上方，并保留 v0.3.5 的异步子进程启动确认。最新 Actions 和正式 Release 状态必须以实时记录确认，不得预先宣称通过。
>
> **故障记录：** 用户运行日志中提示词源长度 760，DOM 回读长度 772，原先严格比较触发 “text-verification-failed”，因此没有点击发送按钮；程序随后错误地把本轮视为完成并按 30 分钟最长等待继续等待。
>
> **修复实现：** 新增 `src/composer-text.cjs`，从可编辑 DOM 子节点重建文本，不直接使用 `innerText` 的浏览器自动段落分隔符；按一个块级边界输出一个换行，保留空段落和 BR。页面注入脚本同时包含该 helper。发送未确认时 60 秒后重新建立新对话并重试。
>
> **保留功能：** v0.3.2 后台输入、v0.3.3 本地工作区设置持久化、已有 ChatGPT 登录态、代理、GitHub 监控、Think、完成标记和长度上限检测。真实登录态下多行提示词的可见/最小化提交仍需 Windows 实机验收。

## v0.3.0 多工作区功能范围

- 顶部工作区列表可打开已有工作区，“新建工作区”会创建独立进程。
- ChatGPT Cookie、浏览器登录态、GitHub 监控仓库、加密 PAT、代理状态、计数器和自动轮换计时均按工作区隔离。
- 一个工作区关闭或停止，不影响其他工作区。
- v0.2.4 原有轮换规则、GitHub Actions 启动门禁、SHA 静默检测、结束标记与对话长度检测必须保持。
- 不要把单元测试/Windows CI 通过描述成已完成人工双账号端到端验证。

## v0.3.5 工作区创建修复（2026-12-05）

- 根因已经从当前 main 源码确认：`src/renderer.js` 调用 `window.prompt()` 获取名称；Electron 不实现该 API，返回空值后代码立即按取消处理，创建 IPC 永远不会执行。
- 修复：新增应用内 `<dialog>` 输入框，限制名称必填且最多 40 字；创建按钮通过既有 preload IPC 调用主进程。
- 可靠性：`openProfileProcess()` 改为返回 Promise，等 Electron 子进程发出 `spawn` 事件才返回成功；`error` 事件通过 IPC 结果显示为创建/启动失败。
- 新增 UI 回归测试，确保不再使用 `window.prompt()` 并覆盖异步 spawn 结果门禁。
- 当前最新已确认基线（修复前）：源码/正式版 v0.3.4，main 为 `0ef0f16100aaac55dead19ef7fe70bd611f97392`，Actions run `46098682752` 成功；v0.3.4 Release 已发布。
- v0.3.5 推送后的 Actions、安装包和 Release 必须重新从 GitHub 实时确认；Windows 多工作区双进程/双账号端到端测试仍待实机验收。

## v0.3.6 命名窗口层级修复（2026-12-05）

- 用户实机确认 v0.3.5 已能创建工作区，但命名窗口被下方 ChatGPT 浏览器遮挡。
- 根因：HTML 对话框处于主 BrowserWindow 的 renderer layer；Electron BrowserView 是覆盖在 BrowserWindow 网页内容上的原生视图，CSS z-index / top-layer 无法越过 BrowserView。
- 修复：由主进程创建一个带 parent: mainWindow 和 modal: true 的 Electron BrowserWindow；专用 workspace-name.html/js 负责命名，使用 preload 受限 IPC 提交/取消/展示校验错误。原主窗口不再渲染命名 DOM。
- 名称在主进程用 normalizeProfileName 校验；成功后仍走原有 profiles 注册和独立 Electron 子进程启动路径。
- Windows 实机还需确认原生窗口在 BrowserView 上方、中文输入法、取消/提交后的父窗口焦点与双工作区隔离。

# 历史交接记录（仅作背景；以上状态优先）

更新日期：2026-11-09

> **源码版本：** v0.2.4（本次功能变更推送后的 CI / Release 状态须实时核验）。
>
> **目标默认值：** `Arlene206/padavan-4.4-2`，支持填写 `owner/repo` 或 GitHub 仓库 URL，例如 `https://github.com/Arlene206/padavan-4.4-2/commits/main/`。
>
> **生效规则：** 输入完成后按 Enter 或移开焦点即验证、保存并应用，无需重启。常规 main 提交轮询与启动前 Actions 门禁共用同一目标；运行中切换会重建目标 SHA 基线并丢弃旧仓库的过期请求结果。
>
> **发布状态：** v0.2.4 已正式发布，Release ID `438674136`：https://github.com/xiaobei206/GPT-Session-Rotator/releases/tag/v0.2.4。最终 Actions run `42549434934` 全部成功（60/60 测试、22 项清单、JS 语法、Windows x64 NSIS 构建/上传和 Release）。安装包 SHA-256：`f1b1367ddd2e707590f5694995a064ba26f8913bc0beae4534e4fc06adc5967f`；真实 Windows DPAPI / ChatGPT 登录态 E2E 仍需手工验证。

## 当前功能

- 左侧操作工具栏与可滚动设置区域分离，提示词输入框可调整大小。
- GitHub 监控仓库可编辑，默认 `Arlene206/padavan-4.4-2`；同一设置控制 Actions 启动门禁和提交静默轮询。
- Token 通过 Electron safeStorage 加密保存；未设置 Token 时轮询最低为 90 秒，已配置且未被拒绝时可选 30 秒。
- 助手结束回显与对话长度提示的既有隔离、稳定性确认和轻量隐私边界不变。

--- 历史交接记录（仅作背景；以上状态优先）

# 当前会话交接状态

更新日期：2026-11-08

> **当前权威状态说明（2026-11-08）：** 交接时必须重新读取远程 `main`、最新 Actions 和 Releases。本文件及开发日志中较早的 0.1.12–0.1.14 说明属于历史背景，不能覆盖后文 v0.1.15 的最终验证结果，也不能替代真实 ChatGPT 登录态的端到端测试。

> **当前开发项：** 0.1.16 的 Actions run #17（42475629231）已成功：38/38 测试、11 个 JS/CJS 语法检查、18 项 SHA-256 清单、Windows x64 NSIS 构建与工件上传全部通过。当前正式 Release 仍为 v0.1.15；单独的 `[release]` 提交将重新验证并触发 v0.1.16 正式发布。
>
> **保留待办：** 真实 Windows + ChatGPT 登录态的助手结束回显端到端验证尚未完成。
>
> **保留待办：** v0.1.15 助手结束回显链路尚未在真实 Windows + ChatGPT 登录态中完成人工端到端验证。

## 已确认

- 最新正式安装包仍为 `0.1.15`；本次源码版本改为 `0.1.16`，`VERSION`、`package.json`、界面显示和启动日志已同步。
- v0.1.15 app-shell 兼容修复提交：`37c4d728f335a194162f341c56a82ab95e110cc4`；清单修正提交 `5628c96932cb063fe83a078ce7caf5d4aac320c9`；测试断言修正提交 `dc7184d204ef4233e904fcbfb960cba657788a63`。
- Actions run `42400753265` 最终成功：38/38 测试通过、11 个 JS/CJS 文件语法检查通过、18 项源码 SHA-256 清单通过、Windows x64 NSIS 构建、工件上传和 Release job 全部成功。
- 正式 Release `v0.1.15`：https://github.com/xiaobei206/GPT-Session-Rotator/releases/tag/v0.1.15。
- 安装包 `GPT.Session.Rotator-0.1.15-Setup.exe`：102,028,250 bytes；SHA-256 `b5e8ba76ae6a2e68399be50a784a3cac69dad9b06a9e061f5777120677be28d4`。Blockmap：106,067 bytes；SHA-256 `4554b5936156b959a84088dc6d2161878f30677ed910714682da228bd876ae9f`。
- 用户已在 Windows 本地完成源码导入并成功推送。终端确认源码导入提交为 `fc22749d8f35f2ff9464605cbbb73df1098a64a3`，推送目标为 `origin/main`。
- 远程文件树中存在 `src/`、`tests/`、`package.json`、`VERSION`、`CHANGELOG.md`、`.gitignore` 和 `SOURCE-MANIFEST.sha256`。
- 源码包预期 SHA-256：`c6596bebd32ad13124f2dddd8374929bc4c555d248836f2b6d37ac553aab92df`。
- 当前源码没有 `package-lock.json`。没有锁文件前，不要使用 `npm ci`，也不要凭空生成或伪造锁文件。

## 验证状态：不要虚报

- 当前远程源码已通过本地复核：与导入提交逐文件核对 17/17 匹配；Node.js v22.16.0 的 `npm test` 为 32 passed / 0 failed；`node --check` 为 11 个文件全部通过。
- 先前导入脚本留下了 `$ExpectedHash` 字面量和 `total/pass/fail=未解析` 等占位内容。旧记录中的这些字段不是可核验的测试统计，不能作为当前远程源码已通过测试的证据。
- 本轮测试针对与 GitHub 导入提交逐文件核对一致的 0.1.12 源码目录重新执行，32 项全部通过。
- Windows NSIS 安装包尚未在本次导入流程中确认构建成功。
- 真实登录状态下的 ChatGPT 页面端到端行为仍待人工验证。

## 0.1.12 需要保持的功能

- GitHub 目标为 `xiaobei206/padavan-4.4-2` 的 `main`，轮询间隔可选 90/120/150/180 秒（默认 90 秒，运行中修改即时调整后续轮询）；默认静默阈值 15 分钟，阈值设置范围 1–180 分钟；启动时 SHA 仅作基线，GitHub 时间使用响应 `Date` 头。探测失败不应触发轮换或暂停手动等待。
- 助手完成标记默认为 `结束任务简报`。检查提交后新增的助手回复；提交前为空、提交后被填充的助手占位节点也可参与匹配；提交前已有正文的旧助手消息仍排除。生成结束后还需通过下一次稳定性复核才触发下一轮；空标记禁用此触发。
- 对话长度提示只检查 ChatGPT 主对话区，支持中/繁/英文和红字、红框或红背景证据，持续 5 秒确认；不应被滚动位置排除。
- 手动等待始终是兜底最大等待；预设有 40 分钟、没有 60 分钟。
- 不存储助手完整回复，不恢复网络正文捕获或诊断 ZIP 功能。

## 下一步

1. 用户在 Windows 上安装 v0.1.15，使用当前结束标记（如 `本轮`）实际跑一轮，确认新回复节点能被识别，回复生成结束且签名稳定后触发下一轮。关注 `结束回显扫描` 的 selector hit 计数、`结束回显节点发现` 和 `任务结束回显`。如果 60 秒仍无助手节点，查看 `结束回显节点诊断` 的 root/selector/visibility 计数；无需提供或保存回复正文。
2. 后续 GPT 接手时再从当前远程 `main` 拉取源码并复核测试和状态，不要依赖这里的旧 SHA。
3. 人工检查新旧回复隔离、回复继续增长时不提前触发、屏幕外长度警告、警告消失后的计时重置、GitHub API 失败时的手动计时兜底。
4. 本次 0.1.16 的 Actions 完成后，记录真实测试与 Windows 构建结果；只有 CI 成功后才推进正式 Release。HTTP 502 仍是单次检测失败，不应触发轮换或暂停人工计时。
5. 如再改源码，按版本规约同步修改版本文件、变更日志、测试和开发日志；文档单独变更可保持应用版本不变。

后续 GPT 必须先检查最新远程状态，不要假设本文提到的源码导入提交仍是最新 HEAD。

## 本轮验证与 Actions 发布流程 — 2026-11-07

- 本地验证环境：Node.js v22.16.0、npm 10.9.2。
- 自动测试：`npm test`，32 项通过、0 失败。
- 语法检查：`node --check` 覆盖 11 个 `.js` / `.cjs` 文件，全部通过。
- 源码一致性：17 个应用源文件/元数据的 Git blob 与导入源包逐文件核对一致。
- 源码清单：修正为仓库根目录相对路径，17 项 SHA-256 全部通过。清单涵盖 `.gitignore`、`CHANGELOG.md`、`VERSION`、`package.json`、`src/` 和 `tests/`；仓库合并导航后的 `README.md` 不纳入应用源文件清单。
- 新增 `.github/workflows/windows-release.yml`：Windows Runner 自动核验版本与清单、安装依赖、运行测试与语法检查、构建 NSIS，并上传 EXE 构建产物。仅在提交信息包含 `[release]` 时自动发布正式 GitHub Release；也可通过 `workflow_dispatch` 手动运行，默认只验证不发布。
- 当前没有已发布 Release 或 Git Tag；本次发布流程使用 `v0.1.12`。是否成功必须以 Actions run 和 Release 页面实际结果为准。
- Windows 安装包和 ChatGPT 实机验证：尚未确认成功。


## Actions 首次运行失败与修正

首次运行 `42388131374` 已确认在版本校验步骤失败，原因是 workflow 中 PowerShell 正则被多转义一层；失败发生在 npm install 之前，因此该 run 没有验证测试或安装包。`windows-release.yml` 已修正 SemVer 与 SHA-256 清单解析方式，并由新的 main 提交重新触发。请只根据新 run 的 job 步骤和结论确认 Windows 安装包是否成功生成；首次失败 run 不代表应用代码测试失败。


## Windows Actions 环境问题及修正

- Run `42388131374`：因 SemVer 正则转义过度在版本元数据检查失败，未运行 npm install/tests/build。
- Run `42388205169`：版本检查成功；因 Windows checkout 的 CRLF 转换导致 `.gitignore` 哈希不匹配，在清单步骤失败，未运行 npm install/tests/build。
- 已加入 `.gitattributes`：`* text=auto eol=lf`，让 Windows 工作区保留清单计算所需的 LF；`SOURCE-MANIFEST.sha256` 已新增 `.gitattributes` 项，共 18 个文件。第三次 Actions 将验证修复后的完整 Windows 链路。
- 前两次失败属于工作流校验实现问题，并非应用测试结果。


## NSIS 构建完成但 electron-builder 自动发布失败

第三轮 Actions `42388312746` 已成功安装依赖、跑完 32 项测试、通过 11 项语法检查、完成 Electron app packaging 和 NSIS installer 构建；输出中确认生成 `GPT Session Rotator-0.1.12-Setup.exe` 和 blockmap。构建命令随后因 electron-builder 在 CI 环境自动启用隐式发布、缺少 `GH_TOKEN` 而返回失败，Artifact 上传和 Release job 因此跳过。已将 `package.json` 的 `dist:win` 显式设为 `--publish never`，由 `softprops/action-gh-release` job 唯一负责创建 tag/Release。第四轮 Actions 将验证这一修复。


## 最终发布结果 — 2026-11-07

- GitHub Actions run `42388533990`：**success**。
- `Test and build Windows installer`：成功。版本检查通过；18 项源码清单通过；`npm install` 成功；`npm test` 32 passed / 0 failed；11 个 JS/CJS 文件 `node --check` 通过；`npm run dist:win` 成功；工件上传成功。
- `Publish GitHub Release`：成功。Release `v0.1.12` 已创建为正式版（非 Draft、非 Pre-release），地址：https://github.com/xiaobei206/GPT-Session-Rotator/releases/tag/v0.1.12 。标签指向 `a7c9e020840cf6e47e0e75177fe30f4f1df1539b`。
- 安装包：`GPT.Session.Rotator-0.1.12-Setup.exe`，大小 102,026,111 bytes，SHA-256 `2be1d305aa44f9de4447aa2699ce4af57ff66ae631efb99526d6c015a3e67a69`；另有 `GPT.Session.Rotator-0.1.12-Setup.exe.blockmap`（106,117 bytes）。
- 安装包未配置 Authenticode 代码签名；构建日志提示使用 Electron 默认图标。需要在实际 Windows PC 安装并启动确认；真实 ChatGPT 登录态 UI、代理、新旧回复隔离和滚动区警告仍需要人工端到端测试。
- 0.1.12 应用行为版本未改变。本轮修改仅包括源码清单/换行、Windows 构建命令和 Actions 发布链路。


## v0.1.13 — 修复助手自定义结束标记漏检

用户报告将标记设为 `本轮完成` 后，助手回复出现标记却不触发轮换。根因是 `analyzeAssistantCompletionSnapshot` 只检查本轮新增助手 DOM 节点中的最后一条；ChatGPT 若在带标记的回复后插入空白/辅助助手节点，之前的标记就被忽略。

修复后会从新消息列表末尾向前查找命中标记的助手回复，仍按提交前 baseline 排除旧消息；命中时若仍在生成，日志明确提示正在等待；生成停止后提示稳定性复核。新增回归测试包括精确的 `本轮完成` 场景及旧消息隔离。版本升至 0.1.13。已由 GitHub Actions run `42392748703` 验证 34/34 测试、11/11 语法检查、18 项 SHA-256 清单、Windows x64 NSIS 构建与正式 Release 全部成功。


## v0.1.13 Release 最终结果

- Release：https://github.com/xiaobei206/GPT-Session-Rotator/releases/tag/v0.1.13
- Actions run `42392748703`：`Test and build Windows installer` 与 `Publish GitHub Release` 两个 Job 均成功。
- `npm test`：34 passed / 0 failed；11 个 JS/CJS 文件 `node --check` 通过；18 项源码 SHA-256 清单通过。
- Windows NSIS：`GPT.Session.Rotator-0.1.13-Setup.exe`，102,026,276 bytes，SHA-256 `3cd3ad715a0f5fd6a11f71bd024f2de13baf3b46a3a710ae50ec8ed78af36587`；blockmap 106,082 bytes，SHA-256 `4eade552c8b22325a7b8f444cb52beab300641ae29e0c643fb2615c07253cefe`。
- 未配置 Authenticode 签名，使用 Electron 默认图标；需要用户在实际 Windows PC 安装和启动。真实 ChatGPT UI 的完整验证仍需人工确认。


## v0.1.14 本轮修复与验证状态 — 2026-11-08

- **代码提交：** `fa449d80b13af4b6c32435b6d3a78a15a5ca2b2c`，已推送至 `main`。
- **漏检路径：** ChatGPT 提交前预先创建空助手 DOM 节点，提交后在同一节点填入本轮回答；仅按基线 ID 排除节点会误把当前回答当作旧消息。
- **修复：** 基线新增 `emptyIds`，仅允许提交前为空的节点在提交后填充时参与标记匹配。提交前已有正文的历史节点仍排除；只保留 ID，不保存历史回复正文。
- **可观测性：** 新增“结束回显扫描”事件，报告助手节点数；原有“结束回显已识别”（仍生成）/“结束回显待确认”（生成结束待稳定轮询）/“任务结束回显”（已触发）用于区分状态。
- **回归测试：** 新增空占位节点复用成功用例，以及已有正文历史节点仍排除用例。
- **CI：** Actions run `42397308234` 已通过版本元数据、18 项源码 SHA-256、npm install、单元测试和 11 个 JS/CJS 语法检查；NSIS 构建正在执行（以实时 Actions 最终结论为准）。
- **人工验证：** 尚未在用户 Windows 设备及真实 ChatGPT 登录态中端到端验证。若安装后仍未轮换，需查看“回显监测基线”“结束回显扫描”“结束回显已识别/待确认”这几类日志确定具体阶段。


## v0.1.14 正式发布结果 — 2026-11-08

- Release：https://github.com/xiaobei206/GPT-Session-Rotator/releases/tag/v0.1.14
- Actions run：`42397308234`，Build 和 Publish 两个 Job 均成功。
- 自动测试：36 passed / 0 failed；JS/CJS 语法检查：11 个文件通过；源码清单：18 项全部通过。
- EXE：`GPT.Session.Rotator-0.1.14-Setup.exe`，102,026,649 bytes；SHA-256 `430eecd0f9c13be8fb15bad27652eaf96fea4135c34d8363a2221f7a6751e8f6`。
- blockmap：106,083 bytes；SHA-256 `67481615298a55b13413813d7c6c7929dd0e0e63d7945b122300e6786a697ca8`。
- 安装包未配置 Authenticode 签名；需用户 Windows 机器完成实际安装启动和 ChatGPT 登录态端到端验证。
