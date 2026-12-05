'use strict';

const form = document.getElementById('workspaceNameForm');
const nameInput = document.getElementById('workspaceName');
const errorMessage = document.getElementById('error');
const createButton = document.getElementById('createButton');

window.rotator.onWorkspaceNameError(message => {
  errorMessage.textContent = message || '工作区名称无效。';
  createButton.disabled = false;
  nameInput.focus();
});

nameInput.addEventListener('input', () => {
  errorMessage.textContent = '';
});

form.addEventListener('submit', event => {
  event.preventDefault();
  const name = nameInput.value.trim();
  if (!name) {
    errorMessage.textContent = '请输入工作区名称。';
    nameInput.focus();
    return;
  }
  createButton.disabled = true;
  window.rotator.submitWorkspaceName(name);
});

document.getElementById('cancelButton').addEventListener('click', () => {
  window.rotator.cancelWorkspaceName();
});

window.addEventListener('keydown', event => {
  if (event.key === 'Escape') window.rotator.cancelWorkspaceName();
});
