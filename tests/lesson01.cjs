'use strict';
const assert=require('node:assert/strict');
const {patterns,cards,mixed,review,stages,solve,shapes,angles,triangle,combine}=require('../labs/school/grade3/lesson01/content.js');
const columns=require('../tools/math/columns.js');
assert.equal(stages.length,8);
assert.deepEqual(patterns.map(([a,b])=>a+b),[690,700,710,720,500,500,500,600]);
assert.deepEqual(mixed.flat().map(solve),[7,5,1,2,5,4,6,24,60,120,0,61,62,60,61,40,41,12]);
assert.deepEqual(review.map(solve),[767,789,104,270,108,64,5,60,1001,525]);
for(const [k,nums] of cards.entries()){
  for(const pair of [[0,1],[0,2],[1,2]]){
    for(const step of combine(nums,pair).split(' = ')){
      const reduced=step.replace(/\(([^()]+)\)/g,(_,x)=>String(solve(x)));
      assert.equal(solve(reduced),[740,750,148,100,898,612,295,591][k]);
    }
  }
}
assert.deepEqual(shapes.map(s=>s.name),['正方形','长方形','圆形','火箭']);
assert.deepEqual(shapes.slice(0,3).map(s=>s.rows.join('').split('1').length-1),[16,32,52]);
for(const {rows} of shapes)assert(rows.every(s=>s.length===10&&s===[...s].reverse().join('')));
for(const [x,name] of [[1,'直角'],[0,'锐角'],[2,'钝角']])
  assert.equal(angles([[2,5],[6,x],[10,5]]).name,name+'三角形');
assert.throws(()=>angles([[0,0],[1,1],[2,2]]));
const found=new Set();
for(let a=0;a<5;a++)for(let b=0;b<5;b++)for(let c=0;c<5;c++){
  const t=triangle([a,b,c]);if(t)found.add(t);
}
assert.equal(found.size,6);
assert.deepEqual(columns(1000,1,'-')[3].marks,[10,9,9,0]);
assert.deepEqual(columns(763,238,'+').at(-1).marks.slice(1),[1,1,1]);
assert.throws(()=>columns(1,2,'-'));
for(let k=0;k<10000;k++){
  const a=(k*761+23)%10000;
  for(const [x,y,op] of [[a,k,'+'],[Math.max(a,k),Math.min(a,k),'-']]){
    const f=columns(x,y,op);
    assert.equal(Number(f.at(-1).answer.reverse().join('')),op==='+'?x+y:x-y);
  }
}
console.log('PASS 8 sections, patterns, 24 pairings, 18 mixed, 10 review, symmetry, angles, six triangles, 20000 column calculations');
