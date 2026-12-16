'use strict';

const byId = id => document.getElementById(id);
const input = byId('number');
const play = byId('play');
const step = byId('step');
const speed = byId('speed');
const matrix = byId('matrix');
let language = 'C++';
let n, i, remainder, found, pairs, phase;
let timer = null;
const snapshots = [];

// Both snippets use the same four execution points.
function showCode() {
  const lines = language === 'C++' ? [
    ['#include <iostream>'],
    ['int main() {'],
    ['  int n = ' + n + ';'],
    ['  for (int i = 1; i <= n; ++i) {', 'loop'],
    ['    int r = n % i;', 'mod'],
    ['    if (r == 0) {', 'test'],
    ['      std::cout << i << " ";', 'print'],
    ['    }'], ['  }'], ['  return 0;'], ['}']
  ] : [
    ['n = ' + n],
    ['for i in range(1, n + 1):', 'loop'],
    ['    r = n % i', 'mod'],
    ['    if r == 0:', 'test'],
    ['        print(i)', 'print']
  ];
  byId('code').replaceChildren(...lines.map(([text, key]) => {
    const line = document.createElement('span');
    line.textContent = text;
    if (phase === key) line.className = 'active';
    return line;
  }));
  for (const button of byId('languages').children) {
    button.setAttribute('aria-pressed', button.textContent === language);
  }
}

function drawPair(rows) {
  const cols = n / rows;
  byId('dots').style.setProperty('--cols', cols);
  byId('dots').innerHTML = '<i></i>'.repeat(n);
  byId('equation').textContent = rows + ' 行 × ' + cols + ' 列 = ' + n + ' 个点';
  for (const button of byId('pairs').children) {
    button.setAttribute('aria-pressed', Number(button.value) === rows);
  }
}

function preparePairs() {
  pairs = [];
  byId('pairs').replaceChildren();
  for (let a = 1; a * a <= n; a++) {
    if (n % a !== 0) continue;
    const label = a + ' × ' + n / a;
    pairs.push(label);
    const button = document.createElement('button');
    button.value = a;
    button.textContent = label;
    button.onclick = () => drawPair(a);
    byId('pairs').append(button);
  }
  drawPair(Number(byId('pairs').lastChild.value));
}

function conclude() {
  const kind = n === 1 ? '既不是质数，也不是合数' : found.length === 2 ? '是质数' : '是合数';
  const root = Math.sqrt(n);
  const square = Number.isInteger(root) ? '是完全平方数（' + root + '²）' : '不是完全平方数';
  byId('result').innerHTML =
    '<strong>' + n + kind + '，' + square + '。</strong>' +
    '<p>全部正因数（共 ' + found.length + ' 个）　' + found.join('、') + '</p>' +
    '<p>因数配对　' + pairs.join('，') + '</p>';
}

function controls() {
  byId('back').disabled = !snapshots.length;
  byId('finish').disabled = !n || phase === 'done';
  play.disabled = !n;
  play.textContent = timer !== null ? '暂停实验' :
    phase === 'ready' || phase === 'done' ? '开始实验' : '继续实验';
  step.disabled = !n || phase === 'done';
}

function render() {
  showCode();
  controls();
  const progress = phase === 'done' ? '已完成' : timer !== null ? '运行中' :
    phase === 'ready' ? '待开始' : '已暂停';
  byId('progress').textContent = progress + ' · ' + i + ' / ' + n;
  byId('variables').textContent = 'n = ' + n + '　i = ' + (i || '—') +
    '　余数 r = ' + (remainder ?? '—');
  byId('found').textContent = found.join('、') || '暂无';
  const formula = n + ' ÷ ' + i + ' 余 ' + remainder;
  const messages = {
    ready: '点击开始实验，观察哪些数能整除 ' + n + '。',
    loop: '正在检测 ' + i + '，它能整除 ' + n + ' 吗？',
    mod: formula,
    test: formula + (remainder === 0 ? '　余数为 0，可以整除' : '　有余数，不能整除'),
    print: formula + '　记录因数 ' + i,
    done: formula + '　检测完成'
  };
  byId('process').textContent = messages[phase];
}

function pause() {
  clearInterval(timer);
  timer = null;
}

function reset() {
  pause();
  const value = input.value.trim();
  n = /^\d+$/.test(value) && Number(value) <= 100 ? Number(value) : 0;
  input.setAttribute('aria-invalid', !n);
  byId('error').textContent = n ? '' : '请输入 1～100 的正整数。';
  for (const button of byId('quick').children) {
    button.setAttribute('aria-pressed', Number(button.textContent) === n);
  }
  snapshots.length = 0;
  i = 0;
  found = [];
  remainder = null;
  phase = 'ready';
  matrix.replaceChildren();
  for (let k = 1; k <= n; k++) {
    const cell = document.createElement('span');
    cell.textContent = k;
    matrix.append(cell);
  }
  byId('result').textContent = n ? '完成实验后，这里会显示全部因数和数字的性质。' : '';
  if (!n) {
    for (const id of ['pairs','dots','equation','process','progress','variables','found','code']) {
      byId(id).replaceChildren();
    }
    controls();
    return;
  }
  preparePairs();
  render();
}

// Advance one highlighted statement. Only the print step records a factor.
function advance(paint = true) {
  snapshots.push({ i, remainder, phase, size: found.length });
  if (phase === 'loop') {
    remainder = n % i;
    phase = 'mod';
  } else if (phase === 'mod') {
    phase = 'test';
  } else if (phase === 'test' && remainder === 0) {
    phase = 'print';
    found.push(i);
    matrix.children[i - 1].className = 'factor';
  } else if (i === n) {
    pause();
    phase = 'done';
    conclude();
  } else {
    if (i) matrix.children[i - 1].classList.remove('current');
    matrix.children[i++].className = 'current';
    remainder = null;
    phase = 'loop';
  }
  if (paint) render();
}

byId('back').onclick = () => {
  pause();
  const previous = snapshots.pop();
  ({ i, remainder, phase } = previous);
  found.length = previous.size;
  for (const cell of matrix.children) {
    const value = Number(cell.textContent);
    cell.className = found.includes(value) ? 'factor' : value === i ? 'current' : '';
  }
  byId('result').textContent = '完成实验后，这里会显示全部因数和数字的性质。';
  render();
};
byId('finish').onclick = () => {
  pause();
  while (phase !== 'done') advance(false);
  render();
};
window.addEventListener('pagehide', () => { pause(); if (n) render(); });

function schedule() {
  pause();
  timer = setInterval(advance, 350 / Number(speed.value));
}

play.onclick = () => {
  if (timer !== null) {
    pause();
    render();
    return;
  }
  if (phase === 'done') reset();
  schedule();
  advance();
};
step.onclick = () => {
  pause();
  advance();
};
speed.onchange = () => {
  if (timer !== null) schedule();
};
input.oninput = reset;
byId('reset').onclick = () => {
  if (!n) input.value = '24';
  reset();
};
for (const button of byId('quick').children) {
  button.onclick = () => {
    input.value = button.textContent;
    reset();
  };
}
for (const button of byId('languages').children) {
  button.onclick = () => {
    language = button.textContent;
    pause();
    if (n) render();
    else for (const item of button.parentElement.children) {
      item.setAttribute('aria-pressed', item === button);
    }
  };
}
reset();
