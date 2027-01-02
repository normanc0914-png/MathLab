'use strict';
const {icon}=MathLabCPA.art;
const {divide,check}=MathLabCPA.grouping;
const apples=n=>icon('apple').repeat(n);
const kid=i=>icon('child'+(i%4+1));
const btn=(id,text)=>`<button id="${id}">${text}</button>`;
const activity=html=>$('activity').innerHTML=html;
const on=(id,f)=>$(id).onclick=f;
const formula=({n,a,q,r})=>n+' ÷ '+a+' = '+q+(r?' …… '+r:'');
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
  const first=frame===(camp.shareAt||1),slot=first?'first':'apple';
  state.first??=[12,2];
  if(!first&&!state.second){state.apple=[12,3];state.second=true;}
  activity('<div id="controls"></div><div id="result"></div>');
  function build({n,a},reset=false){
    state[slot]=[n,a];
    camp.onShare?.(n,a);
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
  pair(state[slot],['苹果总数','固定人数'],(first?camp.people:[3,5]).map(a=>[a+' 人',[null,a]]),'摆好苹果',build);
  build(divide(...state[slot]));
}
function project(){
  dropLab();
  const k=state.level,work=state.work[k],testing=frame===frames.length;
  const tasks=camp.tasks,batchLabel='运行'+samples.length+' 组测试';
  activity(`<div class="row modes">${['基础','进阶','挑战'].map((t,i)=>`<button data-level="${i}" aria-pressed="${i===k}">${t}</button>`).join('')}
    <span>${tasks[k]}</span>${testing?btn('batch',batchLabel):''}</div>
    <div id="lab"></div>
    ${testing?'<div class="sheet"><h2>本层测试记录</h2><div id="runs"></div>'+btn('txt','下载测试记录 .txt')+'</div>':''}
    <div class="sheet"><label>${camp.reason}<textarea rows="2" id="reason"></textarea></label>
    <div class="row">${btn('saveWork','保存到本机')}<span id="saved"></span></div></div>`);
  document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{state.level=+b.dataset.level;save();project();});
  function summary(){
    if(!work.batch)return '请点击“'+batchLabel+'”，用当前代码验证。';
    const {source,results,time}=work.batch;
    return (source===work.code?'':'代码已修改，以下是上一次的记录。请重新运行。\n')+time+'\n'+
      results.map(({stdin,status,out,err})=>'输入　'+stdin.replace('\n',' 和 ')+'　'+status+'\n实际输出\n'+out+(err?'\n错误信息\n'+err:'')).join('\n');
  }
  function records(){
    if(!testing)return;
    $('runs').innerHTML='<pre></pre><details><summary>展开数学参考答案</summary>'+
      samples.map(pair=>'<p>'+camp.reference(pair)+'</p>').join('')+'</details>';
    $('runs').querySelector('pre').textContent=summary();
  }
  lab=PythonLab.mount($('lab'),{engine,validate:camp.validate,template:starters[k],stdin:camp.input(),tests:samples.map(p=>p.join('\n')),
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
    on('txt',()=>PythonLab.download(camp.id.toLowerCase()+'-results.txt',[camp.id+' '+camp.title,summary(),'我的解释　'+work.reason,'测试时的源代码',work.batch?.source||'尚未运行'].join('\n')));
  }
}
