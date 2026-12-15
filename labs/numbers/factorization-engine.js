'use strict';

// Unordered, non-trivial pairs. The first smaller member is always prime.
function pairsOf(n) {
  const pairs = [];
  for (let a = 2; a <= n / a; a++) {
    if (n % a === 0) pairs.push([a, n / a]);
  }
  return pairs;
}

function splitNode(node, a) {
  if (node.children || !Number.isInteger(a) || a < 2 || a > node.value / a || node.value % a) return false;
  node.children = [{ value: a }, { value: node.value / a }];
  return true;
}

function leaves(node) {
  return node.children ? node.children.flatMap(leaves) : [node];
}

function factorize(originalN, optimized, trace) {
  let n = originalN;
  let count = 0;
  let i = 2;
  const factors = [];
  // Append-only factors: each snapshot only needs the length of its prefix.
  function record(key, remainder = null, dividend = n, divisor = i) {
    trace.push({ key, n, i, count, size: factors.length, remainder, dividend, divisor });
  }
  if (trace) record('init');
  while (optimized ? i <= Math.floor(n / i) : i <= n) {
    if (trace) record('loop');
    let r = n % i;
    count++;
    if (trace) record('first', r);
    while (r === 0) {
      if (trace) record('test', r);
      factors.push(i);
      n /= i;
      if (trace) record('take', r, n * i);
      r = n % i;
      count++;
      if (trace) record('repeat', r);
    }
    if (trace) record('test', r);
    i++;
    if (trace) record('next');
  }
  if (optimized && n > 1) {
    const last = n;
    factors.push(last);
    n = 1;
    if (trace) record('last', null, last, last);
  }
  if (trace) record('done');
  return { factors, count };
}

function factorCode(value, optimized, python) {
  const limit = optimized ? (python ? 'n // i' : 'n / i') : 'n';
  if (python) return [
    ['', 'originalN = ' + value],
    ['init', 'n, i, count = originalN, 2, 0'],
    ['loop', 'while i <= ' + limit + ':'],
    ['first', '    r = n % i'],
    ['first', '    count += 1'],
    ['test', '    while r == 0:'],
    ['take', '        print(i)'],
    ['take', '        n //= i'],
    ['repeat', '        r = n % i'],
    ['repeat', '        count += 1'],
    ['next', '    i += 1'],
    ...(optimized ? [['last', 'if n > 1:'], ['last', '    print(n)'], ['last', '    n = 1']] : []),
    ['done', 'print(count)']
  ];
  return [
    ['', '#include <iostream>'],
    ['', 'int main() {'],
    ['', '  int originalN = ' + value + ';'],
    ['init', '  int n = originalN, i = 2, count = 0;'],
    ['loop', '  while (i <= ' + limit + ') {'],
    ['first', '    int r = n % i;'],
    ['first', '    ++count;'],
    ['test', '    while (r == 0) {'],
    ['take', '      std::cout << i << std::endl;'],
    ['take', '      n /= i;'],
    ['repeat', '      r = n % i;'],
    ['repeat', '      ++count;'],
    ['', '    }'],
    ['next', '    ++i;'],
    ['', '  }'],
    ...(optimized ? [['last', '  if (n > 1) {'], ['last', '    std::cout << n << std::endl;'],
      ['last', '    n = 1;'], ['', '  }']] : []),
    ['done', '  std::cout << count << std::endl;'],
    ['', '  return 0;'], ['', '}']
  ];
}

const bases = [2, 3, 5, 7, 11];
function buildInteger(powers, primes = bases) {
  return powers.reduce((value, power, idx) => value * BigInt(primes[idx]) ** BigInt(power), 1n);
}
