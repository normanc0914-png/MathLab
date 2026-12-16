'use strict';

// Enable SPF only for queries. The arena measures the ordinary sieve's two typed arrays.
function* linearRange(n, trace = null, withSpf = false) {
  const vis = new Uint8Array(n + 1);
  const prime = new Uint32Array(n + 1);
  const spf = withSpf ? new Uint32Array(n + 1) : null;
  let cnt = 0, first = 0, marks = 0, mods = 0, inner = 0, budget = 0;
  function record(key, i = null, j = null, r = null) {
    const p = j !== null && j < cnt ? prime[j] : null;
    trace.push({ key, i, j, p, product:p ? i*p : null, r, cnt, first, marks,
      repeats:marks-first, mods, inner, composite:i !== null && i <= n && Boolean(vis[i]) });
  }
  if (trace) record('init',2);
  for (let i = 2; i <= n; i++) {
    if (trace) record('outer',i);
    if (trace) record('discover',i);
    if (!vis[i]) {
      prime[cnt++] = i;
      if (spf) spf[i] = i;
      if (trace) record('push',i);
    }
    let j = 0;
    if (trace) record('start',i,j);
    while (j < cnt) {
      inner++;
      if (trace) record('inner',i,j);
      if (trace) record('bound',i,j);
      if (prime[j] > Math.floor(n / i)) {
        if (trace) record('outside',i,j);
        break;
      }
      const product = i * prime[j];
      marks++;
      if (!vis[product]) first++;
      vis[product] = 1;
      if (spf) spf[product] = prime[j];
      if (trace) record('mark',i,j);
      const r = i % prime[j];
      mods++;
      if (trace) record('mod',i,j,r);
      if (r === 0) {
        if (trace) record('divide',i,j,r);
        break;
      }
      j++;
      if (trace) record('next',i,j);
      if (++budget >= 60000) { budget = 0; yield; }
    }
    if (trace && j === cnt) record('exhausted',i,j);
    if (trace) record('advance',i+1);
    if (++budget >= 60000) { budget = 0; yield; }
  }
  if (trace) record('done');
  return { primes:prime.subarray(0,cnt), first, marks, repeats:marks-first, mods, inner,
    bytes:vis.byteLength + prime.byteLength + (spf ? spf.byteLength : 0), spf };
}

function linearTrace(n) {
  const frames = [];
  const task = linearRange(n,frames);
  let step;
  do { step = task.next(); } while (!step.done);
  const hits = Array.from({length:n+1}, () => []);
  const confirmed = new Array(n+1).fill(Infinity);
  const rejected = new Array(n+1).fill(Infinity);
  const rounds = [0], singles = [0];
  frames.forEach((f,k) => {
    if (f.key === 'push') confirmed[f.i] = k;
    if (f.key === 'mark') {
      rejected[f.product] = Math.min(rejected[f.product],k);
      hits[f.product].push({ p:f.p, i:f.i, at:k });
      singles.push(k);
    }
    if (['outside','divide','exhausted'].includes(f.key)) rounds.push(k);
  });
  rounds.push(frames.length-1);
  singles.push(frames.length-1);
  return { method:'linear', n, frames, hits, confirmed, rejected, rounds, singles, result:step.value };
}

// spf[1] is a zero sentinel, never a divisor.
function buildSpf(n) {
  const task = linearRange(n,null,true);
  let step;
  do { step = task.next(); } while (!step.done);
  return step.value;
}

function splitWithSpf(value, spf) {
  if (!Number.isInteger(value) || value < 1 || value >= spf.length) throw new RangeError('超出预处理范围');
  const factors = [];
  while (value > 1) {
    const p = spf[value];
    factors.push(p);
    value /= p;
  }
  return factors;
}
