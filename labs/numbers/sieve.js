'use strict';

function rangeInput(id, min, max, values, update) {
  const box = $(id).querySelector('.range');
  box.innerHTML = '<div class="row"><label>上限 n　<input inputmode="numeric" value="100" aria-describedby="' +
    id + 'Error"></label><small>' + min + '～' + max + '</small></div><div class="error" id="' +
    id + 'Error" role="alert"></div>';
  const input = box.querySelector('input');
  function read() {
    const text = input.value.trim();
    const valid = /^\d+$/.test(text) && +text >= min && +text <= max;
    input.setAttribute('aria-invalid',!valid);
    $(id+'Error').textContent = valid ? '' : '请输入 ' + min + '～' + max + ' 的整数。';
    for (const item of box.querySelectorAll('button')) item.setAttribute('aria-pressed', valid && +item.textContent === +text);
    update(valid ? +text : 0);
  }
  for (const value of values) {
    const button = document.createElement('button');
    button.textContent = value;
    button.onclick = () => { input.value = value; read(); };
    box.firstChild.append(button);
  }
  input.oninput = read;
  read();
  return read;
}

const labels = {
  special:'非', waiting:'·', yes:'质', pivot:'筛', target:'标', no:'×', examine:'查'
};
const names = {
  special:'既非质数也非合数', waiting:'待确认', yes:'已确认质数', pivot:'当前筛选质数',
  target:'当前标记', no:'已排除合数', examine:'检查中'
};

function matrixView(host, model, select) {
  const cells = numberMatrix(host,model.n,(cell,v) => {
    if (select) cell.onclick = () => select(v);
    else cell.disabled = true;
  });
  host.scrollTop = 0;
  return k => {
    const f = model.frames[k];
    const trial = model.method === 'trial';
    const checking = ['start','increment','inner','mark','check','innerEnd'].includes(f.key);
    const focus = f.key === 'mark' || (!trial && f.key === 'inner') ? f.j : f.i;
    for (let v = 1; v <= model.n; v++) {
      const cell = cells[v];
      let status = v === 1 ? 'special' : model.rejected[v] <= k ? 'no' :
        model.confirmed[v] <= k ? 'yes' : 'waiting';
      if (v === f.i && !trial && checking && !f.skip) status = 'pivot';
      if (v === f.i && (f.key === 'outer' || trial && !['report','break'].includes(f.key))) status = 'examine';
      if (!trial && v === f.j && f.key === 'inner') status = 'examine';
      if (v === f.j && f.key === 'mark') status = 'target';
      if (cell.className !== status) {
        cell.className = status;
        cell.dataset.badge = labels[status];
        cell.title = v + ' · ' + names[status];
        cell.setAttribute('aria-label',cell.title);
      }
    }
    if (cells[focus]) {
      const cell = cells[focus];
      const offset = cell.getBoundingClientRect().top - host.getBoundingClientRect().top;
      if (offset < 0 || offset + cell.offsetHeight > host.clientHeight) host.scrollTop += offset - 12;
    }
  };
}

const ranges = [50,100,200,500];
const factoryPlayer = player('factory',undefined,360);
let model, position = 0, selected = 30, heatCells;
function inspect(v) {
  selected = v;
  analyze();
}

function analyze() {
  if (!model) return;
  const k = $('scope').value === 'full' ? model.frames.length-1 : position;
  const f = model.frames[k];
  const entries = model.hits[selected].filter(hit => hit.at <= k);
  const summary = selected === 1 ? '1 既非质数也非合数。' :
    entries.length ? '首次来自 ' + entries[0].p + '。标记顺序　' +
      entries.map(hit => hit.p + '（全表第 ' + hit.order + ' 次）').join(' → ') :
      model.confirmed[selected] <= k ? '已确认是质数。' : '此时尚未被标记。';
  $('origin').textContent = selected + '　标记 ' + entries.length + ' 次，重复 ' +
    Math.max(0,entries.length-1) + ' 次。' + summary;
  $('peek').textContent = selected + ' 的记录（' + $('scope').selectedOptions[0].textContent + '）　' +
    (entries.length ? entries.map(hit => hit.p).join(' → ') : summary) + '　查看分析 ↓';
  $('balance').textContent = '总标记 ' + f.marks + ' = 首次排除 ' + f.first + ' 个合数 + 重复 ' + f.repeats + ' 次';
  for (const button of $('cases').children) button.setAttribute('aria-pressed',+button.textContent === selected);
  for (let v = 1; v <= model.n; v++) {
    const count = model.hits[v].filter(hit => hit.at <= k).length;
    const repeats = Math.max(0,count-1);
    const cell = heatCells[v];
    const status = count ? 'heat' + Math.min(3,repeats) : 'waiting';
    if (cell.className !== status) {
      cell.className = status;
      cell.dataset.badge = count ? '+' + repeats : '·';
      cell.title = v + ' · 标记 ' + count + ' 次，重复 ' + repeats + ' 次';
      cell.setAttribute('aria-label',cell.title);
    }
    cell.setAttribute('aria-pressed',v === selected);
  }
}
$('scope').onchange = analyze;
$('factory').querySelector('.controls button:nth-child(5)').textContent = '直接完成';
const factoryReset = rangeInput('factory',2,500,ranges,n => {
  clear('factoryGrid','stats','event','primes','peek','balance','heat','origin','cases');
  model = null;
  if (!n) return factoryPlayer();
  model = sieveTrace(n,$('method').value);
  if (selected > n) selected = Math.min(30,n);
  const view = matrixView($('factoryGrid'),model,inspect);
  heatCells = numberMatrix($('heat'),n,(cell,v) => cell.onclick = () => inspect(v));
  for (const v of [12,18,30,36,60,90].filter(v => v <= n)) {
    const button = document.createElement('button');
    button.textContent = v;
    button.onclick = () => inspect(v);
    $('cases').append(button);
  }
  const steps = model[$('pace').value];
  factoryPlayer(steps.length-1,index => {
    position = steps[index];
    const f = model.frames[position];
    const done = f.key === 'done';
    view(position);
    const confirmed = model.confirmed.filter(at => at <= position).length;
    $('event').textContent = done ? '筛选完成，未被划去的候选数都是质数。' :
      !index ? (n < 4 ? '没有要划去的倍数，下一步确认质数。' : '从 2 开始，先划去 4。') :
      $('pace').value === 'rounds' ? '完成 ' + f.i + ' 这一轮，最后标记 ' + f.j + '。' :
      f.j + ' = ' + f.i + ' × ' + f.j/f.i + (f.repeated ? '，重复标记。' : '，首次排除。');
    $('stats').innerHTML = [['当前质数',f.i],['当前倍数',f.j],['已排除合数',f.first],
      ['剩余候选',n-1-f.first-confirmed],['累计标记',f.marks],['重复标记',f.repeats]]
      .map(([title,value]) => '<div>' + title + '<b>' + (value ?? '—') + '</b></div>').join('');
    $('primes').textContent = done ? '全部质数（共 ' + model.result.primes.length + ' 个）　' + model.result.primes.join('、') : '';
    if (index === 0 || $('scope').value === 'now') analyze();
  });
});
$('method').onchange = $('pace').onchange = factoryReset;

for (const p of [2,3,5,7,11,13,17,19,23]) $('prime').add(new Option(p,p));
$('prime').value = '5';
$('prime').onchange = () => {
  const p = +$('prime').value;
  clear('products');
  for (let k = 2; k <= p+5; k++) {
    const chip = document.createElement('span');
    chip.className = k < p ? 'before' : k === p ? 'square' : 'after';
    chip.textContent = p*k + (k === p ? ' 起点' : '');
    $('products').append(chip);
  }
  $('saving').textContent = '从 ' + 2*p + ' 改为从 ' + p*p + ' 起步，省去 ' + (p-2) + ' 次标记。';
  $('reason').innerHTML = '<li>先跳过质数 ' + p + ' 自己，从 2 × ' + p + ' 列出倍数。</li>' +
    '<li>' + (p === 2 ? '2 × 2 就是平方起点，没有更早的项。' :
    '对 2 ≤ k < ' + p + '，k 至少有一个小于 ' + p + ' 的质因数，所以 k × ' + p +
    ' 已经在更早的轮次被划去。') + '</li><li>到 ' + p + ' × ' + p + ' 时，两个因数都不比 ' + p +
    ' 小，因此必须从这里开始检查。</li>';
};
$('prime').onchange();

let example = 100;
function rootCase() {
  drawAxis(example);
  const primes = sieveTrace(Math.floor(Math.sqrt(example)),'square').result.primes;
  $('bound').textContent = '筛到 ' + example + ' 时，只需用 ' + primes.join('、') + ' 这 ' + primes.length + ' 个质数划去倍数。';
}
for (const button of $('examples').children) button.onclick = () => { example = +button.textContent; rootCase(); };
window.addEventListener('resize',() => drawAxis(example));
rootCase();

const methods = ['trial','basic','square'];
let version = 0, results = [];
function chart() {
  if (!results.length) return;
  const scale = $('scale').value === 'log' ? Math.log1p : x => x;
  const counts = results.map((r,j) => j ? r.marks : r.mods);
  const max = Math.max(...counts.map(scale));
  $('bars').innerHTML = results.map((r,j) => {
    const label = ['逐个平方根试除','从 2p 开始','从 p² 开始'][j];
    const detail = j ? '标记 ' + r.marks.toLocaleString() + ' 次　首次 ' + r.first.toLocaleString() +
      '　重复 ' + r.repeats.toLocaleString() : '取模 ' + r.mods.toLocaleString() + ' 次';
    return '<div><div class="row"><strong>' + label + '</strong><b>质数 ' + r.primes.length +
      ' 个</b><small>' + (j ? 'O(n log log n)' : 'O(n√n) 上界') + '</small></div>' +
      '<div class="track"><div style="width:' + (max ? 100*scale(counts[j])/max : 0) +
      '%"></div></div>' + detail + '</div>';
  }).join('');
}
$('scale').onchange = chart;
const arenaReset = rangeInput('arena',1,1000000,[100,1000,10000,100000,1000000],async n => {
  const token = ++version;
  results = [];
  clear('bars','agreement');
  if (!n || $('mathOnly').checked) return;
  const batch = [];
  for (const method of methods) {
    $('agreement').textContent = '计算中 · 第 ' + (batch.length+1) + ' / 3 种算法';
    const task = primeRange(n,method);
    let step = task.next();
    while (!step.done) {
      await new Promise(resolve => setTimeout(resolve,0));
      if (token !== version) return;
      step = task.next();
    }
    batch.push(step.value);
  }
  results = batch;
  chart();
  const reference = results[0].primes;
  const same = results.every(r => r.primes.length === reference.length &&
    r.primes.every((v,k) => v === reference[k]));
  $('agreement').textContent = same ? '逐项核对一致，共 ' + reference.length + ' 个质数。优化筛少标记 ' +
    (results[1].marks - results[2].marks).toLocaleString() + ' 次。' : '三种算法结果不一致。';
});

const codePlayer = player('program',undefined,350);
let python = false, source = '';
const codeReset = rangeInput('program',2,500,ranges,n => {
  clear('code','watch','variables','codeGrid','notice');
  $('copy').disabled = !n;
  if (!n || $('mathOnly').checked) return codePlayer();
  const method = $('algorithm').value;
  const trial = method === 'trial';
  const run = sieveTrace(n,method);
  const view = matrixView($('codeGrid'),run);
  const lines = sieveCode(n,method,python);
  source = lines.map(line => line[1]).join('\n');
  $('code').replaceChildren(...lines.map(([key,text]) => {
    const row = document.createElement('span');
    row.dataset.key = key;
    row.textContent = text;
    return row;
  }));
  codePlayer(run.frames.length-1,k => {
    const f = run.frames[k];
    const { key, i, j } = f;
    const active = key === 'innerEnd' ? 'inner' : key === 'advance' && !python ? 'outer' : key;
    for (const row of $('code').children) row.classList.toggle('active', row.dataset.key === active);
    view(k);
    const message = {
      init: trial ? '准备从 2 逐个判断。' : '初始化，所有 vis 项均为 false。',
      outer: trial ? '外层循环　i ≤ n 成立，假设 i 是质数。' : '外层循环　i² ≤ n 成立。',
      check: f.skip ? 'vis[i] 为 true，跳过合数。' : 'vis[i] 为 false，确认质数 ' + i + '。',
      start: '设置第一个倍数 j = ' + j + '。',
      increment: '内层循环　j 加上 ' + i + '，得到 ' + j + '。',
      inner: trial ? '内层循环　j² ≤ i 成立。' : '内层循环　j ≤ n 成立，检查这个倍数。',
      innerEnd: trial ? 'j² ≤ i 不成立，试除结束。' : 'j ≤ n 不成立，本轮筛选结束。',
      mod: i + ' % ' + j + ' = ' + f.remainder + (f.remainder ? '，不能整除。' : '，可以整除。'),
      next: '内层循环　更新试除数 j。',
      break: '找到因数，退出内层循环。',
      mark: 'vis[' + j + '] ← true，' + (f.repeated ? '重复标记。' : '首次排除。'),
      advance: '更新 i，下一轮条件 ' + i + '² ≤ ' + n + (i*i <= n ? ' 成立。' : ' 不成立。'),
      report: (trial ? '判断结果　' : '筛选结束，输出循环　') + (f.prime ? '输出质数 ' + i : '跳过合数 ' + i),
      done: '完成，共输出 ' + run.result.primes.length + ' 个质数。'
    };
    $('watch').textContent = message[key];
    $('variables').textContent = 'n = ' + n + '　i = ' + (i ?? '—') + '　j = ' + (j ?? '—') +
      (trial ? '　取模 ' + f.mods + ' 次' : '　vis[j] = ' + (f.visited ?? '—') +
        '　标记 ' + f.marks + ' 次　重复 ' + f.repeats + ' 次');
  });
});
$('algorithm').onchange = codeReset;
const languages = $('languages').querySelectorAll('button:not(#copy)');
for (const button of languages) button.onclick = () => {
  python = button.textContent === 'Python';
  for (const item of languages) item.setAttribute('aria-pressed',item === button);
  codeReset();
};
bindCopy(() => source);
$('mathOnly').onchange = () => {
  document.body.classList.toggle('math', $('mathOnly').checked);
  arenaReset();
  codeReset();
};
$('mathOnly').onchange();
