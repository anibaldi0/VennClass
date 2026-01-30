// vennclass/js/utils/dom_util.js

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

export function el(tagName, { className, text } = {}) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (typeof text === "string") node.textContent = text;
  return node;
}
