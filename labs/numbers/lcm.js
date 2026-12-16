'use strict';

function cycles(id, samples, unit, names, transport = false) {
  const load = player(id, undefined, 1000, false);
  const controls = $(id).querySelector('.controls');
  const jump = document.createElement('button');
  const speed = controls.querySelector('select');
  // At high speeds use status text and the moving cursor without rapid light pulses.
  speed.addEventListener('change', () => host.classList.toggle('fast', +speed.value > 2));
  jump.textContent = '跳到首次重合';
  controls.insertBefore(jump, controls.querySelector('label'));
  const host = $(id).querySelector('.timeline');
  inputs(id, 30, samples, (a,b) => {
    jump.disabled = !a;
    if (!a) {
      host.replaceChildren();
      return load();
    }
    const first = lcm(a,b);
    const paint = periodTimeline(host,[a,b],first,unit,names,transport);
    jump.onclick = () => load.seek(first);
    load(first*2,paint);
  }, names);
}

cycles('lights', [[4,6],[3,5],[6,12],[7,7],[8,9]], '秒', ['灯 A','灯 B']);
cycles('bus', [[8,12],[10,15]], '分钟', ['甲路','乙路'], true);
cycles('signal', [[5,8],[6,12]], '秒', ['信号 A','信号 B']);

inputs('multiples',100,[[12,18],[8,9],[99,100],[1,1]], (a,b) => {
  clear('sequences','series','page');
  $('more').disabled = !a;
  if (!a) return;
  const first = lcm(a,b);
  const size = Math.max(12,first / Math.min(a,b));
  let to = 0;
  $('sequences').innerHTML = [a,b].map(v => '<h3>' + v + ' 的正倍数</h3><div class="numbers"></div>').join('');
  function append() {
    $('sequences').querySelectorAll('.numbers').forEach((row,index) => {
      const base = index ? b : a;
      for (let k = to+1; k <= to+size; k++) {
        const n = base*k;
        const chip = document.createElement('span');
        chip.textContent = n;
        if (n === first) chip.textContent += ' ★ 最小';
        else if (n % first === 0) chip.textContent += ' 公';
        chip.className = n === first ? 'minimum' : n % first === 0 ? 'joint' : '';
        row.append(chip);
      }
      if (to) row.scrollTop = row.scrollHeight;
      else {
        const firstChip = row.querySelector('.minimum');
        row.scrollTop = firstChip.getBoundingClientRect().top - row.getBoundingClientRect().top -
          (row.clientHeight - firstChip.offsetHeight) / 2;
      }
    });
    to += size;
    $('page').textContent = '两组各列出前 ' + to + ' 项';
  }
  $('more').onclick = append;
  append();
  $('series').textContent = '最小公倍数是 ' + first + '。正公倍数依次为 ' +
    [1,2,3,4].map(k => first*k).join('、') + '，还可以继续。';
});

const powerPlayer = player('blocksLab');
const power = (p,e) => p + '<sup>' + e + '</sup>';
inputs('blocksLab',10000,[[12,18],[8,9],[36,36],[1,72],[1,1]], (a,b) => {
  clear('pieces','build','factorLists');
  if (!a) return powerPlayer();
  const rows = buildPowers(a,b);
  const expression = (key,list) => list.filter(row => row[key]).map(row =>
    power(row.p,row[key])).join(' × ') || '1';
  $('factorLists').innerHTML = [a,b].map((v,i) => '<p>' + v + (v === 1 ? '　空集合 ∅' :
    ' = ' + expression(i ? 'y' : 'x',rows)) + '</p>').join('');
  powerPlayer(rows.length,index => {
    const headers = ['质数','A 指数','B 指数','取小','取大'];
    const table = rows.map(({p,x,y,min,max},i) => {
      const cell = e => '<td><b>' + e + '</b><div>' + '<i></i>'.repeat(e) + '</div></td>';
      return '<tr style="--hue:' + i*137.5%360 + '"><th>' + p + '</th>' + cell(x) + cell(y) +
        (i < index ? cell(min)+cell(max) : '<td>?</td><td>?</td>') + '</tr>';
    }).join('');
    $('pieces').innerHTML = '<table><thead><tr>' + headers.map(h => '<th>' + h + '</th>').join('') +
      '</tr></thead><tbody>' + table + '</tbody></table>';
    const chosen = rows.slice(0,index);
    const current = chosen.at(-1);
    const finished = index === rows.length;
    const note = current ? '质数 ' + current.p + ' 的指数　' + current.min + ' + ' +
      current.max + ' = ' + current.x + ' + ' + current.y : rows.length ? '点击下一步，比较第一组积木。' : '两组积木都是空的，空乘积为 1。';
    $('build').innerHTML = note + '<br>最大公约数　' + expression('min',chosen) +
      (finished ? ' = ' + gcd(a,b) : ' …') + '<br>最小公倍数　' + expression('max',chosen) +
      (finished ? ' = ' + lcm(a,b) + '<br>' + gcd(a,b) + ' × ' + lcm(a,b) +
        ' = ' + a + ' × ' + b + ' = ' + a*b : ' …');
  });
});

// Yield to the browser between batches. Stale runs must not repaint a newer input.
let generation = 0;
let results = [];
function chart() {
  if (!results.length) return;
  const key = $('metric').value;
  const scale = $('scale').value === 'log' ? Math.log1p : x => x;
  const max = Math.max(...results.map(r => scale(r[key])));
  $('bars').innerHTML = results.map(({answer,mods,loops},i) => {
    const count = results[i][key];
    return '<div><div class="row"><strong>' + ['A · 逐个枚举','B · 倍数枚举','C · 欧几里得优化'][i] +
      '</strong><b>' + (answer === null ? '达到上限 · 未完成' : 'LCM = ' + answer) +
      '</b></div><div class="track"><div style="width:' + (max ? scale(count)*100/max : 0) +
      '%"></div></div>取模 ' + mods.toLocaleString('zh-CN') + ' 次　循环 ' + loops.toLocaleString('zh-CN') + ' 次</div>';
  }).join('');
}
$('metric').onchange = $('scale').onchange = chart;
const refreshArena = inputs('arena',1000000,[[12,18],[100,100],[24,120],[97,101],[999983,999979],[1000000,500000]], async (a,b) => {
  const token = ++generation;
  results = [];
  clear('bars','agreement');
  if (!a) return;
  $('agreement').textContent = '正在计算…';
  const runs = [];
  for (const method of ['A','B']) {
    const job = enumerate(a,b,method,null,method === 'A' ? bruteLimit : Infinity);
    let state = job.next();
    while (!state.done) {
      await new Promise(resolve => setTimeout(resolve,0));
      if (token !== generation) return;
      state = job.next();
    }
    runs.push(state.value);
  }
  const fast = euclidLCM(a,b);
  results = [...runs,fast];
  chart();
  const complete = results.filter(r => r.answer !== null);
  $('agreement').textContent = complete.every(r => r.answer === fast.answer) ?
    (complete.length === 3 ? '三种算法结果一致' : 'B、C 结果一致，A 未完成') + '。最小公倍数为 ' +
    fast.answer + '。' : '结果不一致，请检查计算。';
});

const programPlayer = player('program');
let python = false, source = '';
const refresh = inputs('program',100,[[12,18],[8,9],[1,1],[99,100]], (a,b) => {
  clear('code','state','watch','tip','notice');
  $('copy').disabled = !a;
  if (!a) return programPlayer();
  const method = $('method').value;
  const trace = [];
  if (method === 'C') euclidLCM(a,b,trace);
  else for (const _ of enumerate(a,b,method,trace)) { /* collect every step */ }
  const lines = lcmCode(a,b,method,python);
  source = lines.map(line => line[1]).join('\n');
  $('code').replaceChildren(...lines.map(([key,text]) => {
    const row = document.createElement('span');
    row.dataset.key = key;
    row.textContent = text;
    return row;
  }));
  $('tip').textContent = {
    A:'从较大数开始，每次加 1。第一个条件不成立时，第二次取模会被跳过。',
    B:'候选数已经是较大数的倍数，只需检验较小数。',
    C:'用 x、y 辗转相除，y 为 0 时 x 就是最大公约数。先算 a ÷ x，再乘 b。'
  }[method];
  programPlayer(trace.length - 1, index => {
    const f = trace[index];
    for (const line of $('code').children) line.classList.toggle('active', line.dataset.key === f.key);
    $('watch').textContent = f.message.replace('b ≠','y ≠').replace('a ← b','x ← y').replace('b ← r','y ← r');
    const variables = method === 'C' ? 'x = ' + f.a + '　y = ' + f.b + '　r = ' + (f.r ?? '—') +
      (['calculate','result'].includes(f.key) ? '　n = ' + lcm(a,b) : '') :
      'n = ' + f.n + (method === 'B' ? '　step = ' + Math.max(a,b) + '　small = ' + Math.min(a,b) : '');
    $('state').innerHTML = 'a = ' + a + '　b = ' + b + '<br>' + variables +
      '<br>取模 ' + f.mods + ' 次　循环 ' + f.loops + ' 次';
  });
});
$('method').onchange = refresh;
const languages = $('languages').querySelectorAll('button:not(#copy)');
for (const button of languages) button.onclick = () => {
  python = button.textContent === 'Python';
  for (const other of languages) other.setAttribute('aria-pressed', button === other);
  refresh();
};
bindCopy(() => source);

const fractionInputs = Array.from($('fraction').querySelectorAll('input'));
function fractions() {
  const values = fractionInputs.map(input => {
    const v = input.value.trim();
    const valid = /^\d+$/.test(v) && +v >= 1 && +v <= 100;
    input.setAttribute('aria-invalid', !valid);
    return valid ? +v : 0;
  });
  const [a,b,c,d] = values;
  const note = $('fraction').querySelector('.note');
  $('fraction').querySelector('.error').textContent = values.every(Boolean) ? '' : '分子、分母均须为 1～100 的整数。';
  if (!values.every(Boolean)) return note.replaceChildren();
  const common = lcm(b,d);
  const expand = (x,y) => x + '/' + y + ' = (' + x + ' × ' + common/y + ') / (' +
    y + ' × ' + common/y + ') = ' + x*(common/y) + '/' + common;
  note.innerHTML = '共同分母　' + common + '<br>' + expand(a,b) + '<br>' + expand(c,d);
}
fractionInputs.forEach(input => input.oninput = fractions);
fractions();
arenaLifecycle(() => { generation++; }, refreshArena);
