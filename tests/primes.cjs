const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const file = require.resolve('../labs/numbers/prime-engine.js');
const run = runInNewContext(readFileSync(file, 'utf8') + '\ntrialDivision');

const cases = [
  [1, false, 0, 0, 0], [2, true, 0, 0, 0], [3, true, 1, 0, 1],
  [4, false, 1, 1, 1], [36, false, 1, 1, 1], [49, false, 6, 6, 4],
  [97, true, 95, 8, 5], [121, false, 10, 10, 6],
  [9973, true, 9971, 98, 50], [99991, true, 99989, 315, 158],
  [999983, true, 999981, 998, 500], [1000000, false, 1, 1, 1]
];
for (const [n, prime, ...expected] of cases) {
  ['A', 'B', 'C'].forEach((method, index) => {
    const result = run(n, method);
    assert.equal(result.flag, prime, method + n);
    assert.equal(result.count, expected[index], method + n);
  });
}

for (let n = 1; n <= 1000; n++) {
  let first = 2;
  while (first < n && n % first !== 0) first++;
  for (const method of 'ABC') {
    const trace = [];
    const result = run(n, method, trace);
    assert.equal(result.flag, first === n);
    assert.equal(result.count, run(n, method).count);
    const checks = trace.filter(frame => frame.key === 'mod');
    assert.equal(checks.length, result.count);
    checks.forEach(({ i, r, count }, index) => {
      assert.equal(count, index + 1);
      assert.equal(r, n % i);
      assert.ok(i <= first);
    });
    if (first < n) assert.equal(checks.at(-1).i, first);
  }
}
console.log('Prime checks passed');
