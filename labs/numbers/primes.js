'use strict';

const byId = id => document.getElementById(id);
const kind = (n, prime) => n === 1 ? '既不是质数也不是合数' : prime ? '质数' : '合数';
const options = ['暴力枚举法', '平方根优化法', '跳过偶数优化法'];

function choose(group, value) {
  for (const button of byId(group).children) {
    button.setAttribute('aria-pressed', button.textContent === String(value));
  }
}

function bindNumbers(group, input, update) {
  for (const button of byId(group).children) {
    button.onclick = () => {
      byId(input).value = button.textContent;
      update();
    };
  }
  byId(input).oninput = update;
}

function readNumber(id, max, error) {
  const input = byId(id);
  const value = input.value.trim();
  const valid = /^\d+$/.test(value) && +value >= 1 && +value <= max;
  input.setAttribute('aria-invalid', !valid);
  byId(error).textContent = valid ? '' : '请输入 1～' + max + ' 的正整数。';
  return valid ? +value : 0;
}

// Distribution and factor inspection
function factors(n) {
  const list = [];
  for (let i = 1; i <= n; i++) if (n % i === 0) list.push(i);
  return list;
}

function distribution() {
  const grid = byId('grid');
  const limit = +byId('limit').value;
  const selected = +(grid.querySelector('[aria-pressed=true]')?.textContent || 2);
  let primes = 0;
  grid.replaceChildren();
  for (let n = 1; n <= limit; n++) {
    const list = factors(n);
    const prime = list.length === 2;
    if (prime) primes++;
    const cell = document.createElement('button');
    cell.className = n === 1 ? 'one' : prime ? 'prime' : 'composite';
    cell.textContent = n;
    cell.setAttribute('aria-label', n + '，' + kind(n, prime));
    cell.onclick = () => {
      choose('grid', n);
      byId('inspect').innerHTML = '<strong>' + n + ' · ' + kind(n, prime) +
        '</strong><br>正因数（' + list.length + ' 个）<br>' + list.join('、');
    };
    grid.append(cell);
  }
  grid.children[selected <= limit ? selected - 1 : 1].click();
  byId('stats').innerHTML = '质数 <b>' + primes + '</b>　合数 <b>' + (limit - primes - 1) +
    '</b><br>质数占比 <b>' + (100 * primes / limit) + '%</b>';
}

byId('limit').onchange = distribution;
byId('mode').onchange = () => { byId('grid').dataset.mode = byId('mode').value; };
distribution();
byId('mode').onchange();

// One timer and one trace per animation. Language changes keep the cursor.
const play = byId('play');
const step = byId('step');
const algorithm = byId('algorithm');
const speed = byId('speed');
const cells = byId('candidates');
let n, frames, cursor, timer = null, python = false;
let source = '';

function showCode() {
  const lines = n ? sourceLines(n, algorithm.value, python) : [];
  source = lines.map(line => line[1]).join('\n');
  byId('code').replaceChildren(...lines.map(([key, text]) => {
    const line = document.createElement('span');
    line.dataset.key = key;
    line.textContent = text;
    return line;
  }));
  byId('notice').textContent = '';
  highlight();
}

function highlight() {
  const key = frames[cursor]?.key;
  for (const line of byId('code').children) {
    line.classList.toggle('active', line.dataset.key === key || (key === 'hit' && line.dataset.key === 'test'));
  }
}

function pause() {
  clearInterval(timer);
  timer = null;
}

function buttons() {
  const done = cursor === frames.length - 1;
  play.disabled = byId('copy').disabled = !n;
  step.disabled = !n || done;
  play.textContent = timer !== null ? '暂停实验' : cursor < 0 || done ? '开始实验' : '继续实验';
}

function reset() {
  pause();
  cursor = -1;
  frames = [];
  cells.replaceChildren();
  cells.scrollTop = 0;
  n = readNumber('number', 1000, 'error');
  choose('quick', n);
  byId('hint').textContent = {
    A: '从 2 试到 n − 1，遇到能整除的数就停。',
    B: '只检查满足 i × i ≤ n 的数，包括恰好等于平方根的整数。',
    C: '2 是质数。对大于 2 的数先试 2，再从 3 开始只试不超过平方根的奇数。'
  }[algorithm.value];
  byId('process').textContent = n ? '判断 ' + n + '，点击开始或单步执行。' : '';
  byId('variables').textContent = n ? 'n = ' + n + '　取模 0 次' : '';
  byId('answer').textContent = '';
  if (n) {
    trialDivision(n, algorithm.value, frames);
    for (let i = 2; i < n; i++) {
      const possible = algorithm.value === 'A' ||
        (algorithm.value === 'B' ? i * i <= n : i === 2 || (i % 2 && i * i <= n));
      const cell = document.createElement('span');
      cell.className = possible ? 'waiting' : 'skip';
      cell.textContent = i;
      cells.append(cell);
    }
    if (n <= 2) cells.textContent = '没有需要试除的整数';
  }
  showCode();
  buttons();
}

function monitor() {
  const { i, r, flag, count } = frames[cursor];
  byId('variables').textContent = 'n = ' + n + '　i = ' + i + '　余数 r = ' +
    (r ?? (python ? 'None' : '-1')) + '　flag = ' + flag + '　取模 ' + count + ' 次';
}

function advance() {
  const { key, i, r, count, flag } = frames[++cursor];
  const cell = cells.children[i - 2];
  const formula = n + ' % ' + i;
  const expression = formula + ' = ' + r;
  const messages = {
    init: '先判断 n 是否至少为 2。',
    loop: '正在检测 ' + formula,
    mod: expression,
    test: expression + '，不能整除。',
    hit: expression + '，找到因数 ' + i + '，停止试除。',
    next: '更新 i 为 ' + i + '，接下来检查循环条件。',
    result: '检测结束，共取模 ' + count + ' 次。'
  };
  if (key === 'loop') {
    cell.className = 'checking';
    const offset = cell.getBoundingClientRect().top - cells.getBoundingClientRect().top;
    if (offset < 0 || offset + cell.offsetHeight > cells.clientHeight) cells.scrollTop += offset;
  }
  if (key === 'test') cell.className = 'tested';
  if (key === 'hit') {
    cell.className = 'hit';
    for (const item of cells.querySelectorAll('.waiting')) item.className = 'skip';
  }
  if (key === 'hit' || key === 'result') {
    byId('answer').textContent = n + (n === 1 ? ' ' : ' 是') + kind(n, flag) +
      (r === 0 ? '，' + n + ' = ' + i + ' × ' + n / i : '') + '。';
  }
  if (key === 'result') pause();
  byId('process').textContent = key === 'result' && r === 0 ? messages.hit : messages[key];
  monitor();
  highlight();
  buttons();
}

function schedule() {
  pause();
  timer = setInterval(advance, 350 / +speed.value);
}

play.onclick = () => {
  if (timer !== null) {
    pause();
    buttons();
    return;
  }
  if (cursor === frames.length - 1) reset();
  schedule();
  advance();
};
step.onclick = () => { pause(); advance(); };
speed.onchange = () => { if (timer !== null) schedule(); };
algorithm.onchange = reset;
byId('reset').onclick = () => {
  if (!n) byId('number').value = '97';
  reset();
};
bindNumbers('quick', 'number', reset);
for (const button of byId('languages').querySelectorAll('button:not(#copy)')) {
  button.onclick = () => {
    python = button.textContent === 'Python';
    for (const item of byId('languages').querySelectorAll('button:not(#copy)')) {
      item.setAttribute('aria-pressed', item === button);
    }
    showCode();
    if (cursor >= 0) monitor();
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
reset();

// Linear axis. Stagger labels near 1 where several divisors can be close.
function drawAxis(n) {
  choose('examples', n);
  const root = Math.sqrt(n);
  const list = factors(n);
  const left = list.filter(a => a <= root);
  const width = Math.max(520, byId('axis').clientWidth);
  const x = value => 22 + (width - 44) * (value - 1) / (n - 1);
  const green = '#007754';
  const blue = '#215ff9';
  const purple = '#7641cb';
  const labels = [];
  const paths = left.map((a, index) => {
    const b = n / a;
    labels.push('<span><b>' + a + '</b> × ' + b + '</span>');
    const h = 12 + 20 * index;
    if (a === b) return '<circle cx="' + x(a) + '" cy="137" r="13" stroke="' + purple + '"/>';
    return '<path d="M' + x(a) + ' 150 C' + x(a) + ' ' + h + ' ' + x(b) + ' ' + h + ' ' + x(b) + ' 150"/>';
  });
  const lanes = [];
  const ticks = list.map(a => {
    let row = 0;
    while (x(a) - lanes[row] < 26) row++;
    lanes[row] = x(a);
    const color = a < root ? green : a === root ? purple : blue;
    const y = 174 + row * 19;
    return '<g fill="' + color + '"><circle cx="' + x(a) + '" cy="150" r="4"/>' +
      '<path stroke="' + color + '" opacity=".4" d="M' + x(a) + ' 155 V' + (y - 13) + '"/>' +
      '<text x="' + x(a) + '" y="' + y + '" text-anchor="middle">' + a + '</text></g>';
  });
  const label = '√' + n + (Number.isInteger(root) ? ' = ' + root : ' ≈ ' + root.toFixed(2));
  byId('axis').innerHTML = '<svg width="' + width + '" height="' + (174 + lanes.length * 19) +
    '" role="img" aria-label="因数配对数轴，' + label + '">' +
    '<path stroke="#91a4c2" d="M8 150 H' + (width - 8) + '"/>' +
    '<g stroke="#76a6f9" stroke-width="2" fill="none">' + paths.join('') + '</g>' +
    '<path stroke="' + purple + '" stroke-dasharray="5 4" d="M' + x(root) + ' 26 V155"/>' +
    '<text fill="' + purple + '" x="' + (x(root) - 14) + '" y="19">' + label + '</text>' + ticks.join('') + '</svg>';
  byId('pairList').innerHTML = labels.join('');
  byId('proof').textContent = '绿色表示平方根左侧的因数。' + (Number.isInteger(root) ?
    root + ' 正好在界线上，紫色小环表示它与自己配对，只记一次。' :
    '界线落在 ' + Math.floor(root) + ' 和 ' + Math.ceil(root) + ' 之间，只要试到 ' + Math.floor(root) + '。');
}

let example = 36;
for (const button of byId('examples').children) {
  button.onclick = () => { example = +button.textContent; drawAxis(example); };
}
window.addEventListener('resize', () => drawAxis(example));
drawAxis(example);

function compare() {
  const value = readNumber('large', 1000000, 'warning');
  choose('samples', value);
  const bars = byId('bars');
  bars.replaceChildren();
  if (!value) return;
  const results = ['A', 'B', 'C'].map(method => trialDivision(value, method));
  const baseline = results[0].count;
  results.forEach(({ count, flag }, index) => {
    const ratio = baseline ? count / baseline : 0;
    const change = index === 0 ? '基准' : !baseline ? '基准为零，比例不适用' :
      '减少 ' + ((1 - ratio) * 100).toFixed(2) + '%';
    const item = document.createElement('div');
    item.innerHTML = '<div class="row"><strong>' + 'ABC'[index] + ' · ' + options[index] +
      '</strong><span>' + kind(value, flag) + '</span><small>最坏 ' +
      (index ? 'O(√n)' : 'O(n)') + '</small></div>' +
      '<div class="track"><div style="width:' + ratio * 100 + '%"></div></div>' +
      '<b>' + count.toLocaleString('zh-CN') + ' 次取模</b>　' + change;
    bars.append(item);
  });
}
bindNumbers('samples', 'large', compare);
compare();
