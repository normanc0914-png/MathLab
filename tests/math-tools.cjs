'use strict';
const assert=require('node:assert/strict');
const {compute,board,tools,start}=require('../tools/math/models.js');
const challenges=require('../tools/math/challenges.js');
const geom=s=>compute('geometry',s);
assert.throws(()=>geom([[1,1],[4,5],[1,5],[4,1]]));
assert.throws(()=>geom([[1,1],[2,2],[3,3]]));
assert.throws(()=>geom([[0,1],[1,1],[1,1]]));
assert.equal(geom([[0,0],[1,0],[0,1]]).area,0.5);
assert.equal(geom([[0,0],[4,0],[1,1],[0,4]]).area,4);
for(let a=1;a<=12;a++) for(let b=1;b<=6;b++){
  const quad=geom([[0,0],[a,0],[a,b],[0,b]]);
  assert.equal(quad.area,a*b);
  assert.equal(quad.perimeter,2*(a+b));
  assert.equal(geom([[0,0],[0,b],[a,0]]).area,a*b/2);
}
let fractions=0;
for(let b=1;b<=12;b++) for(let d=1;d<=12;d++){
  for(let a=0;a<=b;a++) for(let c=0;c<=d;c++){
    const {left,right,common,sign}=compute('fractions',[a,b,c,d]);
    assert.equal(left*b,common*a);
    assert.equal(right*d,common*c);
    assert.equal(sign,a/b===c/d?'=':a/b>c/d?'>':'<');
    fractions++;
  }
}
for(let n=0;n<=9999;n++) assert.equal(Number(compute('counter',n).join('')),n);
for(const n of [-1,10000,0.5,NaN]) assert.throws(()=>compute('counter',n));
for(let x=-10;x<=10;x++) for(let y=-10;y<=10;y++){
  assert.equal(compute('line',{from:x,to:y,step:1}),y);
}
assert.throws(()=>compute('line',{from:9,to:11,step:2}));
assert.throws(()=>compute('area',{rows:2,cols:3,cells:[0,0]}));
for(let mask=0;mask<4096;mask++){
  const cells=[];
  let edges=0;
  for(let i=0;i<12;i++) if(mask & 1<<i) {
    for(const c of cells) if(i-c===4 || (i-c===1 && i%4)) edges++;
    cells.push(i);
  }
  const {area,perimeter}=compute('area',{cols:4,rows:3,cells});
  assert.equal(area,cells.length);
  assert.equal(perimeter,4*cells.length-2*edges);
}
const hole=board();
hole.cells=hole.cells.filter(n=>![2,3,8,9].includes(n));
const solutions={
  geometry:[[[2,5],[6,2],[10,5]],[[2,1],[8,1],[8,5],[2,5]]],
  fractions:[[2,3,4,6],[3,4,5,8]],counter:[300,999],
  line:[{from:-3,to:2,step:5},{from:4,to:-2,step:6}],
  area:[board(6,4,true),hole]
};
for(const kind of tools) for(const r of [0,1]){
  const valid=challenges[kind][r].validate;
  const before=challenges[kind][r].initial??start(kind),solution=solutions[kind][r];
  assert.equal(valid(before,compute(kind,before),[before]),false);
  assert.equal(valid(solution,compute(kind,solution),r?[1000,999]:[298,299,300]),true);
}
console.log('PASS: 144 shapes, '+fractions+' fraction pairs, 10000 counters, 441 positions, 4096 cut patterns, 10 challenges');
