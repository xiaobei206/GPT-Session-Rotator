# Testing and Release Checklist

## Fast local test pass (no external npm packages required)

From repository root with a supported Node.js installation:

```powershell
node --check src/main.cjs
node --check src/preload.cjs
node --check src/renderer.js
node --check src/settings.cjs
node --check src/github-monitor.cjs
node --check src/assistant-completion.cjs
node --check src/conversation-limit.cjs
npm test
```

The test suite uses Node's built-in test runner and should not need an Electron install. `npm test` invokes `node --test`.

## Regression areas

- Assistant marker defaults, normalization, disable behavior, and UI-configurable persistence.
- A new assistant reply after submit can trigger; an empty assistant placeholder present at baseline can trigger only after it is populated; populated old assistant messages and user-prompt echoes cannot.
- Marker detection does not confirm while ChatGPT is still generating; a stable post-generation poll is required.
- Main-area scanning only; content below the viewport does not get rejected by a viewport-only visibility check.
- Chinese/Traditional Chinese/English conversation-length wording; red text or red frame evidence; no false positives for usage quotas, oversized user prompts, or sidebar controls.
- Length warning needs five continuous seconds; warning disappearance, changes, and long observation gaps reset the timer.
- GitHub polling offers 90/120/150/180 seconds without a token and additionally 30 seconds only when authenticated; default is 90 seconds. Invalid or unauthenticated 30-second choices are rejected.
- Authenticated commit requests add a Bearer header; unauthenticated requests do not. Token persistence uses safeStorage encryption, never plaintext settings; unavailable encryption fails closed. Token clearing and HTTP 401 fallback return polling to 90 seconds.
- Token save/clear IPC results use the same `githubTokenConfigured` / `githubTokenRejected` keys as the initial status query, so the 30-second option, clear button, and status label update immediately.
- Unchanged successful polls emit a `GitHub轮询检查` heartbeat with short SHA, GitHub-Date-based commit age, monitor state, auth mode, and threshold; neither Token nor commit body may enter the log.
- Changing the poll interval reschedules the active poll cadence. Quiet-threshold default/range and immediate re-evaluation are also checked.
- Existing SHA at startup is baseline only; new SHA is eligible; GitHub Date is required; failed requests do not trigger; next SHA resets candidate.
- Repository setting accepts `owner/repo`, full GitHub URLs, and `/commits/main` page URLs; invalid/non-GitHub URLs are rejected and the setting persists across launches.
- The normal commit poller and startup Actions gate both construct API URLs from the same repository setting. A live repository change resets the new target's SHA baseline and stale results from an old request cannot rotate the session.
- Settings persist and invalid values are rejected.

## UI layout regression checks

- The Start, Stop, Refresh GPT, and prompt-shortcut controls must remain outside the scrollable settings container.
- Proxy, Think, GitHub settings, completion marker, and the fixed prompt must remain inside the independent settings scroll region.
- The settings region must use vertical scrolling with `min-height:0` in its flex layout; the fixed prompt must be resizable and the shortcut must scroll/focus it.
- Small panel heights must not reduce the prompt below its minimum editable height or hide the fixed action toolbar.

## Windows installer build

On Windows with network access and npm configured:

```powershell
npm install
npm test
npm run dist:win
```

Expected NSIS output should be in `dist/` with a name matching the current `package.json` version, such as `GPT Session Rotator-0.1.16-Setup.exe`. Confirm the actual artifact name from build output; do not assume it exists.

Perform a clean install/launch test and, for an upgrade test, verify that application user data (including the embedded ChatGPT session and counters) is not inadvertently erased. Do not include user data or settings in the installer package.

## Release checklist

- [ ] Reproduce the target defect and document its root cause.
- [ ] Add/update regression tests.
- [ ] Increment `package.json`, `VERSION`, UI version display, startup version string, and `CHANGELOG.md` consistently for app releases.
- [ ] Update `README.md` and `docs/SESSION-HANDOFF.md` if behavior/status changes.
- [ ] Append a complete `docs/DEVELOPMENT-LOG.md` entry in the same commit.
- [ ] Regenerate `SOURCE-MANIFEST.sha256` from repository-root-relative files.
- [ ] Run all syntax checks, `npm test`, `git diff --check`, and review the diff.
- [ ] Build Windows NSIS package in a suitable environment and record the exact result; if not done, state this explicitly.
- [ ] Verify the GitHub Actions run if CI is configured.
- [ ] Push non-forcefully, then verify remote `main` SHA and key files.
- [ ] Manually run the app against ChatGPT for completion marker, length warning, and fallback behavior.
- [ ] Keep the log truthful about what was and was not tested.


## Startup GitHub Actions gate

- Starting automation checks queued/active workflow runs whose head branch is `main` in `xiaobei206/padavan-4.4-2`. Workflow statuses `queued`, `in_progress`, `waiting`, `pending`, and `requested` block a new ChatGPT cycle; completed runs do not block regardless of conclusion.
- Recheck every 60 seconds. The gate timeout is the same duration selected as the maximum-wait interval when Start is pressed. A timeout or repeated API failure logs a warning and proceeds; the gate must never loop indefinitely.
- Stop cancels the gate. A stopped gate must not launch the first cycle, even if its previous API request completes later.
- Each Actions API request has a 15-second timeout. If an optional PAT lacks Actions permission, retry the public repository request without authentication rather than treating the PAT as invalid.
- Test the no-active-runs fast path, active-run filtering by main branch/status, active-to-completed release, hard deadline on stuck runs/API errors, and Stop cancellation. Logs may include workflow name, run ID/status and short SHA only; never include commit titles/bodies, tokens, or response payloads.


## Verified v0.2.4 release record

- Release `v0.2.4`: https://github.com/xiaobei206/GPT-Session-Rotator/releases/tag/v0.2.4 (Release ID `438674136`, published 2026-11-09).
- Final Actions run `42549434934`: success for both Windows build and Release jobs; 60/60 tests; 22 manifest entries; JavaScript syntax checks; x64 NSIS installer and artifact upload.
- Installer SHA-256: `f1b1367ddd2e707590f5694995a064ba26f8913bc0beae4534e4fc06adc5967f`; blockmap SHA-256: `f54ec2a97ead4febe4173b30e994cfff2732b710e5598f9c658e95f4a9b68df4`.
- Remaining manual gate: install/upgrade on the user's Windows device, preserve existing `settings.json` and embedded ChatGPT session, verify DPAPI Token persistence, then test repository hot switching during polling and during the startup Actions gate.


## Multi-workspace regression checks — v0.3.0

- The default workspace resolves to the exact pre-upgrade Electron userData path and persist:gpt-session-rotator partition.
- Additional workspace IDs are validated against path traversal and resolve to distinct data directories and persistent session partitions.
- Workspace registry loading always includes the stable default workspace; new profiles persist with a unique ID and normalized display name.
- Environment/argument profile selection falls back to the default workspace when invalid.
- The UI can list/open existing workspaces and create a new independent workspace.
- Manual Windows acceptance: open two workspaces, sign in to different ChatGPT accounts, set different GitHub repository targets and optional tokens, start both loops, verify their logs/timers continue independently, close one window and confirm the other keeps running.


## Minimized background automation acceptance test (v0.3.2)

1. On Windows, install the v0.3.2 NSIS package and sign in to ChatGPT in the default workspace.
2. Configure a harmless test prompt and start one cycle.
3. Minimize GPT Session Rotator immediately after starting. Continue using another foreground application; the Rotator must not pull focus, type into that application, or move the system pointer.
4. Confirm the prompt appears intact in the intended ChatGPT conversation and is submitted through the embedded page's send button.
5. Confirm the timer and page monitors continue while minimized, then restore the application and inspect the short event log.
6. If the composer text cannot be verified or the send button is not found, the app must skip that submission instead of sending a system-level Enter key.

This acceptance test requires a real Windows session and a signed-in ChatGPT page; GitHub Actions unit tests and packaging cannot establish that end-to-end browser behavior.


## Persistent user settings acceptance test (v0.3.3)

1. Enter a multiline fixed prompt with at least two lines and a blank line.
2. Change the wait preset or custom minutes, toggle Think, and set proxy fields; wait for the automatic-save debounce, or move focus away from the edited field.
3. Close GPT Session Rotator normally and relaunch it.
4. Confirm the exact prompt text, wait controls, Think checkbox, and proxy fields are restored.
5. Apply the restored proxy configuration and verify that the embedded ChatGPT page reloads using the saved settings.
6. Open a second named workspace and confirm its prompt and other preferences stay separate from the first workspace.
7. Inspect the local per-workspace `settings.json` if needed. Prompt text is stored as plain text on the local machine; GitHub Token data remains encrypted separately by Electron safeStorage / Windows DPAPI.


## Multiline prompt verification and failed-send retry (v0.3.4)

1. Start with a test prompt containing at least 13 paragraphs and a blank paragraph between two of them.
2. Verify the fill log reports equal expected and actual character counts (line/paragraph separators must not be duplicated by browser-generated `innerText` formatting).
3. Confirm the page send button is clicked and the message appears in the intended ChatGPT conversation.
4. Minimize the app and repeat with the same multiline prompt; it must not inject system-level keyboard events.
5. Force a safe failure in a test environment (for example, use a page without a composer) and confirm the log states that submission was not confirmed and a retry is scheduled after 60 seconds, not after the entire selected 30-minute interval.
6. Confirm the Stop button still cancels the retry wait and that GitHub polling remains active during it.

