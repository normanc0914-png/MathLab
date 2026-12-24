const assert=require('node:assert/strict');
const {divide,check}=require('../tools/cpa/grouping');
const {readFileSync}=require('node:fs');
const {spawnSync}=require('node:child_process');
const vm=require('node:vm');
const content=readFileSync(__dirname+'/../labs/winter/checker.js','utf8')+readFileSync(__dirname+'/../labs/winter/w01/content.js','utf8');
const {lessons,samples}=vm.runInNewContext(content+'\n({lessons,samples})');
for(let n=1;n<=120;n++)for(let a=1;a<=120;a++){
  const {q,r}=divide(n,a);
  assert.equal(n,q*a+r);
  assert(r>=0&&r<a);
}
for(const bad of [0,'',-1,1.5,121,'abc','1e2']){
  assert.throws(()=>divide(bad,2));assert.throws(()=>divide(1,bad));
}
assert.match(check([2,2,2,2,2],2),/剩 2/);
assert.match(check([0,0],12),/再分/);
assert.match(check([5,7],0),/一样多吗/);
for(const [n,a] of [...samples,[1,1],[1,120],[1000000000,7]]){
  const expected=[n+' '+a,''+(n%a),n%a?'False':'True',a+(n%a?' 不是 ':' 是 ')+n+' 的因数'];
  lessons.forEach(([,code],i)=>{
    assert(!/\b(for|while)\b/.test(code));
    const run=spawnSync('python3',['-I','-c',code],{encoding:'utf8',timeout:3000,input:n+'\n'+a+'\n'});
    assert.equal(run.status,0,run.stderr);
    assert.equal(run.stdout.trim().split('：').pop(),expected[i]);
  });
}
console.log('PASS W01: 14400 divisions, validation, sharing and 24 Python 3 runs');
