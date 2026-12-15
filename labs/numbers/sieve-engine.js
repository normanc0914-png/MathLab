'use strict';

// A single execution model for playback and comparison. Only small runs record events.
// 'trial' tests each integer. Both sieves stop at sqrt(n) to isolate the start point.
function* primeRange(n, method, trace) {
  const vis = new Uint8Array(method === 'trial' ? 0 : n + 1);
  const primes = [];
  let mods = 0, marks = 0, first = 0, budget = 0;
  const record = (key, i = null, j = null, extra = {}) => {
    trace.push({ key, i, j, mods, marks, first, repeats: marks-first,
      visited: vis.length && j !== null && j <= n ? Boolean(vis[j]) : null, ...extra });
  };
  if (trace) record('init');
  if (method === 'trial') {
    for (let i = 2; i <= n; i++) {
      let prime = true;
      if (trace) record('outer', i, 2);
      let j = 2;
      for (; j <= Math.floor(i / j); j++) {
        if (trace) record('inner', i, j);
        const remainder = i % j;
        mods++;
        if (trace) record('mod', i, j, { remainder });
        if (!remainder) {
          prime = false;
          if (trace) record('break', i, j);
          break;
        }
        if (trace) record('next', i, j+1);
        if (++budget >= 120000) { budget = 0; yield; }
      }
      if (prime) {
        if (trace) record('innerEnd', i, j);
        primes.push(i);
      }
      if (trace) record('report', i, null, { prime });
      if (++budget >= 120000) { budget = 0; yield; }
    }
  } else {
    for (let i = 2; i <= Math.floor(n / i); i++) {
      if (trace) record('outer', i);
      if (trace) record('check', i, null, { skip: Boolean(vis[i]) });
      if (vis[i]) {
        if (trace) record('advance', i+1);
        continue;
      }
      let j = method === 'basic' ? 2*i : i*i;
      if (trace) record('start', i, j);
      for (; j <= n; j += i) {
        if (trace) record('inner', i, j);
        const repeated = Boolean(vis[j]);
        marks++;
        if (!repeated) first++;
        vis[j] = 1;
        if (trace) {
          record('mark', i, j, { repeated });
          record('increment', i, j+i);
        }
        if (++budget >= 120000) { budget = 0; yield; }
      }
      if (trace) record('innerEnd', i, j);
      if (trace) record('advance', i+1);
    }
    for (let i = 2; i <= n; i++) {
      if (!vis[i]) primes.push(i);
      if (trace) record('report', i, null, { prime: !vis[i] });
      if (++budget >= 120000) { budget = 0; yield; }
    }
  }
  if (trace) record('done');
  return { primes, mods, marks, first, repeats: marks-first, inner: mods + marks, bytes: vis.byteLength };
}

function sieveTrace(n, method) {
  const frames = [];
  const run = primeRange(n,method,frames);
  let step;
  do { step = run.next(); } while (!step.done);
  const hits = Array.from({length:n+1}, () => []);
  const confirmed = new Array(n+1).fill(Infinity);
  const rejected = new Array(n+1).fill(Infinity);
  const rounds = [0], singles = [0];
  frames.forEach((f,k) => {
    if (f.key === 'mark') {
      hits[f.j].push({ p:f.i, at:k, order:f.marks });
      rejected[f.j] = Math.min(k,rejected[f.j]);
      singles.push(k);
      if (f.j + f.i > n) rounds.push(k);
    }
    if (f.key === 'break') rejected[f.i] = k;
    if ((f.key === 'check' && !f.skip) || (f.key === 'report' && f.prime)) {
      confirmed[f.i] = Math.min(k,confirmed[f.i]);
    }
  });
  rounds.push(frames.length-1);
  singles.push(frames.length-1);
  return { n, method, frames, hits, confirmed, rejected, rounds, singles, result:step.value };
}
