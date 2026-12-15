'use strict';

function linearCode(n, python) {
  const lines = [];
  function add(key, cpp, py) {
    const text = python ? py : cpp;
    if (text) lines.push([key,text]);
  }
  add('', '#include <iostream>\nbool vis[501];\nint prime[501];\nint cnt;\nint main() {');
  add('init','  int n = ' + n + ';', 'n = ' + n + '\nvis = [False] * (n + 1)\nprime = [0] * (n + 1)\ncnt = 0');
  add('init','  int i = 2;', 'i = 2');
  add('outer','  while (i <= n) {','while i <= n:');
  add('discover','    if (!vis[i]) {','    if not vis[i]:');
  add('push','      prime[cnt++] = i;','        prime[cnt] = i\n        cnt += 1');
  add('', '    }');
  add('start','    int j = 0;', '    j = 0');
  add('inner','    while (j < cnt) {','    while j < cnt:');
  add('bound','      if (prime[j] > n / i)','        if prime[j] > n // i:');
  add('outside','        break;', '            break');
  add('mark','      vis[i * prime[j]] = true;', '        vis[i * prime[j]] = True');
  add('mod','      if (i % prime[j] == 0)', '        if i % prime[j] == 0:');
  add('divide','        break;', '            break');
  add('next','      ++j;', '        j += 1');
  add('', '    }');
  add('advance','    ++i;', '    i += 1');
  add('', '  }');
  add('done','  for (int k = 0; k < cnt; ++k)\n    std::cout << prime[k] << " ";','for k in range(cnt):\n    print(prime[k])');
  add('', '  return 0;\n}');
  return lines;
}
