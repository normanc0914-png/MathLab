const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const src = ['factorization-engine', 'gcd-engine', 'gcd-code'].map(name =>
  readFileSync(require.resolve('../labs/numbers/' + name + '.js'), 'utf8')).join('\n');
const { runGcd, cutting, subtractionRuns } = runInNewContext(src + '\n({runGcd, cutting, subtractionRuns})');
const cases = [
  [1,1,1],[1,97,1],[24,36,12],[48,18,6],[72,120,24],[17,19,1],[8,9,1],
  [48,48,48],[60,120,60],[55,34,1],[81,27,27],[100000,99999,1],
  [999983,1,1],[832040,514229,1],[1000000,500000,500000]
];
for (const [x,y,g] of cases) {
  for (const [a,b] of [[x,y],[y,x]]) {
    for (const m of 'ABCDR') {
      const stats = runGcd(a,b,m);
      assert.equal(stats.answer,g);
      if (a <= 10000 && b <= 10000) assert.deepEqual(runGcd(a,b,m,[]), stats);
    }
    const seq = subtractionRuns(a,b);
    assert.equal(seq.steps, runGcd(a,b,'C').subs);
    assert.deepEqual([...seq.at(seq.steps)], [g,g]);
  }
}
for (let w = 1; w <= 100; w++) for (let h = 1; h <= 100; h++) {
  const { squares, rounds, side, tiles } = cutting(w,h);
  let area = 0;
  for (const s of squares) {
    assert.ok(s.x + s.side <= w && s.y + s.side <= h);
    area += s.side ** 2;
    assert.equal(area + s.rest.w * s.rest.h, w*h);
  }
  assert.equal(area,w*h);
  assert.equal(side,runGcd(w,h).answer);
  assert.equal(tiles*side*side,w*h);
  assert.equal(rounds.at(-1).r,0);
  for (const m of 'ABC') assert.equal(runGcd(w,h,m).answer,side);
}
assert.equal(runGcd(5,4,'A').mods,5);
assert.equal(runGcd(4,5,'A').mods,7);
assert.equal(runGcd(12,12,'B').mods,6);
assert.equal(runGcd(12,12,'B').matches,3);
assert.equal(runGcd(12,12,'B').loops,9);
const loop = [], stack = [];
runGcd(48,18,'D',loop);
assert.deepEqual(loop.slice(0,4).map(s=>[s.a,s.b,s.r]),[[48,18,null],[48,18,12],[18,18,12],[18,12,12]]);
runGcd(48,18,'R',stack);
assert.deepEqual(stack.filter(s=>s.stack).map(s=>s.stack.length),[1,1,1,2,2,2,3,3,3,4,4,4,3,2,1]);
console.log('GCD cases, swapped inputs and 10000 rectangles passed');
