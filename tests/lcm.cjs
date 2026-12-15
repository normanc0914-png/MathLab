const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const src = ['factorization-engine','gcd-engine','lcm-engine'].map(name =>
  readFileSync(require.resolve('../labs/numbers/' + name + '.js'),'utf8')).join('\n');
const { buildPowers, runGcd, euclidLCM, enumerate, bruteLimit } = runInNewContext(
  src + '\n({buildPowers,runGcd,euclidLCM,enumerate,bruteLimit})'
);
function finish(job) {
  let r;
  do { r = job.next(); } while (!r.done);
  return r.value;
}
function check(a,b) {
  const c = euclidLCM(a,b);
  const g = runGcd(a,b).answer;
  assert.equal(c.answer*g,a*b);
  const fast = finish(enumerate(a,b,'B'));
  assert.equal(fast.answer,c.answer);
  assert.equal(fast.loops,fast.mods);
  assert.equal(fast.loops,Math.min(a,b)/g);
  const slow = finish(enumerate(a,b,'A',null,bruteLimit));
  const start = Math.max(a,b);
  const end = Math.min(c.answer,start+bruteLimit-1);
  assert.equal(slow.answer,end === c.answer ? end : null);
  assert.equal(slow.loops,end-start+1);
  assert.equal(slow.mods,slow.loops+Math.floor(end/a)-Math.floor((start-1)/a));
  const rows = buildPowers(a,b);
  for (const [key,value] of Object.entries({x:a,y:b,min:g,max:c.answer})) {
    assert.equal(rows.reduce((v,row) => v*row.p**row[key],1),value);
  }
  for (const row of rows) assert.equal(row.min+row.max,row.x+row.y);
  if (a <= 30 && b <= 30) {
    let t = 1;
    while (t%a || t%b) t++;
    assert.equal(t,c.answer);
  }
}
for (let a=1; a<=100; a++) for (let b=1; b<=100; b++) check(a,b);
for (const [a,b] of [[97,101],[999983,999979],[1000000,500000],[10000,9999],[1,1000000]]) {
  check(a,b);
  check(b,a);
}
console.log('LCM results, limits, counts, periods and exponents passed');
