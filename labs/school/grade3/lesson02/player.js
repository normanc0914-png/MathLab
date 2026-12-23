'use strict';
const $=id=>document.getElementById(id);
const key='MathLab:grade3:lesson02';
const state={i:0,j:0,ink:{},variant:[0,0,0,0,0,0,0],type:0};
try{Object.assign(state,JSON.parse(localStorage.getItem(key)));}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{$('position').title='本机存储不可用';}}
const main=document.querySelector('main'),screenEl=$('screen'),panel=$('panel');
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24"><path d="${b.dataset.icon}"/></svg>`));
const boards=new Map();
const tabs=(attr,labels,k)=>labels.map((label,n)=>`<button data-${attr}="${n}" aria-pressed="${k===n}">${label}</button>`).join('');
function render(){
  const {i,type}=state,v=state.variant[i], [title,prompt]=course[i];
  const tag=i===5&&v===3?types[type]:'';
  state.j=v+tag;
  state.draftKey='draft-'+i+'-'+state.j;
  const slot=i+'-'+(i===3||i===4?'collection':state.j);
  let controls='';
  if(i===1)controls=tabs('variant',['横向','纵向','只碰角'],v);
  if(i===3||i===4)controls='起始图形 '+tabs('variant',MathLabPoly.catalog[i].map(t=>t.name),v);
  if(i===5)controls=tabs('variant',['2 × 4 · 至少两种','3 × 5','4 × 4','4 × 4 · 同一种'],v)+(v===3?tabs('type',types,type):'');
  screenEl.innerHTML=`<div class="po-topic"><div><small>三年级　/　第 02 讲　·　多连块</small><h1>${title}</h1></div>
    <section><p>${prompt}</p>${controls?'<div class="row">'+controls+'</div>':''}</section></div>
    ${i===6?'<details><summary>回顾四个问题</summary>'+questions.join('<br>')+'</details>':''}<div id="mount"></div>`;
  if(!boards.has(slot)){
    const host=document.createElement('div');
    const options={locked:true,storageKey:key+':'+slot,initial:plan(i,v,type)};
    const api=MathLabTools.create(host,'poly',options);
    boards.set(slot,{host,api,v});
  }
  const board=boards.get(slot);
  if(board.v!==v){
    board.api.setStarter(plan(i,v,type).pieces);
    board.v=v;
  }
  $('mount').append(board.host);
  $('position').innerHTML=`<span>${i+1} / 7　${title}</span><div class="progress">${course.map((_,n)=>'<i class="'+(n<=i?'on':'')+'"></i>').join('')}</div>`;
  $('prev').disabled=i===0;
  $('next').textContent=i===6?'返回目录':'下一环节 →';
  paintInk();save();main.scrollTop=0;
}
function go(i){
  if(!course[i])return;
  endPen();state.i=i;render();
}
screenEl.onclick=e=>{
  const {variant,type}=e.target.dataset;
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
  openPanel('正方形组成的图形——多连块',course.map(([title],i)=>`<button class="entry" data-page="${i}" aria-current="${i===state.i}">${i+1}　${title}</button>`).join('')+
    '<button id="teacher">授课备注</button>');
  $('teacher').onclick=()=>openPanel('授课备注 · 同屏可见','<details><summary>展开讲解</summary>'+course[state.i][2]+'</details>');
}
$('details').onclick=e=>{
  const el=e.target.closest('[data-page]');
  if(el){panel.close();go(+el.dataset.page);}
};
$('menu').onclick=menu;
$('prev').onclick=()=>go(state.i-1);
$('next').onclick=()=>state.i===6?menu():go(state.i+1);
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
  if(['ArrowRight','PageDown'].includes(e.key))go(state.i+1);
  else if(['ArrowLeft','PageUp'].includes(e.key))go(state.i-1);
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
