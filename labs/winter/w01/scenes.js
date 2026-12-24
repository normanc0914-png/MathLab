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
function sharing(){
  activity('<div id="controls"></div><div id="result"></div>');
  function build({n,a},restore=false){
    state.apple=[n,a];
    let model=MathLabCPA.model({cols:30,rows:5,initial:Array.from({length:n},(_,i)=>({type:'apple',x:i%30,y:0}))});
    if(restore&&state.deal)try{model=model.restore(state.deal);}catch{}
    const give=(item,i)=>model.move(item.id,i%30,1+Math.floor(i/30));
    function draw(message=''){
      const groups=Array(a).fill(0),pool=[];
      for(const item of model.items){
        if(item.y===0)pool.push(item);
        else groups[30*(item.y-1)+item.x]++;
      }
      $('result').innerHTML=`<div class="pool"><b>待分　${pool.length} 个</b><div>${apples(pool.length)}</div></div>
        <div class="row">${btn('round','每人分一个')+btn('undoDeal','退回一个')+btn('restart','重新分')+btn('verify','检查分配')}</div>
        <p class="feedback" role="status"></p>
        <div class="people ${a>6?'compact':''}">${groups.map((count,i)=>`<button data-kid="${i}">${kid(i)}<b>${i+1} 号　·　${count} 个</b><span>${apples(count)}</span></button>`).join('')}</div>`;
      document.querySelector('.feedback').textContent=message||'先猜一猜，再点头像分一个苹果，或让每人都拿一个。';
      const left=pool.length;
      document.querySelectorAll('[data-kid]').forEach((b,i)=>{
        b.disabled=!left;
        b.onclick=()=>{give(pool[0],i);draw();};
      });
      $('round').disabled=left<a;
      on('round',()=>{groups.forEach((_,i)=>give(pool[i],i));draw();});
      $('undoDeal').disabled=!model.cursor;
      on('undoDeal',()=>{model.undo();draw();});
      on('restart',()=>build({n,a}));
      on('verify',()=>draw(check(groups,left)));
      state.deal=model.state();save();
    }
    draw();
  }
  pair(state.apple,['苹果总数','固定人数'],[2,3,5].map(a=>[a+' 人',[null,a]]),'摆好苹果',build);
  build(divide(...state.apple),true);
}
function blocks(){
  activity('<div class="row modes">'+btn('per','固定每组数量')+btn('who','固定人数')+'</div><div id="controls"></div><div id="result"></div>');
  const people=state.people||false;
  ['per','who'].forEach((id,i)=>{
    $(id).setAttribute('aria-pressed',String(people===!!i));
    on(id,()=>{state.people=!!i;save();blocks();});
  });
  function draw(d){
    const {n,a,q,r}=d;
    state.blocks=[n,a];save();
    const count=people?a:q,size=people?q:a;
    const label=people?'每人 '+q+' 个':'完整 '+q+' 组';
    $('result').innerHTML=`<div class="groups ${n>50||count>12?'dense':''}">${Array.from({length:count},(_,i)=>`<div class="pack">${people?'<b>'+ (i+1)+' 号</b>':''}<span>${'<i></i>'.repeat(size)||'0'}</span></div>`).join('')}
      ${r?'<div class="pack rest"><b>剩余</b><span>'+'<i></i>'.repeat(r)+'</span></div>':''}</div>
      <div class="row report"><b>${label}</b><b>剩余 ${r} 个</b>${btn('showMath','揭示算式')+btn('conclude','观察结论')}</div>
      <p hidden id="equation">${formula(d)}　　${n} = ${a} × ${q} + ${r}</p>
      <p hidden id="insight">${r?'剩下的 '+r+' 个不够'+(people?'再给每人一个':'再组成一组')+'。':'没有剩余，正好分完。'}余数总比除数小。</p>`;
    on('showMath',()=>$('equation').hidden=!$('equation').hidden);
    on('conclude',()=>$('insight').hidden=!$('insight').hidden);
  }
  pair(state.blocks,['总数',people?'人数':'每组个数'],[...[12,15,17,24].map(n=>['总数 '+n,[n,null]]),
    ...[2,3,4,5,6].map(a=>[people?a+' 人':a+' 个一组',[null,a]])],'排列方块',draw);
  draw(divide(...state.blocks));
}
function rules(){
  activity(`<div class="two"><div class="sheet"><h2>试一试，12 能被谁整除？</h2>
    <p>点一个数做除数，先猜余数，再核对。</p><div id="matrix"></div>
    <p id="trial" role="status"></p><p id="record"></p>${btn('clearRecord','清空记录')}
    <details><summary>揭示因数与倍数的关系</summary>
    <p>这里讨论非零自然数。余数是 0，就能整除。</p>
    <p>12 ÷ 3 = 4，所以 3 和 4 都是 12 的因数，12 是 3 和 4 的倍数。</p>
    <p>12 ÷ 5 = 2 …… 2，所以 5 不是 12 的因数。</p></details></div>
    <div class="sheet"><h2>先判断，再说理由</h2>${questions.map(([n,a,text])=>{
      const d=divide(n,a);
      return `<details><summary>${text}</summary><p>${formula(d)}。 ${d.r?'有余数，不能整除。':'没有余数，能整除。'}${text.replace('是不是',d.r?'不是':'是').replace('能否',d.r?'不能':'能').replace('？','。')}</p></details>`;
    }).join('')}</div></div>`);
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
async function copySource(text){
  try{await navigator.clipboard.writeText(text);$('copy').textContent='已复制';}
  catch{
    const area=document.createElement('textarea');
    area.value=text;document.body.append(area);area.select();
    const ok=document.execCommand('copy');area.remove();
    $('copy').textContent=ok?'已复制':'请手动选择代码复制';
  }
}
function program(){
  let sample=[12,5];
  function show(i){
    const [,code,why]=lessons[i];
    activity(`<div class="row modes">${lessons.map(([t],k)=>`<button data-task="${k}" aria-pressed="${k===i}">${k+1}　${t}</button>`).join('')}</div>
      <div class="two practice"><div class="sheet"><div class="row"><b>Python 3</b>${btn('copy','复制代码')}</div>
      <pre id="source"></pre><p>${why}</p>${i<3?btn('more','下一步 →'):''}</div>
      <div class="sheet"><h2>运算逻辑演示</h2><p>网页按示例计算，不执行 Python 代码。</p>
      <div id="controls"></div><div id="result" aria-live="polite"></div>
      <details><summary>怎样在本地运行？</summary><p>打开 Python 3 的 IDLE，新建文件，粘贴代码，保存为 w01.py。按 F5，按提示依次输入两个正整数，每次按回车。</p></details></div></div>`);
    $('source').textContent=code;
    document.querySelectorAll('[data-task]').forEach(b=>b.onclick=()=>show(+b.dataset.task));
    if(i<3)on('more',()=>show(i+1));
    on('copy',()=>copySource(code));
    pair(sample,['总数 n','除数 a'],[...samples,[123456,8]].map(p=>[p.join(' ÷ '),p]),'演示',({n,a,r})=>{
      sample=[n,a];
      const text=[n+' '+a,r,r?'False':'True',a+(r?' 不是 ':' 是 ')+n+' 的因数'][i];
      const trace=['读入 n 和 a',n+' % '+a+' = '+r,r+' == 0 → '+(r?'False':'True'),r?'走 else 分支':'走 if 分支'];
      $('result').innerHTML='<p>'+trace.slice(0,i+1).join('　·　')+'</p><b>示例输出</b><pre>'+text+'</pre>';
    },1000000000);
  }
  show(0);
}
function download(name,text){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function project(){
  const level=state.level,work=state.work[level];
  activity(`<div class="row modes">${['基础 · 修改输入','进阶 · 补全判断','挑战 · 输出余数'].map((s,i)=>`<button data-level="${i}" aria-pressed="${i===level}">${s}</button>`).join('')}</div>
    <div class="two practice"><div class="sheet"><h2>我的 Python 源代码</h2>
    <p>${['读懂程序，下载后换三组输入，解释每次输出。','把四个下划线换成判断条件，在本地验证。','增加余数输出。先检查两个输入是否为正整数，再进行取余。'][level]}</p>
    <textarea id="editor" aria-label="Python 源代码" spellcheck="false" autocapitalize="off"></textarea>
    <div class="row">${btn('copy','复制代码')+btn('py','下载 .py')+btn('saveWork','保存到本机')}</div><div id="saved" role="status"></div></div>
    <div class="sheet"><h2>三次测试记录</h2>
    <p>在本地 Python 3 中用 IDLE 打开下载的文件，按 F5。每组重新运行，输入两个数，把输出填在下面。网页不会运行你的代码。</p>
    ${samples.map(([n,a],i)=>`<div class="test"><label>${n} 和 ${a} <input id="line${i}" placeholder="记录实际输出"></label><button data-check="${i}">核对</button></div><div id="expected${i}" hidden></div>`).join('')}
    <label>为什么用余数判断？<textarea id="reason" rows="2"></textarea></label>
    ${btn('txt','下载测试记录 .txt')}</div></div>`);
  document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{state.level=+b.dataset.level;save();project();});
  function bind(id,value,update){
    const field=$(id);field.value=value;
    field.oninput=()=>{update(field.value);$('saved').textContent=save()?'已自动保存在本机':'请下载文件保存';};
  }
  bind('editor',work.code,v=>work.code=v);
  bind('reason',work.reason,v=>work.reason=v);
  samples.forEach(([n,a],i)=>{
    bind('line'+i,work.outputs[i],v=>work.outputs[i]=v);
    const answer=$('expected'+i);
    document.querySelector('[data-check="'+i+'"]').onclick=()=>{
      answer.textContent='参考结果　'+formula(divide(n,a))+'，'+(n%a?'不能':'能')+'整除。';
      answer.hidden=!answer.hidden;
    };
  });
  on('copy',()=>copySource(work.code));
  on('saveWork',()=>{if(save())$('saved').textContent='本层代码和记录已保存到当前浏览器。';});
  on('py',()=>download('w01.py',work.code));
  on('txt',()=>download('w01-results.txt',['W01 数字分组大师',...samples.map((p,i)=>p.join(' 和 ')+'　'+(work.outputs[i]||'未记录')),'我的解释　'+work.reason].join('\n')));
}
