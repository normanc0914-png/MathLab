const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const file = require.resolve('../labs/numbers/factorization-engine.js');
const { factorize, splitNode, pairsOf, buildInteger } = runInNewContext(
  readFileSync(file, 'utf8') + '\n({factorize, splitNode, pairsOf, buildInteger})'
);
const cases = [
  [2, [2]], [12, [2,2,3]], [36, [2,2,3,3]], [49, [7,7]], [60, [2,2,3,5]],
  [72, [2,2,2,3,3]], [97, [97]], [360, [2,2,2,3,3,5]],
  [1024, Array(10).fill(2)], [9973, [9973]], [999983, [999983]],
  [1000000, [2,2,2,2,2,2,5,5,5,5,5,5]]
];
for (const [n, expected] of cases) {
  for (const fast of [false, true]) {
    const trace = n <= 10000 ? [] : undefined;
    const result = factorize(n, fast, trace);
    assert.deepEqual(Array.from(result.factors), expected);
    if (!trace) continue;
    assert.equal(trace.at(-1).n, 1);
    const mods = trace.filter(f => ['first', 'repeat'].includes(f.key));
    assert.equal(mods.length, result.count);
    mods.forEach((frame, j) => {
      assert.equal(frame.count, j + 1);
      assert.equal(frame.remainder, frame.n % frame.i);
    });
  }
}
for (let n = 2; n <= 10000; n++) {
  const a = factorize(n, false);
  const b = factorize(n, true);
  assert.deepEqual(a.factors, b.factors);
  assert.equal(a.factors.reduce((x, y) => x * y, 1), n);
  assert.ok(a.factors.every(p => !pairsOf(p).length));
  assert.ok(a.count >= b.count);
}
assert.equal(factorize(12, false).count, 5); // 12%2, 6%2, 3%2, 3%3, 1%3
assert.equal(factorize(12, true).count, 3);
assert.equal(factorize(999983, false).count, 999983);
assert.equal(factorize(999983, true).count, 998);
const node = { value: 60 };
for (const i of [0, 1, 60, 7, 1.5]) assert.equal(splitNode(node, i), false);
assert.ok(splitNode(node, 6));
assert.equal(splitNode(node, 4), false);
assert.equal(buildInteger([0,0,0,0,0]), 1n);
assert.equal(buildInteger([5,5,5,5,5]), 2310n ** 5n);
console.log('Factorization checks passed');
