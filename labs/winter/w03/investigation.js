'use strict';
function cover(){
  const cards=[[95,111,-14,12],[248,78,6,1],[415,124,12,9],[126,286,8,17],[422,265,-8,24]];
  return `<div class="copy"><strong class="tag">寒假班　/　CPAP 数学探索课程</strong>
    <p>数字的秘密——Python 数学探索营</p><h1><small>第三课</small>数字中的独行侠</h1>
    <p>数字身份研究所</p>每个数字都有自己的线索。你会怎样给它们分类？
    <div class="row"><button class="primary" onclick="go(1)">开始探索　→</button>${resume?'<button onclick="go(resume)">继续上次课堂</button>':''}</div></div>
    <div class="snow"><svg width="100%" viewBox="0 0 520 428" role="img" aria-label="用放大镜研究数字档案之间的联系">
    <path d="M95 111L248 78L415 124L422 265L126 286Z M95 111L422 265M415 124L126 286" stroke="#2861ac" stroke-width="4" stroke-dasharray="7 7" fill="none"/>
    ${cards.map(([x,y,a,n],i)=>`<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-53" y="-51" width="106" height="116" rx="15" fill="#245598" opacity=".18"/><rect x="-53" y="-58" width="106" height="116" rx="15" fill="white"/><rect x="-38" y="-38" width="50" height="8" rx="4" fill="${['#ea8830','#00a890','#337aff'][i%3]}"/><text y="29" text-anchor="middle" fill="#133975" font-size="53" font-weight="bold">${n}</text></g>`).join('')}
    <g stroke-linecap="round"><path d="M299 263L399 373" stroke="#183e7a" stroke-width="42"/><path d="M338 306L395 368" stroke="#ffb132" stroke-width="43"/>
    <circle cx="246" cy="209" r="85" fill="#e0f5ff" stroke="white" stroke-width="27"/><circle cx="246" cy="209" r="85" fill="none" stroke="#10479e" stroke-width="14"/>
    <path d="M186 188Q197 154 233 149" stroke="white" stroke-width="10" fill="none"/></g>
    <text x="246" y="248" font-size="107" font-weight="900" text-anchor="middle" fill="#155be9">?</text></svg></div>`;
}
function warmup(){
  const answers=state.answers??={},start=(frame-1)*2;
  activity('<div class="two">'+warmups.slice(start,start+2).map(([label,q,choices,key,why,code],k)=>{
    const i=start+k;
    return `<section class="sheet review"><small>0${i+1}　/　${label}</small><h2>${q}</h2>
      ${code?'<pre>'+code+'</pre>':''}
      <div class="modes">${choices.map((x,j)=>`<button aria-pressed="${answers[i]===j}">${'ABC'[j]}　${x}</button>`).join('')}</div>
      <details><summary>揭示答案与解析</summary><p>${'ABC'[key]}　${why}</p></details></section>`;
  }).join('')+'</div>'+btn('clearReview','本页重答'));
  document.querySelectorAll('.review').forEach((card,k)=>{
    const buttons=card.querySelectorAll('button');
    buttons.forEach((b,j)=>b.onclick=()=>{
      answers[start+k]=j;buttons.forEach(el=>el.setAttribute('aria-pressed',el===b));save();
    });
  });
  on('clearReview',()=>{delete answers[start];delete answers[start+1];save();warmup();});
}
const recorded=n=>knownFactors(notebook(),state.tests||{},n);
function blocks(){
  const n=current(),a=state.shortRows?.[n],d=a&&divide(n,a);
  activity(`<div class="row modes">选一组积木 <span class="row" id="numbers"></span></div>
    <div class="two"><div class="sheet build">${d?arrayPicture(d):'<div class="pile">'+'<i></i>'.repeat(n)+'</div>'}</div>
    <div class="sheet"><h2>一对边长，两条线索？</h2><form class="row"><label>每行放 <input id="width" inputmode="numeric" value="${a||2}"> 块</label><button class="primary">试排</button></form>
    <p id="tip" role="status">${!d?'先预测有没有剩余。':d.r?'剩下 '+d.r+' 块，换个宽度试试。':d.q+' × '+a+' = '+n+'，可以记录。'}</p>
    <div class="row">${btn('rotate','转 90°')+btn('record','记录边长')}</div><p>已记录的因数</p><div class="row hits">${badges(recorded(n))}</div></div></div>`);
  numberRow([...new Set([7,12,9,1,n])],x=>{choose(x);blocks();});
  function set(x){(state.shortRows??={})[n]=x;save();blocks();}
  $('width').form.onsubmit=e=>{
    e.preventDefault();
    try{set(divide(n,$('width').value.trim()).a);}catch(err){$('tip').textContent=err.message;}
  };
  $('width').oninput=()=>{$('rotate').disabled=$('record').disabled=true;};
  $('rotate').disabled=$('record').disabled=!d||!!d.r;
  on('rotate',()=>set(d.q));
  on('record',()=>{
    const fresh=collectPair(notebook(),n,a);save();blocks();
    $('tip').textContent=!fresh?'转过来还是同一对。':a===d.q?'两条边相等，只记一次。':'已存入关系树。';
  });
}
// Every child is a distinct positive divisor of the single root.
function tree(n,list){
  const width=Math.max(320,list.length*60);
  const nodes=list.map((x,i)=>{
    const cx=width/2+(i-(list.length-1)/2)*60;
    return `<path d="M${width/2} 63 C${width/2} 112 ${cx} 87 ${cx} 146" fill="none" stroke="#70a6e4" stroke-width="3"/>
      <g class="leaf"><circle cx="${cx}" cy="158" r="25" fill="#d3f7eb" stroke="#60c4a9"/><text x="${cx}" y="166" fill="#075849">${x}</text></g>`;
  }).join('');
  return `<div class="tree"><svg viewBox="0 0 ${width} 200" style="min-width:${list.length*42}px" role="img" aria-label="${n} 已发现的因数 ${list.join('、')||'暂无'}" text-anchor="middle" font-weight="bold" font-size="21">
    ${nodes||`<text x="${width/2}" y="148" font-size="16" fill="#4e6692">等待第一条线索</text>`}
    <circle cx="${width/2}" cy="42" r="36" fill="#155ceb"/><text x="${width/2}" y="51" fill="white" font-size="27">${n}</text></svg></div>`;
}
function investigate(){
  const n=current(),tested=(state.tests??={})[n]??=[],hits=recorded(n);
  const candidates=Array.from({length:n},(_,i)=>i+1);
  const next=candidates.find(i=>!tested.includes(i)&&!hits.includes(i));
  const last=tested.at(-1);
  activity(`<div class="row modes"><span class="row" id="numbers"></span><form><input id="custom" aria-label="研究数字 1 到 120" value="${n}" inputmode="numeric"><button>研究</button></form><span id="warn"></span></div>
    <div class="two"><section class="sheet"><h2>${n} 的因数 · 已发现 ${hits.length} 个</h2>${tree(n,hits)}
    <p role="status">${last?n+' ÷ '+last+'，余数 '+n%last+(n%last?'，不能连线。':'，增加一条分支。'):'每发现一个不同的正因数，就从中心连一条线。'}</p></section>
    <section class="sheet"><h2>哪一个能整除 ${n}？</h2><div id="candidates" class="candidates"></div>
    <div class="row"><button class="primary" id="tryNext">${next?'试下一个 · '+next:'已全部检查'}</button>${btn('resetTree','重查这个数')}</div>
    <small>✓ 能整除　× 有余数　每个分支只记一个因数</small></section></div>`);
  function change(x){choose(x);investigate();}
  numberRow(subjects,change);
  $('custom').form.onsubmit=e=>{
    e.preventDefault();
    try{change(divide($('custom').value.trim(),1).n);}catch(err){$('warn').textContent=err.message;}
  };
  function test(i){tested.push(i);save();investigate();}
  numberMatrix($('candidates'),n,(b,i)=>{
    const hit=hits.includes(i);
    if(hit||tested.includes(i)){b.disabled=true;b.className=hit?'hit':'miss';b.textContent+=hit?' ✓':' ×';}
    b.onclick=()=>test(i);
  });
  $('tryNext').disabled=!next;
  on('tryNext',()=>test(next));
  on('resetTree',()=>{delete notebook()[n];delete state.tests[n];save();investigate();});
}
function compareTrees(){
  const n=current(),m=state.peer&&state.peer!==n?state.peer:n===7?12:7;
  activity(`<div class="two">${[n,m].map((x,k)=>`<section class="sheet">
    <div class="row"><label>数字 <select aria-label="${k?'右':'左'}侧数字">${[...new Set([...subjects,n,m])].map(v=>`<option ${x===v?'selected':''}>${v}</option>`).join('')}</select></label>
    <button data-study>继续找</button><button data-show>核对全树</button></div><div data-tree></div></section>`).join('')}</div>
    <details class="sheet"><summary>观察提示</summary>先确认两棵树都找全了，再看除了 1 和它本身，还有没有别的分支。把 1 也放进来试试。</details>`);
  document.querySelectorAll('[data-tree]').forEach((host,k)=>{
    const x=k?m:n,panel=host.parentNode;
    function draw(all){
      const list=all?factors(x):recorded(x);
      host.innerHTML=tree(x,list)+'<h2>'+x+' · '+(all?'全部':'已发现')+' '+list.length+' 个因数</h2>';
    }
    draw(false);
    panel.querySelector('select').onchange=e=>{
      const v=+e.target.value;
      if(k){state.peer=v;if(n===v)choose(m);}
      else{state.peer=m===v?n:m;choose(v);}
      save();compareTrees();
    };
    panel.querySelector('[data-show]').onclick=e=>{const show=e.target.textContent==='核对全树';draw(show);e.target.textContent=show?'看我的记录':'核对全树';};
    panel.querySelector('[data-study]').onclick=()=>{state.peer=k?n:m;choose(x);go(4);};
  });
}
function archive(){
  const filed=state.filed??={};
  let selected=subjects.includes(current())?current():null;
  function draw(){
    const cards=slot=>subjects.filter(n=>(filed[n]??-1)===slot).map(n=>
      `<button class="caseCard" data-number="${n}" aria-pressed="${n===selected}">${n}</button>`).join('');
    activity(`<section class="sheet filing"><div class="row"><b>待归档</b>${cards(-1)||'已全部放入档案盒'}
      ${btn('undoCard','取回选中卡')+btn('clearCards','重新分类')}</div>
      <div class="identities">${groups.map((label,i)=>`<div class="folder" data-bin="${i}">
      <button class="slot">${label}</button><div class="row">${cards(i)}</div></div>`).join('')}</div>
      <div class="row"><b id="picked">${selected?'已选 '+selected:'选择数字'}</b>拖动卡片，或点卡片后点档案盒。
      ${btn('inspect','查看因数树')+btn('checkCards','核对归档')}</div>
      <div id="feedback" role="status"></div><div id="evidence"></div></section>
      <div class="sheet"><h2>用反例检查猜想</h2>${questions.map(([q,a],i)=>`<details><summary>${i+1}　${q}</summary><p>${a}</p></details>`).join('')}</div>`);
    function pick(n,slot){
      selected=n;choose(n);
      if(slot!=null)filed[n]=slot;
      save();draw();
    }
    for(const card of document.querySelectorAll('.caseCard')){
      const n=+card.dataset.number;
      card.onclick=()=>pick(n);
      card.onpointerdown=e=>{
        if(e.button!==0||!e.isPrimary)return;
        card.setPointerCapture(e.pointerId);
        const ghost=document.createElement('b');
        ghost.className='moving cardGhost';ghost.textContent=n;
        function clear(){
          ghost.remove();
          document.querySelectorAll('.folder').forEach(el=>el.classList.remove('over'));
          card.onpointermove=card.onpointerup=null;
        }
        const target=ev=>document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.folder');
        card.onpointermove=ev=>{
          if(!ghost.isConnected&&Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<6)return;
          if(!ghost.isConnected)$('activity').append(ghost);
          ghost.style.left=ev.clientX+'px';ghost.style.top=ev.clientY+'px';
          const bin=target(ev);
          document.querySelectorAll('.folder').forEach(el=>el.classList.toggle('over',bin===el));
        };
        card.onpointerup=ev=>{
          const bin=target(ev),dragged=ghost.isConnected;
          clear();
          if(dragged&&bin)pick(n,+bin.dataset.bin);
        };
        card.onlostpointercapture=clear;
      };
    }
    document.querySelectorAll('.folder').forEach(bin=>bin.onclick=e=>{
      if(!e.target.closest('.caseCard')&&selected)pick(selected,+bin.dataset.bin);
    });
    $('inspect').disabled=!selected;
    $('undoCard').disabled=filed[selected]==null;
    on('undoCard',()=>{delete filed[selected];save();draw();});
    on('clearCards',()=>{subjects.forEach(x=>delete filed[x]);selected=null;save();draw();});
    on('inspect',()=>{
      const list=factors(selected);
      $('evidence').innerHTML=tree(selected,list)+`<p>${selected} 有 ${list.length} 个不同的正因数。该放在哪一栏？</p>${btn('closeTree','收起证据')}`;
      on('closeTree',()=>$('evidence').replaceChildren());
    });
    on('checkCards',()=>{
      const done=subjects.filter(n=>filed[n]!=null);
      const wrong=done.filter(n=>filed[n]!==identity(n));
      document.querySelectorAll('.folder .caseCard').forEach(b=>{
        const n=+b.dataset.number;
        b.textContent=n+(wrong.includes(n)?' ?':' ✓');
      });
      $('feedback').textContent='已核对 '+done.length+' / '+subjects.length+'。'+(wrong.length?'请查看 '+wrong.join('、')+' 的因数树，再调整位置。':done.length===subjects.length?'全部归档正确。请解释 1、2 和 9 的位置。':'继续放入剩下的卡片。');
    });
  }
  draw();
}
