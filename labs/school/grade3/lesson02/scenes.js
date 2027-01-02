'use strict';
// The illustrations are square tiles, not classification data.
function mosaic(rows,label){
  const colors=label in pictures?brickColors:{...brickColors,N:'#163979'};
  const w=rows[0].length,h=rows.length;
  return `<svg class="mosaic" role="img" aria-label="${label}" viewBox="0 0 ${w*20} ${h*20+2}">`+
    rows.map((row,y)=>[...row].map((c,x)=>c==='.'?'':`<g data-brick="${c}" transform="translate(${20*x} ${20*y})" fill="${colors[c]}">
      <rect y="2" width="19" height="19" rx="3"/><rect y="2" width="19" height="19" rx="3" fill="#152d66" opacity=".26"/>
      <rect width="19" height="19" rx="3"/><path d="M3 2h13" stroke="white" stroke-width="1.4" opacity=".32"/></g>`).join('')).join('')+'</svg>';
}
function home(){
  endPen();onCover=true;
  document.body.classList.add('opening');
  $('prev').disabled=true;
  $('prev').textContent='← 上一环节';
  $('position').textContent='第 02 讲　·　课程封面';
  $('next').textContent='开始探索 →';
  screenEl.className='opening-art';
  screenEl.innerHTML=`<div class="intro"><strong class="tag">校内同步　/　三年级</strong>
    <h1>正方形组成的图形<br><em>——多连块</em></h1><p>小小方块建筑师</p>
    <div class="row"><button data-act="start">开始探索　→</button>${state.started?'<button id="resume">继续上次课堂</button>':''}</div></div>
    <div class="castle"><i>✦</i><i>✦</i><i>✦</i>${mosaic(castle,'彩色正方形搭建的城堡')}</div>`;
  main.scrollTop=0;
}
function gallery(){
  return `<div class="models">${Object.entries(pictures).map(([name,rows],i)=>`<figure data-picture="${i}">${mosaic(rows,name)}<figcaption>${name}</figcaption></figure>`).join('')}</div>`;
}
function compareShapes(){
  return `<div class="models pairs">${[['BB'],['B','B'],['B.','.B']].map((rows,k)=>
    `<figure>${mosaic(rows,'图'+(k+1))}<figcaption>${['横着摆','竖着摆','斜着摆'][k]}</figcaption></figure>`).join('')}</div>
    <div class="row"><button id="rotate">↻ 旋转 90°</button><button id="mirror">↔ 翻面比较</button>
    <button class="primary" id="transform" disabled>变换</button></div>`;
}
function preparePair(mode){
  const flip=mode==='mirror';
  for(const id of ['rotate','mirror'])$(id).setAttribute('aria-pressed',id===mode);
  $('transform').disabled=false;
  $('transform').textContent='变换';
  const before=flip?['B.','B.','BB']:['BB'];
  document.querySelector('.pairs').innerHTML=`<figure>${mosaic(before,'原图')}<figcaption>原图</figcaption></figure>
    <figure><div class="predict">?</div><figcaption>猜一猜，变成什么样？</figcaption></figure>`;
}
function animatePair(){
  const flip=$('mirror').getAttribute('aria-pressed')==='true';
  const [origin,target]=screenEl.querySelectorAll('.pairs figure');
  const svg=origin.querySelector('svg').cloneNode(true);
  svg.setAttribute('aria-label','变换后的图形');
  target.replaceChildren(svg,document.createElement('figcaption'));
  target.lastChild.textContent=flip?'左右翻面':'顺时针旋转 90°';
  svg.style.transform=flip?'scaleX(-1)':'rotate(90deg)';
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    svg.animate([{transform:'none'},{transform:svg.style.transform}],{duration:1100,easing:'ease-in-out'});
  $('transform').textContent='再变一次';
}
function illustration(pieces,w,h){
  const colors=['B','G','Y','R','N','B'];
  const rows=Array.from({length:h},()=>Array(w).fill('.'));
  pieces.forEach(({cells,color})=>cells.forEach(([x,y])=>rows[y][x]=colors[color%6]));
  return mosaic(rows.map(r=>r.join('')),'参考摆法');
}
function reference(i){
  if(i===5){
    const s=current.api.getState(),pieces=MathLabPoly.solve(s);
    return pieces?illustration(pieces,s.w,s.h)+'<p>沿边检查一圈，再看中间。每格都恰好盖了一次。</p>':
      '<p>S 型无法单独铺满。程序已试遍所有方向和放法。你试过的摆法在哪儿留下了空格？</p>';
  }
  let visual='';
  if(i>=2&&i<=4){
    visual='<div class="atlas">'+MathLabPoly.catalog[i+1].map(({cells,name},k)=>
      '<div>'+illustration([{cells,color:k%5}],1+Math.max(...cells.map(c=>c[0])),1+Math.max(...cells.map(c=>c[1])))+name+'</div>').join('')+'</div>';
  }
  return visual+'<p>'+course[i][2]+'</p>';
}

// Same order and colors as the workbench swatches.
const brickColors={B:'#3374ed',G:'#06a78e',Y:'#f89a29',N:'#9155df',R:'#ed5571'};
const brickNames={B:'蓝',G:'绿',Y:'橙',N:'紫',R:'红'};
const pictureNames=Object.keys(pictures);
function counts(name){
  const result={};
  for(const tile of pictures[name].join(''))if(tile!=='.')result[tile]=(result[tile]||0)+1;
  return result;
}
function total(name){
  return Object.values(counts(name)).reduce((a,b)=>a+b,0);
}
function revealCount(button){
  button.textContent=button.textContent==='?'?button.dataset.count:'?';
  if(button.dataset.group){
    for(const tile of $('sample').querySelectorAll('[data-brick]'))
      tile.style.opacity=button.textContent==='?'||tile.dataset.brick===button.dataset.group?1:.18;
  }
}
function showSample(){
  const i=state.picture||0,name=pictureNames[i];
  const terms=Object.entries(counts(name)).map(([c,n])=>
    `<label><span style="color:${brickColors[c]}">■ ${brickNames[c]}</span><button data-group="${c}" data-count="${n}">?</button></label>`);
  $('sample').innerHTML=`<div class="row">${tabs('picture',pictureNames,i)}</div>${mosaic(pictures[name],name)}
    <div class="sum">${terms.join(' + ')} = <label>总数<button data-count="${total(name)}">?</button></label></div>
    <small>点问号核对每组和总数</small><button id="addArt">两个图案相加 →</button>`;
}
function addition(){
  const select=(pos,k)=>`<div><select aria-label="${pos}边图案">${pictureNames.map((n,i)=>`<option ${i===k?'selected':''}>${n}</option>`).join('')}</select><div></div></div>`;
  const i=state.picture||0;
  openPanel('两个图案一共用了多少格？',`<div id="pictureSum">${select('左',i)} + ${select('右',(i+1)%3)} = <button data-count>?</button></div>`);
  const box=$('pictureSum');
  function refresh(){
    let sum=0;
    for(const input of box.querySelectorAll('select')){
      const name=input.value,n=total(name);
      sum+=n;
      input.nextElementSibling.innerHTML=mosaic(pictures[name],name)+`<button data-count="${n}">?</button>`;
    }
    const result=box.lastElementChild;
    result.dataset.count=sum;
    result.textContent='?';
  }
  box.onchange=refresh;
  box.onclick=e=>{if(e.target.matches('[data-count]'))revealCount(e.target);};
  refresh();
}
