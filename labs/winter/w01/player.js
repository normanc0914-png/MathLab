'use strict';
const $=id=>document.getElementById(id);
const key='MathLab:winter:W01:v1';
const state={i:0,j:0,ink:{},apple:[12,2],blocks:[12,3],found:[],level:1,
  work:starters.map(code=>({code,outputs:['','',''],reason:''}))};
try{Object.assign(state,JSON.parse(localStorage.getItem(key)));}catch{}
const engine=PythonLab.runtime();
let lab,frame=0;
let resume=state.frame??([0,1,4,7,10,13][state.i]||0);
state.drafts??={};
state.deals??={};
state.log??=[];
state.compare??=12;
if(state.deal&&!state.frame)state.deals[state.apple.join('-')]=state.deal;
engine.watch((s,label)=>{
  $('preload').textContent=s==='idle'?'预载 Python':s==='loading'?'加载中…':s==='failed'?'重试加载':s==='stopped'||s==='timeout'?'重新加载':'Python 已加载';
  $('preload').disabled=!['idle','failed','stopped','timeout'].includes(s);
  $('preload').title=label;
  $('pyNotice').textContent=s==='failed'?label:'';
  $('pyNotice').hidden=s!=='failed'||frame>=10;
});
$('preload').onclick=engine.load;
function dropLab(){lab?.destroy();lab=null;}
state.i=0;
const main=document.querySelector('main'),screenEl=$('screen'),panel=$('panel');
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24"><path d="${b.dataset.icon}"/></svg>`));
function save(){
  try{localStorage.setItem(key,JSON.stringify({...state,frame:resume}));return true;}
  catch{$('position').textContent='无法保存到浏览器，请下载作品';return false;}
}
function render(){
  const page=frames[frame-1],step=steps[state.i-1];
  $('prev').disabled=!frame;
  $('next').textContent=frame===frames.length?'返回目录':frame?'下一步 →':'开始探索 →';
  $('notes').hidden=$('pen').hidden=!frame;
  $('preload').hidden=frame>=10;
  $('pyNotice').hidden=frame>=10||!$('pyNotice').textContent;
  $('position').innerHTML=!page?'W01　·　课程封面':`<span>${state.i}/5　${step[1]} · ${page.j+1}/${pages[state.i-1].length}</span><div class="progress">${frames.map((_,j)=>'<i class="'+(j<frame?'on':'')+'"></i>').join('')}</div>`;
  screenEl.className=page?'lesson':'winter-cover';
  screenEl.innerHTML=page?`<div class="heading"><div><small>W01　/　${step[1]}</small><h1>${page.title}</h1></div><p>${page.question}</p></div><section id="activity"></section>`:cover();
  if(page)[sharing,sharing,bridge,blocks,compare,equations,rules,quiz,variables,program,program,program,project,project][frame-1]();
  main.scrollTop=0;paintInk();
}
function go(i){
  if(i<0||i>frames.length)return;
  endPen();dropLab();frame=i;
  state.i=frames[i-1]?.stage||0;state.j=frames[i-1]?.j||0;state.draftKey='draft-'+i;
  if(i)resume=i;
  render();save();
}
$('prev').onclick=()=>go(frame-1);
$('next').onclick=()=>frame===frames.length?menu():go(frame+1);
function openPanel(title,html){
  endPen();$('title').textContent=title;$('details').innerHTML=html;
  $('kit').hidden=!!html;panel.classList.toggle('wide',!html);
  panel.showModal();panel.scrollTop=0;
}
$('close').onclick=()=>panel.close();
function menu(){
  openPanel('W01　数字分组大师','<button class="entry" data-page="0">课程封面</button>'+
    steps.map((step,k)=>{
      const start=frames.findIndex(f=>f.stage===k+1)+1;
      return `<button class="entry" data-page="${start}">${k+1}　${step[0]}</button><div class="jump">`+
        pages[k].map(([t],j)=>`<button data-page="${start+j}" aria-pressed="${frame===start+j}">${t}</button>`).join('')+'</div>';
    }).join(''));

}
$('menu').onclick=menu;
$('details').onclick=e=>{
  if(e.target.dataset.page!=null){panel.close();go(+e.target.dataset.page);}
};
$('notes').onclick=()=>{
  const step=[...steps[state.i-1]];step[3]=frames[frame-1].question;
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
  if(['ArrowRight','PageDown'].includes(e.key))go(frame+1);
  else if(['ArrowLeft','PageUp'].includes(e.key))go(frame-1);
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
