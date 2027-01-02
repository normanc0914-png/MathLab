'use strict';
const $=id=>document.getElementById(id);
const key='MathLab:grade3:lesson02';
const state={i:0,j:0,ink:{},variant:[0,0,0,0,0,0,0],type:0};
try{Object.assign(state,JSON.parse(localStorage.getItem(key)));}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{$('position').title='本机存储不可用';}}
const main=document.querySelector('main'),screenEl=$('screen'),panel=$('panel');
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24"><path d="${b.dataset.icon}"/></svg>`));
const boards=new Map();
let current,onCover=true,practice=false;
state.started=state.started||state.i>0;
function updateView(){
  const s=current.api.getState();
  if(s.mode==='fill'){
    const r=current.api.getResult();
    $('coverage').value=r.covered;
    $('coverage').max=s.w*s.h;
  }
}
function reveal(){
  $('clue').hidden=!$('clue').hidden;
  const visible=!$('clue').hidden;
  $('hint').setAttribute('aria-pressed',visible);
  if(current.api.getState().mode==='collect')current.api.setHint(visible);
  main.scrollTop=0;
}
function resetActivity(){
  if(!$('mount').hidden)current.api.reset();
  render();
}
$('hint').onclick=reveal;
$('answer').onclick=()=>openPanel(state.i===6?'作品交流':'观察与小结','<div class="reference">'+reference(state.i)+'</div>');
$('reset').onclick=resetActivity;

const tabs=(attr,labels,k)=>labels.map((label,n)=>`<button data-${attr}="${n}" aria-pressed="${k===n}">${label}</button>`).join('');
function render(){
  if(onCover)return home();
  document.body.classList.remove('opening');
  $('hint').setAttribute('aria-pressed','false');
  const {i,type}=state,v=state.variant[i], [title]=course[i];
  const tag=i===5&&v===3?types[type]:'';
  state.j=i<2&&!practice?'observe':v+tag;
  state.draftKey='draft-'+i+'-'+state.j;
  const slot=i+'-'+(i===3||i===4?'collection':v+tag);
  let controls='';
  if(i===1)controls=tabs('variant',['横向','纵向','只碰角'],v);
  if(i===3||i===4)controls='起始图形 '+tabs('variant',MathLabPoly.catalog[i].map(t=>t.name),v);
  if(i===5)controls=tabs('variant',['2 × 4 · 至少两种','3 × 5','4 × 4','4 × 4 · 同一种'],v)+(v===3?tabs('type',types,type):'');
  const looking=i<2&&!practice;
  screenEl.className='stage-'+i+(practice&&i===0?' copying':'');
  const [question,cue,check]=guide[i];
  if(i===2)controls='<span class="build">'+mosaic(['BB'],'二连块')+' ＋ '+mosaic(['Y'],'一格')+' → ？</span>';
  screenEl.innerHTML=`<div class="po-topic"><div><small>三年级　/　第 02 讲　·　多连块</small><h1>${title}</h1></div>
    <section><p>${i===0&&practice?'照着图案拼一拼，再按颜色数一数用了多少格。':question}</p>${!looking&&controls?'<div class="row">'+controls+'</div>':''}</section></div>
    <div id="clue" hidden><b>试一试</b>　${cue}<br><b>看一看</b>　${check}</div>
    ${looking?'<section class="observe">'+(i?compareShapes():gallery())+'</section>':''}
    ${i<2?'<div class="row scene-switch"><button class="primary" id="practice">'+(looking?'动手拼一拼　→':'返回观察')+'</button></div>':''}
    ${i===6?'<details><summary>回顾四个问题</summary>'+questions.join('<br>')+'</details><button id="exhibit">展示作品</button>':''}
    ${i===5?'<progress id="coverage" aria-label="铺满进度"></progress>':''}
    ${i===0&&practice?'<div class="studio"><section id="sample"></section><div id="mount"></div></div>':'<div id="mount" '+(looking?'hidden':'')+'></div>'}`;
  if(!boards.has(slot)){
    const host=document.createElement('div');
    const options={locked:true,album:true,storageKey:key+':'+slot,initial:plan(i,v,type)};
    const api=MathLabTools.create(host,'poly',options);
    boards.set(slot,{host,api,v});
    api.onChange(()=>{if(host.isConnected)updateView();});
  }
  const board=boards.get(slot);
  if(board.v!==v){
    board.api.setStarter(plan(i,v,type).pieces);
    board.v=v;
  }
  current=board;
  $('mount').append(board.host);
  if($('sample'))showSample();
  updateView();
  if(i>=2&&i<=5)board.api.hideExamples();
  $('position').innerHTML=`<span>${i+1} / 7　${title}</span><div class="progress">${course.map((_,n)=>'<i class="'+(n<=i?'on':'')+'"></i>').join('')}</div>`;
  $('prev').disabled=false;
  $('prev').textContent=i?'← 上一环节':'← 封面';
  $('next').textContent=i===6?'返回目录':'下一环节 →';
  paintInk();save();main.scrollTop=0;
}
function go(i){
  if(i===-1)return home();
  if(!course[i])return;
  if(state.i!==i||onCover)practice=false;
  state.started=true;onCover=false;
  endPen();state.i=i;render();
}
screenEl.onclick=e=>{
  const {id,dataset}=e.target;
  if(dataset.act==='start')return go(0);
  if(id==='resume')return go(state.i);
  if(id==='practice'){endPen();practice=!practice;return render();}
  if(id==='rotate'||id==='mirror')return preparePair(id);
  if(id==='transform')return animatePair();
  const picture=e.target.closest('[data-picture]');
  if(picture){
    state.picture=+picture.dataset.picture;
    if(!practice){practice=true;endPen();render();}
    else {showSample();save();}
    return;
  }
  if(id==='addArt')return addition();
  if(e.target.closest('[data-count]'))return revealCount(e.target.closest('[data-count]'));
  if(id==='exhibit'){
    return openPanel('作品展示','<div class="showcase">'+current.host.querySelector('.po-canvas svg').outerHTML+'</div>');
  }
  const {variant,type}=dataset;
  if(variant!=null)state.variant[state.i]=Number(variant);
  else if(type!=null)state.type=Number(type);
  else return;
  go(state.i);
};
function openPanel(title,html){
  endPen();$('title').textContent=title;$('details').innerHTML=html;
  $('kit').hidden=!!html;panel.classList.toggle('wide',!html);
  panel.showModal();panel.scrollTop=0;
}
$('close').onclick=()=>panel.close();
function menu(){
  openPanel('正方形组成的图形——多连块','<button class="entry" data-page="-1">课程封面</button>'+course.map(([title],i)=>`<button class="entry" data-page="${i}" aria-current="${i===state.i}">${i+1}　${title}</button>`).join('')+
    '<button id="teacher">授课备注</button>');
  $('teacher').hidden=onCover;
  $('teacher').onclick=()=>{
    const [q,cue,check,reply,mistake]=guide[state.i];
    openPanel('教师讲稿 · 同屏可见','<details><summary>展开讲稿</summary>'+
      [['提问',q],['学生可能说',reply],['操作建议',cue],['追问',check],['易错点',mistake],['总结',course[state.i][2]]]
        .map(([name,text])=>'<p><b>'+name+'</b>　'+text+'</p>').join('')+'</details>');
  };
}
$('details').onclick=e=>{
  const el=e.target.closest('[data-page]');
  if(el){panel.close();go(+el.dataset.page);}
};
$('menu').onclick=menu;
$('prev').onclick=()=>go(state.i-1);
$('next').onclick=()=>onCover?go(0):state.i===6?menu():go(state.i+1);
async function full(){
  if(panel.open)panel.close();
  if(document.fullscreenElement)return document.exitFullscreen();
  if(document.body.classList.toggle('present')){
    $('full').lastChild.textContent='退出';
    try{await document.documentElement.requestFullscreen();}catch{$('full').lastChild.textContent='退出投屏';}
  }else leave();
}
function leave(){document.body.classList.remove('present');$('full').lastChild.textContent='全屏';}
$('full').onclick=full;
document.onfullscreenchange=()=>{if(!document.fullscreenElement)leave();};

document.addEventListener('keydown',e=>{
  if(panel.open||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.target.matches('input,select,textarea'))return;
  if(['ArrowRight','PageDown'].includes(e.key))go(onCover?0:state.i+1);
  else if(['ArrowLeft','PageUp'].includes(e.key))go(onCover?-1:state.i-1);
  else if(e.key.toLowerCase()==='f')full();
  else if(e.key==='Escape'){leave();endPen();}
  else return;
  e.preventDefault();
});
const choice=$('choice');
for(const [k,name] of Object.entries(MathLabTools.names))choice.add(new Option(name,k));
let currentTool;
function showTool(){
  currentTool?.destroy();
  $('stats').parentElement.hidden=choice.value==='poly';
  currentTool=MathLabTools.create($('work'),choice.value,{storageKey:key+':'+state.i+':'+state.j});
}
choice.onchange=showTool;
$('tools').onclick=()=>{
  $('stats').checked=false;
  openPanel('数学工具箱','');
  showTool();
};
$('export').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([currentTool.exportJSON()],{type:'application/json'}));
  a.download='MathLab-'+choice.value+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
};
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const file=e.target.files[0],tool=currentTool;
  e.target.value='';
  if(!file)return;
  try{if(file.size>6000000)throw Error();tool.importJSON(await file.text());}
  catch{alert('请检查是否选择了同一工具的 JSON 作品，文件需小于 6 MB。');}
};
