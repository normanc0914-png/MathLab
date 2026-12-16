'use strict';
const equation = (a, b) => 'gcd(' + a + ', ' + b + ') = ' + gcd(a, b);

const cutPlayer = player('cut');
$('zoom').onchange = () => {
  const viewport = $('viewport');
  const zoom = +$('zoom').value;
  $('drawing').style.width = zoom * 100 + '%';
  $('drawing').style.height = zoom * 100 + '%';
  viewport.scrollLeft = viewport.scrollWidth - viewport.clientWidth;
  viewport.scrollTop = viewport.scrollHeight - viewport.clientHeight;
};
const colors = ['#205ddb','#008578','#7146c4','#c45215','#155d86','#be3866','#486c16','#523694','#924322','#06525a'];
const color = i => colors[i % colors.length];
const tile = $('tile');
const refreshCut = inputs('cut', 100, [[48,18],[60,24],[55,34],[81,27],[17,13]], (w,h) => {
  clear('drawing','rounds','summary','caption','dimensions','example');
  $('zoom').value = '1';
  $('zoom').onchange();
  tile.disabled = true;
  tile.textContent = '统一地砖';
  if (!w) return cutPlayer();
  const { squares, rounds, side, tiles } = cutting(w, h);
  const whole = $('unit').value === 'round';
  const svg = $('drawing');
  svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  $('dimensions').textContent = '原始矩形　' + w + ' × ' + h + '　面积 ' + w * h;
  const expr = t => t.a + ' = ' + t.b + ' × ' + t.q + ' + ' + t.r;
  function draw(count, uniform) {
    const last = squares[count - 1];
    const rest = last ? last.rest : { x: 0, y: 0, w, h };
    const done = count === squares.length;
    const current = last?.round ?? 0;
    const t = rounds[current];
    tile.disabled = !done;
    tile.textContent = uniform ? '返回切割图' : '统一地砖';
    tile.onclick = () => draw(count, !uniform);
    const box = (x,y,width,height) => ' x="' + x + '" y="' + y + '" width="' + width + '" height="' + height + '"';
    let picture = '';
    if (uniform) {
      picture = '<defs><pattern id="floor" patternUnits="userSpaceOnUse" width="' + side +
        '" height="' + side + '"><rect width="100%" height="100%" fill="#087d78"/>' +
        '<path d="M0 ' + side + ' V0 H' + side + '" stroke="white" fill="none" stroke-width="' +
        side * 0.055 + '"/></pattern></defs><rect width="100%" height="100%" fill="url(#floor)"/>';
    } else {
      for (const s of squares.slice(0,count)) {
        const d = s.side;
        picture += '<rect' + box(s.x,s.y,d,d) + ' fill="' + color(s.round) +
          '" stroke="white" stroke-width="' + d * 0.012 + '"><title>边长 ' + d + '</title></rect>' +
          '<text x="' + (s.x + d/2) + '" y="' + (s.y + d/2) + '" font-size="' + d * 0.26 +
          '" text-anchor="middle" dominant-baseline="central" fill="white">' + d + '</text>';
      }
      if (!done) picture += '<rect' + box(rest.x,rest.y,rest.w,rest.h) +
        ' fill="#ffe19a" stroke="#b35b00" stroke-width="2" vector-effect="non-scaling-stroke"/>';
    }
    svg.innerHTML = picture;
    $('caption').textContent = uniform ? '每块边长 ' + side + '，共 ' + tiles + ' 块' :
      done ? '切割完成 · 图中数字表示边长' : '黄色剩余区域　' + rest.w + ' × ' + rest.h;
    $('rounds').innerHTML = rounds.slice(0,current + 1).map((r,j) =>
      '<div style="border-color:' + color(j) + '"><b>' + expr(r) + '</b><br>边长 ' + r.b +
      '　已切 ' + (j === current ? last?.k || 0 : r.q) + ' / ' + r.q + ' 块　整轮余 ' + r.r + '</div>').join('');
    $('rounds').scrollTop = $('rounds').scrollHeight;
    $('summary').textContent = done ? '最大公约数为 ' + side + '。统一铺设需 ' + w/side + ' × ' + h/side +
      ' = ' + tiles + ' 块。' : '第 ' + (current + 1) + ' 轮　商 ' + t.q + '，余数 ' + t.r;
    $('example').textContent = expr(t) + '，所以 gcd(' + t.a + ', ' + t.b + ') = gcd(' +
      t.b + ', ' + t.r + ')。各轮余数依次为 ' + rounds.map(r => r.r).join(' → ') + '。';
  }
  cutPlayer(whole ? rounds.length : squares.length, k => draw(whole && k ? rounds[k-1].end : k, false));
}, ['长','宽']);
$('unit').onchange = refreshCut;

function divisors(n) {
  const list = [];
  for (let d = 1; d <= n; d++) if (n % d === 0) list.push(d);
  return list;
}
inputs('sets', 200, [[24,36],[8,9],[48,48],[60,120],[180,192]], (a,b) => {
  clear('lists','venn','common');
  if (!a) return;
  const x = divisors(a), y = divisors(b);
  const shared = x.filter(d => y.includes(d));
  const g = shared.at(-1);
  const chips = group => group.map(d => '<span class="' + (d === g ? 'largest' :
    shared.includes(d) ? 'shared' : '') + '">' + d + '</span>').join('') || '∅';
  $('lists').innerHTML = [x,y].map((list,j) => '<div class="row">' + (j ? b : a) +
    ' 的因数 ' + chips(list) + '</div>').join('');
  $('venn').innerHTML = [x.filter(d => !shared.includes(d)), shared, y.filter(d => !shared.includes(d))]
    .map((group,j) => '<div><b>' + ['仅 A','交集','仅 B'][j] + '</b>' + chips(group) + '</div>').join('');
  $('common').textContent = '公因数　' + shared.join('、') + '　' + equation(a,b) + (g === 1 ? '，两数互质。' : '，两数不互质。');
});

const powerPlayer = player('powers');
inputs('powers', 10000, [[72,120],[1,97],[36,36],[49,81]], (a,b) => {
  clear('decomposition','blocks','formula');
  if (!a) return powerPlayer();
  const lists = [a,b].map(v => factorize(v,true).factors);
  const primes = [...new Set(lists.flat())].sort((p,q) => p-q);
  const exponents = primes.map(p => lists.map(list => list.filter(v => v === p).length));
  const power = (p,e) => p + '<sup>' + e + '</sup>';
  $('decomposition').innerHTML = [a,b].map((v,j) => '<p>' + v + ' = ' +
    (primes.map((p,k) => power(p,exponents[k][j])).join(' × ') || '1') + '</p>').join('');
  powerPlayer(primes.length, index => {
    const terms = [];
    $('blocks').innerHTML = primes.map((p,k) => {
      const [x,y] = exponents[k], min = Math.min(x,y);
      if (k < index) terms.push(power(p,min));
      const blocks = e => Array.from({length:e}, (_,i) => '<span class="' +
        (k < index && i < min ? 'shared' : '') + '">' + p + '</span>').join('') || '0 个';
      return '<div class="powerRow"><b>' + p + '</b><div>A　' + blocks(x) + '</div><div>B　' +
        blocks(y) + '</div><strong>' + (k < index ? 'min(' + x + ', ' + y + ') = ' + min : '待比较') + '</strong></div>';
    }).join('');
    $('formula').innerHTML = 'gcd(' + a + ', ' + b + ') = ' + (terms.join(' × ') || (primes.length ? '待提取' : '1')) +
      (index < primes.length ? ' …' : ' = ' + gcd(a,b));
  });
});

const subPlayer = player('subtract', length => Math.ceil(length / 100));
inputs('subtract', 1000000, [[48,18],[55,34],[48,48],[999983,1]], (a,b) => {
  clear('segments','difference');
  if (!a) return subPlayer();
  const { steps, at } = subtractionRuns(a,b);
  subPlayer(steps, k => {
    const [x,y] = at(k);
    $('segments').innerHTML = [x,y].map((v,j) => '<div>' + (j ? 'B' : 'A') + ' = ' + v +
      '<div class="track"><div style="width:' + v/Math.max(a,b)*100 + '%"></div></div></div>').join('');
    const [u,v] = at(Math.max(0,k-1));
    $('difference').textContent = '已减 ' + k + ' / ' + steps + ' 次。' +
      (k ? '最近一步　' + Math.max(u,v) + ' − ' + Math.min(u,v) + ' = ' + Math.abs(u-v) + '。' : '') +
      (x === y ? '两数相等，最大公约数为 ' + x + '。' : '');
  });
});

const names = ['逆向枚举法','质因数分解法','更相减损术','辗转相除法'];
const costs = ['O(N)','O(√N)','O(N)','O(log N)'];
const refreshArena = inputs('arena', 1000000, [[48,18],[100000,99999],[999983,1],[832040,514229],[1000000,500000]], (a,b) => {
  clear('bars','agreement');
  if (!a) return;
  const results = Array.from('ABCD', method => runGcd(a,b,method));
  const metric = $('metric');
  const scale = $('scale').value === 'log' ? Math.log1p : x => x;
  const max = Math.max(...results.map(r => scale(r[metric.value])));
  $('bars').innerHTML = results.map((r,j) => {
    const count = r[metric.value];
    return '<div><div class="row"><strong>' + 'ABCD'[j] + ' · ' + names[j] +
      '</strong><b>GCD = ' + r.answer + '</b><small>最坏 ' + costs[j] + '</small></div>' +
      '<div class="track"><div style="width:' + (max ? 100 * scale(count)/max : 0) +
      '%"></div></div>' + metric.selectedOptions[0].textContent + '　<b>' + count.toLocaleString('zh-CN') + '</b></div>';
  }).join('');
  $('agreement').textContent = results.every(r => r.answer === results[0].answer) ?
    '四种算法结果一致　' + equation(a,b) : '结果不一致，请检查计算。';
});
$('metric').onchange = $('scale').onchange = refreshArena;

const programPlayer = player('program');
let python = false, source = '', frameIndex = 0, log = [];
function renderFrame(index) {
  frameIndex = index;
  const f = log[index];
  const r = f.r == null ? '—' : f.r;
  $('watch').textContent = f.text + '　a = ' + f.a + '，b = ' + f.b + '，r = ' + r +
    '　循环 ' + f.loops + ' 次，取模 ' + f.mods + ' 次';
  $('stack').innerHTML = f.stack ? '<b>调用栈（栈顶在下）</b>' +
    f.stack.map(call => '<div>' + call + '</div>').join('') : '';
  const code = $('code');
  for (const line of code.children) line.classList.toggle('active', line.dataset.key === f.key);
  const active = code.querySelector('.active');
  if (active) {
    const offset = active.getBoundingClientRect().top - code.parentElement.getBoundingClientRect().top;
    if (offset < 0 || offset + active.offsetHeight > code.parentElement.clientHeight) {
      code.parentElement.scrollTop += offset - 60;
    }
  }
  // Keep the full trace for stepping back, but only paint the latest rows.
  const start = Math.max(0,index - 99);
  $('history').innerHTML = (start ? '<small>显示最近 100 步，可回退查看更早记录</small>' : '') +
    log.slice(start,index+1).map((s,j) => '<div>' + (start+j+1) + '　' + s.text +
      '　(' + s.a + ', ' + s.b + ')' + (s.r == null ? '' : '　r = ' + s.r) + '</div>').join('');
  $('history').scrollTop = $('history').scrollHeight;
}
function showCode() {
  const [a,b] = Array.from($('program').querySelectorAll('input'), field => +field.value);
  const lines = log.length ? gcdLines(a,b,$('method').value,python) : [];
  source = lines.map(line => line[1]).join('\n');
  $('code').replaceChildren(...lines.map(([key,text]) => {
    const row = document.createElement('span');
    row.dataset.key = key;
    row.textContent = text;
    return row;
  }));
  clear('notice');
  $('copy').disabled = !source;
  if (log.length) renderFrame(frameIndex);
}
const refreshProgram = inputs('program', 10000, [[48,18],[55,34],[24,36],[72,120],[1,1]], (a,b) => {
  clear('watch','history','stack');
  log = [];
  frameIndex = 0;
  if (a) runGcd(a,b,$('method').value,log);
  showCode();
  programPlayer(Math.max(0,log.length - 1), log.length ? renderFrame : null);
});
$('method').onchange = refreshProgram;
const languages = $('languages').querySelectorAll('button:not(#copy)');
for (const button of languages) button.onclick = () => {
  python = button.textContent === 'Python';
  for (const other of languages) other.setAttribute('aria-pressed', button === other);
  programPlayer.seek(frameIndex);
  showCode();
};
bindCopy(() => source);

function application(id, values, labels, explain) {
  const box = $(id).querySelector('.note');
  inputs(id, 1000000, [values], (a,b) => {
    if (!a) return box.replaceChildren();
    const g = gcd(a,b);
    box.textContent = equation(a,b) + '。' + explain(a,b,g);
  }, labels);
}
application('tiles',[48,18],['长','宽'],(a,b,g) =>
  '地砖边长要同时整除长和宽，最大边长为 ' + g + '。共需 (' + a + ' ÷ ' + g + ') × (' +
  b + ' ÷ ' + g + ') = ' + a/g * (b/g) + ' 块。');
application('groups',[24,36],['铅笔','橡皮'],(a,b,g) =>
  '组数必须整除两种数量，最多分 ' + g + ' 组。每组铅笔 ' + a + ' ÷ ' + g + ' = ' + a/g +
  ' 支，橡皮 ' + b + ' ÷ ' + g + ' = ' + b/g + ' 块。');
application('fraction',[72,120],['分子','分母'],(a,b,g) =>
  '分子分母同除以最大公约数后互质。' + a + '/' + b + ' = (' + a + ' ÷ ' + g +
  ') / (' + b + ' ÷ ' + g + ') = ' + a/g + '/' + b/g + '。');
