'use strict';

const lcm = (a, b) => a / gcd(a, b) * b;
const bruteLimit = 100000;

function buildPowers(a, b) {
  const lists = [a,b].map(n => factorize(n, true).factors);
  return [...new Set(lists.flat())].sort((x,y) => x-y).map(p => {
    const [x,y] = lists.map(list => list.filter(v => v === p).length);
    return { p, x, y, min: Math.min(x,y), max: Math.max(x,y) };
  });
}

// A and B share the candidate loop. Yield periodically even without a trace.
function* enumerate(a, b, method, trace, limit = Infinity) {
  const big = Math.max(a,b), small = Math.min(a,b);
  const step = method === 'A' ? 1 : big;
  let loops = 0, mods = 0, n = big, batch = 0;
  const record = (key, message) => trace.push({ key, message, n, loops, mods });
  if (trace) record('init', '从较大的数开始');
  while (loops < limit) {
    loops++;
    if (trace) record('loop', '检查候选数 ' + n);
    const divisor = method === 'A' ? a : small;
    let r = n % divisor;
    mods++;
    if (trace) record('test', n + ' % ' + divisor + ' = ' + r);
    if (method === 'A' && r === 0) {
      r = n % b;
      mods++;
      if (trace) record('test', n + ' % ' + b + ' = ' + r);
    }
    if (r === 0) {
      if (trace) record('result', '最小公倍数为 ' + n);
      return { answer: n, loops, mods };
    }
    n += step;
    if (trace) record('next', '下一个候选数为 ' + n);
    if (++batch === 20000) {
      batch = 0;
      yield;
    }
  }
  return { answer: null, loops, mods };
}

function euclidLCM(a,b,trace) {
  const steps = trace ? [] : undefined;
  const result = runGcd(a,b,'D',steps);
  const answer = a / result.answer * b;
  if (trace) {
    trace.push({ key:'init', a, b, loops:0, mods:0, message:'保存原数，开始求最大公约数' });
    for (const frame of steps) {
      trace.push({ ...frame, key: frame.key === 'result' ? 'calculate' : frame.key,
        message: frame.text + (frame.key === 'result' ? '，' + a + ' ÷ ' + result.answer + ' × ' + b + ' = ' + answer : '') });
    }
    trace.push({ ...steps.at(-1), message:'最小公倍数为 ' + answer });
  }
  return { answer, mods:result.mods, loops:result.loops };
}

function lcmCode(a,b,method,py) {
  const lines = [];
  const line = (key,cpp,python) => lines.push([key,py ? python : cpp]);
  if (!py) line('', '#include <iostream>\nint main() {');
  line('init', '  int a = ' + a + ', b = ' + b + ';', 'a = ' + a + '\nb = ' + b);
  if (method === 'C') {
    line('init','  int x = a, y = b, r;', 'x = a\ny = b');
    line('condition','  while (y != 0) {','while y != 0:');
    line('mod','    r = x % y;', '    r = x % y');
    line('assignA','    x = y;', '    x = y');
    line('assignB','    y = r;', '    y = r');
    if (!py) line('', '  }');
    line('calculate','  int n = a / x * b;', 'n = a // x * b');
  } else {
    line('init','  int n = a > b ? a : b;', 'n = max(a, b)');
    if (method === 'B') line('init','  int step = n, small = a < b ? a : b;', 'step = n\nsmall = min(a, b)');
    line('loop','  while (true) {','while True:');
    if (method === 'A') line('test','    if (n % a == 0 && n % b == 0)', '    if n % a == 0 and n % b == 0:');
    else line('test','    if (n % small == 0)', '    if n % small == 0:');
    line('result','      break;', '        break');
    line('next',method === 'A' ? '    ++n;' : '    n += step;',method === 'A' ? '    n += 1' : '    n += step');
    if (!py) line('', '  }');
  }
  line('result','  std::cout << n;', 'print(n)');
  if (!py) line('', '  return 0;\n}');
  return lines;
}
