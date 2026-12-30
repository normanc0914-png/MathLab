'use strict';
// Each nested branch owns the total width of its children. CSS joins their centers.
function paint(container, root, selected, select, focusNode) {
  let target;
  function branch(node) {
    const block = document.createElement('div');
    block.className = 'branch';
    const prime = !pairsOf(node.value).length;
    const active = select && !node.children && !prime;
    const label = document.createElement(active ? 'button' : 'span');
    label.className = 'node ' + (prime ? 'hit' : selected === node ? 'checking' : 'tested');
    label.textContent = node.value;
    if (node === focusNode) target = label;
    if (active) label.onclick = () => select(node);
    block.append(label);
    if (node.children) {
      const fork = document.createElement('div');
      fork.className = 'fork';
      fork.append(...node.children.map(branch));
      block.append(fork);
    }
    return block;
  }
  container.replaceChildren(branch(root));
  target = container.querySelector('.checking') || target;
  if (target) {
    const rect = target.getBoundingClientRect();
    const box = container.getBoundingClientRect();
    container.scrollLeft += rect.left - box.left - (box.width - rect.width) / 2;
    container.scrollTop += rect.top - box.top - (box.height - rect.height) / 2;
  }
}
