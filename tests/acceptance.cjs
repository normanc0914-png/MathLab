'use strict';
// Independent small oracles, deterministic generator. No browser or npm install required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const lab = {};
for (const name of ['factor-axis','prime-engine','factorization-engine','gcd-engine','lcm-engine',
  'sieve-engine','linear-engine','divisor-engine','power-engine']) {
  vm.runInNewContext(fs.readFileSync(__dirname+'/../labs/numbers/'+name+'.js','utf8'),lab);
}
function finish(task) {
  let step;
  do { step=task.next(); } while (!step.done);
  return step.value;
}
let seed = 210;
function random(limit) {
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return Math.floor(seed/4294967296*limit);
}
function divisors(n) {
  return Array.from({length:n},(_,i)=>i+1).filter(i=>n%i===0);
}
const spf=lab.buildSpf(10000).spf;
for (const n of [1,2,4,9,12,25,36,49,64,81,97,100,360,9973,10000,
  ...Array.from({length:250},()=>random(10000)+1)]) {
  const ds=divisors(n);
  assert.deepEqual([...lab.factors(n)],ds);
  const pairs=ds.filter(d=>d*d<=n);
  assert.equal(2*pairs.length-Number(Number.isInteger(Math.sqrt(n))),ds.length);
  for (const method of 'ABC') assert.equal(lab.trialDivision(n,method).flag,ds.length===2);
  if (n>1) assert.equal(spf[n],ds[1]);
  const split=lab.splitWithSpf(n,spf);
  assert.equal(split.reduce((a,p)=>a*p,1),n);
  for (const fast of [true,false]) assert.deepEqual(lab.factorize(n,fast).factors,split);
  const info=lab.divisorInfo(n);
  assert.equal(info.count,ds.length);
  assert.equal(info.sum,ds.reduce((a,b)=>a+b,0));
  for (let m=0;m<4;m++) assert.equal(finish(lab.countDivisors(n,m,spf)).ans,ds.length);
}
for (const [a,b] of [[1,1],[1,97],[36,36],[72,120],[99,100],
  ...Array.from({length:250},()=>[1+random(200),1+random(200)])]) {
  const g=divisors(a).filter(d=>b%d===0).at(-1);
  for (const mode of 'ABCDR') {
    const frames=[];
    const actual=lab.runGcd(a,b,mode,frames);
    assert.equal(actual.answer,g);
    assert.deepEqual(actual,lab.runGcd(a,b,mode));
    assert.equal(actual.mods,frames.at(-1).mods);
    if (mode==='R') assert.equal(frames.filter(f=>f.key==='call').length,actual.mods+1);
  }
  const l=lab.euclidLCM(a,b).answer;
  assert.equal(g*l,a*b);
  for (const mode of 'AB') assert.equal(finish(lab.enumerate(a,b,mode)).answer,l);
}
for (const n of [2,3,4,10,30,49,100,500,...Array.from({length:30},()=>random(499)+2)]) {
  const linear=lab.linearTrace(n);
  for (const mode of ['basic','square','trial']) {
    const result=finish(lab.primeRange(n,mode));
    assert.deepEqual([...result.primes],[...linear.result.primes]);
    assert.equal(result.marks,result.first+result.repeats);
  }
  const square=lab.sieveTrace(n,'square');
  for (let x=2;x<=n;x++) {
    const sources=divisors(x).filter(p=>p>=2 && p*p<=x && spf[p]===p);
    assert.deepEqual(Array.from(square.hits[x],h=>h.p),sources);
    assert.deepEqual(Array.from(linear.hits[x],h=>h.p),sources.length?[spf[x]]:[]);
  }
}
for (let k=0;k<300;k++) {
  const a=BigInt(random(101)), b=BigInt(random(256)), m=BigInt(1+random(500));
  let product=1n, residue=1n%m;
  for (let t=0n;t<b;t++) { product*=a; residue=residue*a%m; }
  for (const mode of ['plain','rec','loop','bit','mod']) {
    const run=lab.runPower(a,b,mode,m);
    assert.equal(run.ans,mode==='mod'?residue:product);
    assert.deepEqual(run.cost,lab.powerEstimate(b,mode));
  }
}
console.log('Seed 210: 265 divisor cases, 255 pairs, 38 ranges and 300 powers passed.');

// Validate page links and fragment targets under a project (non-root) URL.
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const folder=path.join(root,'labs/numbers');
const pages=['labs/school/index.html','labs/school/grade3/index.html','labs/school/grade3/rectangle-area.html','index.html',...fs.readdirSync(folder).filter(s=>s.endsWith('.html')).map(s=>'labs/numbers/'+s)];
let refs=0;
for (const file of pages) {
  const body=fs.readFileSync(path.join(root,file),'utf8');
  const ids=[...body.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size,'duplicate ID: '+file);
  for (const [,link] of body.matchAll(/(?:src|href)="([^"]*)"/g)) {
    const u=new URL(link,'https://local.invalid/MathLab/'+file);
    if (u.hostname!=='local.invalid') continue;
    assert.ok(u.pathname.startsWith('/MathLab/'),file+' '+link);
    const target=path.join(root,u.pathname.slice('/MathLab/'.length));
    assert.ok(fs.statSync(target).isFile(),target);
    if (u.hash) assert.ok(fs.readFileSync(target,'utf8').includes('id="'+u.hash.slice(1)+'"'),file+' '+link);
    refs++;
  }
}
console.log(pages.length+' HTML pages, '+refs+' relative references passed.');
