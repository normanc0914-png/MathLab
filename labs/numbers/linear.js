'use strict';

const ranges = [30,50,100,200,500];
const ends = ['outside','divide','exhausted'];
const tableText = (run,f) => Array.from(run.result.primes.subarray(0,f.cnt)).join('、') || '空表';
function variables(f) {
  return [['i',f.i],['j',f.j],['prime[j]',f.p],['cnt',f.cnt],['乘积',f.product],['余数',f.r]]
    .map(([name,value]) => name + ' = ' + (value ?? '—')).join('　');
}

function describe(f,n) {
  const { i, j, p, product, r, cnt } = f;
  const reason = {
    init:'从 2 开始，质数表为空。',
    outer:'外层数字为 ' + i + '，未超过 ' + n + '。',
    discover:f.composite ? i + ' 已标记，是合数。' : i + ' 尚未被标记，发现质数。',
    push:'将 ' + i + ' 加入质数表。',
    start:'从质数表的第一项开始。',
    inner:'索引 ' + j + ' < ' + cnt + '，可以读取质数 ' + p + '。',
    bound: i + ' × ' + p + ' = ' + product + (product > n ? '，超过上限。' : '，可以生成。'),
    outside:'越界停止　' + i + ' × ' + p + ' > ' + n + '，不标记。',
    mark:'标记 ' + product + ' = ' + i + ' × ' + p + '。',
    mod:i + ' % ' + p + ' = ' + r + (r === 0 ? '，整除。' : '，不能整除。'),
    divide:'整除停止　' + i + ' 能被 ' + p + ' 整除，已生成 ' + product + '。',
    next:'更新质数表索引为 ' + j + '。',
    exhausted:'质数表遍历结束，未读取越界项。',
    advance:'更新外层数字为 ' + i + (i > n ? '，已超过上限。' : '。'),
    done:'筛选完成，共 ' + cnt + ' 个质数。'
  };
  return reason[f.key];
}

function sources(run,v,k) {
  if (v === 1) return '1 既非质数也非合数。';
  const hits = run.hits[v].filter(hit => hit.at <= k);
  if (!hits.length) return run.confirmed[v] <= k ? '质数，不标记' : '尚未标记';
  return hits.map(({p}) => v/p + ' × ' + p).join('、');
}

// Connect every actual source to the same target.
function drawSources(title,m,hits) {
  const diagram = document.createElement('div');
  const height = 128;
  const paths = hits.map(({p},index) => {
    const y = height*(index+1)/(hits.length+1);
    return '<path d="M132 ' + y + ' C180 ' + y + ' 170 64 222 64"/>' +
      '<rect x="12" y="' + (y-14) + '" width="120" height="28" rx="9"/>' +
      '<text x="72" y="' + y + '">' + m/p + ' × ' + p + '</text>';
  }).join('');
  diagram.innerHTML = '<b>' + title + ' · 标记 ' + hits.length + ' 次</b>' +
    '<svg viewBox="0 0 310 128" role="img" aria-label="' + title + '标记来源">' + paths +
    '<circle cx="252" cy="64" r="30"/><text x="252" y="64">' + m + '</text></svg>' +
    (hits.length ? '来源质数　' + hits.map(hit => hit.p).join('、') : '质数无需标记');
  return diagram;
}

rangeInput('owner',2,500,[12,18,30,36,49,60,90],m => {
  clear('ownerInfo','paths');
  if (!m) return;
  const factors = factorize(m,true).factors;
  const e = sieveTrace(m,'square').hits[m];
  const l = linearTrace(m).hits[m];
  $('ownerInfo').textContent = factors.length === 1 ? m + ' 是质数，最小质因数是它自己。' :
    m + ' = ' + factors.join(' × ') + '　最小质因数为 ' + factors[0] + '，唯一生成式为 ' +
    m + ' = ' + m/factors[0] + ' × ' + factors[0] + '。';
  $('paths').append(drawSources('优化埃氏筛',m,e),drawSources('线性筛',m,l));
},30,'数字 m');

const factory = player('factory',undefined,420);
const restart = rangeInput('factory',1,500,ranges,n => {
  clear('event','stats','factoryGrid','primes','values','lastStop','inspect');
  if (!n) return factory();
  const run = linearTrace(n);
  const indices = $('pace').value === 'frames' ? run.frames.map((_,k) => k) : run[$('pace').value];
  let selected = Math.min(30,n);
  function inspect(k) {
    const final = sources(run,selected,Infinity);
    const status = sources(run,selected,k);
    $('inspect').textContent = selected + '　' + status +
      (status !== final ? '　完整结果　' + final : '');
  }
  let frame = 0;
  const paint = matrixView($('factoryGrid'),run,v => { selected = v; inspect(frame); });
  factory(indices.length-1,index => {
    frame = indices[index];
    const f = run.frames[frame];
    paint(frame);
    $('event').textContent = describe(f,n);
    $('values').textContent = variables(f);
    $('primes').textContent = tableText(run,f);
    $('primes').scrollTop = $('primes').scrollHeight;
    $('stats').innerHTML = [['质数',f.cnt],['已标合数',f.first],['标记尝试',f.marks],['重复标记',f.repeats]]
      .map(([name,v]) => '<div>' + name + '<b>' + v + '</b></div>').join('');
    let last;
    for (let k = frame; k > 0; k--) {
      if (ends.includes(run.frames[k].key)) { last = run.frames[k]; break; }
    }
    $('lastStop').textContent = last ? '最近一次停止　' + describe(last,n) : '尚无已结束的轮次。';
    inspect(frame);
  });
});
$('pace').onchange = restart;
$('factory').querySelector('.controls button:nth-child(5)').textContent = '直接完成';

// For these examples the real run uses n=500. A hypothetical product can exceed 500.
const reference = buildSpf(500);
let example = 12;
function explore() {
  const i = example, q = reference.spf[i];
  for (const item of $('examples').children) item.setAttribute('aria-pressed',+item.textContent === i);
  $('stopInfo').textContent = '上限 500，当前数字 ' + i + ' 的最小质因数 q = ' + q + '。真实生成顺序如下。';
  clear('experiments','counter');
  for (const p of reference.primes) {
    if (p > i) break;
    const m = i*p;
    if (p > q) {
      if ($('hypothesis').checked) {
        $('counter').textContent = '假想反例（不计入统计）　若继续用 ' + p + '，会得到 ' + i + ' × ' + p +
          ' = ' + m + '。它的最小质因数仍是 ' + q + '，之后还会由 ' + m/q + ' × ' + q + ' 生成，造成重复。';
      }
      break;
    }
    const card = document.createElement('div');
    card.innerHTML = '<b>' + i + ' × ' + p + ' = ' + m + '</b><br>最小质因数 ' + reference.spf[m] +
      '<br>' + (p < q ? 'p < q，生成并继续' : 'p = q，生成后停止');
    $('experiments').append(card);
  }
}
for (const i of [9,12,15,25,35]) {
  const item = document.createElement('button');
  item.textContent = i;
  item.onclick = () => { example = i; explore(); };
  $('examples').append(item);
}
$('hypothesis').onchange = explore;
explore();

// The shared player moves both independent cursors. A local step pauses it.
const dual = player('dual',undefined,260);
rangeInput('dual',1,500,ranges,n => {
  $('heatMode').onchange = null;
  const buttons = [$('stepE'),$('stepL')];
  clear('gridE','gridL','countE','countL','equal','dualSources');
  buttons.forEach(b => b.disabled = !n);
  if (!n) return dual();
  const runs = [sieveTrace(n,'square'),linearTrace(n)];
  const grids = [$('gridE'),$('gridL')];
  const positions = [0,0];
  let selected = Math.min(n,30), clock = 0;
  function draw() {
    const descriptions = [];
    runs.forEach((run,j) => {
      const k = run.singles[positions[j]], f = run.frames[k];
      const cells = grids[j].children;
      buttons[j].disabled = positions[j] === run.singles.length-1;
      $(j ? 'countL' : 'countE').textContent = '累计标记 ' + f.marks + ' 次，重复 ' + f.repeats + ' 次';
      descriptions.push((j ? '线性筛' : '埃氏筛') + '　' + sources(run,selected,k));
      for (let v=1; v<=n; v++) {
        const hits = run.hits[v].filter(hit => hit.at <= k).length;
        const cell = cells[v-1];
        const heat = $('heatMode').checked;
        const prime = run.confirmed[v] <= k;
        cell.className = v===1 ? 'special' : hits ? (heat ? 'heat'+Math.min(3,hits-1) : 'no') : prime ? 'yes' : 'waiting';
        cell.dataset.badge = v===1 ? '非' : hits ? (heat ? '+'+hits : '×') : prime ? '质' : '·';
        cell.setAttribute('aria-pressed',selected===v);
        cell.title = v + ' · 标记 ' + hits + ' 次';
      }
    });
    $('dualSources').textContent = '数字 ' + selected + ' 当前来源　' + descriptions.join('　/　');
    const [e,l] = runs.map(r => r.result.primes);
    $('equal').textContent = buttons.every(b => b.disabled) ?
      (e.length === l.length && e.every((v,k) => v===l[k]) ? '质数集合逐项一致，共 ' + e.length + ' 个。' : '结果不一致。') : '';
  }
  grids.forEach(grid => numberMatrix(grid,n,(cell,v) => {
    cell.onclick = () => { selected = v; draw(); };
  }));
  $('heatMode').onchange = draw;
  let history = [[0,0]];
  let custom = false;
  function schedule() {
    const path = history.slice(0,clock+1);
    while (path.at(-1).some((v,j) => v < runs[j].singles.length-1)) {
      path.push(path.at(-1).map((v,j) => Math.min(v+1,runs[j].singles.length-1)));
    }
    history = path;
    dual(path.length-1,index => {
      if (index === 0 && custom) {
        custom = false;
        clock = 0;
        history = [[0,0]];
        return schedule();
      }
      clock = index;
      positions.splice(0,2,...path[index]);
      draw();
    },clock);
  }
  schedule();
  buttons.forEach((button,j) => {
    button.onclick = () => {
      custom = true;
      positions[j]++;
      history[++clock] = positions.slice();
      schedule();
    };
  });
});

const algorithms = ['逐个平方根试除','基础埃氏筛','优化埃氏筛','线性筛'];
let version = 0, results = [];
function chart() {
  if (!results.length) return;
  const key = $('metric').value;
  const scale = $('scale').value === 'log' ? Math.log1p : x => x;
  const max = Math.max(...results.map(r => scale(r[key])));
  $('bars').innerHTML = results.map((r,j) => '<div><div class="row"><strong>' + algorithms[j] +
    '</strong><b>' + $('metric').selectedOptions[0].textContent + '　' + r[key].toLocaleString() +
    '</b></div><div class="track"><div style="width:' + (max ? scale(r[key])*100/max : 0) + '%"></div></div>' +
    '<small>质数 ' + r.primes.length + '　取模 ' + r.mods + '　标记 ' + r.marks + '　首次 ' + r.first +
    '　重复 ' + r.repeats + '　内层迭代 ' + r.inner + '　辅助数组 ' + r.bytes + ' 字节</small></div>').join('');
}
$('scale').onchange = $('metric').onchange = chart;
const arenaReset = rangeInput('arena',1,1000000,[100,1000,10000,100000,1000000],async n => {
  const token = ++version;
  clear('bars','agreement');
  results = [];
  if (!n || $('mathOnly').checked) return;
  const batch = [];
  for (const task of [primeRange(n,'trial'),primeRange(n,'basic'),primeRange(n,'square'),linearRange(n)]) {
    $('agreement').textContent = '计算中　' + algorithms[batch.length];
    const result = await runBatch(task, () => version !== token);
    if (version !== token) return;
    batch.push(result);
  }
  results = batch;
  chart();
  const ref = results[0].primes, linear = results[3];
  const agree = results.every(r => r.primes.length === ref.length && r.primes.every((p,i) => p===ref[i]));
  const unique = linear.marks === n-1-ref.length && linear.first === linear.marks;
  $('agreement').textContent = agree && unique ? '四组质数逐项一致，共 ' + ref.length +
    ' 个质数。线性筛标记 ' + linear.marks + ' 次，恰好等于合数个数。' : '结果不一致。';
});

const playback = player('program',undefined,370);
let python = false, source = '';
function classic(f) {
  const messages = {
    init:'初始化 vis 数组', outer:'检查外层条件 i² ≤ n',
    check:f.skip ? '合数，跳过' : '确认质数',
    start:'从平方开始', inner:'内层条件成立', mark:'标记 ' + f.j + (f.repeated ? '（重复）' : ''),
    increment:'更新倍数',innerEnd:'内层结束',advance:'更新外层数字',
    report:f.prime ? '输出质数 ' + f.i : '跳过合数 ' + f.i,done:'输出完成'
  };
  return messages[f.key];
}
const codeReset = rangeInput('program',1,500,ranges,n => {
  clear('code','watch','variables','codeGrid','history','notice','codeTable');
  $('copy').disabled = !n;
  if (!n || $('mathOnly').checked) return playback();
  const linear = $('algorithm').value === 'linear';
  const run = linear ? linearTrace(n) : sieveTrace(n,'square');
  const paint = matrixView($('codeGrid'),run);
  source = displaySource(linear ? linearCode(n,python) : sieveCode(n,'square',python));
  const message = frame => linear ? describe(frame,n) : classic(frame);
  playback(run.frames.length-1,index => {
    const f = run.frames[index];
    paint(index);
    let key = f.key;
    if (key === 'innerEnd' || key === 'exhausted') key = 'inner';
    if (key === 'advance' && !linear && !python) key = 'outer';
    for (const line of $('code').children) line.classList.toggle('active',line.dataset.key===key);
    $('watch').textContent = message(f);
    $('variables').textContent = 'n = ' + n + '　' + (linear ? variables(f) :
      'i = ' + (f.i ?? '—') + '　j = ' + (f.j ?? '—') + '　vis[j] = ' + (f.visited ?? '—')) +
      '　标记 ' + f.marks + ' 次　重复 ' + f.repeats + ' 次';
    $('codeTable').textContent = linear ? '质数表　' + tableText(run,f) : '';
    const start = Math.max(0,index-49);
    $('history').innerHTML = run.frames.slice(start,index+1).map((item,j) =>
      '<div>' + (start+j+1) + '　' + message(item) + '</div>').join('');
    $('history').scrollTop = $('history').scrollHeight;
  });
});
$('algorithm').onchange = codeReset;
const languages = $('languages').querySelectorAll('button:not(#copy)');
for (const button of languages) button.onclick = () => {
  python = button.textContent === 'Python';
  for (const other of languages) other.setAttribute('aria-pressed',button===other);
  codeReset();
};
bindCopy(() => source);
$('mathOnly').onchange = () => {
  document.body.classList.toggle('math',$('mathOnly').checked);
  arenaReset();
  codeReset();
};
$('mathOnly').onchange();

rangeInput('database',1,500,ranges,n => {
  clear('spfGrid','query','cost');
  if (!n) return;
  const data = buildSpf(n);
  const cells = numberMatrix($('spfGrid'),n,(cell,v) => {
    const p = data.spf[v];
    cell.dataset.badge = p || '—';
    cell.title = p ? '最小质因数 ' + p : '不存在最小质因数';
    cell.setAttribute('aria-label',v + '，' + cell.title);
    if (p) cell.style.setProperty('--fill','hsl(' + p*137.5%360 + ' 78% 88%)');
    cell.onclick = () => {
      for (const item of $('spfGrid').children) item.setAttribute('aria-pressed',item===cell);
      const factors = splitWithSpf(v,data.spf);
      const trial = factorize(v,false);
      let left = v;
      const steps = factors.map(d => {
        const before = left;
        left /= d;
        return before + ' ÷ ' + d + ' = ' + left;
      });
      $('query').textContent = v === 1 ? '1 没有最小质因数，也无需分解。' :
        v + ' 的最小质因数是 ' + p + '。' + steps.join(' → ') + '。' + v + ' = ' + factors.join(' × ');
      $('cost').innerHTML = '<p>一次性预处理　1～' + n + ' 共标记 ' + data.marks + ' 次，取模 ' +
        data.mods + ' 次，写入 ' + (n-1) + ' 个 spf 项。</p><p>单次查询　普通试除取模 ' + trial.count +
        ' 次、整除 ' + trial.factors.length + ' 次。查表法每次执行 n = n / spf[n]，共查表 ' +
        factors.length + ' 次、整除 ' + factors.length + ' 次。多次查询可共用一次预处理。</p>';
    };
  });
  cells[Math.min(n,60)].click();
});
arenaLifecycle(() => { version++; }, arenaReset);
