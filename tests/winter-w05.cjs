const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const api=vm.runInNewContext(['numbers/factorization-engine','winter/w05/content','winter/w05/model']
  .map(path=>fs.readFileSync('labs/'+path+'.js','utf8')).join('\n')+
  ';({pieces,rowOf,pathTree,splitPair,simulate,ladder,legal,solver,twos,countdown,faulty,frames})');
assert.equal(api.frames.length,17);
const checkTree=t=>{
  if(!t.children)return;
  assert.equal(t.value,t.children[0].value*t.children[1].value);
  t.children.forEach(checkTree);
};
for(let k=0;k<3;k++){
  for(let d=0;d<=3;d++)checkTree(api.pathTree(k,d));
  assert.deepEqual([...api.rowOf(api.pathTree(k,3))].sort(),[2,2,3,3]);
}
for(const x of ['',0,-2,'2.3','abc','1e2'])assert.equal(api.legal(x),false);
const root={value:12};
for(const [a,b] of [[1,12],[0,0],[3,3],[2.5,4.8],[-2,-6]])assert.ok(api.splitPair(root,a,b));
assert.equal(api.splitPair(root,4,3),'');
assert.ok(api.splitPair(root.children[0],1,3));
assert.equal(api.splitPair(root.children[1],2,2),'');
checkTree(root);
assert.deepEqual(Array.from(api.ladder(36),r=>[r.before,r.i,r.n]),[[36,2,18],[18,2,9],[9,3,3],[3,3,1]]);
for(let n=2;n<=1000;n++){
  const rows=api.simulate('main',n),out=rows.at(-1).out;
  assert.equal(rows.at(-1).n,1);
  assert.deepEqual([...out],[...api.pieces(n)]);
  assert.equal(out.reduce((x,y)=>x*y,1),n);
}
const cases=[[12,[2,2,3]],[18,[2,3,3]],[36,[2,2,3,3]],[1,['1没有质因数']],[17,[17]],[16,[2,2,2,2]]];
const trace=`import sys, json
code=compile(sys.stdin.read(),'W05','exec')
lines=[]
output=[]
def record(f,event,arg):
    if f.f_code.co_filename=='W05' and event=='line':
        lines.append([f.f_lineno,f.f_locals.get('n'),f.f_locals.get('i'),output.copy()])
    return record
sys.settrace(record)
exec(code,{'input':lambda:sys.argv[1], 'print':output.append})
sys.settrace(None)
print(json.dumps([lines,output]))`;
for(const [kind,source,n,expected] of [...cases.map(([n,arr])=>['main',api.solver,n,arr]),['count',api.countdown,5,[5,4,3,2,1]],['two',api.twos,24,[2,2,2]]]){
  const rows=api.simulate(kind,n);
  const [lines,output]=JSON.parse(execFileSync('python3',['-c',trace,String(n)],{input:source,encoding:'utf8'}));
  assert.deepEqual(output,expected);
  assert.equal(lines.length,rows.length);
  rows.forEach((r,k)=>{
    const prev=rows[k-1];
    assert.deepEqual([r.line,prev?.n??null,kind==='main'?prev?.i??null:null,[...(prev?.out||[])]],lines[k]);
  });
  assert.deepEqual([...rows.at(-1).out],expected);
}
const bug=api.simulate('bug',12);
assert.ok(bug.length<=42);
assert.equal(bug.at(-1).n,2);
assert.deepEqual([...bug.at(-1).out],[2,3]);
console.log('PASS W05: 3 trees, 999 decompositions, short division, 8 CPython traces, bounded bug');
