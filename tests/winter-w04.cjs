const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const api=vm.runInNewContext(['numbers/factor-axis','winter/w04/content','winter/w04/model']
  .map(x=>fs.readFileSync('labs/'+x+'.js','utf8')).join('\n')+
  ';({initialTrace,advance,finishRound,adjacent,distribution,evidence,primes,identity,nestedCode,generator,bugCode,reviewCode,singleCode,outerCode,frames})');
const expected=[2,3,5,7,11,13,17,19,23,29,31,37,41,43,47,53,59,61,67,71,73,79,83,89,97];
const plain=x=>JSON.parse(JSON.stringify(x));
assert.equal(api.frames.length,16);
assert.deepEqual([...api.primes],expected);
assert.deepEqual(Array.from(api.distribution(api.primes),a=>a.length),[4,4,2,2,3,2,2,3,2,1]);
assert.deepEqual(plain(api.adjacent(api.primes)),expected.slice(1).map((b,k)=>[expected[k],b]));
assert.deepEqual(plain(api.adjacent([2,5,7])),[[5,7]]);
assert.deepEqual(plain(api.evidence([1,4,7,9,97],5)),[2,3,5,7,97]);
for(let i=1;i<=100;i++)assert.equal(api.identity(i),i===1?'既不是质数也不是合数':expected.includes(i)?'质数':'合数');
const run=(source,input='')=>execFileSync('python3',['-c',source],{input:String(input),encoding:'utf8'}).trim();
assert.equal(run(api.bugCode),'2');
assert.equal(run(api.reviewCode),'3');
assert.equal(run(api.singleCode,9),'');
assert.equal(run(api.singleCode,13),'13');
assert.equal(run(api.outerCode),Array.from({length:99},(_,k)=>k+2).join('\n'));
for(const n of [10,30,100,1])assert.equal(run(api.generator,n),expected.filter(x=>x<=n).join('\n'));
// CPython line events occur before each statement. Compare the next statement and all locals.
const trace=JSON.parse(run(`import sys,json
rows=[]
def trace(frame,event,arg):
    if event=="line" and frame.f_code.co_filename=="W04":
        rows.append([frame.f_lineno]+[frame.f_locals.get(x) for x in ("n","i","s")])
    return trace
src=compile(sys.stdin.read(),"W04","exec")
sys.settrace(trace)
exec(src,{"print":lambda n:None})
sys.settrace(None)
print(json.dumps(rows))`,api.nestedCode));
const t=api.initialTrace();
let zeros=0;
for(const row of trace){
  assert.deepEqual([t.next,t.n,t.i,t.s],row);
  api.advance(t);
  if(t.line===2){zeros++;assert.equal(t.s,0);}
  if(t.line===5)assert.equal(t.r,t.n%t.i);
  if(t.line===8)assert.equal(t.hits.length,t.s);
}
assert.equal(zeros,99);
assert.equal(t.next,0);
assert.deepEqual([...t.out],expected);
const fast=api.initialTrace();
for(let n=2;n<=100;n++){
  api.finishRound(fast);
  assert.equal(fast.n,n);
  assert.deepEqual([...fast.out],expected.filter(x=>x<=n));
}
console.log('PASS W04: 100 numbers, 10 bins, 24 gaps, 4 generators, '+trace.length+' CPython line events, 99 resets');
