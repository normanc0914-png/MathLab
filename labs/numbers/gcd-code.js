'use strict';

// Each pair contains an execution key and a line of copyable source.
function gcdLines(a, b, method, py) {
  const lines = [];
  const add = (key, text) => lines.push([key, text]);
  const line = (key, cpp, python) => add(key, py ? python : cpp);
  line('', '#include <iostream>', '');
  if (method === 'B') {
    line('', 'int split(int n, int f[]) {', 'def split(n):');
    line('init', '  int i = 2, len = 0;', '    i, f = 2, []');
    line('loop', '  while (i <= n / i) {', '    while i <= n // i:');
    line('first', '    int r = n % i;', '        r = n % i');
    line('test', '    while (r == 0) {', '        while r == 0:');
    line('take', '      f[len++] = i;', '            f.append(i)');
    line('take', '      n /= i;', '            n //= i');
    line('repeat', '      r = n % i;', '            r = n % i');
    if (!py) add('', '    }');
    line('next', '    ++i;', '        i += 1');
    if (!py) add('', '  }');
    line('last', '  if (n > 1) {', '    if n > 1:');
    line('last', '    f[len++] = n;', '        f.append(n)');
    line('last', '    n = 1;', '        n = 1');
    if (!py) add('', '  }');
    line('done', '  return len;', '    return f');
    if (!py) add('', '}');
  }
  if (method === 'R') {
    line('call', 'int gcd(int a, int b) {', 'def gcd(a, b):');
    line('base', '  if (b == 0)', '    if b == 0:');
    line('stop', '    return a;', '        return a');
    line('recurse', '  int g = gcd(b, a % b);', '    g = gcd(b, a % b)');
    line('return', '  return g;', '    return g');
    if (!py) add('', '}');
  }
  if (!py) add('', 'int main() {');
  line('', '  int a = ' + a + ', b = ' + b + ';', 'a = ' + a + '\nb = ' + b);
  if (method === 'A') {
    line('', '  int g = 1;', 'g = 1');
    line('candidate', '  for (int d = a < b ? a : b; d >= 1; --d) {', 'for d in range(min(a, b), 0, -1):');
    line('check', '    if (a % d == 0 && b % d == 0) {', '    if a % d == 0 and b % d == 0:');
    line('result', '      g = d; break;', '        g = d\n        break');
    if (!py) add('', '    }\n  }');
  } else if (method === 'B') {
    if (!py) add('', '  int x[32], y[32];');
    line('', '  int u = split(a, x);', 'x = split(a)');
    line('', '  int v = split(b, y);', 'y = split(b)');
    line('start', '  int i = 0, j = 0, g = 1;', 'i = 0\nj = 0\ng = 1');
    line('match', '  while (i < u && j < v) {', 'while i < len(x) and j < len(y):');
    line('match', '    if (x[i] == y[j]) {', '    if x[i] == y[j]:');
    line('both', '      g *= x[i]; ++i; ++j;', '        g *= x[i]\n        i += 1\n        j += 1');
    line('x', '    } else if (x[i] < y[j]) ++i;', '    elif x[i] < y[j]:\n        i += 1');
    line('y', '    else ++j;', '    else:\n        j += 1');
    if (!py) add('', '  }');
  } else if (method === 'C') {
    line('condition', '  while (a != b) {', 'while a != b:');
    line('subA', '    if (a > b) a -= b;', '    if a > b:\n        a -= b');
    line('subB', '    else b -= a;', '    else:\n        b -= a');
    if (!py) add('', '  }');
  } else if (method === 'D') {
    line('condition', '  while (b != 0) {', 'while b != 0:');
    line('mod', '    int r = a % b;', '    r = a % b');
    line('assignA', '    a = b;', '    a = b');
    line('assignB', '    b = r;', '    b = r');
    if (!py) add('', '  }');
  } else {
    line('', '  int g = gcd(a, b);', 'g = gcd(a, b)');
  }
  const output = 'CD'.includes(method) ? 'a' : 'g';
  line('result', '  std::cout << ' + output + ';', 'print(' + output + ')');
  if (!py) add('', '  return 0;\n}');
  else lines.shift();
  return lines;
}
