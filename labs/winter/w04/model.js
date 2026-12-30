'use strict';
const sequence=n=>Array.from({length:n},(_,k)=>k+1);
const divisors=[[],...sequence(100).map(factors)];
const isPrime=n=>divisors[n].length===2;
const primes=sequence(100).filter(isPrime);
const identity=n=>n===1?'既不是质数也不是合数':isPrime(n)?'质数':'合数';
const distribution=list=>sequence(10).map(k=>list.filter(x=>x>10*(k-1)&&x<=10*k));
const adjacent=list=>primes.slice(1).flatMap((b,i)=>{
  const a=primes[i];
  return list.includes(a)&&list.includes(b)?[[a,b]]:[];
});
function evidence(marked,scanned){
  return primes.filter(x=>x<=scanned||marked.includes(x));
}
// One transition executes one Python source line, including exhausted for headers.
// i keeps its previous value until the next inner assignment, as in Python.
function initialTrace(){
  return {next:1,line:0,n:null,i:null,s:null,hits:[],out:[],r:null,message:'单步开始，先取第一个 n。'};
}
function advance(t){
  t.line=t.next;
  switch(t.line){
    case 1:
      if(t.n===100){t.next=0;t.message='外层循环结束。';break;}
      t.n=t.n===null?2:t.n+1;
      t.r=null;t.cursor=0;t.hits=[];t.next=2;
      t.message='换到 '+t.n+'，下一步先清零。';break;
    case 2:
      t.message='新一轮开始，s 从 '+(t.s??'未赋值')+' 变为 0。';
      t.s=0;t.cursor=0;t.next=4;break;
    case 4:
      if(t.cursor===t.n){t.next=8;t.message='内层已经试完，准备检查 s。';break;}
      t.i=++t.cursor;t.r=null;
      t.next=5;t.message='取 i = '+t.i+'，准备试除。';break;
    case 5:
      t.r=t.n%t.i;t.next=t.r?4:6;
      t.message=t.r?'False · 有余数，不计数。':'True · 能整除，下一步加 1。';
      if(!t.r)t.hits.push(t.i);
      break;
    case 6:t.s++;t.next=4;t.message='记下因数 '+t.i+'，s 加 1。';break;
    case 8:t.next=t.s===2?9:1;t.message='s == 2 → '+(t.s===2?'True · 准备输出':'False · 跳过');break;
    case 9:t.out.push(t.n);t.next=1;t.message='打印 '+t.n+'。';break;
  }
  return t;
}
function finishRound(t){
  if(!t.next)return;
  do{advance(t);}while(t.next&&t.next!==1);
}
