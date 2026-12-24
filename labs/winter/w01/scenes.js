'use strict';
const {icon}=MathLabCPA.art;
const {divide,check}=MathLabCPA.grouping;
const apples=n=>icon('apple').repeat(n);
const kid=i=>icon('child'+(i%4+1));
const btn=(id,text)=>`<button id="${id}">${text}</button>`;
const activity=html=>$('activity').innerHTML=html;
const on=(id,f)=>$(id).onclick=f;
const formula=({n,a,q,r})=>n+' ÷ '+a+' = '+q+(r?' …… '+r:'');
function cover(){
  return `<div class="copy"><strong class="tag">寒假班　/　CPAP 数学探索课程</strong>
  <p>数字的秘密——Python 数学探索营</p><h1><small>第一课</small>数字分组大师</h1>
  <p>12 个苹果，怎样才能公平地分给<br>不同数量的小朋友？</p>
  <div class="row"><button class="primary" onclick="go(1)">开始探索　→</button>${resume?'<button onclick="go(resume)">继续上次课堂</button>':''}</div></div>
  <div class="snow" aria-label="十二个苹果和三个小朋友">
    <div class="basket"><div>${apples(12)}</div></div><div class="kids">${kid(0)+kid(1)+kid(2)}</div>
  </div>`;
}
// Validate both fields together. Editing a value hides the previous experiment.
function pair(values,labels,examples,action,run,max=120){
  $('controls').innerHTML=`<form><div class="row">${labels.map((s,i)=>`<label>${s} <input inputmode="numeric" id="v${i}" value="${values[i]}"></label>`).join('')}
    <small>1～${max}</small><button class="primary" id="apply">${action}</button></div></form>
    <div class="row presets">${examples.map(([label])=>`<button>${label}</button>`).join('')}</div>
    <div id="error" role="alert"></div>`;
  const fields=[$('v0'),$('v1')];
  function apply(){
    let data;
    try{data=divide(fields[0].value.trim(),fields[1].value.trim(),max);}
    catch(e){$('error').textContent=e.message;$('result').replaceChildren();return;}
    $('error').textContent='';
    run(data);
  }
  $('controls').querySelector('form').onsubmit=e=>{e.preventDefault();apply();};
  fields.forEach(field=>field.oninput=()=>{$('result').replaceChildren();$('error').textContent='';});
  document.querySelectorAll('.presets button').forEach((b,i)=>b.onclick=()=>{
    examples[i][1].forEach((v,k)=>{if(v!=null)fields[k].value=v;});
    apply();
  });
}
// Click and pointer dragging invoke the same move. No live gesture is kept on navigation.
function dragTiles(source,targets,move){
  for(const tile of document.querySelectorAll(source)){
    tile.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      const ghost=tile.cloneNode(true);
      ghost.classList.add('moving');
      $('activity').append(ghost);
      const place=event=>{ghost.style.left=event.clientX+'px';ghost.style.top=event.clientY+'px';};
      place(e);tile.setPointerCapture(e.pointerId);
      tile.onpointermove=place;
      tile.onlostpointercapture=()=>{ghost.remove();tile.onpointermove=null;};
      tile.onpointerup=event=>{
        ghost.remove();
        const target=document.elementFromPoint(event.clientX,event.clientY)?.closest(targets);
        if(target)move(+target.dataset.bin);
      };
    };
  }
}
const keyFor=(n,a)=>n+'-'+a;
function inspectDeal(deal,a){
  const groups=Array(a).fill(0),pool=[];
  for(const item of deal.items){
    if(item.y===0)pool.push(item);
    else groups[30*(item.y-1)+item.x]++;
  }
  return {groups,pool};
}
function sharing(){
  const first=frame===1,slot=first?'first':'apple';
  state.first??=[12,2];
  if(!first&&!state.second){state.apple=[12,3];state.second=true;}
  activity('<div id="controls"></div><div id="result"></div>');
  function build({n,a},reset=false){
    state[slot]=[n,a];
    const id=(first?'start:':'')+keyFor(n,a);
    let model=MathLabCPA.model({cols:30,rows:5,initial:Array.from({length:n},(_,i)=>({type:'apple',x:i%30,y:0}))});
    if(!reset&&state.deals[id])model=model.restore(state.deals[id]);
    const give=(item,i)=>model.move(item.id,i%30,1+Math.floor(i/30));
    function draw(message='',initial=false){
      if(!first&&(!initial||reset)){
        state.example=false;state.converted=false;
      }
      const {groups,pool}=inspectDeal(model,a),left=pool.length;
      $('result').innerHTML=`<div class="pool"><b>待分　${left} 个</b><div>${apples(left)}</div></div>
        <div class="row">${btn('round','每人分一个')+btn('undoDeal','退回一个')+btn('restart','重新分')+btn('verify','检查分配')}</div>
        <p class="feedback" role="status"></p>
        <div class="people ${a>6?'compact':''}">${groups.map((count,i)=>`<button data-bin="${i}">${kid(i)}<b>${i+1} 号　·　${count} 个</b><span>${apples(count)}</span></button>`).join('')}</div>`;
      document.querySelector('.feedback').textContent=message||'先猜一猜，再拖动苹果到头像，或点击头像分一个。';
      function one(i){if(left){give(pool[0],i);draw();}}
      document.querySelectorAll('.people button').forEach((b,i)=>{b.disabled=!left;b.onclick=()=>one(i);});
      dragTiles('.pool svg','.people button',one);
      $('round').disabled=left<a;
      on('round',()=>{groups.forEach((_,i)=>give(pool[i],i));draw();});
      $('undoDeal').disabled=!model.cursor;
      on('undoDeal',()=>{model.undo();draw();});
      on('restart',()=>build({n,a},true));
      on('verify',()=>draw(check(groups,left)));
      state.deals[id]=model.state();save();
    }
    draw('',true);
  }
  pair(state[slot],['苹果总数','固定人数'],(first?[2]:[3,5]).map(a=>[a+' 人',[null,a]]),'摆好苹果',build);
  build(divide(...state[slot]));
}
const tiles=n=>'<i></i>'.repeat(n);
function bridge(){
  const [n,a]=state.apple;
  const deal=state.deals[keyFor(n,a)];
  const actual=deal?inspectDeal(deal,a):null;
  function show(example){
    const groups=example?Array(5).fill(2):actual.groups;
    const left=example?2:actual.pool.length;
    const done=groups.every(v=>v===groups[0])&&left<groups.length;
    const cells=count=>(`<span>${('<i>'+icon('apple')+'</i>').repeat(count)||'0'}</span>`);
    activity(`<div class="row modes">${actual?btn('own','我的分配 · '+n+' 个分给 '+a+' 人'):''}${btn('example','示例 · 12 个分给 5 人')}</div>
      <div class="groups morph ${groups.length>6||n>36?'dense':''}">${groups.map((v,i)=>`<div class="pack">${kid(i)}<b>${i+1} 号</b>${cells(v)}</div>`).join('')}
      <div class="pack rest"><b>${done?'剩余':'待分'} ${left}</b>${cells(left)}</div></div>
      <p class="feedback">${done?check(groups,left):'上次分配还没有完成。'+check(groups,left)}</p>
      <div class="row">${btn('convert','苹果变方块')}${btn('backFruit','还原苹果')}</div>
      <p class="feedback" hidden id="meaning">一个方块表示一个苹果。外形变了，分给每个人的数量和篮子里的数量都没变。</p>`);
    if(actual){on('own',()=>show(false));$('own').setAttribute('aria-pressed',!example);}
    $('example').setAttribute('aria-pressed',example);
    on('example',()=>show(true));
    function convert(on){
      document.querySelector('.morph').classList.toggle('converted',on);
      $('meaning').hidden=!on;state.converted=on;state.example=example;save();
    }
    on('convert',()=>convert(true));on('backFruit',()=>convert(false));
    convert(state.converted||false);
  }
  show(!actual||!!state.example);
}
function blocks(){
  activity('<div class="row modes">'+btn('per','固定每组数量')+btn('who','固定人数')+'</div><div id="controls"></div><div id="result"></div>');
  if(!state.boards&&state.deals[keyFor(...state.apple)]){
    state.blocks=state.example?[12,5]:[...state.apple];
    state.people=true;
  }
  const people=!!state.people;
  ['per','who'].forEach((id,i)=>{
    $(id).setAttribute('aria-pressed',String(people===!!i));
    on(id,()=>{state.people=!!i;save();blocks();});
  });
  function build(d){
    const {n,a,q,r}=d;
    state.blocks=[n,a];state.lastPair=[n,a];state.boards??={};
    const id=people+'-'+keyFor(n,a);
    const bins=state.boards[id]??=Array(people?a:1).fill(0);
    function draw(){
      const left=n-bins.reduce((x,y)=>x+y,0);
      const done=people?bins.every(v=>v===q):bins.filter(Boolean).length===q&&bins.every(v=>v===a||!v);
      const full=people?'每人 '+q+' 个':'完整 '+q+' 组';
      $('result').innerHTML=`<div class="row">${btn('arrange','自动排列')+btn('empty','重新摆')}</div>
        <div class="groups manual ${n>45||a>12?'dense':''}">
        <div class="pack rest"><b>${done?'剩余':'待分'} ${left}</b><span>${tiles(left)}</span></div>
        ${bins.map((v,i)=>`<button class="pack" data-bin="${i}"><b>${i+1} ${people?'号':'组'} · ${v} 个</b><span>${tiles(v)}</span></button>`).join('')}
        ${!people&&left&&bins.every(Boolean)?btn('addBin','＋ 新一组'):''}</div>
        <p class="feedback">${done?full+'，剩余 '+left+' 个。':'先猜一猜，再拖动橙色方块或点目标框。点已放好的蓝色方块可以退回。'}</p>
        <div class="row">${btn('showMath','揭示算式')+btn('conclude','观察结论')}</div>
        <p hidden id="equation">${formula(d)}　　${n} = ${a} × ${q} + ${r}</p>
        <p hidden id="insight">${full}，${r?'剩下的 '+r+' 个不够'+(people?'再给每人一个':'再组成一组')+'。':'没有剩余，正好分完。'}余数总比除数小。</p>`;
      function move(i){
        if(!left||(!people&&bins[i]===a))return;
        bins[i]++;draw();
      }
      document.querySelectorAll('.manual [data-bin]').forEach((b,i)=>b.onclick=e=>{
        if(e.target.matches('i')){bins[i]--;draw();}else move(i);
      });
      dragTiles('.manual .rest i','.manual [data-bin]',move);
      if($('addBin'))on('addBin',()=>{bins.push(0);draw();});
      on('arrange',()=>{bins.splice(0,bins.length,...Array(people?a:q).fill(people?q:a));draw();});
      on('empty',()=>{bins.splice(0,bins.length,...Array(people?a:1).fill(0));draw();});
      on('showMath',()=>$('equation').hidden=!$('equation').hidden);
      on('conclude',()=>$('insight').hidden=!$('insight').hidden);
      save();
    }
    draw();
  }
  pair(state.blocks,['总数',people?'人数':'每组个数'],[...[12,15,17,24].map(n=>['总数 '+n,[n,null]]),
    ...[2,3,4,5,6].map(a=>[people?a+' 人':a+' 个一组',[null,a]])],'开始摆放',build);
  build(divide(...state.blocks));
}
function rules(){
  activity(`<div class="single"><div class="sheet"><h2>试一试，12 能被谁整除？</h2>
    <p>点一个数做除数，先猜余数，再核对。</p><div id="matrix"></div>
    <p id="trial" role="status"></p><p id="record"></p>${btn('clearRecord','清空记录')}
    <details><summary>揭示因数与倍数的关系</summary>
    <p>这里讨论非零自然数。余数是 0，就能整除。</p>
    <p>12 ÷ 3 = 4，所以 3 和 4 都是 12 的因数，12 是 3 和 4 的倍数。</p>
    <p>12 ÷ 5 = 2 …… 2，所以 5 不是 12 的因数。</p></details></div>
    </div>`);
  function record(){
    $('record').textContent='已验证的因数　'+(state.found.join('、')||'—');
    save();
  }
  numberMatrix($('matrix'),12,(b,a)=>{
    b.setAttribute('aria-pressed',state.found.includes(a));
    b.onclick=()=>{
      const d=divide(12,a);
      $('trial').textContent=formula(d)+'，'+a+(d.r?' 不是':' 是')+' 12 的因数。';
      if(!d.r&&!state.found.includes(a)){
        state.found.push(a);state.found.sort((x,y)=>x-y);b.setAttribute('aria-pressed','true');record();
      }
    };
  });
  on('clearRecord',()=>{state.found=[];rules();});record();
}
function quiz(){
  activity(`<div class="single"><div class="sheet"><h2>先判断，再说理由</h2>${questions.map(([n,a,text])=>{
      const d=divide(n,a);
      return `<details><summary>${text}</summary><p>${formula(d)}。 ${d.r?'有余数，不能整除。':'没有余数，能整除。'}${text.replace('是不是',d.r?'不是':'是').replace('能否',d.r?'不能':'能').replace('？','。')}</p></details>`;
    }).join('')}</div></div>`);
}
function packs({a,q,r}){
  return '<div class="groups dense">'+('<div class="pack"><span>'+tiles(a)+'</span></div>').repeat(q)+
    (r?'<div class="pack rest"><span>'+tiles(r)+'</span></div>':'')+'</div>';
}
function compare(){
  function show(n){
    state.compare=n;state.lastPair=[n,5];
    if(!state.log.includes(n))state.log.push(n);
    save();
    activity(`<div class="row modes">${[12,15,17,24].map(x=>`<button data-total="${x}" aria-pressed="${n===x}">${x} 个</button>`).join('')}</div>
      <div class="two">${[3,5].map(a=>{
        const d=divide(n,a);
        return `<div class="sheet"><h2>每组 ${a} 个</h2>${packs(d)}<p>完整 ${d.q} 组，剩余 ${d.r} 个</p></div>`;
      }).join('')}</div>
      <div class="sheet"><b>实验记录 · 完整组数 / 余数</b>
      ${state.log.map(x=>`<div class="record"><b>${x} 个</b>${[3,5].map(a=>`<span>每组 ${a} 个　${divide(x,a).q} / ${x%a}</span>`).join('')}</div>`).join('')}
      <details><summary>你发现了什么？</summary>只看橙色部分。没有剩余就能整除，有剩余就不能整除。</details></div>`);
    document.querySelectorAll('[data-total]').forEach(b=>b.onclick=()=>show(+b.dataset.total));
  }
  show(state.compare);
}
function equations(){
  const n=state.compare;
  activity(`<div class="row modes">${btn('classic','12 个苹果')+btn('recent','刚才的记录 · '+n+' 个')}</div><div id="rows"></div>`);
  function show(x){
    state.equationN=x;save();
    $('rows').innerHTML=[3,5].map(a=>{
      const d=divide(x,a);
      return `<div class="sheet equation"><div><b>${x} 个苹果</b><div class="fruit">${apples(x)}</div></div>
        <div><b>每组 ${a} 个</b>${packs(d)}</div>
        <div><button data-reveal="${a}">揭示算式</button>
        <div hidden><h2>${formula(d)}</h2><div>总数（被除数） ${x}　每组数（除数） ${a}</div>
          <div>完整组数（商） ${d.q}　余数 ${d.r}</div></div></div></div>`;
    }).join('');
    document.querySelectorAll('[data-reveal]').forEach(b=>b.onclick=()=>{
      const math=b.nextElementSibling;math.hidden=!math.hidden;
      b.textContent=math.hidden?'揭示算式':'收起算式';
      state.lastPair=[x,+b.dataset.reveal];save();
    });
  }
  on('classic',()=>show(12));on('recent',()=>show(n));show(n);
}
function variables(){
  const [n,a]=state.lastPair||[state.compare,5];
  activity(`<div class="two"><div class="sheet giant">${icon('apple')}<strong>× 123456</strong><p>如果每组放 ${a} 个，怎样知道还剩几个？</p></div>
    <div class="sheet"><h2>从刚才的 ${n} 个苹果出发</h2>
    ${[['苹果总数','n = '+n],['每组个数','a = '+a],['剩余的苹果','n % a → '+(n%a)]].map(([label,value])=>`<details><summary>${label} 用什么表示？</summary><pre>${value}</pre></details>`).join('')}
    <p>把总数改成 123456，计算方法需要变吗？</p></div></div>`);
}
function program(){
  function lesson(k){
    dropLab();
    const [,code,why]=lessons[k];
    const [n,a]=state.lastPair||[state.compare,5];
    activity(`<div class="row modes">${frame===11?btn('mod','取余 %')+btn('equal','比较 =='):''}
      ${btn('previousInput','实验数据 '+n+' 和 '+a)+btn('bigInput','换成 123456')}</div>
      <div class="cue">${why} ${frame===11?`<details><summary>回看刚才的方块</summary>${packs(divide(n,a))}</details>`:''}</div><div id="lab"></div>`);
    const draft=state.drafts[k]||{};
    if(!draft.stdin && k>0 && state.drafts[k-1])draft.stdin=state.drafts[k-1].stdin;
    lab=PythonLab.mount($('lab'),{engine,template:code,initial:draft,stdin:n+'\n'+a,onChange:data=>{state.drafts[k]=data;save();}});
    function setN(x){
      const input=document.querySelector('.py-in');
      if(!input.readOnly){input.value=x+'\n'+a;input.dispatchEvent(new Event('input'));}
    }
    on('previousInput',()=>setN(n));on('bigInput',()=>setN(123456));
    if(frame===11){
      $('mod').setAttribute('aria-pressed',k===1);$('equal').setAttribute('aria-pressed',k===2);
      on('mod',()=>lesson(1));on('equal',()=>lesson(2));
      state.modStep=k;save();
    }
  }
  lesson(frame===10?0:frame===11?(state.modStep||1):3);
}
function project(){
  dropLab();
  const k=state.level,work=state.work[k],testing=frame===14;
  const tasks=['换一组输入，解释程序输出。','把四个下划线换成判断条件。','先检查正整数，再输出余数与判断结果。'];
  activity(`<div class="row modes">${['基础','进阶','挑战'].map((t,i)=>`<button data-level="${i}" aria-pressed="${i===k}">${t}</button>`).join('')}
    <span>${tasks[k]}</span>${testing?btn('batch','运行三组测试'):''}</div>
    <div id="lab"></div>
    ${testing?'<div class="sheet"><h2>本层测试记录</h2><div id="runs"></div>'+btn('txt','下载测试记录 .txt')+'</div>':''}
    <div class="sheet"><label>为什么能用余数判断？<textarea rows="2" id="reason"></textarea></label>
    <div class="row">${btn('saveWork','保存到本机')}<span id="saved"></span></div></div>`);
  document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{state.level=+b.dataset.level;save();project();});
  function summary(){
    if(!work.batch)return '请点击“运行三组测试”，用当前代码验证。';
    const {source,results,time}=work.batch;
    return (source===work.code?'':'代码已修改，以下是上一次的记录。请重新运行。\n')+time+'\n'+
      results.map(({stdin,status,out,err})=>'输入　'+stdin.replace('\n',' 和 ')+'　'+status+'\n实际输出\n'+out+(err?'\n错误信息\n'+err:'')).join('\n');
  }
  function records(){
    if(!testing)return;
    $('runs').innerHTML='<pre></pre><details><summary>展开数学参考答案</summary>'+
      samples.map(([n,a])=>'<p>'+formula(divide(n,a))+'，'+(n%a?'不能':'能')+'整除。</p>').join('')+'</details>';
    $('runs').querySelector('pre').textContent=summary();
  }
  lab=PythonLab.mount($('lab'),{engine,template:starters[k],stdin:'12\n3',tests:samples.map(p=>p.join('\n')),
    initial:{...work.draft,source:work.code},onChange:data=>{
      work.code=data.source;work.draft=data;save();records();
    }});
  $('reason').value=work.reason;
  $('reason').oninput=e=>{work.reason=e.target.value;save();};
  on('saveWork',()=>{if(save())$('saved').textContent='程序、输出和说明已保存到本机。';});
  records();
  if(testing){
    on('batch',async()=>{
      const current=lab,source=work.code;
      $('batch').disabled=true;
      const results=await current.runTests();
      if(current!==lab)return;
      $('batch').disabled=false;
      if(!results)return;
      work.batch={source,results,time:new Date().toLocaleString()};
      records();save();$('runs').scrollIntoView({block:'nearest'});
    });
    on('txt',()=>PythonLab.download('w01-results.txt',['W01 数字分组大师',summary(),'我的解释　'+work.reason,'测试时的源代码',work.batch?.source||'尚未运行'].join('\n')));
  }
}
