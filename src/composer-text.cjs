'use strict';

// Reconstruct text from the editable DOM tree instead of Element.innerText.
// innerText inserts browser-generated separators between block elements; those
// separators can make a correct multiline prompt appear longer than it is.
function extractEditableText(root) {
  const blockTags = new Set(['ADDRESS','ARTICLE','BLOCKQUOTE','DD','DIV','DL','DT','FIELDSET','FIGCAPTION','FIGURE','H1','H2','H3','H4','H5','H6','LI','OL','P','PRE','SECTION','UL']);

  function read(node, isRoot = false) {
    if (!node) return '';
    if (node.nodeType === 3) return String(node.nodeValue ?? '');
    if (node.nodeType !== 1) return '';

    const tag = String(node.tagName ?? '').toUpperCase();
    if (tag === 'BR') return '\n';
    if (!isRoot && typeof node.getAttribute === 'function' && node.getAttribute('aria-hidden') === 'true') return '';

    const children = Array.from(node.childNodes || []);
    let value = children.map(child => read(child, false)).join('');
    if (!isRoot && blockTags.has(tag) && !value.endsWith('\n')) value += '\n';
    return value;
  }

  return read(root, true)
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/\n+$/g, '');
}

module.exports = { extractEditableText };
