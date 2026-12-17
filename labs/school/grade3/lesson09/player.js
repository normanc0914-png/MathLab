'use strict';
const $=id=>document.getElementById(id);
const key='MathLab:grade3:lesson09:v2';
const state={i:0,j:0,w:5,h:3,side:3,cells:[],book:[14,85],ink:{}};
let saved;
try { saved=JSON.parse(localStorage.getItem(key)); } catch {}
function save(){
  if(!state.i)return;
  try {localStorage.setItem(key,JSON.stringify(state));}
  catch {$('position').title='浏览器存储不可用，本次记录只保留到关闭页面。';}
}
const main=document.querySelector('main');
const screenEl=$('screen');
const panel=$('panel');
for(const button of document.querySelectorAll('[data-icon]')){
  button.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24"><path d="${button.dataset.icon}"/></svg>`);
}
function render(){
  const {i,j}=state,t=topics[i],count=t.lines.length;
  const text=t.lines[j].split('｜');
  const tag=i===1?'情境导入':i===2?'知识导引':i===3?'具体操作':i===4?'面积单位':i===5?['摆一摆','数一数','数一数','写加法','写乘法','找规律'][j]:i===6?'公式推导':i===7?'比较观察':i===8?'方法一':i===9?'典题精讲':'思维导图';
  screenEl.className=i?'slide':'cover';
  screenEl.innerHTML=i?`<div class="copy"><strong class="tag">${tag}　·　${j+1} / ${count}</strong><h1>${t.name}</h1>
  <p class="${i===1?'speech':''}">${text.length>1?'<b>'+text[0]+'</b><br>':''}${text.at(-1)}</p>
  ${i===9&&j>3?'<small>求纸片面积 · 边长单位为厘米</small>':''}
  </div><div class="visual">${diagram(i,j)}</div>`:
  `<div class="art">${photo}</div><div class="copy"><strong class="tag">三年级　/　第 09 讲</strong>
  <h1>长方形<span>与</span><br>正方形</h1><p>从一张彩纸出发，探索面积的秘密。</p>
  <div class="row">${btn('start','开始上课　→')}${saved?.i?btn('resume','继续上次课堂'):''}</div></div>`;
  if(i===3&&j===1) dragBook();
  $('prev').disabled=!i;
  $('next').textContent=!i?'开始上课 →':i===topics.length-1&&j===count-1?'完成回顾':j===count-1?'下一环节 →':'下一步 →';
  $('position').innerHTML=`<span>${i?i+' / '+(topics.length-1)+'　'+t.name:'第 09 讲　·　面积专题'}</span><div class="progress">${topics.slice(1).map((_,k)=>`<i class="${k<i?'on':''}"></i>`).join('')}</div>`;
  main.scrollTop=0;
  paintInk();
}
function go(i,j=0){
  if(!topics[i]||!topics[i].lines[j])return;
  endPen();
  if(!i&&state.i)saved=JSON.parse(JSON.stringify(state));
  Object.assign(state,{i,j});
  render();
  if(i)save();
}
function start(){
  if(saved?.i){
    if(!confirm('从头开始会重置教学进度和板书，保留工具箱作品。继续吗？'))return;
    Object.assign(state,{w:5,h:3,side:3,cells:[],book:[14,85],ink:{}});
    for(const k of Object.keys(undone))delete undone[k];
  }
  go(1);
}
function step(d){
  if(!state.i&&d>0)return start();
  const {i,j}=state;
  if(topics[i].lines[j+d])go(i,j+d);
  else if(d<0&&i)go(i-1,topics[i-1].lines.length-1);
  else if(d>0&&i<topics.length-1)go(i+1);
  else if(d>0)menu();
}
$('prev').onclick=()=>step(-1);
$('next').onclick=()=>step(1);
function dragBook(){
  const b=$('book');
  let start;
  const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(b.ownerSVGElement.getScreenCTM().inverse());
  b.onpointerdown=e=>{
    b.setPointerCapture(e.pointerId);
    const p=point(e);
    start=[p.x-state.book[0],p.y-state.book[1]];
  };
  b.onpointermove=e=>{
    if(!b.hasPointerCapture(e.pointerId))return;
    const p=point(e);
    state.book=[Math.max(0,Math.min(410,p.x-start[0])),Math.max(0,Math.min(180,p.y-start[1]))];
    b.setAttribute('transform','translate('+state.book+')');
  };
  b.onlostpointercapture=save;
}
screenEl.onclick=e=>{
  const action=e.target.dataset.act;
  if(action==='resume'){Object.assign(state,saved);return go(state.i,state.j);}
  if(action==='start')return start();
  if(action==='cut')return openTools('sample');
  if(action==='draw')return $('pen').click();
  if(state.i!==5||state.j!==0)return;
  const n=Number(e.target.dataset.cell);
  const cells=new Set(state.cells);
  if(Number.isInteger(n)) cells.has(n)?cells.delete(n):cells.add(n);
  else if(action==='empty')cells.clear();
  else if(['fill','row'].includes(action)){
    for(let k=0;k<state.w*state.h;k++){
      if(cells.has(k))continue;
      cells.add(k);
      if(action==='row'&&(k+1)%state.w===0)break;
    }
  }else return;
  state.cells=[...cells];
  screenEl.querySelector('.visual').innerHTML=paving(0);
  save();
};
screenEl.oninput=e=>{
  const name=e.target.dataset.range;
  if(!name)return;
  state[name]=Number(e.target.value);
  if(name!=='side')state.cells=[];
  const temp=document.createElement('div');
  temp.innerHTML=diagram(state.i,state.j);
  for(const css of ['.diagram','.formula']){
    const el=screenEl.querySelector(css);
    if(el)el.replaceWith(temp.querySelector(css));
  }
  e.target.nextElementSibling.textContent=state[name];
  for(const input of screenEl.querySelectorAll('input')){
    const match=temp.querySelector('[data-range="'+input.dataset.range+'"]');
    input.max=match.max;input.min=match.min;
  }
  save();
};
function openPanel(title,content){
  endPen();
  $('title').textContent=title;
  $('kit').hidden=!!content;
  $('details').innerHTML=content;
  panel.classList.toggle('wide',!content);
  panel.showModal();
  panel.scrollTop=0;
}
$('close').onclick=()=>panel.close();
panel.onclose=()=>{$('details').replaceChildren();};
function menu(){
  openPanel('课堂目录 · 第一阶段',topics.map((t,n)=>`<button class="entry" data-page="${n}" aria-current="${state.i===n}">${n||'封面'}　${t.name}<small>${t.min?t.min+' 分钟':''}</small></button>`).join('')+
  '<hr><div class="row">'+btn('restart','重演本环节')+btn('reset','清除课堂记录')+'</div><small>方向键或空格逐步演示，PageUp / PageDown 换环节，F 全屏。记录保存在本机。</small>');
}
$('menu').onclick=menu;
$('details').onclick=e=>{
  const el=e.target.closest('button');
  if(!el)return;
  if(el.dataset.act==='reset'){
    if(!confirm('清除本课进度、板书和本课工具作品？'))return;
    try{
      for(const k of Object.keys(localStorage))if(k===key||k.startsWith('MathLab:math:1:'+key+':'))localStorage.removeItem(k);
    }catch{}
    location.reload();return;
  }
  panel.close();
  go(el.dataset.act==='restart'?state.i:Number(el.dataset.page));
};
$('teacher').onclick=()=>{
  const t=topics[state.i];
  openPanel('教师提示 · 同屏可见',`<h3>${t.name}　${t.min?t.min+' 分钟':''}</h3><p>${t.tip}</p><h3>课堂提问</h3><p>${t.ask}</p><h3>易错点</h3><p>${coaching[state.i][0]}</p><h3>引导下一步</h3><p>${coaching[state.i][1]}</p><details><summary>展开参考答案</summary><p>${t.answer}</p></details>`);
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
  if(panel.open||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.target.matches('input,select,textarea'))return;
  switch(e.key){
    case 'ArrowRight':case ' ':step(1);break;
    case 'ArrowLeft':step(-1);break;
    case 'PageDown':go(state.i+1);break;
    case 'PageUp':go(state.i-1);break;
    case 'f':case 'F':full();break;
    case 'Escape':leave();endPen();break;
    default:return;
  }
  e.preventDefault();
});
const kits=new Map();
const choice=$('choice');
for(const [k,name] of Object.entries({sample:'例 1 · 题图切割',...MathLabTools.names}))choice.add(new Option(name,k));
function showTool(){
  const id=choice.value;
  if(!kits.has(id)){
    const host=document.createElement('div');
    $('work').append(host);
    const options={storageKey:key+':'+id};
    if(id==='sample')options.initial={pieces:[[[4,2],[7,2],[7,5],[12,5],[12,7],[4,7]]],labels:[[5.5,1.55,3],[7.5,3.5,3],[9.5,4.55,5],[12.5,6,2]].map(([x,y,n])=>({at:[x,y],text:String(n),on:-1}))};
    const api=MathLabTools.create(host,id==='sample'?'cut':id,options);
    if(id==='sample')host.querySelector('[data-mode=slice]').click();
    kits.set(id,{api,host});
  }
  kits.forEach(({host},k)=>host.hidden=k!==id);
}
function openTools(id){
  choice.value=id;
  $('stats').checked=false;
  openPanel('数学工具箱','');
  showTool();
}
choice.onchange=showTool;
$('tools').onclick=()=>openTools(state.i===9?'sample':'cut');
$('export').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([kits.get(choice.value).api.exportJSON()],{type:'application/json'}));
  a.download='MathLab-'+choice.value+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
};
$('import').onclick=()=>$('file').click();
$('file').onchange=async e=>{
  const file=e.target.files[0],tool=kits.get(choice.value).api;
  e.target.value='';
  if(!file)return;
  try{if(file.size>6000000)throw Error();tool.importJSON(await file.text());}
  catch{alert('请检查是否选择了同一工具的 JSON 作品，文件需小于 6 MB。');}
};
