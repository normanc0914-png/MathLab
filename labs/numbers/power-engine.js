'use strict';

// For teaching-sized inputs the simulator, source viewer and counters use the same run.
function runPower(base, exponent, mode='loop', modulus=null, capture=true) {
  if (base<0n || exponent<0n || (mode==='mod' && !(modulus>0n))) throw new RangeError('输入超出范围');
  const log=[], rounds=[0], stack=[];
  const cost={total:0,square:0,acc:0,loops:0,calls:0,depth:0};
  const mod=mode==='mod';
  let a=base, b=exponent, ans=mod?1n%modulus:1n;
  function emit(key,note='',value=ans,remaining=b) {
    if (capture) log.push({key,note,a,b:remaining,ans:value,stack:stack.slice(),...cost});
  }
  function multiply(x,y,square) {
    cost.total++;
    if (square) cost.square++;
    else cost.acc++;
    const product=x*y;
    return mod?product%modulus:product;
  }
  function recurse(e) {
    stack.push(e);
    cost.calls++;
    cost.depth=Math.max(cost.depth,stack.length);
    emit('call','进入子问题',null,e);
    emit('base',e<=1n?'成立，直接返回':'不成立，指数减半',null,e);
    let value;
    if (e<=1n) {
      value=e===0n?1n:a;
      emit('baseReturn','返回 '+value,value,e);
    } else {
      emit('half','调用一次子问题',null,e);
      value=recurse(e/2n);
      emit('half','收到子问题的返回值',value,e);
      value=multiply(value,value,true);
      emit('square','子问题结果平方',value,e);
      emit('odd',e%2n?'奇数，补乘底数':'偶数，无需补乘',value,e);
      if (e%2n) {
        value=multiply(value,a,false);
        emit('acc','补乘一次',value,e);
      }
      emit('return','逐层返回 '+value,value,e);
    }
    stack.pop();
    return value;
  }
  if (mode==='rec') {
    ans=recurse(b);
  } else {
    if (mod) {
      a%=modulus;
      emit('reduce','底数先取模',null);
    }
    emit('init','初始化累积值');
    while (b>0n) {
      cost.loops++;
      emit('test','b > 0 成立');
      if (mode==='plain') {
        ans=multiply(ans,a,false);
        emit('acc','累乘底数');
        b--;
        emit('dec','指数减 1');
      } else {
        const odd=mode==='bit'?b&1n:b%2n;
        emit('odd',odd?'最低位是 1，累乘底数':'最低位是 0，跳过累乘');
        if (odd) {
          ans=multiply(ans,a,false);
          emit('acc','累乘底数');
        }
        b=mode==='bit'?b>>1n:b/2n;
        emit('halve','指数整除 2');
        emit('more',b?'还有剩余位，需要平方':'指数归零，跳过最后一次平方');
        if (b) {
          a=multiply(a,a,true);
          emit('square','底数平方');
        }
      }
      if (capture) rounds.push(log.length-1);
    }
    emit('test','b > 0 不成立');
    emit('return','返回累积值');
  }
  emit('done','完成');
  if (capture) rounds.push(log.length-1);
  return {ans,cost,log,rounds};
}

function powerEstimate(b,mode) {
  const bits=b.toString(2);
  const length=b===0n?0:bits.length;
  const ones=bits.split('1').length-1;
  const rec=mode==='rec', plain=mode==='plain';
  const square=plain?0:Math.max(0,length-1);
  const acc=plain?Number(b):Math.max(0,ones-(rec?1:0));
  const calls=rec?Math.max(1,length):0;
  return {total:square+acc,square,acc,loops:rec?0:plain?Number(b):length,calls,depth:calls};
}

// Retain the powers of this base when a student toggles another bit.
function doubling(base,target,cache=[]) {
  if (cache[0]!==base) {
    cache.length=0;
    cache.push(base);
  }
  const rows=[];
  let product=1n, acc=0;
  for (let e=1;e<=Math.max(16,target);e*=2) {
    if (rows.length===cache.length) cache.push(cache.at(-1)*cache.at(-1));
    const value=cache[rows.length];
    const chosen=Boolean(target&e);
    if (chosen) { product*=value; acc++; }
    rows.push({e,value,chosen,acc,product});
  }
  return rows;
}

function residueSeries(a,m,limit=32) {
  const seen=new Map(), values=[];
  let r=1n%m;
  const step=a%m;
  while (values.length<limit && !seen.has(r)) {
    seen.set(r,values.length);
    values.push(r);
    r=r*step%m;
  }
  const start=seen.get(r);
  return {values,start,period:start===undefined?null:values.length-start};
}
