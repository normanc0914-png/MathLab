'use strict';
const $=id=>document.getElementById(id);
const key='MathLab:winter:W01:v1';
const state={i:0,j:0,ink:{},apple:[12,2],blocks:[12,3],found:[],level:1,
  work:starters.map(code=>({code,outputs:['','',''],reason:''}))};
try{Object.assign(state,JSON.parse(localStorage.getItem(key)));}catch{}
let resume=state.i;
state.i=0;
const main=document.querySelector('main'),screenEl=$('screen'),panel=$('panel');
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24"><path d="${b.dataset.icon}"/></svg>`));
function save(){
  try{localStorage.setItem(key,JSON.stringify({...state,i:resume}));return true;}
  catch{$('position').textContent='无法保存到浏览器，请下载作品';return false;}
}
function render(){
  const i=state.i,step=steps[i-1];
  $('prev').disabled=!i;
  $('next').textContent=i===5?'返回目录':i?'下一环节 →':'开始探索 →';
  $('notes').hidden=$('pen').hidden=!i;
  $('position').innerHTML=!i?'W01　·　课程封面':`<span>${i} / 5　${step[0]}</span><div class="progress">${steps.map((_,j)=>'<i class="'+(j<i?'on':'')+'"></i>').join('')}</div>`;
  screenEl.className=i?'lesson':'winter-cover';
  screenEl.innerHTML=i?`<div class="heading"><div><small>W01　/　${step[1]}</small><h1>${step[0]}</h1></div><p>${step[3]}</p></div><section id="activity"></section>`:cover();
  if(i)[sharing,blocks,rules,program,project][i-1]();
  main.scrollTop=0;paintInk();
}
function go(i){
  if(i<0||i>5)return;
  endPen();state.i=i;state.draftKey='draft-'+i;
  if(i)resume=i;
  render();save();
}
$('prev').onclick=()=>go(state.i-1);
$('next').onclick=()=>state.i===5?menu():go(state.i+1);
function openPanel(title,html){
  endPen();$('title').textContent=title;$('details').innerHTML=html;
  $('kit').hidden=!!html;panel.classList.toggle('wide',!html);
  panel.showModal();panel.scrollTop=0;
}
$('close').onclick=()=>panel.close();
function menu(){
  openPanel('W01　数字分组大师',['课程封面',...steps.map(s=>s[0])].map((t,i)=>
    `<button class="entry" data-page="${i}" aria-current="${i===state.i}">${i}　${t}</button>`).join(''));
}
$('menu').onclick=menu;
$('details').onclick=e=>{
  if(e.target.dataset.page!=null){panel.close();go(+e.target.dataset.page);}
};
$('notes').onclick=()=>{
  const step=steps[state.i-1];
  openPanel('教师讲稿 · 同屏可见','<details><summary>展开本环节讲稿</summary>'+
    ['建议时间','课堂提问','预计回答','常见错误与引导','小结'].map((label,i)=>'<p><b>'+label+'</b>　'+step[i+2]+'</p>').join('')+'</details>');
};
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
