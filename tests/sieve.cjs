const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInThisContext } = require('node:vm');
const src = readFileSync(require.resolve('../labs/numbers/sieve-engine.js'),'utf8');
const { primeRange, sieveTrace } = runInThisContext('(() => {' + src + '\nreturn {primeRange,sieveTrace};})()');
function run(n,method) {
  const task = primeRange(n,method);
  let step;
  do { step = task.next(); } while (!step.done);
  return step.value;
}
for (const [n,count] of [[1,0],[2,1],[10,4],[49,15],[100,25],[1000,168],[10000,1229],[100000,9592],[1000000,78498]]) {
  const a = run(n,'trial'), b = run(n,'basic'), c = run(n,'square');
  assert.equal(a.primes.length,count);
  assert.deepEqual(a.primes,b.primes);
  assert.deepEqual(a.primes,c.primes);
  assert.ok(c.marks <= b.marks);
  for (const r of [b,c]) {
    assert.equal(r.first,n-count-1);
    assert.equal(r.first+r.repeats,r.marks);
  }
  console.log(n,count,a.mods,b.marks,c.marks,c.repeats);
}
for (const method of ['basic','square']) {
  const t = sieveTrace(500,method);
  for (let v = 2; v <= 500; v++) {
    const sources = t.result.primes.filter(p => p*p<=500 && v%p===0 && v >= (method==='basic'?2*p:p*p));
    assert.deepEqual(t.hits[v].map(h=>h.p),sources);
    assert.equal(sources.length===0,t.result.primes.includes(v));
  }
  const seen = new Set();
  for (const f of t.frames) {
    if (f.key==='mark') {
      assert.equal(f.repeated,seen.has(f.j));
      seen.add(f.j);
    }
    assert.equal(f.first,seen.size);
    assert.equal(f.first+f.repeats,f.marks);
  }
}
const t = sieveTrace(100,'square');
assert.deepEqual(t.hits[30].map(h=>h.p),[2,3,5]);
assert.deepEqual(t.hits[49].map(h=>h.p),[7]);
assert.equal(t.result.marks,104);
assert.equal(t.result.repeats,30);
assert.equal(t.result.first,74);
