'use strict';

const byId = id => document.getElementById(id);
const sortedLeaves = root => leaves(root).map(node => node.value).sort((a, b) => a - b);
const superscript = power => String(power).replace(/\d/g, digit => '⁰¹²³⁴⁵⁶⁷⁸⁹'[digit]);
function multiplicities(list) {
  const counts = {};
  for (const p of list) counts[p] = (counts[p] || 0) + 1;
  return Object.entries(counts);
}
function powersOf(list) {
  return multiplicities(list).map(([p, e]) => p + (e > 1 ? superscript(e) : '')).join(' × ');
}

function bindInput(id, group, error, update, max = 10000) {
  const input = byId(id);
  function read() {
    const value = input.value.trim();
    const valid = /^\d+$/.test(value) && +value >= 2 && +value <= max;
    input.setAttribute('aria-invalid', !valid);
    byId(error).textContent = valid ? '' : +value === 1 ?
      '1 没有质因数，不能进行质因数分解。' : '请输入 2～' + max + ' 的整数。';
    for (const item of byId(group).children) {
      item.setAttribute('aria-pressed', valid && +value === +item.textContent);
    }
    update(valid ? +value : 0);
  }
  input.oninput = read;
  for (const button of byId(group).children) {
    button.onclick = () => { input.value = button.textContent; read(); };
  }
  read();
}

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

let root, selected, historyNodes, manual = false, growth = null;
const grow = byId('grow');
function stopTree() {
  clearInterval(growth);
  growth = null;
}
function drawTree() {
  const choices = byId('choices');
  const prompt = byId('prompt');
  choices.replaceChildren();
  byId('undo').disabled = !historyNodes.length;
  for (const el of [grow,byId('growStep'),byId('growEnd'),byId('growRate')]) el.hidden = manual;
  byId('growStep').disabled = byId('growEnd').disabled = !root;
  grow.disabled = !root;
  grow.textContent = growth === null ? (historyNodes.length ? '继续分解' : '开始分解') : '暂停分解';
  if (!root) {
    byId('forest').replaceChildren();
    prompt.textContent = '';
    return;
  }
  const pending = leaves(root).find(node => pairsOf(node.value).length);
  if (!manual) selected = pending;
  paint(byId('forest'), root, selected, manual ? node => {
    selected = node;
    drawTree();
  } : null, historyNodes.at(-1));
  if (!pending) {
    stopTree();
    byId('growStep').disabled = byId('growEnd').disabled = grow.disabled = true;
    grow.textContent = '已完成';
    const list = sortedLeaves(root);
    const product = list.reduce((a, b) => a * b, 1);
    prompt.textContent = (list.length === 1 ? '它本身就是质数。' : '') +
      list.join(' × ') + ' = ' + product + '　指数形式　' + powersOf(list) +
      (product === root.value ? '　✓ 与原数相等' : '　乘积不符');
  } else if (!manual) {
    prompt.textContent = '下一步　' + pending.value + ' = ' + pairsOf(pending.value)[0].join(' × ') +
      '，左边是它的最小质因数。';
  } else if (!selected) {
    prompt.textContent = '点击任意尚未拆开的合数节点，选择一种拆法。';
  } else {
    prompt.textContent = '把 ' + selected.value + ' 拆成哪两个因数？';
    for (const pair of pairsOf(selected.value)) {
      const button = document.createElement('button');
      button.textContent = pair.join(' × ');
      button.onclick = () => divide(pair[0]);
      choices.append(button);
    }
  }
}
function divide(a) {
  if (selected && splitNode(selected, a)) historyNodes.push(selected);
  selected = null;
  drawTree();
}
function restartTree(value) {
  stopTree();
  root = value ? { value } : null;
  selected = null;
  historyNodes = [];
  drawTree();
}
function growOne() {
  divide(pairsOf(selected.value)[0][0]);
}
function runTree() {
  stopTree();
  growth = setInterval(growOne, 950 / +byId('growSpeed').value);
}
byId('growSpeed').onchange = () => { if (growth !== null) runTree(); };
byId('growStep').onclick = () => { stopTree(); growOne(); };
byId('growEnd').onclick = () => {
  stopTree();
  while (selected) growOne();
};
grow.onclick = () => {
  if (growth !== null) {
    stopTree();
    drawTree();
  } else {
    runTree();
    growOne();
  }
};
byId('undo').onclick = () => {
  stopTree();
  const node = historyNodes.pop();
  delete node.children;
  selected = node;
  drawTree();
};
byId('restart').onclick = () => {
  if (!root) byId('treeN').value = '360';
  byId('treeN').oninput();
};
for (const mode of byId('modes').children) {
  mode.onclick = () => {
    manual = mode === byId('modes').lastElementChild;
    for (const option of mode.parentElement.children) option.setAttribute('aria-pressed', option === mode);
    restartTree(root?.value);
  };
}
bindInput('treeN', 'treeQuick', 'treeError', restartTree);

function routes() {
  const lists = ['left', 'right'].map((id, index) => {
    const tree = { value: 60 };
    splitNode(tree, +byId(id).value);
    function complete(node) {
      const pair = pairsOf(node.value)[0];
      if (pair && splitNode(node, pair[0])) node.children.forEach(complete);
    }
    tree.children.forEach(complete);
    paint(byId(index ? 'second' : 'first'), tree);
    const list = sortedLeaves(tree);
    byId('sorted' + (index + 1)).textContent = list.join(' × ') + ' = ' + powersOf(list);
    return list;
  });
  byId('same').textContent = lists[0].join() === lists[1].join() ?
    '排序后完全相同。2 出现两次，3 和 5 各出现一次。' : '两条路线的结果不同。';
}
for (const id of ['left', 'right']) {
  for (const pair of pairsOf(60)) byId(id).add(new Option(pair.join(' × '), pair[0]));
  byId(id).value = id === 'left' ? '6' : '4';
  byId(id).onchange = routes;
}
routes();

// Short division, code and monitor share a single trace cursor.
const play = byId('play');
const method = byId('method');
const speed = byId('speed');
let originalN, frames, result, cursor, source, python = false, timer = null;
function pause() {
  clearInterval(timer);
  timer = null;
}
function showCode() {
  const lines = originalN ? factorCode(originalN, method.value === 'B', python) : [];
  source = lines.map(line => line[1]).join('\n');
  byId('code').replaceChildren(...lines.map(([key, text]) => {
    const line = document.createElement('span');
    line.dataset.key = key;
    line.textContent = text;
    return line;
  }));
  byId('notice').textContent = '';
  render();
}
function render() {
  const frame = frames[cursor];
  const done = frame?.key === 'done';
  if (done) pause();
  play.disabled = byId('copy').disabled = !originalN;
  byId('step').disabled = byId('finish').disabled = !originalN || done;
  byId('back').disabled = cursor < 1;
  play.textContent = timer !== null ? '暂停实验' : cursor && !done ? '继续实验' : '开始实验';
  for (const id of ['ladder', 'answer', 'variables', 'process', 'extracted']) byId(id).replaceChildren();
  if (!frame) return;
  const { key, n, i, remainder, count, size, dividend, divisor } = frame;
  for (const line of byId('code').children) line.classList.toggle('active', line.dataset.key === key);
  const list = result.factors.slice(0, size);
  let remaining = originalN;
  const ladder = byId('ladder');
  for (const p of list) {
    const row = document.createElement('div');
    row.innerHTML = '<b>' + p + '</b><span>' + remaining + '</span>';
    ladder.append(row);
    remaining /= p;
  }
  ladder.insertAdjacentHTML('beforeend', '<div><b></b><strong>' + remaining + '</strong></div>');
  const division = dividend + ' ÷ ' + divisor + ' = ' + Math.floor(dividend / divisor) + ' 余 ' + remainder;
  const messages = {
    init: '从最小的质数 2 开始试除。',
    loop: '检查 ' + n + ' 能否被 ' + i + ' 整除。',
    first: division,
    test: division + (remainder === 0 ? '，可以提取。' : '，换下一个候选数。'),
    take: division + '，记下 ' + i + '，用商继续试除。',
    repeat: division + '，再次检验同一个因数。',
    next: '候选数更新为 ' + i + '，检查循环条件。',
    last: '剩余的 ' + dividend + ' 必为质数，直接记下它。' + dividend + ' ÷ ' + divisor + ' = 1，无需取模。',
    done: '剩余数字为 1，分解完成。'
  };
  byId('process').textContent = messages[key];
  byId('variables').textContent = 'originalN = ' + originalN + '　n = ' + n + '　i = ' + i +
    '　余数 = ' + (remainder ?? '—') + '　取模 ' + count + ' 次';
  byId('extracted').textContent = '质因数列表　[' + list.join(', ') + ']　' +
    multiplicities(list).map(([p, e]) => p + ' 出现 ' + e + ' 次').join('，');
  if (done) byId('answer').textContent = originalN + ' = ' + list.join(' × ') + '　指数形式　' + powersOf(list);
}
function reset(value) {
  pause();
  originalN = value;
  cursor = 0;
  frames = [];
  const optimized = method.value === 'B';
  byId('hint').textContent = optimized ?
    '只在 i ≤ n ÷ i 时开始试除新的候选数，避免 i × i 溢出。重复提取当前因数，最后记下大于 1 的剩余质数。' :
    '从 2 开始逐个试除。每次整除后，用同一个数再试，直到不能整除。大质数可直接看结果。';
  if (value) result = factorize(value, optimized, frames);
  showCode();
}
function advance() {
  cursor++;
  render();
}
function schedule() {
  pause();
  timer = setInterval(advance, 450 / +speed.value);
}
play.onclick = () => {
  if (timer !== null) {
    pause();
    render();
  } else {
    if (cursor === frames.length - 1) cursor = 0;
    schedule();
    advance();
  }
};
byId('step').onclick = () => { pause(); advance(); };
byId('back').onclick = () => { pause(); cursor--; render(); };
byId('finish').onclick = () => { cursor = frames.length - 1; render(); };
byId('reset').onclick = () => {
  if (!originalN) byId('number').value = '360';
  byId('number').oninput();
};
speed.onchange = () => { if (timer !== null) schedule(); };
method.onchange = () => reset(originalN);
for (const button of byId('languages').querySelectorAll('button:not(#copy)')) {
  button.onclick = () => {
    python = button.textContent === 'Python';
    for (const item of button.parentElement.querySelectorAll('button:not(#copy)')) {
      item.setAttribute('aria-pressed', item === button);
    }
    pause();
    showCode();
  };
}
byId('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(source);
    byId('notice').textContent = '已复制代码';
  } catch {
    const area = document.createElement('textarea');
    area.value = source;
    byId('notice').replaceChildren('请选择并复制下方代码', area);
    area.select();
  }
};
bindInput('number', 'quick', 'error', reset);

// Each exponent stays small. All prime powers and their product use BigInt.
const sliders = bases.map((p, index) => {
  const label = document.createElement('label');
  label.innerHTML = '<b>' + p + '</b><input type="range" min="0" max="5" aria-label="' + p +
    ' 的指数" value="' + [3, 2, 1, 0, 0][index] + '"><output></output>';
  byId('sliders').append(label);
  const slider = label.querySelector('input');
  slider.oninput = calculate;
  return slider;
});
function calculate() {
  const powers = sliders.map(slider => {
    slider.nextElementSibling.value = slider.value;
    return +slider.value;
  });
  byId('powers').textContent = bases.map((p, i) => p + superscript(powers[i])).join(' × ');
  byId('product').textContent = '= ' + buildInteger(powers).toString();
  byId('metrics').textContent = '不同质因数 ' + powers.filter(Boolean).length + ' 个，含重复项共 ' +
    powers.reduce((a, b) => a + b) + ' 个';
  const choices = powers.map(e => e + 1);
  byId('divisors').textContent = '正因数个数　' + choices.join(' × ') + ' = ' + choices.reduce((a, b) => a * b);
}
byId('clear').onclick = () => { sliders.forEach(s => s.value = 0); calculate(); };
byId('random').onclick = () => { sliders.forEach(s => s.value = Math.floor(Math.random() * 6)); calculate(); };
calculate();

function compare(value) {
  const bars = byId('bars');
  bars.replaceChildren();
  if (!value) return;
  const results = [factorize(value, false), factorize(value, true)];
  results.forEach(({ count, factors }, index) => {
    const ratio = count / results[0].count;
    const card = document.createElement('div');
    card.innerHTML = '<div class="row"><strong>' + (index ? 'B · 平方根优化法' : 'A · 基础试除法') +
      '</strong><span>' + powersOf(factors) + '</span><small>最坏 ' + (index ? 'O(√n)' : 'O(n)') +
      '</small></div><div class="track"><div style="width:' + ratio * 100 + '%"></div></div><b>' +
      count.toLocaleString('zh-CN') + ' 次取模</b>　' +
      (index ? '减少 ' + ((1 - ratio) * 100).toFixed(2) + '%' : '基准');
    bars.append(card);
  });
}
bindInput('large', 'samples', 'warning', compare, 1000000);

window.addEventListener('pagehide', () => {
  stopTree();
  pause();
  drawTree();
  render();
});
