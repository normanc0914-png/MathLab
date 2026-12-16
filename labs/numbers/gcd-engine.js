'use strict';

// Arena runs omit trace entirely. The code player only records small inputs.
function runGcd(a, b, method = 'D', trace) {
  const stats = { mods: 0, subs: 0, matches: 0, loops: 0 };
  const record = (key, text, extra) => trace.push({ key, text, a, b, ...stats, ...extra });
  let answer;
  if (method === 'A') {
    for (let d = Math.min(a, b); d >= 1; d--) {
      stats.loops++;
      if (trace) record('candidate', '候选公因数 d = ' + d);
      stats.mods++;
      const r = a % d;
      if (trace) record('check', a + ' % ' + d + ' = ' + r + (r ? '，跳过第二次取模' : ''));
      if (r !== 0) continue;
      stats.mods++;
      const s = b % d;
      if (trace) record('check', b + ' % ' + d + ' = ' + s);
      if (s === 0) {
        answer = d;
        break;
      }
    }
  } else if (method === 'B') {
    function decompose(n, name) {
      const steps = trace ? [] : undefined;
      const part = factorize(n, true, steps);
      if (trace) {
        for (const f of steps) {
          if (f.key === 'loop' || f.key === 'take') stats.loops++;
          if (f.key === 'first' || f.key === 'repeat') stats.mods++;
          record(f.key, name + '　n = ' + f.n + '，i = ' + f.i +
            (f.remainder === null ? '' : '，余数 ' + f.remainder) +
            '，已提取 [' + part.factors.slice(0, f.size).join(', ') + ']');
        }
      } else {
        stats.mods += part.count;
        // One initial modulo per outer iteration and one per extraction.
        stats.loops += part.count;
      }
      return part.factors;
    }
    const x = decompose(a, 'A');
    const y = decompose(b, 'B');
    let i = 0, j = 0;
    answer = 1;
    if (trace) record('start', '两列从索引 0 开始，g = 1');
    while (i < x.length && j < y.length) {
      stats.loops++;
      stats.matches++;
      if (trace) record('match', '比较 x[' + i + '] = ' + x[i] + ' 和 y[' + j + '] = ' + y[j]);
      if (x[i] === y[j]) {
        answer *= x[i];
        i++;
        j++;
        if (trace) record('both', '提取共同质因数，g = ' + answer);
      } else if (x[i] < y[j]) {
        i++;
        if (trace) record('x', '左列前进，i = ' + i);
      } else {
        j++;
        if (trace) record('y', '右列前进，j = ' + j);
      }
    }
  } else if (method === 'C') {
    if (trace) record('condition', '比较两个数，若相等则结束');
    while (a !== b) {
      stats.loops++;
      stats.subs++;
      if (a > b) {
        a -= b;
        if (trace) record('subA', 'a ← a − b');
      } else {
        b -= a;
        if (trace) record('subB', 'b ← b − a');
      }
    }
    answer = a;
  } else if (method === 'R') {
    const stack = [];
    function recurse(x, y) {
      stack.push('gcd(' + x + ', ' + y + ')');
      function call(key, text) {
        if (trace) record(key, text, { a: x, b: y, stack: stack.slice() });
      }
      call('call', '调用 ' + stack.at(-1));
      call('base', 'b == 0 为' + (y === 0 ? '真，停止递归' : '假'));
      let value = x;
      if (y !== 0) {
        stats.mods++;
        const r = x % y;
        call('recurse', '进入 gcd(' + y + ', ' + r + ')');
        value = recurse(y, r);
      }
      call(y === 0 ? 'stop' : 'return', stack.at(-1) + ' 返回 ' + value);
      stack.pop();
      return value;
    }
    answer = recurse(a, b);
  } else {
    let r = null;
    while (true) {
      if (trace) record('condition', 'b ≠ 0 为' + (b ? '真' : '假，退出循环'), { r });
      if (!b) break;
      stats.loops++;
      stats.mods++;
      r = a % b;
      if (trace) record('mod', a + ' % ' + b + ' = ' + r, { r });
      a = b;
      if (trace) record('assignA', 'a ← b', { r });
      b = r;
      if (trace) record('assignB', 'b ← r', { r });
    }
    answer = a;
  }
  if (trace) record('result', '最大公约数 = ' + answer, { r: method === 'D' ? 0 : null });
  return { ...stats, answer };
}

// One round may cover several squares. Store their exact integer coordinates.
function cutting(width, height) {
  let x = 0, y = 0, w = width, h = height;
  const squares = [], rounds = [];
  while (w && h) {
    const horizontal = w >= h;
    const a = Math.max(w, h), b = Math.min(w, h);
    const q = Math.floor(a / b), r = a % b;
    const round = rounds.length;
    for (let k = 1; k <= q; k++) {
      const square = { x, y, side: b, round, k };
      if (horizontal) { x += b; w -= b; }
      else { y += b; h -= b; }
      squares.push({ ...square, rest: { x, y, w, h } });
    }
    rounds.push({ a, b, q, r, end: squares.length });
  }
  const side = rounds.at(-1).b;
  return { squares, rounds, side, tiles: width / side * (height / side) };
}

// Compress each run of identical subtractions; any single step remains reversible.
function subtractionRuns(a, b) {
  const runs = [];
  let steps = 0;
  while (a !== b) {
    const count = Math.floor((Math.max(a, b) - 1) / Math.min(a, b));
    runs.push({ a, b, start: steps, count });
    if (a > b) a -= count * b;
    else b -= count * a;
    steps += count;
  }
  function at(k) {
    const run = runs.find(t => k < t.start + t.count);
    if (!run) return [a, b];
    const delta = k - run.start;
    return run.a > run.b ? [run.a - delta * run.b, run.b] : [run.a, run.b - delta * run.a];
  }
  return { steps, at };
}
