const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInThisContext } = require('node:vm');
const code = ['sieve-engine','linear-engine','factorization-engine'].map(name =>
  readFileSync(require.resolve('../labs/numbers/' + name + '.js'),'utf8')).join('\n');
const { primeRange, linearRange, linearTrace, splitWithSpf, factorize } = runInThisContext(
  '(() => {' + code + '\nreturn {primeRange,linearRange,linearTrace,splitWithSpf,factorize};})()'
);
function finish(task) {
  let step;
  do { step = task.next(); } while (!step.done);
  return step.value;
}
for (const [n,count] of [[1,0],[2,1],[10,4],[49,15],[100,25],[1000,168],[1000000,78498]]) {
  const run = finish(linearRange(n,null,true));
  assert.equal(run.primes.length,count);
  assert.equal(run.first,n-count-1);
  assert.equal(run.repeats,0);
  assert.equal(run.marks,run.first);
  assert.equal(run.mods,run.marks);
  assert.ok(run.inner <= run.marks + n-1);
  const list = Array.from(run.primes);
  for (const method of ['trial','basic','square']) {
    const other = finish(primeRange(n,method));
    assert.deepEqual(other.primes,list);
    assert.equal(other.inner,other.mods+other.marks);
  }
  const expected = new Uint32Array(n+1);
  for (const p of list) for (let m=p; m<=n; m+=p) if (!expected[m]) expected[m] = p;
  assert.deepEqual(run.spf,expected);
  assert.throws(() => splitWithSpf(n+1,run.spf), RangeError);
  for (let v=1; v<=Math.min(1000,n); v++) {
    assert.deepEqual(splitWithSpf(v,run.spf),factorize(v,false).factors);
  }
  console.log(n,count,run.marks,run.repeats,run.inner);
}
for (const n of [1,2,10,49,100,500]) {
  const t = linearTrace(n);
  const written = new Set();
  t.frames.forEach((frame,k) => {
    const {key,i,p,product,marks,first} = frame;
    if (key==='mark') {
      assert.ok(product<=n);
      assert.equal(product,i*p);
      assert.equal(factorize(product,false).factors[0],p);
      assert.ok(!written.has(product));
      written.add(product);
    }
    if (key==='outside') {
      assert.ok(product>n);
      assert.equal(t.frames[k-1].key,'bound');
    }
    if (key==='divide') {
      assert.equal(i%p,0);
      assert.equal(t.frames[k-2].key,'mark');
    }
    assert.equal(first,written.size);
    assert.equal(marks-first,frame.repeats);
  });
  for (const p of t.result.primes) assert.equal(t.hits[p].length,0);
}
