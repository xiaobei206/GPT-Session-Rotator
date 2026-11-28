'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { extractEditableText } = require('../src/composer-text.cjs');

function text(value) {
  return { nodeType:3, nodeValue:value };
}

function element(tagName, ...childNodes) {
  return {
    nodeType:1,
    tagName,
    childNodes,
    getAttribute(name) { return null; }
  };
}

test('paragraph boundaries are reconstructed as one line break instead of duplicate innerText separators', () => {
  const lines = Array.from({ length:13 }, (_, index) => 'prompt line ' + (index + 1));
  const expected = lines.join('\n');
  const editor = element('DIV', ...lines.map(line => element('P', text(line))));
  const actual = extractEditableText(editor);
  assert.equal(actual, expected);
  assert.equal(actual.length, expected.length);
});

test('empty paragraphs preserve intentional blank lines', () => {
  const editor = element(
    'DIV',
    element('P', text('first')),
    element('P'),
    element('P', text('third'))
  );
  assert.equal(extractEditableText(editor), 'first\n\nthird');
});

test('nested blocks and BR elements do not create duplicate separators', () => {
  const editor = element(
    'DIV',
    element('DIV', element('P', text('first'), element('BR'), text('continued'))),
    element('DIV', element('P', text('second')))
  );
  assert.equal(extractEditableText(editor), 'first\ncontinued\nsecond');
});

test('aria-hidden descendants are excluded from the editable text', () => {
  const editor = element('DIV', element('P', text('the prompt')));
  const decoration = {
    nodeType:1,
    tagName:'SPAN',
    childNodes:[text('hidden decoration')],
    getAttribute(name) { return name === 'aria-hidden' ? 'true' : null; }
  };
  editor.childNodes[0].childNodes.push(decoration);
  assert.equal(extractEditableText(editor), 'the prompt');
});
