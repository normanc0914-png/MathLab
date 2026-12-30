'use strict';
const examples=[7,12,17,24,1];
const classify=count=>count===1?'既不是质数，也不是合数':count===2?'质数':'合数';
// Store the shorter side once. Derive distinct divisors even for a square.
function collectPair(book,n,width){
  const {q,r}=divide(n,width);
  if(r)return false;
  const side=Math.min(q,width);
  const pairs=book[n]??=[];
  if(pairs.includes(side))return false;
  pairs.push(side);
  pairs.sort((a,b)=>a-b);
  return true;
}
function discoveries(book,n){
  return [...new Set((book[n]||[]).flatMap(x=>[x,n/x]))].sort((a,b)=>a-b);
}
function counterStep(n,i,found){
  const r=n%i;
  return {n,i,r,found:r?found:[...found,i],before:found.length};
}
const subjects=[1,2,3,4,7,9,12,17,24];
const groups=['质数','合数','既不是质数，也不是合数'];
function knownFactors(book,tests,n){
  const hits=(tests[n]||[]).filter(i=>n%i===0);
  return [...new Set([...discoveries(book,n),...hits])].sort((a,b)=>a-b);
}
function identity(n){
  return groups.indexOf(classify(factors(n).length));
}
