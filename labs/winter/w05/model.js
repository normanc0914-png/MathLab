'use strict';
const prime=x=>x>1&&!pairsOf(x).length;
const pieces=n=>factorize(n,true).factors;
const product=xs=>xs.reduce((a,b)=>a*b,1);
const sorted=xs=>[...xs].sort((a,b)=>a-b);
const rowOf=root=>leaves(root).map(x=>x.value);
const legal=(s,max=10000)=>/^\d+$/.test(String(s).trim())&&+s>0&&+s<=max;
function splitPair(node,a,b){
  if(!legal(a)||!legal(b)||+a<2||+b<2)return '两个零件都需要是大于 1 的整数。';
  if(a*b!==node.value)return '乘起来得到 '+a*b+'，还不是 '+node.value+'。再检查一次。';
  if(!splitNode(node,Math.min(+a,+b)))return '请选择还没有拆开的合数。';
  return '';
}
const paths=[[2,2,3],[6,2,2],[4,2,3]];
function pathTree(k,depth){
  const root={value:36};
  for(const a of paths[k].slice(0,depth)){
    const next=leaves(root).find(x=>!prime(x.value));
    splitNode(next,a);
  }
  return root;
}
function ladder(n){
  return pieces(n).map(i=>{
    const before=n;n/=i;
    return {before,i,n};
  });
}
// One snapshot after each executed Python statement. The incorrect example is bounded.
function simulate(kind,input){
  const rows=[],out=[];
  let n=input,i=null,mod='—',division='—';
  function log(line,message){
    rows.push({line,n,i,mod,division,message,out:[...out]});
  }
  log(1,'初始 n = '+n);
  if(kind==='count'||kind==='two'){
    const count=kind==='count';
    if(!count)i=2;
    while(true){
      const ok=count?n>0:n%2===0;
      if(!count)mod=n+' % 2 = '+n%2;
      log(3,(count?n+' > 0':n+' % 2 == 0')+' → '+(ok?'True，进入循环':'False，循环结束'));
      if(!ok)break;
      out.push(count?n:2);log(4,'打印 '+out.at(-1));
      const old=n;n=count?n-1:n/2;
      division=old+(count?' − 1':' // 2')+' = '+n;log(5,division);
    }
    return rows;
  }
  const bug=kind==='bug';
  if(!bug){
    log(3,'n == 1 → '+(n===1?'True':'False'));
    if(n===1){out.push('1没有质因数');log(4,out[0]);return rows;}
  }
  i=2;log(bug?2:6,'从 2 开始尝试。');
  while(true){
    log(bug?4:8,n+' > 1 → '+(n>1?'True':'False，分解结束'));
    if(n===1)break;
    mod=n+' % '+i+' = '+n%i;
    const hit=n%i===0;
    log(bug?5:9,mod+'　'+(hit?'True，能整除':'False，有余数'));
    if(hit){
      out.push(i);log(bug?6:10,'输出 '+i+'，保留每一次出现。');
      division=n+' // '+i+' = '+n/i;n/=i;log(bug?7:11,division);
    }
    if(!hit||bug){
      i++;log(bug?8:13,'n 仍是 '+n+'，i 从 '+(i-1)+' 变为 '+i+'。');
    }
    if(bug&&i>=10){
      rows.at(-1).message+=' 演示已截停，原程序仍会继续。';break;
    }
  }
  return rows;
}
