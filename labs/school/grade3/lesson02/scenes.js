'use strict';
// The illustrations are square tiles, not classification data.
function mosaic(rows,label){
  const colors={R:'#ff6959',Y:'#ffbf30',B:'#3575f6',G:'#0bbca4',N:'#163979'};
  const w=rows[0].length,h=rows.length;
  return `<svg class="mosaic" role="img" aria-label="${label}" viewBox="0 0 ${w*20} ${h*20+2}">`+
    rows.map((row,y)=>[...row].map((c,x)=>c==='.'?'':`<g transform="translate(${20*x} ${20*y})" fill="${colors[c]}">
      <rect y="2" width="19" height="19" rx="3"/><rect y="2" width="19" height="19" rx="3" fill="#152d66" opacity=".26"/>
      <rect width="19" height="19" rx="3"/><path d="M3 2h13" stroke="white" stroke-width="1.4" opacity=".32"/></g>`).join('')).join('')+'</svg>';
}
function home(){
  endPen();onCover=true;
  document.body.classList.add('opening');
  screenEl.className='opening-art';
  screenEl.innerHTML=`<div class="intro"><strong class="tag">校内同步　/　三年级</strong>
    <h1>正方形组成的图形<br><em>——多连块</em></h1><p>小小方块建筑师</p>
    <div class="row"><button data-act="start">开始探索　→</button>${state.started?'<button id="resume">继续上次课堂</button>':''}</div></div>
    <div class="castle"><i>✦</i><i>✦</i><i>✦</i>${mosaic(castle,'彩色正方形搭建的城堡')}</div>`;
  main.scrollTop=0;
}
function gallery(){
  return `<div class="models">${Object.entries(pictures).map(([name,rows])=>`<figure>${mosaic(rows,name)}<figcaption>${name}</figcaption></figure>`).join('')}</div>`;
}
function compareShapes(){
  return `<div class="models pairs">${[['BB'],['B','B'],['B.','.B']].map((rows,k)=>
    `<figure>${mosaic(rows,'图'+(k+1))}<figcaption>${['横着摆','竖着摆','斜着摆'][k]}</figcaption></figure>`).join('')}</div>
    <div class="row"><button id="rotate">↻ 旋转 90°</button><button id="mirror">↔ 翻面比较</button></div>`;
}
function animatePair(flip){
  const figs=screenEl.querySelectorAll('.pairs figure');
  figs[2].hidden=flip;
  const before=flip?['B.','B.','BB']:['BB'];
  const after=flip?['.B','.B','BB']:['B','B'];
  [before,after].forEach((rows,k)=>{
    figs[k].innerHTML=mosaic(rows,'对照图')+'<figcaption>'+(k?'目标图形':'试着变一变')+'</figcaption>';
  });
  const svg=figs[0].querySelector('svg');
  if(!flip)figs[2].querySelector('figcaption').textContent='斜着摆';
  svg.style.transform=flip?'scaleX(-1)':'rotate(90deg)';
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    svg.animate([{transform:'none'},{transform:svg.style.transform}],{duration:950,easing:'ease-in-out'});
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
