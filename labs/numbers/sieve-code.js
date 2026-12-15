'use strict';

// The teaching range is 2..500. The global array starts entirely false.
function sieveCode(n, method, python) {
  const lines = [];
  function add(key, cpp, py) {
    const text = python ? py : cpp;
    if (text) lines.push([key,text]);
  }
  add('', '#include <iostream>');
  if (method !== 'trial') add('', 'bool vis[501];');
  add('', 'int main() {');
  add('init', '  int n = ' + n + ';', 'n = ' + n);
  if (method === 'trial') {
    add('outer', '  for (int i = 2; i <= n; ++i) {', 'for i in range(2, n + 1):');
    add('outer', '    bool prime = true;', '    prime = True');
    add('outer', '    int j = 2;', '    j = 2');
    add('inner', '    while (j <= i / j) {', '    while j <= i // j:');
    add('mod', '      if (i % j == 0) {', '        if i % j == 0:');
    add('break', '        prime = false;', '            prime = False');
    add('break', '        break;', '            break');
    add('', '      }');
    add('next', '      ++j;', '        j += 1');
    add('', '    }');
    add('report', '    if (prime) std::cout << i << " ";', '    if prime:\n        print(i)');
    add('', '  }');
  } else {
    const start = method === 'basic' ? '2 * i' : 'i * i';
    add('init', '', 'vis = [False] * (n + 1)');
    add('init', '', 'i = 2');
    add('outer', '  for (int i = 2; i <= n / i; ++i) {', 'while i <= n // i:');
    add('check', '    if (!vis[i]) {', '    if not vis[i]:');
    add('start', '      int j = ' + start + ';', '        j = ' + start);
    add('inner', '      while (j <= n) {','        while j <= n:');
    add('mark', '        vis[j] = true;', '            vis[j] = True');
    add('increment', '        j += i;', '            j += i');
    add('', '      }\n    }');
    add('advance', '', '    i += 1');
    add('', '  }');
    add('report', '  for (int i = 2; i <= n; ++i)', 'for i in range(2, n + 1):');
    add('report', '    if (!vis[i]) std::cout << i << " ";', '    if not vis[i]:\n        print(i)');
  }
  add('done', '  return 0;\n}', '# 输出完成');
  return lines;
}
