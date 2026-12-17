'use strict';
const assert=require('node:assert/strict');
const {compute,board,tools,start}=require('../tools/math/models.js');
const cut=require('../tools/math/cut-model.js');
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
assert.equal(compute('area',hole).perimeter,24);
for(const k of tools) assert.ok(compute(k,start(k))!==undefined);
const sheet=cut.start();
const annotated=cut.mark(sheet,0,[6,3],'3.5');
const halves=cut.slice(annotated,[8,0],[8,9]);
assert.deepEqual(cut.measure(halves).areas,[20,20]);
assert.deepEqual(cut.measure(cut.slice(sheet,[4,2],[12,7])).areas,[20,20]);
assert.deepEqual(cut.measure(cut.slice(halves,[0,4],[16,4])).areas.sort((a,b)=>a-b),[8,8,12,12]);
assert.deepEqual(cut.move(halves,halves.labels[0].on,-1,0).labels[0].at,[5,3]);
assert.deepEqual(halves.labels[0].at,[6,3]);
for(const text of ['1/0','abc','<script>','',null]) assert.throws(()=>cut.mark(sheet,0,[6,3],text));
for(const text of ['7','-2.1','3/4']) assert.equal(cut.mark(sheet,0,[6,3],text).labels[0].text,text);
for(const [a,b] of [[[1,1],[1,1]],[[4,2],[12,2]],[[6,3],[7,4]],[[1,5],[4,2]]])
  assert.throws(()=>cut.slice(sheet,a,b));
let count=0;
for(const name of ['rectangle','triangle','trapezoid','parallelogram','square']){
  const s=cut.start(name), before=cut.measure(s).total;
  for(let a=0;a<=9;a++) for(let b=0;b<=9;b++){
    let parts;
    try{parts=cut.slice(s,[0,a],[16,b]);}
    catch(error){assert.match(error.message,/穿过/);continue;}
    const r=cut.measure(parts);
    assert.equal(r.areas.length,2);
    assert.ok(Math.abs(r.total-before)<1e-7);
    count++;
  }
}
assert.ok(count>250);
console.log('PASS: original five tools and '+count+' cuts with conserved area');
