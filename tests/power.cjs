const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const ctx={};
for (const name of ['power-engine','power-code']) {
  vm.runInNewContext(fs.readFileSync(__dirname+'/../labs/numbers/'+name+'.js','utf8'),ctx);
}
const {runPower,powerEstimate,powerSource,doubling,residueSeries}=ctx;
const normal=['plain','rec','loop','bit'];
for (const [a,b,answer] of [[2,0,1n],[2,1,2n],[2,13,8192n],[2,32,4294967296n],
  [2,63,9223372036854775808n],[3,10,59049n],[1,100,1n],[0,5,0n],[0,0,1n],[100,255,100n**255n]]) {
  for (const mode of normal) assert.equal(runPower(BigInt(a),BigInt(b),mode).ans,answer);
}
for (const [a,b,m,r] of [[2,13,7,2],[3,10,13,3],[2,100,7,2],[2,1000000000,7,2],
  [5,0,7,1],[5,0,1,0],[0,5,7,0],[0,0,1,0]]) {
  assert.equal(runPower(BigInt(a),BigInt(b),'mod',BigInt(m)).ans,BigInt(r));
}
assert.throws(()=>runPower(2n,1n,'mod',0n));
assert.equal(residueSeries(2n,8n).start,3);
assert.equal(residueSeries(2n,7n).period,3);
assert.equal(residueSeries(2n,101n).period,null);
for (let i=0;i<=255;i++) {
  const b=BigInt(i),a=3n;
  const nodes=doubling(a,i);
  assert.equal(nodes.filter(x=>x.chosen).reduce((s,x)=>s+x.e,0),i);
  for (const x of nodes) assert.equal(x.value,a**BigInt(x.e));
  assert.equal(nodes.at(-1).product,a**b);
  for (const mode of [...normal,'mod']) {
    const {ans,cost,log,rounds}=runPower(a,b,mode,17n);
    assert.equal(ans,mode==='mod'?a**b%17n:a**b);
    assert.deepEqual({...cost},{...powerEstimate(b,mode)});
    assert.equal(cost.total,log.filter(f=>['square','acc'].includes(f.key)).length);
    if (mode==='loop') for (const k of rounds) {
      const f=log[k];
      assert.equal(f.ans*f.a**f.b,a**b);
    }
    if (mode==='rec') {
      const calls=log.filter(f=>f.key==='call').map(f=>f.b);
      assert.equal(new Set(calls).size,calls.length);
      assert.equal(calls.length,cost.calls);
    }
    if (i===13 || i===0) for (const py of [true,false]) {
      const lines=powerSource(mode,py,a,b,17n);
      for (const f of log) assert.equal(lines.filter(([key])=>key===f.key).length,1);
    }
  }
}
console.log('Power cases, residue series, all 256 splits, invariants and counts passed');
