const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const {divide}=require('../tools/cpa/grouping');
const read=f=>fs.readFileSync('labs/winter/w03/'+f+'.js','utf8');
const api=vm.runInNewContext(fs.readFileSync('labs/numbers/factor-axis.js','utf8')+read('model')+read('content')+
  ';({knownFactors,identity,counterStep,collectPair,discoveries,classify,judge,countCode,frames})',{divide});
assert.equal(api.frames.length,15);
const book={};
for(let n=1;n<=120;n++){
  let found=[];
  const expected=[];
  for(let i=1;i<=n;i++){
    const hit=Number.isInteger(n/i);
    const step=api.counterStep(n,i,found);
    assert.equal(step.before,expected.length);
    if(hit)expected.push(i);
    assert.equal(step.r,n%i);
    assert.deepEqual([...step.found],expected);
    found=step.found;
    assert.equal(api.collectPair(book,n,i),hit&&i<=n/i);
  }
  assert.deepEqual([...api.discoveries(book,n)],expected);
  assert.deepEqual([...api.knownFactors({}, {[n]:Array.from({length:n},(_,j)=>j+1)},n)],expected);
  assert.deepEqual([...api.knownFactors(book,{[n]:expected},n)],expected);
  assert.equal(api.identity(n),n===1?2:expected.length===2?0:1);
  assert.equal(book[n].length,Math.ceil(expected.length/2));
}
for(const [n,count,answer] of [[1,1,'既不是质数，也不是合数'],[2,2,'质数'],[7,2,'质数'],[9,3,'合数'],[12,6,'合数'],[17,2,'质数'],[24,8,'合数'],[49,3,'合数']]){
  const run=code=>execFileSync('python3',['-c',code],{input:String(n),encoding:'utf8'}).trim();
  assert.equal(run(api.countCode+'\nprint(s)'),String(count));
  assert.equal(run(api.judge),answer);
  assert.equal(api.classify(count),answer);
}
console.log('PASS W03: 7260 counter and pair steps, 16 Python runs');
