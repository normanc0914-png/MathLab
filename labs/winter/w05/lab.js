'use strict';
function why(){
  activity(`<div class="two"><section class="sheet"><small>W04　已知检查范围</small><h2>从 2 一直试到 100</h2><pre>for n in range(2, 101):</pre>先确定要检查哪些数。</section>
    <section class="sheet"><small>W05　看剩余数字</small><h2>16 和 17 要除同样多次吗？</h2><pre>while n &gt; 1:</pre>每次除完再看，条件成立就继续。</section></div>
    <section class="sheet">${hint('揭示两条拆解记录','16 → 8 → 4 → 2 → 1，要除 4 次。17 是质数，一次除以 17 就到 1。这里数的是成功的除法次数。')+hint('怎么保证循环结束？','要让状态不断接近停止条件。例如倒计时每次减 1，直到不再大于 0。')}</section>`);
}
function operations(){
  const rows=[{before:12,i:5,n:2},...ladder(36)];
  state.op??=0;
  activity('<section class="sheet center"><div id="op"></div><div id="controls"></div></section>');
  controls(()=>state.op===rows.length*3-1,()=>state.op++,()=>state.op=0,()=>{
    const k=Math.floor(state.op/3),{before:a,i:b,n:q}=rows[k];
    const r=a%b;
    $('op').innerHTML=`<h2>把 ${a} 按每组 ${b} 个来分</h2>
      <div class="bundles">${('<span>'+'<i></i>'.repeat(b)+'</span>').repeat(q)}${r?'<span class="extra">'+'<i></i>'.repeat(r)+'</span>':''}</div>
      <div class="routes">${[['/',a/b,'普通除法'],['//',q,'整数商'],['%',r,'余数']].map(([sign,value,name],j)=>`<div class="operator ${j===state.op%3?'lit':''}">${name}<br>${a} ${sign} ${b} = ${j<=state.op%3?value:'?'}</div>`).join('')}</div>
      <p>${state.op%3===2?(r?'还有剩余，不能取出 5。':'余数是 0，可以取出 '+b+'，剩下 '+q+'。'):'观察商与余数分别表示什么。'}</p>`;
  },true);
}
function animate(){
  pause();
  const [kind,code,value]={
    10:['count',countdown,5],12:['two',twos,24],14:['main',solver,state.original||36],15:['bug',faulty,12]
  }[frame];
  const rows=simulate(kind,value);
  const cursors=state.positions??={};
  let idx=cursors[kind]||0;
  const main=kind==='main';
  activity(`<section class="sheet">
    <div class="row"><b>教学动画 · 固定参考程序</b>
      ${main?`<form class="row"><label>输入 1～1000 <input id="original" inputmode="numeric" value="${value}"></label><button>应用</button></form>
      ${[1,12,16,17,36].map(x=>'<button data-n="'+x+'">'+x+'</button>').join('')}<span role="alert" id="warning"></span>`:''}
      <div id="controls"></div></div>
    <div class="two"><pre id="lines">${code.split('\n').map((s,j)=>`<span><em>${j+1}</em>${s||' '}</span>`).join('')}</pre>
      <div><div class="variables"><div>原始数字<b>${value}</b></div><div>当前 n<b id="remaining"></b></div>
      ${kind==='count'?'':'<div>候选 i<b id="candidate"></b></div>'}</div>
      <div id="message" role="status"></div><p id="modulo"></p><p id="division"></p>
      ${kind==='count'?'倒计时输出':'已输出的零件'}<div class="row chips" id="output"></div><div id="endResult"></div></div></div>
    ${kind==='count'?hint('如果删掉最后一行呢？','n 一直是 5，条件总成立，循环会一直打印。变量更新要能让条件最终变成假。'):''}
    ${kind==='two'?hint('最后的 3 去哪里了？','3 % 2 = 1，不能再除以 2。只提取 2 的程序还没有处理 3。'):''}
    ${main?hint('为什么试到合数也不会把它打印出来？','例如 36 除尽 2 后只剩 9，已经不可能再被 4 整除。每个合数都有更小的质因数，而这些更小的因数都已除尽。'):''}
    ${kind==='bug'?hint('看第 8 行的位置','输入 12，先取出 2，剩 6。接着取出 3，剩 2，候选却到了 4。更大的候选都不能整除 2。把增加 i 的语句放进 else 中再试。'):''}
    </section>${kind==='bug'?'<p>上面的错误演示最多 8 轮。下面实跑你编辑的程序，原例输入 12 会超时，也可以主动停止。</p><div id="lab"></div>':''}`);
  function change(x){
    pause();
    if(!legal(x,1000)){$('warning').textContent='请输入 1～1000 的正整数。';return;}
    state.original=+x;cursors.main=0;(state.started??={})[frame]=false;save();animate();
  }
  if(main){
    $('original').form.onsubmit=e=>{e.preventDefault();change($('original').value);};
    $('original').oninput=()=>{
      pause();$('warning').textContent='点击应用后使用新数字。';
      $('controls').querySelectorAll('button,select').forEach(el=>el.disabled=true);
    };
    document.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>change(b.dataset.n));
  }
  let previous=-1;
  controls(()=>idx===rows.length,()=>idx++,()=>idx=0,()=>{
    cursors[kind]=idx;
    const r=rows[idx-1];
    $('lines').querySelectorAll('span').forEach((el,k)=>el.classList.toggle('lit',r?.line===k+1));
    $('remaining').textContent=r?.n??'—';
    if($('candidate'))$('candidate').textContent=r?.i??'—';
    $('message').textContent=r?.message||'先预测，再单步执行。';
    $('modulo').textContent=kind==='count'?'':'最近取余　'+(r?.mod??'—');
    $('division').textContent=(kind==='count'?'最近更新　':'最近整除　')+(r?.division??'—');
    $('output').innerHTML=badges(r?.out||[]);
    const last=$('output').lastElementChild;
    if(last&&previous===idx-1&&r.out.length>(rows[idx-2]?.out.length||0)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const a=$('remaining').getBoundingClientRect(),b=last.getBoundingClientRect();
      last.animate([{transform:'translate('+(a.x-b.x)+'px,'+(a.y-b.y)+'px)'},{transform:'none'}],{duration:420});
    }
    previous=idx;
    $('endResult').textContent=main&&idx===rows.length?(value===1?'1没有质因数':value+' = '+times(r.out)):'';
  },true);
  if(kind==='bug')python(faulty,'12');
}
function editor(){
  activity(`<section class="sheet">输入一个正整数。先试 12，看看输出里有没有两个 2。
  ${hint('为什么成功后还要试原来的 i？','12 除以 2 后得到 6，6 仍能除以 2。只有试不动了才换下一个候选。')}</section><div id="lab"></div>`);
  python(solver,'12');
}
const camp={
  id:'W05',title:'数字的基因',coding:[13,15,16,17],pause,
  views:[chooseParts,assemble,breakdown,breakdown,routes,concepts,quiz,shortDivision,why,animate,operations,animate,editor,animate,animate,project,project],
  tasks:['修改正整数输入，解释输出。','独立实现 while 分解器。','选做：统计次数，写成幂，思考怎样减少检查。'],
  reason:'为什么要试到不能整除时才增加 i？怎样核对所有质因数？',
  input:()=>String(state.original||36),
  validate:text=>/^0*[1-9]\d*$/.test(text.trim())?'':'本课只接受一个正整数，请检查输入。',
  reference:([n])=>n===1?'1没有质因数':n+' = '+times(pieces(n))
};
