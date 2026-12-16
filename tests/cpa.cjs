'use strict';
const assert = require('node:assert/strict');
const {model,position} = require('../tools/cpa/model.js');
const area = {cols:4,rows:3,allowed:['square'],overlap:false,snap:true,lockSnap:true};
const board = model(area);
assert.deepEqual(position(area,1.5,7),{x:2,y:2});
assert.deepEqual(position(area,-4,0.49),{x:0,y:0});
assert.deepEqual(position({...area,outside:true},-4,7),{x:-1,y:3});
assert.throws(()=>model({rows:0}));
assert.throws(()=>model({initial:[{x:NaN,y:1,type:'apple'}]}));
assert.throws(()=>board.add('apple'));
board.add('square');
board.apply({op:'copy',id:1});
assert.throws(()=>board.move(1,1,0));
assert.equal(board.move(1,0.3,0),false);
board.move(1,2.6,1.8);
const before = board.state();
board.apply({op:'delete',id:1});
board.undo();
assert.deepEqual(board.items,before.items);
const file=JSON.parse(JSON.stringify(board.state()));
const restored=board.restore(file);
assert.deepEqual(restored.state(),file);
restored.redo();
assert.equal(restored.items.length,1);
assert.equal(board.items.length,2);
for(let i=0;i<10;i++) board.add('square');
assert.equal(board.redo(),false);
assert.equal(new Set(board.items.map(t=>[t.x,t.y].join())).size,12);
assert.throws(()=>board.add('square'));
board.apply({op:'clear'});
assert.equal(board.items.length,0);
board.undo();
assert.equal(board.items.length,12);
for(const bad of [{snap:false},{items:[]},{cursor:-1},{actions:[{op:'add',type:'apple',x:0,y:0}]}]){
  assert.throws(()=>board.restore({...file,...bad}));
}
const fixed=model({counts:{apple:12,child1:3},allowAdd:false,allowDelete:false});
for(const op of ['copy','clear','delete']) assert.throws(()=>fixed.apply({op,id:1}));
assert.throws(()=>fixed.add('ball'));
fixed.move(1,4.3,2.9);
assert.equal(fixed.items[0].x,4.3);
assert.equal(fixed.items.length,15);
const free=model({cols:4,rows:3,overlap:false});
free.add('number',0);
assert.throws(()=>free.add('number',100));
free.add('circle');
assert.throws(()=>free.move(2,0.999,0));
let seed=420;
function rand(){seed=seed*16807%2147483647;return seed/2147483647;}
for(let i=0;i<500;i++){
  const state=free.state();
  try {free.move(2,rand()*6-1,rand()*5-1);}
  catch (err) {assert.match(err.message,/占用/);assert.deepEqual(free.state(),state);}
  const {x,y}=free.items[1];
  assert.ok(x>=0 && x<=3 && y>=0 && y<=2 && (x>=1 || y>=1));
}
assert.deepEqual(free.restore(free.state()).state(),free.state());
console.log('CPA placement, 500 seeded moves, history, permissions and import passed');
