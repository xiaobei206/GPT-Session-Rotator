'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'src', 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'src', 'style.css'), 'utf8');
const renderer = fs.readFileSync(path.join(root, 'src', 'renderer.js'), 'utf8');
const main = fs.readFileSync(path.join(root, 'src', 'main.cjs'), 'utf8');
const preload = fs.readFileSync(path.join(root, 'src', 'preload.cjs'), 'utf8');
const settings = fs.readFileSync(path.join(root, 'src', 'settings.cjs'), 'utf8');
const workspaceNameHtml = fs.readFileSync(path.join(root, 'src', 'workspace-name.html'), 'utf8');
const workspaceNameScript = fs.readFileSync(path.join(root, 'src', 'workspace-name.js'), 'utf8');

test('start/stop controls stay outside the independently scrollable settings region', () => {
  const toolbarStart = html.indexOf('<div class="controls-toolbar">');
  const scrollStart = html.indexOf('<div class="settings-scroll" id="settingsScroll">');
  const logsStart = html.indexOf('<section class="logs">');

  assert.notEqual(toolbarStart, -1, 'fixed controls toolbar should exist');
  assert.notEqual(scrollStart, -1, 'settings scroll region should exist');
  assert.ok(scrollStart > toolbarStart, 'scroll region follows the fixed toolbar');
  assert.ok(logsStart > scrollStart, 'scroll region is in the left controls card');

  for (const id of ['startBtn', 'stopBtn', 'reloadBtn', 'promptJumpBtn']) {
    const position = html.indexOf(`id="${id}"`);
    assert.ok(position > toolbarStart && position < scrollStart, `${id} must remain outside the scroll region`);
  }

  for (const id of ['proxyEnabled', 'thinkingEnabled', 'githubRepository', 'githubPollInterval', 'githubToken', 'assistantCompletionMarker', 'prompt']) {
    const position = html.indexOf(`id="${id}"`);
    assert.ok(position > scrollStart && position < logsStart, `${id} must live in the scroll region`);
  }
});

test('GitHub repository can be edited and applied without restarting the app', () => {
  assert.ok(html.includes('id="githubRepository" type="text" maxlength="2048" value="Arlene206/padavan-4.4-2"'), 'the input should default to the current monitored repository');
  assert.match(html, /按 Enter 或移开焦点立即保存并生效/);
  assert.match(renderer, /\$\('githubRepository'\)\.addEventListener\('change'/);
  assert.match(renderer, /window\.rotator\.setGithubRepository\(requested\)/);
  assert.match(preload, /setGithubRepository: repository => ipcRenderer\.invoke\('settings:github-repository', repository\)/);
  assert.match(main, /ipcMain\.handle\('settings:github-repository'/);
  assert.match(main, /result\.repositoryRevision !== githubRepositoryRevision/);
  assert.match(main, /scheduler\.githubMonitorState = createGithubMonitorState\(\)/);
  assert.match(css, /\.github-repository-row\{/);
});

test('settings pane scrolls vertically and the prompt editor remains usable', () => {
  assert.match(css, /\.settings-scroll\{[^}]*overflow-y:auto/);
  assert.match(css, /\.settings-scroll\{[^}]*min-height:0/);
  assert.match(css, /\.controls-toolbar\{[^}]*flex:0 0 auto/);
  assert.match(css, /\.prompt-label\+textarea\{[^}]*min-height:100px/);
  assert.match(css, /\.prompt-label\+textarea\{[^}]*resize:vertical/);
  assert.match(renderer, /\$\('promptJumpBtn'\)\.addEventListener\('click'/);
  assert.match(renderer, /promptBox\.scrollIntoView\(\{ behavior:'smooth', block:'center' \}\)/);
});


test('workspace controls are present in the application header', () => {
  assert.match(html, /id="currentProfileName"/);
  assert.match(html, /id="openProfileSelect"/);
  assert.match(html, /id="newProfileBtn"/);
  assert.match(preload, /listProfiles/);
  assert.match(preload, /createAndOpenProfile/);
});


test('ChatGPT automation avoids foreground keyboard injection and supports minimization', () => {
  assert.doesNotMatch(main, /\.sendInputEvent\s*\(/, 'automation must not inject OS-level keyboard events');
  assert.doesNotMatch(main, /\bwc\.focus\s*\(\s*\)/, 'automation must not focus the embedded view through Electron');
  assert.match(main, /function fillComposerInPage\(text\)/, 'prompt entry happens inside the web page');
  assert.match(main, /fillComposerInPage\.toString\(\)/, 'the page-side editor is executed in the embedded ChatGPT page');
  assert.match(main, /document\.execCommand\('insertText'/, 'contenteditable editing uses an in-page editing transaction');
  assert.match(main, /backgroundThrottling:\s*false/, 'background page timers must remain unthrottled');
  assert.match(main, /text-verification-failed/, 'failed prompt verification blocks submission');
  assert.match(main, /no-send-button/, 'missing send-button discovery has no Enter fallback');
  assert.match(html, /后台运行/);
  assert.match(html, /可最小化窗口/);
  assert.match(html, /关闭主窗口会退出当前工作区/);
});


test('editable preferences are saved locally and restored when the app reopens', () => {
  assert.match(settings, /function loadApplicationPreferences\(settingsPath\)/);
  assert.match(settings, /function saveApplicationPreferences\(settingsPath, patch\)/);
  assert.match(settings, /prompt:savedPrompt/);
  assert.match(settings, /customIntervalMinutes/);
  assert.match(main, /loadApplicationPreferences\(settingsPath\)/);
  assert.match(main, /applicationPreferences,/);
  assert.match(main, /settings:application-preferences/);
  assert.match(preload, /saveApplicationPreferences: preferences => ipcRenderer\.invoke\('settings:application-preferences', preferences\)/);
  assert.match(renderer, /promptBox\.addEventListener\('input'/);
  assert.match(renderer, /scheduleApplicationPreferenceSave\(0\)/);
  assert.match(renderer, /applyApplicationPreferences\(status\.applicationPreferences\)/);
  assert.match(html, /设置自动保存到本机/);
  assert.match(html, /自动保存在本机/);
});


test('multiline composer verification uses normalized DOM text and failed sends retry quickly', () => {
  assert.match(main, /extractEditableText\(editor\)/, 'contenteditable text must be reconstructed from DOM nodes');
  assert.match(main, /extractEditableText\.toString\(\)/, 'the text extractor is injected into the page');
  assert.match(main, /SEND_FAILURE_RETRY_DELAY_MS\s*=\s*60_000/, 'failed sends must not wait the full user interval');
  assert.match(main, /发送失败重试/, 'the user is notified that the app will retry');
  assert.match(main, /cycleWaitMs/, 'the wait scheduler uses the failed-send retry interval');
});


test('workspace name entry uses a native modal window above the embedded BrowserView', () => {
  assert.doesNotMatch(html, /<dialog id="workspaceDialog"/, 'the main BrowserWindow must not render the name form behind BrowserView');
  assert.match(main, /function requestWorkspaceName\(parentWindow\)/, 'the main process owns the native name window');
  assert.match(main, /parent:parentWindow,[\s\S]*?modal:true/, 'the name window must be a modal child of the main window');
  assert.match(main, /profiles:request-name/, 'the main window can request the native modal');
  assert.match(main, /profiles:name-submit/, 'the modal can submit its name through an isolated IPC channel');
  assert.match(preload, /requestWorkspaceName: \(\) => ipcRenderer\.invoke\('profiles:request-name'\)/);
  assert.match(preload, /submitWorkspaceName: name => ipcRenderer\.send\('profiles:name-submit', name\)/);
  assert.match(renderer, /await window\.rotator\.requestWorkspaceName\(\)/, 'the create button waits for the native modal result');
  assert.match(workspaceNameHtml, /id="workspaceName"/);
  assert.match(workspaceNameScript, /submitWorkspaceName\(name\)/);
  assert.match(workspaceNameScript, /cancelWorkspaceName\(\)/);
  assert.match(main, /normalizeProfileName\(requestedName\)/, 'the main process validates the requested name');
  assert.match(main, /await openProfileProcess\(profile\.id\)/, 'profile creation still waits for the independent process to spawn');
});

