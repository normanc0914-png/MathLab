'use strict';
function cover(){
  const blocks=Array.from({length:12},(_,i)=>{
    const x=109+i%4*71,y=86+Math.floor(i/4)*71;
    return `<g transform="translate(${x} ${y})"><rect y="7" width="61" height="60" rx="14" fill="#214ea7"/>
      <rect width="61" height="60" rx="14" fill="${['#1964e9','#099eaa','#ea7922'][Math.floor(i/4)]}" stroke="white" stroke-width="3"/>
      <text x="31" y="39" fill="white" font-size="25">${i+1}</text></g>`;
  }).join('');
  return `<div class="copy"><strong class="tag">寒假班　/　CPAP 数学探索课程</strong>
    <p>数字的秘密——Python 数学探索营</p><h1><small>第二课</small>寻找数字的伙伴</h1>
    <p>怎样让计算机自动找出<br>一个数的所有因数？</p>
    <div class="row"><button class="primary" onclick="go(1)">开始探索　→</button>${resume?'<button onclick="go(resume)">继续上次课堂</button>':''}</div></div>
    <div class="snow"><svg viewBox="0 0 500 410" width="100%" text-anchor="middle" font-weight="bold" fill="#113f84" aria-label="12 个数字方块排成矩形">
    <path d="M109 72v-9h275v9M93 87h-9v205h9" stroke="#124f99" stroke-width="4" fill="none"/>
    <g font-size="30"><text x="250" y="50">?</text><text x="58" y="200">?</text></g>${blocks}
    <text x="250" y="365" font-size="43">? × ? = 12</text></svg></div>`;
}

function python(template,stdin){
  const key=state.draftKey,previous=state.drafts[key];
  const initial=previous?.example===stdin?previous:{source:previous?.source??template};
  lab=PythonLab.mount($('lab'),{engine,template,stdin,initial,onChange:data=>{
    state.drafts[key]={...data,example:stdin};save();
  }});
}
function review(){
  const [n,a]=state.first||[12,2],deal=state.deals['start:'+keyFor(n,a)];
  const {groups,pool}=deal?inspectDeal(deal,a):{groups:Array(a).fill(0),pool:Array(n)};
  activity(`<div class="sheet">上次分配 · ${n} 个苹果，${a} 人　每人实际拿到 ${groups.join('、')} 个，待分 ${pool.length} 个。
    <p>运行 W01 整除判断器，检查平均分时能不能正好分完。换一个人数再试。</p></div><div id="lab"></div>`);
  python(finalCode,n+'\n'+a);
}

// The short final row always stays separate from the complete rows.
function arrayPicture({n,a,q,r},fruit=false){
  const width=Math.min(a,n),size=Math.min(64,510/width,265/Math.ceil(n/a));
  return `<div class="arrayBox"><div class="array" style="--cols:${width};--unit:${size}px">`+
    Array.from({length:n},(_,i)=>`<span class="${i>=q*a?'extra':''}">${fruit?apples(1):''}</span>`).join('')+
    `</div></div><strong>${q} 行 × ${a} 个${r?'，另剩 '+r+' 个':'，正好排满'}</strong>`;
}
function options(values,selected,choose){
  $('options').innerHTML=values.map(a=>`<button aria-pressed="${selected===a}">${a}</button>`).join('');
  $('options').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>choose(values[i]));
}
function arrange(){
  const [n,a]=state.standard?[12,2]:(state.first||[12,2]);
  if(state.arrangedFor!==keyFor(n,a)){
    state.arrangedFor=keyFor(n,a);state.width=a;state.blocksOn=false;
  }
  function draw(){
    const d=divide(n,state.width);
    activity(`<div class="row modes">${n} 个苹果，每行放 <span class="row" id="options"></span> 个
      ${btn('switchShape',state.blocksOn?'换回苹果':'变成方块')}</div>
      <div class="sheet partnerDiagram">${arrayPicture(d,!state.blocksOn)}</div>
      <div class="row">上一页的除数是 ${a}。现在用它表示每行的个数。 ${btn('standard',state.standard?'沿用第一次分配':'用 12 个苹果重新摆')}</div>`);
    options([...new Set([1,2,3,4,5,6,a])],state.width,v=>{state.width=v;draw();});
    on('switchShape',()=>{state.blocksOn=!state.blocksOn;draw();});
    on('standard',()=>{state.standard=!state.standard;state.arrangedFor=null;arrange();});
    save();
  }
  draw();
}
function rectangles(){
  const n=frame===7?24:state.standard?12:(state.first?.[0]||12);
  state.rectangles??={};
  const box=state.rectangles[n]??={pairs:[]};
  const widths=n===24?[1,2,3,4]:n===12?[1,2,3]:Array.from({length:Math.min(6,n)},(_,i)=>i+1);
  function draw(turn=false){
    const a=box.a;
    activity(`<div class="two"><div class="sheet partnerDiagram">${a?arrayPicture(divide(n,a)):'<h2>'+n+' 个方块</h2>选择每行个数，试着拼一个矩形。'}</div>
      <div class="sheet"><h2>每行放几个？</h2><div class="row modes" id="options"></div>
      <div class="row">${btn('turn','↻ 旋转 90°')}${btn('collect','记录这一对')}</div>
      <p>我的配对　·　${box.pairs.length} 对</p>
      <div class="pairbook">${box.pairs.map(x=>'<b>'+x+' × '+n/x+'</b>').join('')}</div>
      <p id="notice" role="status"></p>${btn('clearPairs','清空记录')}
      ${frame===4&&n!==12?btn('twelve','切换到 12'):''}</div></div>`);
    options(widths,a,v=>{
      if(n%v){$('notice').textContent='每行 '+v+' 个会剩 '+n%v+' 个，换一个数试试。';return;}
      box.a=v;draw();
    });
    $('turn').disabled=$('collect').disabled=!a;
    on('turn',()=>{box.a=n/a;draw(true);});
    if(turn&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      document.querySelector('.array').animate([{transform:'rotate(-90deg)'},{transform:'rotate(0deg)'}],{duration:550});
    on('collect',()=>{
      const x=Math.min(a,n/a);
      if(box.pairs.includes(x))$('notice').textContent='这对伙伴已经记过了。交换位置还是同一对。';
      else{box.pairs.push(x);draw();}
    });
    on('clearPairs',()=>{box.pairs=[];box.a=null;draw();});
    if($('twelve'))on('twelve',()=>{state.standard=true;rectangles();});
    save();
  }
  draw();
}
function trials(){
  const ordered=frame===6;
  state.trials??={};
  let n=ordered?12:(state.n||(state.standard?12:state.first?.[0])||12);
  function draw(){
    const seen=state.trials[n]??=[],found=seen.filter(i=>n%i===0).sort((a,b)=>a-b);
    const last=seen.at(-1);
    let next=1;
    while(seen.includes(next))next++;
    activity(`<div class="row">${ordered?'总数 12':'<label>总数 <input id="total" inputmode="numeric" value="'+n+'"></label>'+btn('change','换数字')+' 1～120'}
      <button class="primary" id="tryNext">${next<=n?'试 '+next:'已全部试完'}</button>${btn('clear','重新尝试')}<span id="warn" role="alert"></span></div>
      <div class="two"><div class="sheet"><h2>候选除数 · 已试 ${seen.length} / ${n}</h2><div class="candidates" id="choices"></div>
      <p>✓ 已找到 ${found.length} 个因数　${found.join('、')}</p>
      <div>余数不为 0　${seen.filter(i=>n%i).join('、')}</div></div>
      <div class="sheet partnerDiagram">${last?arrayPicture(divide(n,last))+'<h2>'+formula(divide(n,last))+'</h2>':'先猜一猜，再选一个除数。'}</div></div>`);
    function attempt(i){
      if(seen.includes(i))seen.splice(seen.indexOf(i),1);
      seen.push(i);state.n=n;draw();
    }
    numberMatrix($('choices'),n,(b,i)=>{
      if(seen.includes(i)){b.className=n%i?'miss':'hit';b.textContent+=(n%i?' ×':' ✓');}
      b.onclick=()=>attempt(i);
    });
    $('tryNext').disabled=next>n;
    on('tryNext',()=>attempt(next));
    on('clear',()=>{state.trials[n]=[];draw();});
    if(!ordered)on('change',()=>{
      try{n=divide($('total').value.trim(),1).n;}catch(e){$('warn').textContent=e.message;return;}
      state.n=n;draw();
    });
    save();
  }
  draw();
}
function squares(){
  const compare=[12,24].map(n=>{
    const list=factors(n);
    return n+' 有 '+list.length+' 个因数（'+list.join('、')+'）';
  }).join('。');
  activity(`<div class="row modes">选择总数 <span class="row" id="options"></span></div>
    <div class="two"><div class="sheet partnerDiagram" id="square">先猜每行放几个，行数才等于列数。</div>
    <div class="sheet"><h2>找一找相同的伙伴</h2><p>写下每一对因数，圈出两边相同的那一对。</p>
    <details><summary>核对我的记录</summary><div id="answer"></div></details><details><summary>比较 12 和 24 的因数个数</summary><p>${compare}。因数的个数不一定相同。</p></details></div></div>`);
  function choose(n){
    const d=Math.sqrt(n);
    $('square').innerHTML=arrayPicture(divide(n,d));
    document.querySelector('#activity details').open=false;
    $('answer').textContent=n+' 的因数有 '+factors(n).join('、')+'，共 '+factors(n).length+' 个。'+d+' 和自己配对，只记一次。';
    state.square=n;save();options([1,9,16,36],n,choose);
  }
  options([1,9,16,36],null,choose);
  if(state.square)choose(state.square);
  else $('answer').textContent='请先选择总数。';
}

function bigQuestion(){
  activity(`<div class="sheet partnerDiagram"><h2>123456 个苹果</h2><div class="trail">1　2　3　4　…　123456</div>
    <p>假设每秒判断一个，连续试 1 分钟，离试完还差多少？</p>
    ${btn('hint','从 W01 的判断开始')}</div><div id="plan"></div>`);
  on('hint',()=>{
    $('plan').innerHTML=`<div class="two"><div class="sheet"><h2>一次判断</h2><code>n % a == 0</code><p>输入一个 a，只检查这一个数。</p></div>
    <div class="sheet"><h2>重复判断</h2><code>n % i == 0</code><p>让 n 保持不变，i 依次取 1 到 n。每次判断成立就记下 i。</p></div></div>`;
  });
}
function rangeLesson(){
  const n=state.n||12;
  activity(`<div class="sheet">让 n = ${n}。先预测最后一行输出，再运行程序。
    <details><summary>为什么写 n+1？</summary>
    <p>range(1, ${n+1}) 从 1 开始，到 ${n+1} 之前结束。for 每次让 i 取下一个值，执行缩进的语句。</p>
    <div class="trail">i → ${Array.from({length:n},(_,i)=>i+1).join('　')}　<del>${n+1}</del></div></details></div><div id="lab"></div>`);
  python(counting,String(n));
}
let clock;
function stopLoop(){
  clearInterval(clock);clock=null;
}
window.addEventListener('pagehide',stopLoop);
function loopView(){
  const n=state.n||12;
  if(state.loop?.n!==n)state.loop={n,i:0};
  const loop=state.loop;
  activity(`<div class="row">
    <strong>循环逻辑动画 · 非 Python 运行</strong><label>n <input id="loopN" value="${n}" inputmode="numeric"></label>${btn('setN','应用')}
    <button id="play" class="primary">播放</button>${btn('step','单步')+btn('resetLoop','重置')}
    <label>速度 <select id="rate"><option value="1500">慢速</option><option value="800">常速</option><option value="250">快速</option></select></label><span id="warn" role="alert"></span></div>
    <div class="two"><div class="sheet"><progress max="${n}" id="meter"></progress><h2 id="counter"></h2><div class="candidates" id="choices"></div></div>
    <div class="sheet"><pre id="trace"></pre><h2 id="condition"></h2><p id="found"></p></div></div>`);
  const cells=numberMatrix($('choices'),n,b=>b.disabled=true);
  $('rate').value=state.rate||800;
  function paint(){
    const i=loop.i,found=[];
    for(let k=1;k<=n;k++){
      const hit=k<=i&&n%k===0;
      if(hit)found.push(k);
      cells[k].className=(k>i?'':hit?'hit':'miss')+(i===k?' now':'');
      cells[k].textContent=k+(k>i?'':hit?' ✓':' ×');
    }
    $('meter').value=i;
    $('counter').textContent='进度 '+i+' / '+n+'　i = '+(i||'—');
    $('condition').textContent=i?n+' % '+i+' = '+n%i+'　'+(n%i?'False · 跳过':'True · 输出 '+i):'等待第一次判断';
    $('found').textContent='已找到 '+found.length+' 个因数　'+found.join('、');
    const line=!i?2:n%i?3:4;
    $('trace').innerHTML=finder.split('\n').map((s,j)=>j===line?'<mark>'+s+'</mark>':s).join('\n');
    $('play').textContent=clock?'暂停':i===n?'再播放':i?'继续':'播放';
    $('step').disabled=i===n;save();
  }
  function advance(){
    loop.i++;
    if(loop.i===n)stopLoop();
    paint();
  }
  function play(){
    stopLoop();
    if(loop.i===n)loop.i=0;
    clock=setInterval(advance,+$('rate').value);paint();
  }
  on('setN',()=>{
    stopLoop();paint();
    try{state.n=divide($('loopN').value.trim(),1).n;}catch(e){$('warn').textContent=e.message;return;}
    state.loop=null;loopView();
  });
  $('loopN').oninput=()=>{stopLoop();paint();};
  on('play',()=>{if(clock){stopLoop();paint();}else play();});
  on('step',()=>{stopLoop();advance();});
  on('resetLoop',()=>{stopLoop();loop.i=0;paint();});
  $('rate').onchange=()=>{state.rate=+$('rate').value;if(clock)play();save();};
  paint();
}
function runFinder(){
  const n=state.n||12;
  activity(`<div class="sheet">从报数程序出发，在循环内加上 if 判断。把输出和你记录的因数对照，再试试输入 123456。
    <details><summary>查看手工记录 · ${n}</summary>${state.trials?.[n]?.filter(i=>n%i===0).join('、')||'还没有记录'}</details></div><div id="lab"></div>`);
  python(finder,String(n));
}
const camp={
  id:'W02',title:'寻找数字的伙伴',people:[1,2,3,4,5,6],coding:[2,10,12,13,14],
  views:[sharing,review,arrange,rectangles,trials,trials,rectangles,squares,bigQuestion,rangeLesson,loopView,runFinder,project,project],
  pause:stopLoop,tasks:['运行并解释每次输出。','独立编写因数查找器。','统计因数个数，再试试 16，观察相同的伙伴。'],
  reason:'为什么要写 n+1？哪些 i 会被输出？',input:()=>String(state.n||12),
  reference:([n])=>n+' 的因数是 '+factors(n).join('、')+'，共 '+factors(n).length+' 个。'
};
