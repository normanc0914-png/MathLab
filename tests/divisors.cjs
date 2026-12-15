const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ctx = {};
for (const file of ['factorization-engine','linear-engine','divisor-engine','divisor-code']) {
  vm.runInNewContext(fs.readFileSync(__dirname+'/../labs/numbers/'+file+'.js','utf8'),ctx);
}
const db = ctx.buildSpf(1000000);
const batch = ctx.divisorTrace(500,4).counts;
function finish(task) {
  let step;
  do { step=task.next(); } while (!step.done);
  return step.value;
}
function verify(n,count,sum) {
  const info = ctx.divisorInfo(n);
  assert.equal(info.count,count);
  assert.equal(info.sum,sum);
  assert.equal(count%2===1,Number.isInteger(Math.sqrt(n)));
  const products=ctx.allProducts(info.powers.map(x=>x[0]),info.powers.map(x=>x[1]));
  assert.equal(new Set(products).size,count);
  assert.equal(products.reduce((a,b)=>a+b,0n),BigInt(sum));
  for (const d of products) assert.equal(BigInt(n)%d,0n);
  for (let m=0;m<4;m++) {
    const {ans,stats}=finish(ctx.countDivisors(n,m,db.spf));
    assert.equal(ans,count);
    if (m<2) assert.equal(stats.mods,m?Math.floor(Math.sqrt(n)):n);
    if (m===2) assert.equal(stats.mods,ctx.factorize(n,true).count);
    if (m>=2) {
      assert.equal(stats.takes,ctx.factorize(n,true).factors.length);
      assert.equal(stats.updates,info.powers.length);
    }
    if (m===3) assert.equal(stats.mods,0);
  }
}
for (const row of [[1,1,1],[2,2,3],[6,4,12],[12,6,28],[28,6,56],[36,9,91],[49,3,57],
  [60,12,168],[97,2,98],[360,24,1170],[1024,11,2047],[1000000,49,2480437]]) verify(...row);
for (let n=1;n<=500;n++) {
  const list=Array.from({length:n},(_,i)=>i+1).filter(i=>n%i===0);
  assert.equal(batch[n],list.length);
  verify(n,list.length,list.reduce((a,b)=>a+b));
}
for (let m=0;m<5;m++) {
  const run=ctx.divisorTrace(360,m);
  for (const py of [false,true]) {
    const keys=ctx.divisorSource(360,m,py,run.spf).map(line=>line[0]);
    for (const f of run.frames) assert.equal(keys.filter(k=>k===f.key).length,1);
  }
}
assert.equal(ctx.buildInteger([0,0,0]),1n);
assert.equal(ctx.buildInteger([5,5,5,5],[11,13,17,19]),46189n**5n);
assert.equal(new Set(ctx.allProducts([2,3,5],[5,5,5])).size,216);
console.log('Divisor counts, sums, SPF, batch, BigInt and trace checks passed');
