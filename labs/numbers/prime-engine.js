'use strict';

// The arena skips tracing. Only an animation (n <= 1000) records snapshots.
function trialDivision(n, method, trace) {
  const odd = method === 'C';
  let flag = n >= 2;
  let count = 0;
  let i = 2;
  let r = null;
  function record(key) {
    trace.push({ key, i, r, count, flag });
  }
  if (trace) record('init');
  while (flag && (method === 'A' ? i < n :
    odd && i === 2 ? n > 2 : i <= Math.floor(n / i))) {
    if (trace) record('loop');
    r = n % i;
    count++;
    if (trace) record('mod');
    if (r === 0) {
      flag = false;
      if (trace) record('hit');
      break;
    }
    if (trace) record('test');
    i += odd && i > 2 ? 2 : 1;
    if (trace) record('next');
  }
  if (trace) record('result');
  return { count, flag };
}

// Keys link the same operation in both languages to a trace snapshot.
function sourceLines(n, method, python) {
  const odd = method === 'C';
  const cppLimit = { A: 'i < n', B: 'i <= n / i',
    C: '((i == 2 && n > 2) || (i > 2 && i <= n / i))' };
  const pyLimit = { A: 'i < n', B: 'i <= n // i',
    C: '((i == 2 and n > 2) or (i > 2 and i <= n // i))' };
  if (python) return [
    ['', 'n = ' + n],
    ['', 'i, r, count = 2, None, 0'],
    ['init', 'flag = n >= 2'],
    ['loop', 'while flag and ' + pyLimit[method] + ':'],
    ['mod', '    r = n % i'],
    ['mod', '    count += 1'],
    ['test', '    if r == 0:'],
    ['hit', '        flag = False'],
    ['hit', '        break'],
    ['next', odd ? '    i += 2 if i > 2 else 1' : '    i += 1'],
    ['result', 'print(int(flag), count)']
  ];
  return [
    ['', '#include <iostream>'],
    ['', 'int main() {'],
    ['', '  int n = ' + n + ', i = 2, r = -1, count = 0;'],
    ['init', '  bool flag = n >= 2;'],
    ['loop', '  while (flag && ' + cppLimit[method] + ') {'],
    ['mod', '    r = n % i;'],
    ['mod', '    ++count;'],
    ['test', '    if (r == 0) {'],
    ['hit', '      flag = false;'],
    ['hit', '      break;'],
    ['', '    }'],
    ['next', odd ? '    i += (i > 2 ? 2 : 1);' : '    ++i;'],
    ['', '  }'],
    ['result', '  std::cout << flag << " " << count;'],
    ['', '  return 0;'],
    ['', '}']
  ];
}
