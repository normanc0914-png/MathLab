'use strict';
function cover(){
  const tiles=sequence(36).map(n=>{
    const x=65+((n-1)%6)*61,y=39+Math.floor((n-1)/6)*61;
    const hidden=[5,8,16,21,27,31].includes(n);
    return `<g transform="translate(${x} ${y})"><rect width="54" height="54" rx="11" fill="${hidden?'#ffbf50':'#f1faff'}"/><text x="27" y="36" font-size="25" fill="#103873">${hidden?'?':n}</text></g>`;
  }).join('');
  return `<div class="copy"><strong class="tag">寒假班　/　CPAP 数学探索课程</strong>
    <p>数字的秘密——Python 数学探索营</p><h1><small>第四课</small>质数猎人</h1>
    <p>百数表寻宝计划</p>寻找 100 以内的全部质数，<br>需要手动运行 100 次程序吗？
    <div class="row"><button class="primary" onclick="go(1)">开始探索　→</button>${resume?'<button onclick="go(resume)">继续上次课堂</button>':''}</div></div>
    <div class="snow"><svg viewBox="0 0 500 450" width="100%" text-anchor="middle" font-weight="bold" aria-label="扫描数字表，寻找隐藏的数字">
    <g transform="rotate(-6 250 220)"><rect x="45" y="27" width="402" height="399" rx="29" fill="#133978"/><rect x="45" y="18" width="402" height="399" rx="29" fill="#1761dc"/>${tiles}
    <g class="beam"><rect x="30" y="152" width="432" height="68" rx="12" fill="#56efda" fill-opacity=".37" stroke="#00af99" stroke-width="4"/><path d="M30 186H462" stroke="#00b8a2" stroke-width="3"/></g></g>
    <g transform="translate(405 348)"><circle r="65" fill="#0e3173" stroke="white" stroke-width="8"/><path d="M0 -51L12 -12L43 0L12 12L0 51L-12 12L-43 0L-12 -12Z" fill="#ffca52" transform="rotate(24)"/><circle r="8" fill="#0e3173"/></g></svg></div>`;
}
const chips=xs=>xs.map(n=>'<b>'+n+'</b>').join('');
const picked=()=>state.marked??=[];
const found=()=>evidence(picked(),state.scan||0);
const details=(title,body)=>`<details><summary>${title}</summary><p>${body}</p></details>`;
function quiz(){
  const start=frame===1?0:3,choices=state.choices??={};
  activity('<div class="quiz">'+quizData.slice(start,start+(start?2:3)).map(([title,options,answer,why,code],k)=>
    `<section class="sheet"><small>W03　/　0${start+k+1}</small><h2>${title}</h2>
    ${code?'<pre>'+code+'</pre>':''}<div class="modes">${options.map((s,j)=>`<button aria-pressed="${choices[start+k]===j}">${'ABCD'[j]}　${s}</button>`).join('')}</div>
    ${details('揭晓与解析','答案 '+ 'ABCD'[answer]+'　'+why)}</section>`).join('')+'</div>'+btn('retry','本页重答'));
  document.querySelectorAll('.quiz section').forEach((el,k)=>{
    const buttons=el.querySelectorAll('button');
    buttons.forEach((b,j)=>b.onclick=()=>{
      choices[start+k]=j;buttons.forEach(x=>x.setAttribute('aria-pressed',x===b));save();
    });
  });
  on('retry',()=>{quizData.slice(start,start+(start?2:3)).forEach((_,k)=>delete choices[start+k]);save();quiz();});
}
function hunt(){
  const cards=frame===3,max=cards?30:100;
  let inspect=false,checked=false,dropped=false;
  activity(`<div class="arena"><section class="sheet"><div id="board" class="matrix ${cards?'cards':'hundred'}"></div></section>
    <section class="sheet"><h2 id="howMany"></h2><div class="stash" id="stash" data-bin="1"></div>
    <p>${cards?'点击或拖入收集区，再点一次可取回。':'✓ 已标记　点击数字可标记或取消。'}</p>
    <div class="row modes">${btn('inspect','查看因数')+btn('check','检查所选')+(!cards?btn('missing','揭示一个遗漏'):'')+btn('clear','重置')}</div>
    <p id="clue" role="status"></p></section></div>`);
  function mark(n,add=false){
    if(inspect&&!add){
      $('clue').textContent=n+' 的正因数有 '+divisors[n].join('、')+'，共 '+divisors[n].length+' 个。';
      inspect=false;$('inspect').setAttribute('aria-pressed','false');return;
    }
    inspect=false;$('inspect').setAttribute('aria-pressed','false');
    state.marked=picked().includes(n)&&!add?picked().filter(x=>x!==n):[...new Set([...picked(),n])].sort((a,b)=>a-b);
    checked=false;draw();
  }
  const cells=numberMatrix($('board'),max,(b,n)=>{
    b.addEventListener('pointerdown',()=>{dropped=false;});
    b.onclick=e=>{if(!dropped||!e.detail)mark(n);};
  });
  // Bind after numberMatrix has attached the buttons.
  if(cards)cells.slice(1).forEach((b,n)=>{
    b.dataset.card=n+1;
    dragTiles('[data-card="'+(n+1)+'"]','#stash',()=>{dropped=true;mark(n+1,true);});
  });
  function draw(message=''){
    const selected=picked().filter(n=>n<=max);
    $('howMany').textContent='我的收集 · '+selected.length+' 个';
    $('stash').innerHTML=selected.length?selected.map(n=>'<button>'+n+'</button>').join(''):'等待你的第一张卡片';
    $('stash').querySelectorAll('button').forEach(b=>b.onclick=()=>mark(+b.textContent));
    cells.forEach((b,n)=>{
      if(!b)return;
      const yes=selected.includes(n),result=yes&&checked;
      b.className=result?isPrime(n)?'prime':'wrong':yes?'active':'';
      b.setAttribute('aria-pressed',yes);
      b.textContent=n+(yes?(result&&!isPrime(n)?' ×':' ✓'):'');
    });
    $('clue').textContent=message;save();
  }
  on('inspect',()=>{
    inspect=!inspect;$('inspect').setAttribute('aria-pressed',inspect);
    $('clue').textContent=inspect?'点一个数字，只查看它的正因数。':'';
  });
  on('check',()=>{
    inspect=false;$('inspect').setAttribute('aria-pressed','false');checked=true;
    const wrong=picked().filter(n=>n<=max&&!isPrime(n));
    draw(wrong.length?'再检查 '+wrong.join('、')+' 的因数。':'已选数字中有 '+picked().filter(n=>n<=max).length+' 个质数。');
  });
  if(!cards)on('missing',()=>{
    const n=primes.find(x=>!picked().includes(x));
    if(n)mark(n,true);
    $('clue').textContent=n?'补入 '+n+'，它的因数是 1 和 '+n+'。':'没有遗漏了。再检查是否多选。';
  });
  on('clear',()=>{
    state.marked=picked().filter(n=>n>max);checked=inspect=false;
    $('inspect').setAttribute('aria-pressed','false');draw();
  });
  draw();
}
function scanner(){
  state.scan??=0;
  activity(`<div class="arena"><section class="sheet"><div id="board" class="matrix"></div></section>
    <section class="sheet"><h2>逐个检查</h2><div id="controls"></div><div id="reading"></div>
    <div class="row chips" id="detected"></div><p class="legend">蓝色 当前　灰色 待查　✓ 质数　× 合数　★ 数字 1</p></section></div>`);
  const cells=numberMatrix($('board'),100,b=>b.disabled=true);
  controls(()=>state.scan===100,()=>state.scan++,()=>state.scan=0,()=>{
    const n=state.scan,list=primes.filter(x=>x<=n);
    cells.forEach((b,x)=>{
      if(!b)return;
      b.className=x>n?'':(x===1?'one':isPrime(x)?'prime':'wrong')+(x===n&&n<100?' now':'');
      b.textContent=x+(x>n?'':x===1?' ★':isPrime(x)?' ✓':' ×');
    });
    $('reading').innerHTML=n?`<div class="readout"><strong>${n}</strong> ${identity(n)}</div><p>正因数（${divisors[n].length} 个）　${divisors[n].join('、')}</p>
      <p>${picked().includes(n)?'手动已选':'手动未选'} · 扫描找到 ${list.length} 个质数</p>`:'<p>从 1 开始。先预测，再扫描。</p>';
    $('detected').innerHTML=chips(list);
  },true);
}
function axis(){
  let full=false;
  activity(`<div class="sheet"><div class="row"><span id="scope"></span>${btn('rangeView','展示完整数轴')}</div>
    <div id="ruler"></div><div class="row"><label>选择相邻质数 <select id="gap"></select></label><b id="distance"></b></div></div>
    <div class="sheet">${details('为什么 2 以外的质数都是奇数？','大于 2 的偶数至少有 1、2 和自身三个正因数。反过来，9 是奇数，却不是质数。')}
    ${details('哪些相邻质数相差 2？','100 以内有 '+adjacent(primes).filter(([a,b])=>b-a===2).map(p=>p.join(' 和 ')).join('、')+'。')}</div>`);
  function draw(){
    const list=full?primes:found(),pairs=adjacent(list);
    $('scope').textContent=(full?'完整清单':'手选正确或已扫描')+' · '+list.length+' 个质数';
    $('rangeView').textContent=full?'回到我的发现':'展示完整数轴';
    $('gap').innerHTML=pairs.map(([a,b])=>'<option>'+a+' → '+b+'</option>').join('');
    $('gap').disabled=!pairs.length;
    function focus(){
      const [a,b]=pairs[$('gap').selectedIndex]||[];
      $('distance').textContent=a?b+' − '+a+' = '+(b-a):'还没找到相邻的一对。可以继续扫描或展示完整数轴。';
      const x=n=>24+n*11;
      $('ruler').innerHTML=`<svg viewBox="0 0 1150 188" role="img" aria-label="质数位置 ${list.join('、')}" text-anchor="middle">
        <path d="M24 104H1124" stroke="#537198" stroke-width="2"/>
        ${[0,...sequence(100)].map(i=>`<path d="M${x(i)} 104v${i%10?7:17}" stroke="#537198"/>${i%10?'':'<text x="'+x(i)+'" y="149">'+i+'</text>'}`).join('')}
        ${a?`<path d="M${x(a)} 95V23H${x(b)}V95" fill="none" stroke="#ee8025" stroke-width="3"/>`:''}
        ${list.map((n,k)=>`<g fill="${n===a||n===b?'#b84d00':'#1261bd'}"><circle cx="${x(n)}" cy="104" r="5"/><text x="${x(n)}" y="${k%2?88:61}">${n}</text></g>`).join('')}</svg>`;
      if(a)$('ruler').scrollLeft=(x(a)+x(b))/2*$('ruler').scrollWidth/1150-$('ruler').clientWidth/2;
    }
    $('gap').onchange=focus;focus();
  }
  on('rangeView',()=>{full=!full;draw();});draw();
}
function records(){
  const graph=frame===8;
  let full=false;
  activity(`<div class="sheet"><div class="row"><h2 id="scope"></h2>${btn('all','核对完整清单')}</div>
    <div id="data"></div><p id="info" role="status"></p></div>`);
  function draw(){
    const list=full?primes:found(),bins=distribution(list);
    $('scope').textContent=(full?'100 以内全部质数':'已找到的质数')+' · '+list.length+' 个';
    $('all').textContent=full?'回到实验记录':'核对完整清单';
    $('info').textContent=graph?'点击任一区间查看其中的质数。':'逐段展开，对照手动标记和扫描记录。';
    if(graph){
      const scale=Math.max(1,...bins.map(b=>b.length));
      $('data').innerHTML='<div class="chart">'+bins.map((xs,k)=>`<button><b>${xs.length}</b><i style="height:${xs.length/scale*75}%"></i><span>${k*10+1}–${k*10+10}</span></button>`).join('')+'</div>';
      $('data').querySelectorAll('button').forEach((b,k)=>b.onclick=()=>{
        $('info').textContent=b.querySelector('span').textContent+'　'+(bins[k].join('、')||(full?'没有质数':'暂未找到'));
      });
    }else{
      $('data').innerHTML='<div class="bins">'+bins.map((xs,k)=>details((k*10+1)+'～'+(k*10+10)+'　·　'+xs.length+' 个',xs.join('、')||'暂未找到')).join('')+'</div>';
    }
  }
  on('all',()=>{full=!full;draw();});draw();
}
function recap(){
  activity('<div class="sheet">'+[
    ['定义 · 什么是质数？','恰好有两个不同正因数的正整数。1 只有一个正因数。'],
    ['说明 · 为什么偶质数只有 2？','2 的正因数是 1 和 2。其余正偶数还多一个不同于 1 和自身的因数 2。'],
    ['反例 · 相邻质数的间隔都相同吗？','3 − 2 = 1，5 − 3 = 2。两组反例就能否定间隔固定的猜想。'],
    ['观察 · 每十个数里都有四个质数吗？','1～10 有 4 个，21～30 只有 2 个。百数表能说明这些区间的情况，不能据此断言以后会怎样。'],
    ['方法 · 如何确保一个都不漏？','从 2 到上限逐个检查，每个数都数完正因数，只留下正因数恰好有两个的数。']
  ].map(x=>details(...x)).join('')+'</div>');
}
