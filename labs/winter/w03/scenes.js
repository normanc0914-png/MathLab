'use strict';
function cover(){
  const tile=(x,y,color)=>`<g transform="translate(${x} ${y})"><rect y="7" width="50" height="50" rx="11" fill="#14518e"/><rect width="50" height="50" rx="11" fill="${color}" stroke="white" stroke-width="3"/><path d="M10 14Q10 10 14 10H32" stroke="#fff8" stroke-width="4" fill="none"/></g>`;
  return `<div class="copy"><strong class="tag">寒假班　/　CPAP 数学探索课程</strong>
    <p>数字的秘密——Python 数学探索营</p><h1><small>第三课</small>数字中的独行侠</h1>
    <p>同样是拼长方形，为什么有些数字<br>总是排成一条长队？</p>
    <div class="row"><button class="primary" onclick="go(1)">开始探索　→</button>${resume?'<button onclick="go(resume)">继续上次课堂</button>':''}</div></div>
    <div class="snow"><svg width="100%" viewBox="0 0 520 430" role="img" aria-label="放大镜下的数字 7 和彩色方块建筑">
    <g transform="rotate(-7 240 240)">${Array.from({length:12},(_,i)=>tile(44+i%4*54,142+Math.floor(i/4)*55,['#175bec','#3189f5','#14adae'][Math.floor(i/4)])).join('')}</g>
    <g stroke-linecap="round"><path d="M390 226L459 323" stroke="#15396c" stroke-width="40"/><path d="M413 259L454 316" stroke="#ffac32" stroke-width="42"/>
    <circle cx="335" cy="150" r="104" fill="#e8fbff" stroke="white" stroke-width="26"/><circle cx="335" cy="150" r="104" fill="none" stroke="#154486" stroke-width="14"/>
    <path d="M258 130Q269 83 318 73" stroke="white" stroke-width="12" fill="none"/></g>
    <text x="335" y="196" font-size="132" font-weight="900" text-anchor="middle" fill="#145be0">7</text>
    <g fill="#154486" font-size="36" font-weight="bold" text-anchor="middle"><text x="154" y="380">12</text><text x="250" y="380">17</text><text x="346" y="380">?</text></g></svg></div>`;
}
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
function compare(){
  const intro=frame===1;
  const sides=intro?(state.build??=[7,12]):(state.compareSides??=[current(),current()===12?7:12]);
  if(!intro&&state.fromApples){
    sides[0]=current();
    if(sides[1]===sides[0])sides[1]=current()===12?7:12;
    state.fromApples=false;
  }
  const book=notebook(),widths=state.widths??={};
  activity(`<div class="two compare"><section class="sheet"></section><section class="sheet"></section></div>
    <div class="row">下一步沿用 <strong id="carry"></strong>　旋转后只算一种摆法。 ${btn('clearBook','清空两侧记录')}</div>`);
  const panels=document.querySelectorAll('.compare section');
  function draw(k,message=''){
    const host=panels[k],n=sides[k],a=widths[n],d=a&&divide(n,a);
    const hits=discoveries(book,n),pairs=book[n]||[];
    host.innerHTML=`<div class="row"><h2>${n} 块</h2>
      ${intro?'':`<select aria-label="快捷总数"><option value="">换数字</option>${examples.map(x=>'<option>'+x+'</option>').join('')}</select>
      <form><input aria-label="方块总数 1 至 120" value="${n}" inputmode="numeric"><button>应用</button></form>`}
      <button data-use aria-pressed="${current()===n}">沿用此数</button></div>
      <div class="row"><label>每行 <input inputmode="numeric" value="${a||1}" aria-label="每行个数"></label>
      <button data-try class="primary">摆一摆</button><button data-turn ${!d||d.r?'disabled':''}>转 90°</button></div>
      <div class="build">${d?arrayPicture(d):'<div class="pile">'+Array.from({length:n},()=>'<i></i>').join('')+'</div>'}</div>
      <div class="row"><button data-add ${!d||d.r?'disabled':''}>收集配对</button><span role="status">${message}</span></div>
      <div class="row pairs">已拼 ${pairs.length} 种 ${badges(pairs.map(x=>x+' × '+n/x))}</div>
      ${intro?'':`<div class="row hits">已发现 ${hits.length} 个因数 ${badges(hits)}</div>`}`;
    const get=q=>host.querySelector(q);
    function fail(text){get('[role=status]').textContent=text;}
    function update(value){
      let x;
      try{x=divide(value,1).n;}catch(e){fail(e.message);return;}
      sides[k]=x;choose(x);refresh();
    }
    if(!intro){
      get('select').onchange=e=>{if(e.target.value)update(e.target.value);};
      get('form').onsubmit=e=>{e.preventDefault();update(get('form input').value.trim());};
    }
    get('[data-use]').onclick=()=>{choose(n);refresh();};
    get('[data-try]').onclick=()=>{
      let result;
      try{result=divide(n,get('label input').value.trim());}catch(e){fail(e.message);return;}
      widths[n]=result.a;choose(n);refresh(k,result.r?'有剩余，再试一次。':'可以收集！');
    };
    get('[data-turn]').onclick=()=>{
      widths[n]=d.q;choose(n);refresh(k,'行和列交换了。');
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        get('.array').animate([{transform:'rotate(-90deg)'},{transform:'rotate(0deg)'}],{duration:460});
    };
    get('[data-add]').onclick=()=>{
      const fresh=collectPair(book,n,a);choose(n);
      refresh(k,fresh?(a===d.q?'相同的因数只记一次。':'已记录。'):'这对伙伴已经记过了。');
    };
  }
  function refresh(k,msg){
    panels.forEach((_,i)=>draw(i,i===k?msg:''));
    $('carry').textContent=current();save();
  }
  on('clearBook',()=>{sides.forEach(n=>delete book[n]);refresh();});
  refresh();
}
function concrete(){
  if(state.first?.[0]!==current())state.first=[current(),Math.min(2,current())];
  sharing();
}
function bridge(){
  const [n,a]=state.first||[current(),1],d=divide(n,a);
  const deal=state.deals['start:'+keyFor(n,a)];
  const info=deal&&inspectDeal(deal,a);
  const done=info&&info.groups.every(x=>x===d.q);
  const id=keyFor(n,a);
  if(state.bridgeKey!==id){state.bridgeKey=id;state.phase=0;}
  const phase=state.phase||0;
  activity(`<div class="row">${n} 个苹果 · ${a} 人　${btn('backDeal','回去分一分')}
    ${btn('convert',['按轮排好苹果','苹果变方块','重新观察'][phase])}</div>
    <div class="sheet partnerDiagram">${!phase?`<div class="pool"><div>${apples(info?.pool.length??n)}</div></div>
      <p>${info?'分配记录 · 每人拿到 '+info.groups.join('、')+' 个，待分 '+info.pool.length+' 个。':'还没分配苹果。'}</p>`:
       arrayPicture(d,phase===1)}
      <div>${!phase?(done?'按原分配排成列。':'下一步演示平均分，不改变你的分配。'):'每列对应一个人，每一行是分发一轮。'+(d.r?'橙色表示不足一轮的部分。':'没有剩余。')}</div></div>`);
  on('backDeal',()=>go(3));
  on('convert',()=>{
    state.phase=(phase+1)%3;
    if(state.phase===2){(state.widths??={})[n]=a;state.fromApples=true;}
    save();bridge();
  });
}
function tableLesson(){
  const ns=[...new Set([...examples,...Object.keys(notebook()).map(Number),current()])];
  activity(`<div class="sheet"><div class="scrollTable"><table><thead><tr><th>数字</th><th>我的发现</th><th>全部正因数</th><th>个数</th><th>分类</th></tr></thead>
    <tbody>${ns.map(n=>`<tr><td><button>${n}</button></td><td>${discoveries(notebook(),n).join('、')||'待探索'}</td>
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
function quiz(){
  activity(`<div class="sheet">${questions.map(([q,a],i)=>`<details><summary>${i+1}　${q}</summary><p>${a}</p></details>`).join('')}</div>`);
}
function program(){
  const code=frame===10?countCode+'\n\nprint(s)':frame===13?judge:finder;
  const hint={
    2:'W02 因数查找器 · 一个输出对应一种可行的每行个数。',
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
    <div class="sheet"><progress id="meter" max="${n}"></progress><h2 id="roundInfo"></h2>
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
  id:'W03',title:'数字中的独行侠',shareAt:3,people:[1,2,3,4,5,6,7],
  onShare(n){state.n=n;state.fromApples=true;},
  coding:[2,9,10,13,14,15],
  views:[compare,program,concrete,bridge,compare,tableLesson,rules,quiz,program,program,counter,flow,program,workshop,project],
  pause,tasks:['修改正整数输入，解释结果。','独立完成因数统计和分类。','从因数配对出发，尝试减少检查次数。'],
  reason:'计数器何时加 1？为什么要单独考虑 1？',input:()=>String(current()),
  validate:text=>/^0*[1-9]\d*$/.test(text.trim())?'':'本课只输入一个正整数，例如 7。',
  reference:([n])=>n+' 的正因数有 '+factors(n).length+' 个，'+classify(factors(n).length)+'。'
};
