'use strict';
const $=id=>document.getElementById(id);
const key='MathLab:grade3:lesson01:v1';
const state={i:0,j:0,ink:{},shown:{},patternIndex:0,ab:[820,130],card:0,pick:[],shape:0,drawings:shapes.map(()=>({paint:[],history:[],checked:false})),
  power:[4,5,9],minus:false,mode:0,group:0,vertical:0,calc:[763,238,'+'],step:0,
  count:0,found:[],selected:[],message:'',home:0};
try{const old=JSON.parse(localStorage.getItem(key));if(old&&stages[old.i])Object.assign(state,old);}catch{}
// Earlier lessons stored just the rocket. Keep its drawing, ink and tool keys.
if(state.paint){
  state.drawings[3]={paint:state.paint,history:state.history||[],checked:!!state.checked};
  delete state.paint;delete state.history;delete state.checked;
}
const drawing=()=>state.drawings[state.shape];
function save(){
  try{localStorage.setItem(key,JSON.stringify(state));}
  catch{$('position').title='本机存储不可用，刷新前请导出工具作品。';}
}
const main=document.querySelector('main'),screenEl=$('screen'),panel=$('panel');
const btnStyle=b=>b.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 24 24"><path d="${b.dataset.icon}"/></svg>`);
document.querySelectorAll('[data-icon]').forEach(btnStyle);
let geo;
function render(){
  const i=state.i,[title,task]=stages[i];
  state.j=[0,state.patternIndex,state.card,state.shape===3?0:'shape'+state.shape,state.mode,state.vertical?'col':'mix'+state.group,state.count,state.home][i];
  state.draftKey='draft-'+i+(i===3&&state.shape!==3?'-'+state.shape:'');
  screenEl.innerHTML=(i?`<div class="heading"><div><strong class="tag">${i===7?'课堂总结':'任务 0'+i}</strong><h1>${title}</h1></div><p>${task}</p></div>`:'')+views[i]();
  $('position').innerHTML=`<span>${i+1} / 8　${title}</span><div class="progress">${stages.map((_,k)=>'<i class="'+(k<=i?'on':'')+'"></i>').join('')}</div>`;
  $('prev').disabled=!i;
  $('next').textContent=i===7?'返回目录':'下一环节 →';
  if($('array'))batteryGrid();
  if($('geometry')){
    if(!geo){
      geo=document.createElement('div');
      MathLabTools.create(geo,'geometry',{storageKey:key+':triangle',initial:[[2,5],[6,1],[10,5]],view:triangleView});
    }
    $('geometry').append(geo);
  }
  if($('rocketGrid'))bindPaint();
  paintInk();
  save();
}
function go(i){
  if(!stages[i])return;
  endPen();state.i=i;render();main.scrollTop=0;
}
function patternRow(n){
  state.patternIndex=n;
  state.ab=patterns[n].map(Math.abs);
  state.patternAnswer=false;
}
function targetPaint(list){
  drawing().history.push(drawing().paint.slice());
  drawing().history=drawing().history.slice(-100);
  drawing().paint=list;drawing().checked=false;
}
function bindPaint(){
  const grid=$('rocketGrid');
  let drag;
  function draw(el){
    if(!el?.dataset.pixel)return;
    const k=+el.dataset.pixel;
    if(drag.add!==drawing().paint.includes(k)){
      drawing().paint=drag.add?[...drawing().paint,k]:drawing().paint.filter(x=>x!==k);
      el.setAttribute('aria-pressed',drag.add);
    }
  }
  grid.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||!e.target.dataset.pixel)return;
    grid.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,add:!drawing().paint.includes(+e.target.dataset.pixel)};
    targetPaint(drawing().paint);draw(e.target);
  };
  grid.onpointermove=e=>{if(drag?.id===e.pointerId)draw(document.elementFromPoint(e.clientX,e.clientY));};
  grid.onlostpointercapture=()=>{if(drag){drag=null;render();}};
  grid.onclick=e=>{
    if(e.detail===0&&e.target.dataset.pixel){
      const k=+e.target.dataset.pixel;
      targetPaint(drawing().paint.includes(k)?drawing().paint.filter(n=>n!==k):[...drawing().paint,k]);render();
    }
  };
}
screenEl.onclick=e=>{
  const button=e.target.closest('[data-do]');
  if(!button)return;
  const [action,arg]=button.dataset.do.split(':'),n=+arg,s=state;
  switch(action){
    case 'go':return go(n);
    case 'pattern':patternRow(4*n);break;
    case 'patternRow':patternRow(n);s.shown['p'+n]=!s.shown['p'+n];break;
    case 'patternReset':patternRow(s.patternIndex);break;
    case 'patternResult':s.patternAnswer=!s.patternAnswer;break;
    case 'show':s.shown[arg]=!s.shown[arg];break;
    case 'card':s.card=n;s.pick=[];s.combined=false;break;
    case 'pick':s.pick=s.pick.includes(n)?s.pick.filter(k=>k!==n):[...s.pick.slice(-1),n];s.combined=false;break;
    case 'combine':s.combined=true;break;
    case 'clearPick':s.pick=[];s.combined=false;break;
    case 'shape':s.shape=n;break;
    case 'clearPaint':targetPaint([]);break;
    case 'correct':targetPaint(target());drawing().checked=true;break;
    case 'backPaint':if(drawing().history.length)drawing().paint=drawing().history.pop();drawing().checked=false;break;
    case 'check':drawing().checked=true;break;
    case 'power':s.power=n?[7,5,3]:[4,5,9];s.minus=!!n;s.mode=0;s.shown.power=false;break;
    case 'mode':case 'vertical':case 'group':case 'count':case 'home':s[action]=n;break;
    case 'sum':s.calc=n?[1203,678,'-']:[763,238,'+'];s.step=0;break;
    case 'step':s.step=n?Math.min(MathLabColumns(...s.calc).length-1,Math.max(0,s.step+n)):0;break;
    case 'vertex':
      s.selected=s.selected.includes(n)?s.selected.filter(k=>k!==n):s.selected.length===3?[n]:s.selected.concat(n);
      s.message='';break;
    case 'review':s.selected=[...s.found[n]].map(Number);s.message='';break;
    case 'record':{
      const id=triangle(s.selected);
      if(!id)s.message='请选择三个不在同一直线上的顶点。';
      else if(s.found.includes(id))s.message='这个三角形已经记录过了。';
      else{s.found.push(id);s.message='已记录，点击下方名称可以回看。';}
      break;
    }
    case 'empty':s.found=[];s.selected=[];s.message='';break;
    case 'deselect':s.selected=[];s.message='';break;
  }
  render();
};
screenEl.oninput=e=>{
  const field=e.target;
  if(!['a','b'].includes(field.id))return;
  state.ab[+(field.id==='b')]=field.valueAsNumber;
  state.patternAnswer=false;
  const tmp=document.createElement('div');
  tmp.innerHTML=pattern();
  field.parentElement.lastChild.textContent=' '+field.value;
  screenEl.querySelectorAll('.segment').forEach((el,i)=>el.replaceWith(tmp.querySelectorAll('.segment')[0]));
  screenEl.querySelector('[data-do=patternResult]').replaceWith(tmp.querySelector('[data-do=patternResult]'));
  save();
};
screenEl.onsubmit=e=>{
  e.preventDefault();
  const f=e.target,[a,b,n]=[...f.querySelectorAll('input')].map(el=>el.valueAsNumber);
  if(f.id==='answer'){
    const [x,y,z]=state.power,r=x+(state.minus?-y:y);
    $('feedback').textContent=a===r&&b===r*z?'正确！':'再数一数排数和每排的数量。';return;
  }
  const minus=f.querySelector('select').selectedIndex===1;
  if(minus&&a<b)return alert('减去的数不能超过原有数量。');
  if(f.id==='groups'){state.power=[a,b,n];state.minus=minus;state.shown.power=false;}
  else{state.calc=[a,b,minus?'-':'+'];state.step=0;}
  render();
};
function openPanel(title,html){
  endPen();
  $('title').textContent=title;$('details').innerHTML=html;
  $('kit').hidden=!!html;panel.classList.toggle('wide',!html);
  panel.showModal();panel.scrollTop=0;
}
$('close').onclick=()=>panel.close();
function menu(){
  openPanel('小复习（1）',stages.map(([title],i)=>`<button class="entry" data-page="${i}" aria-current="${i===state.i}">${i+1}　${title}</button>`).join('')+
    '<small>方向键切换环节，F 全屏。课堂进度和工具作品保存在本机。</small><div class="menu-tools"><button id="teacher">授课备注</button><button id="restart">开始新一轮</button></div>');
  $('teacher').onclick=()=>openPanel('教师提示 · 同屏可见','<h3>'+stages[state.i][0]+'</h3><p>请先让学生独立思考、在纸上练习，再邀请他们讲解。</p><details><summary>展开讲解与参考思路</summary>'+stages[state.i][2]+'</details>');
  $('restart').onclick=()=>{
    if(!confirm('清除本课进度和板书重新开始？工具箱及几何作品会保留。'))return;
    try{localStorage.removeItem(key);}catch{}
    location.reload();
  };
}
$('details').onclick=e=>{
  const el=e.target.closest('[data-page]');
  if(el){panel.close();go(+el.dataset.page);}
};
$('menu').onclick=menu;
$('prev').onclick=()=>go(state.i-1);
$('next').onclick=()=>state.i===7?menu():go(state.i+1);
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
