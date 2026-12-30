'use strict';
let timer;
function pause(){
  clearInterval(timer);timer=null;
}
window.addEventListener('pagehide',pause);
window.addEventListener('pageshow',e=>{if(e.persisted)go(frame);});
function controls(done,step,reset,paint,allowFinish=false,round=null){
  $('controls').innerHTML=`<div class="row"><button id="play" class="primary">播放</button>${btn('step','单步')}
    ${round?btn('round','完成本轮'):''}${allowFinish?btn('finish','直接完成'):''}${btn('reset','重置')}
    <label>速度 <select id="rate"><option value="1400">慢速</option><option value="600">常速</option><option value="150">快速</option><option value="45">极速</option></select></label></div>`;
  $('rate').value=state.rate||600;
  function draw(){
    if(done())pause();
    $('play').textContent=timer?'暂停':done()?'再播放':state.started?.[frame]?'继续':'开始';
    $('step').disabled=done();
    if(round)$('round').disabled=done();
    if(allowFinish)$('finish').disabled=done();
    paint();save();
  }
  function run(){
    pause();
    if(done())reset();
    (state.started??={})[frame]=true;
    timer=setInterval(()=>{step();draw();},+$('rate').value);draw();
  }
  on('play',()=>{if(timer){pause();draw();}else run();});
  on('step',()=>{pause();step();(state.started??={})[frame]=true;draw();});
  on('reset',()=>{pause();reset();(state.started??={})[frame]=false;draw();});
  if(round)on('round',()=>{pause();round();(state.started??={})[frame]=true;draw();});
  if(allowFinish)on('finish',()=>{pause();while(!done())step();draw();});
  $('rate').onchange=()=>{state.rate=+$('rate').value;if(timer)run();save();};
  draw();
}
function program(){
  const one=frame===10;
  const intro=one?'运行 W03 的简化版。只有质数会打印，其他输入没有输出。':'外层选择 n，内层逐个试 i。先读缩进，再执行。';
  activity(`<div class="sheet">${intro}${one?'':details('为什么不能一找到两个因数就输出？','例如 4，试到 2 时已经有 1、2 两个因数，继续检查还会找到 4 本身。')}</div><div id="lab"></div>`);
  python(one?singleCode:nestedCode,one?String(state.scan||picked()[0]||13):'');
}
function outer(){
  state.outer??=1;
  activity(`<div class="two"><section class="sheet"><small>逻辑动画 · 外层循环</small><pre>${outerCode}</pre><div id="controls"></div>
    <div id="number" class="readout"></div>${details('边界提示','从 2 开始，因为 1 不是质数。range 不取结束值，写 101 才能取到 100。')}</section>
    <section class="sheet"><div class="matrix" id="board"></div></section></div>`);
  const cells=numberMatrix($('board'),100,b=>b.disabled=true);
  controls(()=>state.outer===100,()=>state.outer++,()=>state.outer=1,()=>{
    const n=state.outer;
    cells.forEach((b,v)=>{if(b)b.className=v===1?'one':v===n?'active':v<n?'past':'';});
    $('number').textContent=n===1?'等待第一次取值':'n = '+n+'　打印 '+n;
  },true);
}
function trace(){
  state.trace??=initialTrace();
  activity(`<section class="sheet trace"><div class="row"><strong>参考程序 · 逻辑动画</strong><div id="controls"></div></div>
    <div class="two"><div><pre id="lines">${nestedCode.split('\n').map((line,k)=>`<span><em>${k+1}</em>${line||' '}</span>`).join('')}</pre>
      <div id="event" role="status"></div></div><div>
      <div class="variables">${['n','i','s'].map(x=>'<div>'+x+'<strong id="var'+x+'"></strong></div>').join('')}</div>
      <p>外层 · 选数字 n</p><div id="outside" class="strip"></div>
      <p>内层 · 试除数 i</p><div id="inside" class="strip"></div>
      <p id="modulo"></p><div>本轮因数 <b id="hits"></b></div></div></div>
      <div class="row chips">已输出的质数 <span id="printed"></span></div></section>`);
  function strip(id,first,end,pos){
    const low=Math.max(first,Math.min((pos||first)-4,end-8));
    $(id).innerHTML=end<first?'等待外层取值':sequence(Math.min(9,end-low+1)).map(k=>{
      const v=low+k-1;
      return `<b class="${v===pos?'active':v<pos?'past':''}">${v}</b>`;
    }).join('');
  }
  controls(()=>!state.trace.next,()=>advance(state.trace),()=>state.trace=initialTrace(),()=>{
    const t=state.trace;
    $('lines').querySelectorAll('span').forEach((el,j)=>el.classList.toggle('lit',j+1===t.line));
    for(const v of ['n','i','s'])$('var'+v).textContent=t[v]??'—';
    $('vars').parentNode.classList.toggle('zero',t.line===2);
    if([2,6].includes(t.line)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      $('vars').animate([{transform:'scale(1.24)'},{transform:'none'}],{duration:290});
    strip('outside',2,100,t.n);strip('inside',1,t.n||0,t.cursor||0);
    $('event').textContent=t.message;
    $('hits').textContent=t.hits.join('、')||'—';
    $('printed').textContent=t.out.join('、')||'—';
    $('modulo').textContent=t.r==null?'等待取余':t.n+' % '+t.i+' = '+t.r+'　'+(t.r?'False':'True');
  },true,()=>finishRound(state.trace));
}
function debug(){
  activity(`<div class="sheet"><div class="row">原错误程序 · 逻辑监视器 ${btn('watch','追踪下一轮')+btn('rewind','重置追踪')}</div>
    <div id="log"></div>${details('找错提示','s 在整个程序开始时只清零一次。检查完 2 后它已经是 2，检查 3 时又增加 2。把 s = 0 移进外层循环、放在内层循环之前，再运行。')}
    <small>监视器只追踪原例。编辑器运行的是你修改后的真实 Python 程序。</small></div><div id="lab"></div>`);
  let n=1,s=0;
  on('watch',()=>{
    const before=s;
    n++;
    for(let i=1;i<=n;i++)if(n%i===0)s++;
    $('log').insertAdjacentHTML('afterbegin',`<p>n = ${n}　s 从 ${before} 变为 ${s}　${s===2?'输出 '+n:'不输出'}</p>`);
    $('watch').disabled=n===10;
  });
  on('rewind',()=>{n=1;s=0;$('watch').disabled=false;$('log').replaceChildren();});
  python(bugCode,'');
}
const camp={
  id:'W04',title:'质数猎人',coding:[10,12,14,15,16],pause,
  views:[quiz,quiz,hunt,hunt,scanner,axis,records,records,recap,program,outer,program,trace,debug,project,project],
  tasks:['运行生成器，换一个上限。','从空白开始编写双层循环。','统计质数总数，再想想哪些检查可以省去。'],
  reason:'为什么每次换 n 都要清零 s？为什么要等内层全部结束再判断？',
  input:()=>'30',
  validate:text=>[12,14].includes(frame)||/^0*[1-9]\d*$/.test(text.trim())?'':'请输入一个正整数。',
  reference:([m])=>m+' 以内　'+(primes.filter(p=>p<=m).join('、')||'没有质数，程序不输出')
};
