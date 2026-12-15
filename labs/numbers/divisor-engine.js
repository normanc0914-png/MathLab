'use strict';

function divisorInfo(n) {
  const powers = new Map();
  for (const p of factorize(n,true).factors) powers.set(p,(powers.get(p) || 0)+1);
  let count = 1, sum = 1;
  const sums = [];
  for (const [p,e] of powers) {
    count *= e+1;
    const terms = Array.from({length:e+1},(_,i) => p**i);
    sums.push(terms);
    sum *= terms.reduce((a,b) => a+b);
  }
  return {powers:[...powers],count,sum,sums};
}

function allProducts(primes, limits) {
  let values = [1n];
  primes.forEach((p,k) => {
    values = values.flatMap(v => Array.from({length:limits[k]+1},(_,i) => v*BigInt(p)**BigInt(i)));
  });
  return values;
}

// The arena consumes this generator in chunks. Only small teaching runs request frames.
function* countDivisors(originalN, method, spf, frames) {
  let n=originalN, i=method===2?2:1, j=0, cnt=0, ans=method===2 || method===3 ? 1 : 0;
  const stats = {mods:0,loops:0,takes:0,updates:0};
  const counts = method===4 ? new Uint32Array(n+1) : null;
  function record(key,message='') {
    if (frames) frames.push({key,n,i,j,cnt,ans,message,...stats});
  }
  function update(key='update') {
    const before = ans;
    ans *= cnt+1;
    stats.updates++;
    record(key,before+' × ('+cnt+' + 1) = '+ans);
  }
  record('init');
  if (method<2) {
    const root = method===1;
    while (true) {
      const valid = root ? i<=Math.floor(n/i) : i<=n;
      if (frames) record('outer',valid?'继续枚举':'枚举结束');
      if (!valid) break;
      stats.loops++;
      const r = n%i;
      stats.mods++;
      if (frames) record('test',n+' % '+i+' = '+r);
      if (!r) {
        ans++;
        record('hit');
        if (root) {
          record('pair',i===n/i?'自配对，只计一次':'另一个约数为 '+n/i);
          if (i!==n/i) { ans++; record('other'); }
        }
      }
      i++;
      if (frames) record('next');
      if ((i & 32767)===0) yield;
    }
  } else if (method<4) {
    const trial = method===2;
    while (true) {
      const valid = trial ? i<=Math.floor(n/i) : n>1;
      record('outer',valid?'继续分解':'分解循环结束');
      if (!valid) break;
      stats.loops++;
      if (!trial) { i=spf[n]; record('read','查表取得最小质因数 '+i); }
      cnt=0;
      record('zero');
      while (true) {
        let take;
        if (trial) {
          const r=n%i;
          stats.mods++;
          take=r===0;
          record('test',n+' % '+i+' = '+r);
        } else {
          take=n>1 && spf[n]===i;
          record('test',take?'继续提取':'当前质因数已取完');
        }
        if (!take) break;
        stats.loops++;
        n/=i;
        stats.takes++;
        record('divide');
        cnt++;
        record('inc');
      }
      if (trial) record('has',cnt?'更新公式':'跳过指数 0');
      if (cnt) update();
      if (trial) { i++; record('next'); }
    }
    if (trial) {
      record('left',n>1?'剩余质因数 '+n:'无剩余质因数');
      if (n>1) {
        i=n; cnt=1; stats.takes++;
        record('last','剩余质因数 '+n+' 的指数为 1');
        update('lastUpdate');
      }
    }
  } else {
    while (i<=n) {
      record('outer');
      stats.loops++;
      j=i;
      record('start');
      while (j<=n) {
        record('inner');
        stats.loops++;
        cnt=++counts[j];
        record('give','cnt['+j+'] = '+cnt);
        j+=i;
        record('jump');
      }
      record('inner','本轮结束');
      i++;
      record('next');
    }
    record('outer','全部轮次结束');
    ans=counts[n];
    record('answer');
  }
  record('done','正约数个数为 '+ans);
  return {ans,stats,counts};
}

function divisorTrace(n,method) {
  const spf = method===3 ? buildSpf(n).spf : null;
  const frames = [];
  const task = countDivisors(n,method,spf,frames);
  let step;
  do { step=task.next(); } while (!step.done);
  return {...step.value,frames,spf};
}
