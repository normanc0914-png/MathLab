'use strict';
const assert=require('node:assert/strict');
const {measure,options,cornerCells}=require('../tools/cpa/rectangle-grid.js');
const list=plans=>plans.map(p=>[p.rows,p.cols,p.area,p.perimeter]);
const fixed=options('area',24), fence=options('perimeter',20);
assert.deepEqual(list(fixed),[[1,24,24,50],[2,12,24,28],[3,8,24,22],[4,6,24,20]]);
assert.deepEqual(list(fence),[[1,9,9,20],[2,8,16,20],[3,7,21,20],[4,6,24,20],[5,5,25,20]]);
assert.equal(Math.max(...fence.map(p=>p.area)),25);
for(const corner of ['TL','TR','BL','BR']) {
  const holes=cornerCells(4,6,2,corner);
  assert.equal(new Set(holes).size,4);
  const cells=Array.from({length:24},(_,i)=>i);
  const expected=cells.filter(i=>(corner[0]==='T'?i<12:i>=12) && (corner[1]==='L'?i%6<2:i%6>=4));
  assert.deepEqual(holes,expected);
  assert.equal(cells.filter(i=>!holes.includes(i)).length,20);
}
assert.equal(measure(4,6).area-measure(2,2).area,20);
assert.equal(measure(2,6).area+measure(2,4).area,20);
for(let n=1;n<=100;n++) {
  const pairs={area:[],perimeter:[]};
  for(let a=1;a<=n;a++) for(let b=a;b<=n;b++) {
    if(a*b===n) pairs.area.push([a,b]);
    if(a+a+b+b===n) pairs.perimeter.push([a,b]);
  }
  for(const key in pairs) assert.deepEqual(options(key,n).map(p=>[p.rows,p.cols]),pairs[key]);
}
assert.throws(()=>measure(-1,4));
assert.throws(()=>cornerCells(4,6,5,'TR'));
assert.throws(()=>options('area',0));
console.log('All nine plans, four corner cuts and 200 exhaustive comparisons passed.');
