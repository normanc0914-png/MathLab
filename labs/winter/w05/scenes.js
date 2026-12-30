'use strict';
const hint=(q,a)=>`<details><summary>${q}</summary><p>${a}</p></details>`;
const badges=xs=>xs.map(x=>'<b>'+x+'</b>').join('');
const times=xs=>xs.join(' × ');
function cover(){
  return `<div class="copy"><strong class="tag">寒假班　/　CPAP 数学探索课程</strong>
    <p>数字的秘密——Python 数学探索营</p><h1><small>第五课</small>数字的基因</h1>
    <p>数字拆解实验室</p>每一个数字的内部，是否都藏着属于自己的秘密？
    <div class="row"><button class="primary" onclick="go(1)">开始探索　→</button>${resume?'<button onclick="go(resume)">继续上次课堂</button>':''}</div></div>
    <div class="snow"><svg viewBox="0 0 520 430" width="100%" role="img" aria-label="36 拆开成 4 和 9，它们还能怎样拆？">
    <g fill="none" stroke="#174f9b" stroke-width="8" stroke-linejoin="round">
    <path d="M260 88V130H143V188M260 130H377V188"/><path stroke-dasharray="9 7" d="M143 223V269H85V333M143 269H201V333M377 223V269H319V333M377 269H435V333"/></g>
    ${[[260,68,'36'],[143,198,'4'],[377,198,'9'],...[85,201,319,435].map(x=>[x,341,'?'])].map(([x,y,t],k)=>`<g transform="translate(${x} ${y})"><g class="pod" style="--k:${k}"><rect x="-47" y="-39" width="94" height="94" fill="#103e84" rx="26"/><rect x="-47" y="-47" width="94" height="94" rx="26" stroke="white" stroke-width="5" fill="${k>2?'#ffbb4b':k?'#0a938f':'#1358dc'}"/><text fill="${k>2?'#673500':'white'}" text-anchor="middle" font-weight="bold" font-size="48" y="17">${t}</text></g></g>`).join('')}
    <text x="260" y="215" text-anchor="middle" font-size="45" font-weight="bold" fill="#14458a">×</text></svg></div>`;
}
function chooseParts(){
  const cards=[1,2,3,4,5,6,7,8,9,11,13,15],chosen=state.pick??=[];
  activity(`<div class="sheet"><div id="parts" class="modes">${cards.map(n=>`<button aria-pressed="${chosen.includes(n)}">${n}</button>`).join('')}</div>
    <div class="row">我的选择 <b id="selection"></b>${btn('clear','重选')}</div>
    ${hint('揭示质数零件',cards.filter(prime).join('、')+'。别忘了 1 只有一个正因数，9 有三个。')}</div>`);
  function update(){$('selection').textContent=sorted(chosen).join('、')||'还没选';save();}
  $('parts').querySelectorAll('button').forEach((b,k)=>b.onclick=()=>{
    const x=cards[k];
    if(chosen.includes(x))chosen.splice(chosen.indexOf(x),1);else chosen.push(x);
    b.setAttribute('aria-pressed',chosen.includes(x));update();
  });
  on('clear',()=>{state.pick=[];chooseParts();});update();
}
function assemble(){
  const goals=[6,10,12,18,30],target=state.goal||6;
  const stack=(state.assemblies??={})[target]??=[[]];
  const xs=stack.at(-1);
  activity(`<div class="row modes">目标数 ${goals.map(n=>`<button data-goal="${n}" aria-pressed="${n===target}">${n}</button>`).join('')}</div>
    <div class="sheet center"><h2>用质数拼成 ${target}</h2>
    <div class="row big">${[2,3,5,7].map(x=>`<button data-piece="${x}">${x}</button>`).join('')}</div>
    <div class="tray row" id="tray" data-bin="1">${xs.map((x,i)=>`<button title="删除第 ${i+1} 个零件">${x}</button>`).join(' × ')||'点击或拖入质数零件'}</div>
    <div class="readout">${xs.length?'积 = '+product(xs):'等待拼装'}　${product(xs)===target?'正好拼成！':target%product(xs)?'再乘也不能得到目标，试试拿掉一块。':''}</div>
    <div class="row">点已放入的零件可删除 ${btn('undo','撤销')+btn('clear','重新开始')}</div>
    ${hint('反过来想一想','只给你 '+target+'，能把刚才用过的质数零件都找回来吗？')}</div>`);
  function edit(next){stack.push(next);save();assemble();}
  document.querySelectorAll('[data-goal]').forEach(b=>b.onclick=()=>{state.goal=+b.dataset.goal;save();assemble();});
  document.querySelectorAll('[data-piece]').forEach(b=>{
    const x=+b.dataset.piece;
    const add=()=>{if(xs.length<10)edit([...xs,x]);};
    b.disabled=xs.length>=10;b.onclick=add;
    dragTiles('[data-piece="'+x+'"]','#tray',add);
  });
  $('tray').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>edit(xs.filter((_,k)=>i!==k)));
  $('undo').disabled=stack.length===1;
  on('undo',()=>{stack.pop();save();assemble();});
  on('clear',()=>edit([]));
}
function breakdown(){
  const assembled=state.assemblies?.[12]?.at(-1)||[];
  const history=state.splits??=[{value:12}],root=history.at(-1);
  const ends=leaves(root),pending=ends.filter(x=>!prime(x.value));
  const selected=pending.includes(ends[state.leaf])?ends[state.leaf]:pending[0];
  const values=rowOf(root),primes=sorted(values.filter(prime)),tree=frame===4;
  activity(`<div class="two"><section class="sheet center">
    <h2>12${values.length>1?' = '+times(values):''}</h2>
    <div id="tree" class="${tree?'canvas':'row big tray'}"></div>
    <div class="row">${btn('undo','撤销上一步')+btn('clear','重新拆解')}</div>
    ${tree?'<small>灰色已拆 · 蓝色待拆 · 橙色当前 · 绿色质数</small>':''}</section>
    <section class="sheet"><h2>${selected?'拆开 '+selected.value:'所有零件都是质数'}</h2>
    ${selected?`<form class="row"><input id="a" inputmode="numeric" aria-label="第一个因数"> × <input id="b" inputmode="numeric" aria-label="第二个因数"><button class="primary">确认拆解</button></form>`:''}
    <p role="status" id="tip">${selected?'点选待拆的数，再输入两个大于 1 的整数。':'12 = '+times(primes)}</p>
    <p>待拆解　${pending.map(x=>x.value).join('、')||'无'}</p>质因数收集区<div class="row chips">${badges(primes)}</div>
    ${!tree&&product(assembled)===12?hint('回看我拼出的 12','12 = '+times(assembled)+'。和你拆出的结果对照一下。'):''}
    ${tree?hint('这棵树和第三课有什么不同？','第三课把所有正因数直接连到中心。这里每个父节点都等于两个子节点的乘积。'):''}</section></div>`);
  function select(x){state.leaf=ends.indexOf(x);save();breakdown();}
  if(tree)paint($('tree'),root,selected,select);
  else ends.forEach(x=>{
    const b=document.createElement('button');b.textContent=x.value;
    b.className=x===selected?'checking':prime(x.value)?'hit':'tested';
    b.disabled=prime(x.value);b.onclick=()=>select(x);$('tree').append(b);
  });
  if(selected)$('a').form.onsubmit=e=>{
    e.preventDefault();
    const next=JSON.parse(JSON.stringify(root));
    const error=splitPair(leaves(next)[ends.indexOf(selected)],$('a').value,$('b').value);
    if(error){$('tip').textContent=error;return;}
    history.push(next);state.leaf=null;save();breakdown();
  };
  $('undo').disabled=history.length===1;
  on('undo',()=>{history.pop();state.leaf=null;save();breakdown();});
  on('clear',()=>{state.splits=[{value:12}];state.leaf=null;save();breakdown();});
}
function routes(){
  const depths=state.depths??=[0,0,0];
  activity(`<div class="routes">${paths.map(([first],k)=>`<section class="sheet center">
    <h2>路线 ${'ABC'[k]} · ${first} × ${36/first}</h2><div class="canvas"></div>
    <button data-step="${k}">${depths[k]?'继续拆':'选这条路'}</button><div class="row chips"></div></section>`).join('')}</div>
    <div class="row">${btn('together','三条路各走一步')+btn('clear','重置路线')}</div>
    <div id="conclusion"></div>`);
  function draw(){
    document.querySelectorAll('.routes section').forEach((card,k)=>{
      const root=pathTree(k,depths[k]),complete=depths[k]===3;
      const box=card.querySelector('.canvas');
      paint(box,root);
      const b=card.querySelector('button');
      b.textContent=complete?'已收集':depths[k]?'继续拆':'选这条路';
      b.disabled=complete;b.onclick=()=>{depths[k]++;draw();};
      const collected=card.querySelector('.chips');
      collected.innerHTML=complete?badges(sorted(rowOf(root))):'';
      if(complete&&!card.dataset.done&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        card.dataset.done='1';
        const leaves=[...box.querySelectorAll('.hit')].sort((a,b)=>+a.textContent- +b.textContent);
        [...collected.children].forEach((el,j)=>{
          const from=leaves[j].getBoundingClientRect(),to=el.getBoundingClientRect();
          el.animate([{transform:'translate('+(from.x-to.x)+'px,'+(from.y-to.y)+'px)'},{transform:'none'}],{duration:580});
        });
      }
    });
    $('together').disabled=depths.every(d=>d===3);
    if($('together').disabled)$('conclusion').innerHTML=hint('比较三组结果','36 = 2 × 2 × 3 × 3。顺序可以不同，质因数和每种出现的次数都相同。这个实验帮助我们理解唯一性，完整证明留到以后。');
    save();
  }
  on('together',()=>{depths.forEach((d,k)=>depths[k]=Math.min(d+1,3));draw();});
  on('clear',()=>{state.depths=null;routes();});draw();
}
function concepts(){
  const xs=pieces(12);
  activity(`<div class="row">我的拆解　12${state.splits?.length>1?' = '+times(rowOf(state.splits.at(-1))):'（还没拆）'}</div>
    <div class="routes">${[
    ['全部正因数',factors(12),'能整除 12 的正整数，每个只列一次。'],
    ['不同的质因数',[...new Set(xs)],'一个数的因数中，属于质数的因数叫做它的质因数。'],
    ['分解质因数',xs,'把合数写成几个质数相乘的形式。']
  ].map(([label,list,why],k)=>`<section class="sheet"><h2>${label}</h2><p>${why}</p><details><summary>用 12 验证</summary><div class="row chips">${badges(list)}</div>${k===2?'12 = '+times(list):list.join('、')}</details></section>`).join('')}</div>
  <section class="sheet">${hint('为什么不能加入 1？','1 不是质数，乘上它也不会改变原数。')+hint('为什么两个 2 都要留下？','少一个 2 就变成 2 × 3 = 6，不能组成 12。')}</section>`);
}
function quiz(){
  const answers=state.answers??={};
  activity('<div class="two">'+reports.map(([q,yes,reason],k)=>`<section class="sheet"><strong>${k+1}　${q}</strong>
    <div class="row modes">${['对','错'].map((x,i)=>`<button aria-pressed="${answers[k]===i}">${x}</button>`).join('')}</div>
    ${hint('核对理由',(yes?'正确。':'错误。')+reason)}</section>`).join('')+'</div>'+btn('retry','重新作答'));
  document.querySelectorAll('#activity section').forEach((card,k)=>{
    const buttons=card.querySelectorAll('button');
    buttons.forEach((b,i)=>b.onclick=()=>{answers[k]=i;buttons.forEach(el=>el.setAttribute('aria-pressed',el===b));save();});
  });
  on('retry',()=>{state.answers={};save();quiz();});
}
function shortDivision(){
  const rows=ladder(36);
  state.depth??=0;
  activity('<div class="two"><section class="sheet center"><h2>路线 A</h2><div id="tree" class="canvas"></div></section><section class="sheet center"><h2>短除法</h2><div id="ladder"></div><p id="equation"></p><div id="controls"></div></section></div>');
  controls(()=>state.depth===rows.length,()=>state.depth++,()=>state.depth=0,()=>{
    const d=state.depth;
    paint($('tree'),pathTree(0,Math.min(d,3)));
    $('ladder').innerHTML=rows.slice(0,d).map(r=>'<div><b>'+r.i+'</b><span>'+r.before+'</span></div>').join('')+'<strong>'+(d?rows[d-1].n:36)+'</strong>';
    $('equation').textContent=d?rows[d-1].before+' ÷ '+rows[d-1].i+' = '+rows[d-1].n:'从能整除 36 的最小质数开始。';
    if(d===4)$('equation').textContent+='　36 = '+times(pieces(36));
  },true);
}
