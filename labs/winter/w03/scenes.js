'use strict';
const current=()=>state.n||7;
const notebook=()=>state.book??={};
const badges=xs=>xs.map(i=>'<b>'+i+'</b>').join('');
function choose(n){
  state.n=n;
  save();
}
function numberRow(numbers,select){
  $('numbers').innerHTML=numbers.map(n=>`<button aria-pressed="${n===current()}">${n}</button>`).join('');
  $('numbers').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>select(numbers[i]));
}
function tableLesson(){
  const ns=[...new Set([...examples,...Object.keys(notebook()).map(Number),...Object.keys(state.tests||{}).map(Number),current()])];
  activity(`<div class="sheet"><div class="scrollTable"><table><thead><tr><th>数字</th><th>我的发现</th><th>全部正因数</th><th>个数</th><th>分类</th></tr></thead>
    <tbody>${ns.map(n=>`<tr><td><button>${n}</button></td><td>${recorded(n).join('、')||'待探索'}</td>
    <td><button>核对因数</button></td><td>？</td><td><button disabled>揭示分类</button></td></tr>`).join('')}</tbody></table></div>
    <div class="row">点击数字带入编程实验　<strong id="selected">${current()}</strong>${btn('hide','收起答案')}</div></div>`);
  document.querySelectorAll('tbody tr').forEach((row,i)=>{
    const n=ns[i],[pick,reveal,kind]=row.querySelectorAll('button');
    pick.onclick=()=>{choose(n);$('selected').textContent=n;};
    reveal.onclick=()=>{
      const list=factors(n);
      row.cells[2].textContent=list.join('、');row.cells[3].textContent=list.length;
      kind.disabled=false;
      kind.onclick=()=>row.cells[4].textContent=classify(list.length);
    };
  });
  on('hide',tableLesson);
}
function rules(){
  const rules=[['7','恰好两个','质数','只有 1 和它本身两个不同的正因数。'],['12','多于两个','合数','有三个或更多不同的正因数。'],['1','只有一个','既不是质数，也不是合数','1 × 1 的两条边都是 1，不能重复计数。']];
  activity(`<div class="row">只讨论正整数。先想一想，再分别展开。</div><div class="identities">${rules.map(([n,q,t,s])=>`<div class="sheet">
    <strong>${n}</strong><div class="row hits">${badges(factors(+n))}</div>
    <details><summary>有几个正因数？</summary><p>${q}</p><details><summary>揭示身份</summary><h2>${t}</h2>${s}</details></details></div>`).join('')}</div>`);
}
function program(){
  const code=frame===10?countCode+'\n\nprint(s)':frame===13?judge:finder;
  const hint={
    9:'从熟悉的程序开始。试着数一数，一共打印了多少行？',
    10:'s 像一只空盒。每发现一个因数，就放入一枚记号。最后打印 s。',
    13:'检查缩进。最后的 if 和 for 左边对齐，整段分类只做一次。'
  };
  activity(`<div class="sheet">${hint[frame]}<div class="row modes">选择正整数 <span class="row" id="numbers"></span></div></div><div id="lab"></div>`);
  numberRow([...new Set([...examples,2,9,current()])],n=>{dropLab();choose(n);program();});
  python(code,String(current()));
}
let timer;
function pause(){
  clearInterval(timer);timer=null;
}
window.addEventListener('pagehide',pause);
window.addEventListener('pageshow',e=>{if(e.persisted&&frame===11)counter();});
function counter(){
  pause();
  const n=current();
  if(state.trace?.n!==n)state.trace={n,i:0,found:[],before:0};
  activity(`<div class="row modes">逻辑动画 · n = ${n} <span class="row" id="numbers"></span>
    <button id="play" class="primary">播放</button>${btn('step','单步')+btn('reset','重置')}
    <label>速度 <select id="rate"><option value="1600">慢速</option><option value="860">常速</option><option value="240">快速</option></select></label></div>
    <div class="two"><div class="sheet"><pre id="trace"></pre>
    <details><summary>为什么把 s = 0 放在循环前？</summary><p>只在开始清空盒子。如果每一轮都清空，前面找到的因数就白数了。试试 12，最后只会记住 12 自己。</p></details></div>
    <div class="sheet"><strong>变量监视器</strong><progress id="meter" max="${n}"></progress><h2 id="roundInfo"></h2>
    <div class="countBox"><span>s</span><strong id="tally"></strong><span id="delta"></span></div>
    <p id="decision"></p>已发现的因数<div id="found" class="row hits"></div></div></div>`);
  numberRow([...new Set([1,2,7,9,12,17,24,n])],v=>{choose(v);counter();});
  $('rate').value=state.rate||860;
  function draw(animate=false){
    const {i,r,found,before}=state.trace,hit=i>0&&r===0;
    const line=i?(hit?5:4):1;
    $('trace').innerHTML=countCode.split('\n').map((s,j)=>j===line?'<mark>'+s+'</mark>':s).join('\n');
    $('meter').value=i;$('roundInfo').textContent=i?'i = '+i+'　'+n+' % '+i+' = '+r:'还没有尝试除数';
    $('decision').textContent=!i?'先把计数器清零。':hit?'True · 发现因数，记一次':'False · 有余数，跳过';
    $('tally').textContent=found.length;
    $('delta').textContent=hit?before+' + 1 = '+found.length:i?'不变':'初始值';
    if(hit&&animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      $('tally').animate([{transform:'translateY(10px) scale(.8)'},{transform:'scale(1.16)'},{transform:'none'}],{duration:320});
    $('found').innerHTML=badges(found);
    $('play').textContent=timer?'暂停':i===n?'再播放':i?'继续':'播放';
    $('step').disabled=i===n;save();
  }
  function advance(){
    const {i,found}=state.trace;
    if(i>=n)return;
    state.trace=counterStep(n,i+1,found);
    if(i+1===n)pause();
    draw(true);
  }
  function run(){
    pause();
    if(state.trace.i===n)state.trace={n,i:0,found:[],before:0};
    timer=setInterval(advance,+$('rate').value);draw();
  }
  on('play',()=>{if(timer){pause();draw();}else run();});
  on('step',()=>{pause();advance();});
  on('reset',()=>{pause();state.trace={n,i:0,found:[],before:0};draw();});
  $('rate').onchange=()=>{state.rate=+$('rate').value;if(timer)run();save();};
  draw();
}
function flow(){
  const n=current(),completed=state.trace?.n===n&&state.trace.i===n;
  const s=completed?state.trace.found.length:factors(n).length;
  activity(`<div class="row modes">分支逻辑动画 · n = ${n} <span class="row" id="numbers"></span></div>
    <div class="sheet route"><div id="startNode">检查完 1 到 ${n} 后，s 是多少？</div>
    <div id="branch1"><b>if　s == 2</b><span>是 → 质数</span></div>
    <small>否 ↓</small><div id="branch2"><b>elif　s &gt; 2</b><span>是 → 合数</span></div>
    <small>否 ↓</small><div id="branch3"><b>else</b><span>既不是质数，也不是合数</span></div>
    <div class="row"><button class="primary" id="walk">揭示计数</button>${btn('again','重来')}</div></div>`);
  numberRow([...new Set([1,2,9,17,24,n])],v=>{choose(v);flow();});
  let step=0;
  on('again',flow);
  on('walk',()=>{
    if(!step++){
      $('startNode').textContent=(completed?'沿用上页计数':'按全部因数计数')+'　s = '+s;
      $('walk').textContent='判断第一个条件';return;
    }
    const k=step-1,node=$('branch'+k),yes=k===1?s===2:k===2?s>2:true;
    node.classList.add(yes?'taken':'skipped');
    node.querySelector('b').append(yes?'　✓':'　否');
    $('walk').textContent=yes?'结束 · '+classify(s):k===1?'继续判断':'进入 else';
    $('walk').disabled=yes;
  });
}
function workshop(){
  project();
  $('lab').insertAdjacentHTML('beforebegin','<details class="sheet"><summary>选做 · 能否少检查一些数？</summary><p>以 24 为例，知道 3 是因数，也就找到了 8。把配对写下来，观察什么时候开始重复。再试 16，想想 4 × 4 应该怎样计数。</p></details>');
}
const camp={
  id:'W03',title:'数字中的独行侠',
  coding:[9,10,13,14,15],
  views:[warmup,warmup,blocks,investigate,compareTrees,tableLesson,rules,archive,program,program,counter,flow,program,workshop,project],
  pause,tasks:['修改正整数输入，解释结果。','独立完成因数统计和分类。','从因数配对出发，尝试减少检查次数。'],
  reason:'计数器何时加 1？为什么要单独考虑 1？',input:()=>String(current()),
  validate:text=>/^0*[1-9]\d*$/.test(text.trim())?'':'本课只输入一个正整数，例如 7。',
  reference:([n])=>n+' 的正因数有 '+factors(n).length+' 个，'+classify(factors(n).length)+'。'
};
