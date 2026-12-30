const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const {finder,frames}=vm.runInNewContext(fs.readFileSync('labs/winter/factor-tools.js','utf8')+fs.readFileSync('labs/winter/w02/content.js','utf8')+';({finder,frames})');
assert.equal(frames.length,14);
for(const n of [1,2,12,16,17,24,36,120,123456]){
  const expected=Array.from({length:n},(_,i)=>i+1).filter(i=>n%i===0);
  const result=execFileSync('python3',['-c',finder],{input:String(n),encoding:'utf8'}).trim().split('\n').map(Number);
  assert.deepEqual(result,expected);
}
console.log('PASS W02: 15 screens, nine Python factor lists');
