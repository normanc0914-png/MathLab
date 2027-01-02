const P=require('../tools/math/poly');
const assert=require('node:assert/strict');
assert.deepEqual(P.levels.slice(1).map(a=>a.length),[1,1,2,5,12]);
assert.equal(P.catalog[4].map(t=>t.name).join(''),'IOLTS');
assert.equal(P.catalog[5].map(t=>t.name).join(''),'FILNPTUVWXYZ');
for(const {cells,id} of P.catalog.flat()){
  assert(P.connected(cells));
  for(const {cells:c} of P.variants(cells).values()){
    const moved=P.shift(c,9,-10);
    assert.equal(P.key(moved),id);
    const result=P.collect(moved,c.length,[cells]);
    assert.equal(result.index,0);
    let target=result.flip?P.turn(moved,'flip'):P.norm(moved);
    for(let i=0;i<result.rot;i++)target=P.turn(target,'cw');
    assert.deepEqual(target,P.norm(cells));
  }
}
for(const point of [[1,1],[2,0],[0,0]])assert.throws(()=>P.collect([[0,0],point],2,[]));
assert.throws(()=>P.collect([[0,0]],3,[]));
const square={w:4,h:4};
const line={cells:P.catalog[4][0].cells};
assert.throws(()=>P.inspect([line,line],square),/重叠/);
assert.throws(()=>P.inspect([{cells:[[4,0]]}],square),/边界/);
assert(P.inspect([line],{...square,type:'T'}).issue);
assert.equal(P.inspect([line],square).left,12);
for(const config of [{w:4,h:2,different:true},{w:5,h:3},square,...[...'IOLT'].map(type=>({...square,type}))]){
  const placed=P.solve(config);
  assert(P.inspect(placed,config).complete);
  assert.equal(new Set(placed.flatMap(p=>p.cells.map(String))).size,config.w*config.h);
}
assert.equal(P.solve({...square,type:'S'}),null);
console.log('PASS generated catalog, transformations, connectivity, coverage, seven layouts and S exhaustion');
