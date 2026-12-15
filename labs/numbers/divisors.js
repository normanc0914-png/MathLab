'use strict';
(() => {
const seq = end => Array.from({length:end+1},(_,i) => i);
const power = (p,e) => p + String(e).replace(/\d/g,d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const expression = list => list.map(([p,e]) => power(p,e)).join(' × ') || '1';
const vector = (ps,es) => expression(ps.map((p,i) => [p,es[i]]));
const options = list => list.map(x => '<option>'+x+'</option>').join('');
const examples = [1,12,24,36,49,60,97];

let redrawAxis = null;
window.addEventListener('resize',()=>redrawAxis?.());
const pairPlay = player('pairs');
$('method').onchange = rangeInput('pairs',1,10000,examples,n => {
  pairPlay();
  redrawAxis = null;
  clear('pairState','axis','pairList','proof','allPairs');
  if (!n) return;
  const fast = !$('method').selectedIndex;
  const list = factors(n);
  const pairs = list.filter(x => x*x<=n);
  $('allPairs').textContent = list.length+' 个正约数 · '+list.join('、')+'。配对 · '+pairs.map(x=>x+' × '+n/x).join('，');
  let last = -1;
  const end = fast ? Math.floor(Math.sqrt(n)) : n;
  pairPlay(end,i => {
    const seen = list.filter(x=>x<=i || (fast && n/x<=i));
    const linked = !i ? list : list.filter(x=>Math.min(x,n/x)<=i);
    if (last!==linked.length) {
      redrawAxis = () => drawAxis(n,linked);
      redrawAxis();
    }
    last = linked.length;
    const progress = i ? 'i = '+i+'　'+n+' ÷ '+i+' = '+Math.floor(n/i)+' 余 '+n%i : '完整配对预览 · 从 1 开始';
    $('pairState').textContent = !i ? progress+'　共 '+list.length+' 个正约数' : progress+
      '　已计入 '+seen.length+' 个约数 · '+seen.join('、')+(i===end?'　完成 · '+(seen.length%2?'奇数':'偶数'):'');
  });
},36,'整数 n');

const primesForMaker = bases.slice(0,3);
let limits = [2,2,1], chosen = [1,1,0];
function assemble() {
  const n = buildInteger(limits);
  const d = buildInteger(chosen);
  $('built').innerHTML = '原数　'+vector(primesForMaker,limits)+' = <b>'+n+'</b><br>约数　'+vector(primesForMaker,chosen)+
    ' = <b>'+d+'</b>　验证 '+n+' ÷ '+d+' = '+n/d+'，余 '+n%d+'<br>组合数　'+limits.map(e=>e+1).join(' × ')+' = '+limits.reduce((v,e)=>v*(e+1),1);
}
function setupMaker() {
  clear('machine','inventory');
  primesForMaker.forEach((p,k) => {
    const row = document.createElement('div');
    row.className = 'rack row';
    row.innerHTML = '<label>'+p+' 的最大指数 <input type="range" min="0" max="5" value="'+limits[k]+'"> <b></b></label><div class="row"></div>';
    const input = row.querySelector('input');
    function refresh() {
      limits[k] = +input.value;
      chosen[k] = Math.min(chosen[k],limits[k]);
      row.querySelector('b').textContent = limits[k];
      const box = row.lastChild;
      box.replaceChildren();
      for (const e of seq(limits[k])) {
        const btn = document.createElement('button');
        btn.textContent = power(p,e)+' = '+p**e;
        btn.setAttribute('aria-pressed',e===chosen[k]);
        btn.onclick = () => {
          chosen[k] = e;
          for (const other of box.children) other.setAttribute('aria-pressed',other===btn);
          assemble();
        };
        box.append(btn);
      }
      clear('inventory');
      assemble();
    }
    input.oninput = refresh;
    $('machine').append(row);
    refresh();
  });
}
setupMaker();
function inventory(sorted) {
  const items = allProducts(primesForMaker,limits);
  if (sorted) items.sort((a,b)=>a<b?-1:a>b?1:0);
  // This factory has at most 6³ choices. Keep a display limit if new primes are added.
  const shown = items.slice(0,216);
  $('inventory').textContent = '显示 '+shown.length+' / '+items.length+' 项 · '+shown.join('、');
}
$('generate').onclick = () => inventory(false);
$('sortAll').onclick = () => inventory(true);
$('empty').onclick = () => { limits = [0,0,0]; setupMaker(); };
$('random').onclick = () => { limits = limits.map(()=>Math.floor(Math.random()*6)); setupMaker(); };

const axesPrimes = [2,3,5,7], caps = [2,2,1,1];
function setupAxes() {
  const dim = +$('dimensions').value;
  clear('axes','slice');
  for (let k=0;k<dim;k++) {
    const group = document.createElement('div');
    group.innerHTML = '<label>质数 <select>'+options([2,3,5,7,11,13,17,19].filter(p=>p===axesPrimes[k] || !axesPrimes.slice(0,dim).includes(p)))+
      '</select></label> <label>最大指数 <select>'+options(seq(5))+'</select></label>';
    const [base,cap] = group.querySelectorAll('select');
    base.value = axesPrimes[k];
    cap.value = caps[k];
    base.onchange = () => { const old = axesPrimes.indexOf(+base.value);
      if (old>=dim) axesPrimes[old]=axesPrimes[k];
      axesPrimes[k]=+base.value;
      setupAxes(); };
    cap.onchange = () => { caps[k]=+cap.value; setupAxes(); };
    $('axes').append(group);
  }
  if (dim===4) {
    $('slice').innerHTML = '<label>先选 '+axesPrimes[3]+' 的指数 <select id="fourth">'+options(seq(caps[3]))+'</select></label>';
    $('fourth').onchange = drawCombinations;
  }
  drawCombinations();
}
function drawCombinations() {
  const dim = +$('dimensions').value;
  const ps = axesPrimes.slice(0,dim), es = caps.slice(0,dim);
  const host = $('grids');
  host.replaceChildren();
  $('shape').textContent = buildInteger(es,ps)+' = '+vector(ps,es)+'　'+(es[1]+1)+' 行 × '+(es[0]+1)+' 列'+
    (dim>2?' × '+(es[2]+1)+' 层':'')+(dim===4?' × '+(es[3]+1)+' 组':'')+' = '+es.reduce((v,e)=>v*(e+1),1)+' 个约数';
  const labels = k => seq(es[k]).map(e=>power(ps[k],e));
  for (const z of seq(es[2] || 0)) {
    const layer = document.createElement('div');
    if (dim>2) layer.textContent = '乘以 '+power(ps[2],z);
    host.append(layer);
    const indices = (x,y) => [x,y,z,+($('fourth')?.value || 0)].slice(0,dim);
    combinationGrid(layer,labels(0),labels(1),(x,y)=>buildInteger(indices(x,y),ps),(x,y,button)=>{
      host.querySelector('[aria-pressed=true]')?.removeAttribute('aria-pressed');
      button.setAttribute('aria-pressed',true);
      $('cellInfo').textContent = vector(ps,indices(x,y))+' = '+button.textContent;
    });
  }
  host.querySelector('button').click();
}
$('dimensions').onchange = setupAxes;
setupAxes();

rangeInput('formula',1,1000000,[1,6,28,36,360,1000000],n=>{
  clear('steps','perfect');
  if (!n) return;
  const {powers,count,sum,sums} = divisorInfo(n);
  const list = factors(n);
  const check = list.length===count && list.reduce((a,b)=>a+b,0)===sum;
  $('steps').innerHTML = '<b>① 分解　'+n+' = '+expression(powers)+'</b>'+
    '<p>② 每种质因数可选 0 到 e 次。把各自的选择数相乘，每个约数恰好出现一次。</p>'+
    '<div class="result">约数个数 d(n) = '+(powers.map(([,e])=>'('+e+' + 1)').join(' × ') || '空乘积')+' = '+count+'</div>'+
    '<p>③ 把每种质因数的所有可选幂相加，再把各组相乘。按分配律展开，每项恰好从每组取一个幂，对应一个约数。</p>'+
    '<div class="result">约数和 σ(n) = '+(sums.map(row=>'('+row.join(' + ')+')').join(' × ') || '空乘积')+' = '+sum+'</div>'+
    '<p>④ 逐个枚举'+(check?'验证通过':'结果不一致')+' · '+list.length+' 个正约数，和为 '+list.reduce((a,b)=>a+b,0)+'。真约数去掉自身，共 '+(count-1)+' 个，真约数和为 '+sum+' − '+n+' = '+(sum-n)+'。</p>';
  $('perfect').textContent = n+(sum-n===n?' 是':' 不是')+'完美数。';
},36,'整数 n');

function bars(labels,values,log=false) {
  const scale = x => log ? Math.log1p(x) : x;
  const top = scale(Math.max(...values)) || 1;
  return labels.map((s,k)=>'<div class="band"><span>'+s+'</span><i style="width:'+100*scale(values[k])/top+'%"></i><b>'+values[k]+'</b></div>').join('');
}
rangeInput('heatmap',1,500,[50,100,200,500],n=>{
  clear('leaders','tiles','distribution','tileInfo','amount');
  $('amount').onchange = $('spot').onchange = null;
  if (!n) return;
  const data = seq(n).map(v=>v?divisorInfo(v):null);
  const counts = data.slice(1).map(d=>d.count);
  const max = Math.max(...counts);
  const types = [...new Set(counts)].sort((a,b)=>a-b);
  $('amount').innerHTML = options(types);
  $('leaders').textContent = '最多 '+max+' 个约数 · '+seq(n).filter(i=>data[i]?.count===max).join('、');
  const cells = numberMatrix($('tiles'),n,(btn,v)=>{
    const {powers,count,sum} = data[v];
    btn.dataset.badge = count+'个';
    btn.setAttribute('aria-label',v+' 有 '+count+' 个约数');
    btn.style.setProperty('--fill','hsl(212 86% '+(98-count*56/24)+'%)');
    if (count>=18) btn.style.setProperty('--tone','white');
    btn.onclick = ()=>{
      $('tiles').querySelector('[aria-pressed]')?.removeAttribute('aria-pressed');
      btn.setAttribute('aria-pressed',true);
      $('tileInfo').textContent = v+' = '+expression(powers)+'　约数和 '+sum+'　正约数 · '+factors(v).join('、');
    };
  });
  function filter() {
    const mode = $('spot').selectedIndex;
    cells.forEach((cell,i)=>{
      if (!i) return;
      const c = data[i].count;
      const hit = [true,c===2,Number.isInteger(Math.sqrt(i)),c===+$('amount').value,c===max][mode];
      cell.classList.toggle('faded',!hit);
      cell.classList.toggle('matched',mode>0 && hit);
    });
  }
  $('spot').onchange = filter;
  $('amount').onchange = ()=>{ $('spot').selectedIndex=3; filter(); };
  filter();
  cells[Math.min(36,n)].click();
  $('distribution').innerHTML = bars(types.map(x=>x+' 个约数'),types.map(x=>counts.filter(c=>c===x).length));
});

let version=0;
const fields=['mods','loops','takes','updates'];
const names=['暴力枚举','平方根配对','试除分解','SPF 查询'];
async function compare(n) {
  const ticket=++version;
  const cancelled=()=>ticket!==version;
  clear('cost','arenaRows');
  $('metric').onchange=$('log').onchange=null;
  if (!n) return;
  const queries=seq(Math.min(n,+$('times').value)-1).map(k=>n-k);
  $('cost').textContent='正在分批计算…';
  const db=await runBatch(linearRange(n,null,true),cancelled);
  if (!db || cancelled()) return;
  const rows=names.map(()=>({mods:0,loops:0,takes:0,updates:0,results:[]}));
  for (const v of queries) {
    for (const [k,row] of rows.entries()) {
      const result=await runBatch(countDivisors(v,k,db.spf),cancelled);
      if (!result || cancelled()) return;
      for (const field of fields) row[field]+=result.stats[field];
      row.results.push(result.ans);
    }
  }
  const ok=rows.every(r=>r.results.join()===rows[0].results.join());
  $('cost').textContent='SPF 一次建表 · 取模 '+db.mods+' 次，外层 '+(n-1)+' 轮，内层 '+db.inner+' 次，标记 '+db.marks+' 次。下方仅计查询累计成本。查询 '+queries.join('、')+
    (ok?'，四种算法一致，依次得到 '+rows[0].results.join('、')+' 个约数。':'，结果不一致，请检查。');
  function paint() {
    const key=fields[$('metric').selectedIndex];
    $('arenaRows').innerHTML=bars(names,rows.map(r=>r[key]),$('log').checked)+
      '<small>'+($('log').checked?'柱长按 log(1 + 次数) 缩放。':'')+'下表为实际次数。</small>'+
      '<div class="scroll"><table><tr><th>算法</th><th>取模</th><th>循环</th><th>提取</th><th>公式更新</th></tr>'+
      rows.map((row,k)=>'<tr><th>'+names[k]+'</th>'+fields.map(f=>'<td>'+row[f]+'</td>').join('')+'</tr>').join('')+'</table></div>';
  }
  $('metric').onchange=$('log').onchange=paint;
  paint();
}
$('times').onchange=rangeInput('arena',1,1000000,[1,36,360,9973,1000000],compare,360,'整数 n');

const batchPlay=player('batch');
rangeInput('batch',1,500,[12,36,100,500],n=>{
  batchPlay();
  clear('counts','sieveState');
  if (!n) return;
  const run=divisorTrace(n,4);
  const events=run.frames.filter(f=>f.key==='give');
  const cells=numberMatrix($('counts'),n,btn=>btn.disabled=true);
  const valid=run.counts.every((v,k)=>!k || divisorInfo(k).count===v);
  const values=new Uint32Array(n+1);
  let cursor=0;
  batchPlay(events.length,t=>{
    while (cursor<t) values[events[cursor++].j]++;
    while (cursor>t) values[events[--cursor].j]--;
    const f=events[t-1];
    cells.forEach((cell,k)=>{
      if (!k) return;
      cell.dataset.badge='×'+values[k];
      cell.className=f?.j===k?'now':f && k%f.i===0?'multiple':'';
    });
    $('sieveState').textContent=(f?'i = '+f.i+'　j = '+f.j+'　cnt[j] = '+values[f.j]:'每格从 0 开始，蓝色为本轮倍数，黄色为当前贡献')+
      '　已贡献 '+t+' 次'+(t===events.length?'。逐个暴力查询需 '+n*(n+1)/2+' 次取模。'+(valid?'全部结果与公式一致。':'验证失败。'):'');
  });
},36);

const codePlay=player('program');
let source='';
bindCopy(()=>source);
const resetProgram=rangeInput('program',1,500,[1,12,36,97,360],n=>{
  codePlay();
  clear('code','vars','notice','hint');
  $('copy').disabled=!n;
  if (!n) return;
  const method=$('algo').selectedIndex;
  const run=divisorTrace(n,method);
  source=displaySource(divisorSource(n,method,$('lang').selectedIndex===1,run.spf));
  $('hint').textContent=method===3?'这里直接载入线性筛预处理的 SPF 表，只演示查询。':method===4?'数组初始全为 0，最后输出第 n 项。':'';
  codePlay(run.frames.length-1,t=>{
    const f=run.frames[t];
    const active=$('code').querySelector('[data-key="'+f.key+'"]');
    $('code').querySelector('.active')?.classList.remove('active');
    active.classList.add('active');
    const pre=$('code').parentElement;
    pre.scrollTop+=active.getBoundingClientRect().top-pre.getBoundingClientRect().top-pre.clientHeight/2;
    $('vars').textContent='originalN = '+n+'　n = '+f.n+'　i = '+f.i+
      (method===4?'　j = '+(f.j||'—')+(f.key==='give'?'　cnt[j] = '+f.cnt:''):method>=2?'　指数 cnt = '+(['zero','test','inc','divide','has','update','last','lastUpdate'].includes(f.key)?f.cnt:'—'):'')+
      '　ans = '+f.ans+'　循环 '+f.loops+'　取模 '+f.mods+'　'+f.message;
  });
},36,'整数 n');
$('lang').onchange=$('algo').onchange=resetProgram;
$('mathOnly').onchange=()=>{
  document.body.classList.toggle('math',$('mathOnly').checked);
  if ($('mathOnly').checked) {
    for (const btn of document.querySelectorAll('.coding .controls button:first-child')) {
      if (btn.textContent==='暂停') btn.click();
    }
  }
};
})();
