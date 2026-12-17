'use strict';
const photo='<img class="scene" src="../../../../assets/courses/lesson09.webp" alt="校园里，小宇拿着蓝色长方形纸，朵朵拿着黄色正方形纸，小机器人在中间">';
const blue='#9ecaff',green='#78dfc5',gold='#ffd369';
const rect=(x,y,w,h,c=blue,cls='')=>`<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const note=(x,y,t)=>`<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle">${t}</text>`;
const line=d=>`<path class="guide" d="${d}" />`;
const svg=inside=>`<svg class="diagram" viewBox="0 0 540 360" role="img" aria-label="${topics[state.i].name}">${inside}</svg>`;
const btn=(id,label)=>`<button data-act="${id}">${label}</button>`;
const range=(id,label,val,max,min=1)=>`<label>${label} <input type="range" data-range="${id}" min="${min}" max="${max}" value="${val}"> <b>${val}</b> cm</label>`;
const formula=t=>t?`<div class="formula">${t}</div>`:'';
function grid(w,h,fill,mode='') {
  const u=Math.min(420/w,262/h),x=285-w*u/2,y=195-h*u/2;
  let s=note(285,y-28,w+' cm')+note(x-37,195,h+' cm');
  for(let k=0;k<w*h;k++){
    const a=x+k%w*u,b=y+Math.floor(k/w)*u;
    const c=typeof fill==='function'?fill(k):fill;
    s+=`<rect data-cell="${k}" x="${a}" y="${b}" width="${u}" height="${u}" fill="${c}" />`;
  }
  if(mode==='shrink') s+=rect(x+w*u,y,u*2,u*h,gold,'shrink');
  if(mode==='edge') s+=rect(x,y,w*u,h*u,'none','edge');
  return svg(s);
}
function paving(j) {
  const {w,h,cells}=state;
  const area=MathLabRectangle.measure(h,w).area;
  const rows=Array(h).fill(w).join(' + ');
  return grid(w,h,k=>!j?(cells.includes(k)?blue:'white'):j===1?(k<w?gold:'white'):Math.floor(k/w)%2?green:blue)
    +(!j?`<div class="row">${btn('row','铺一行')+btn('fill','铺满')+btn('empty','清空')}<b>已铺 ${cells.length} 块</b></div>`:'')
    +(j===5?`<div class="row">${range('w','长',w,8,h)+range('h','宽',h,Math.min(w,5))}</div>`:'')
    +formula(['',`每行 ${w} 块`,`每行 ${w} 块，共 ${h} 行`,rows+' = '+area,`${w} × ${h} = ${area} 平方厘米`,`长方形面积 = 长 × 宽<br>S = a × b = ${w} × ${h} = ${area} cm²`][j]);
}
function example(j) {
  const v=j>=4&&j<=7,h=j===8||j===9;
  let s='<path fill="#bedbff" d="M62 52h156v156h260v104H62z"/>';
  if(v) s=rect(j===5?42:62,52,156,260)+rect(j===5?238:218,208,260,104,green);
  if(h) s=rect(62,52,156,156,green)+rect(62,208,416,104);
  if(j===5)s='<g class="split">'+s+'</g>';
  if(j===10) s+=rect(218,52,260,156,gold);
  s+=note(j===5?120:140,29,3)+note(j===5?199:239,130,3)+note(j===5?368:348,187,5)+note(j===5?518:500,260,2);
  if(j===1) s='<g class="highlight">'+s+'</g>';
  if(j===2||j===3) s+='<circle cx="218" cy="208" r="9" fill="#ff7942"/>';
  if(v&&j!==5) s+=line('M218 208V312');
  if(h) s+=line('M218 208H62');
  if(j>=5&&j<=7||j===10) s+=note(21,182,3+2);
  if(j>=8&&j<=10) s+=note(270,337,3+5);
  if(j===6||j===7) s+=note(140,180,3*5)+note(348,260,5*2);
  if(j===9) s+=note(140,130,3*3)+note(270,260,8*2);
  if(j===5)s='<g class="split">'+s+'</g>';
  if(j===10) s+=note(348,130,'补入');
  const result=3*(3+2)+5*2;
  return svg(s)+(j===3?'<div class="row">'+btn('cut','用此图切割')+btn('draw','画辅助线')+'</div>':'')
    +formula([null,null,null,null,null,'3 + 2 = 5 厘米',`3 × 5 = ${3*5}　　5 × 2 = ${5*2}`,`15 + 10 = ${result} 平方厘米`,'3 + 5 = 8 厘米',`3 × 3 + 8 × 2 = ${3*3+8*2} 平方厘米`,`8 × 5 − 5 × 3 = ${8*5-5*3} 平方厘米`,'15 + 10 = 9 + 16 = 40 − 15'][j]);
}
function diagram(i,j) {
  switch(i) {
    case 1: return '<div class="comic">'+photo+(j>=2?'<b>11 厘米</b>':'')+'</div>';
    case 2: return j===3?'<div class="map">'+['分割与添补','重叠与覆盖','道路与平移','边框与长宽','面积倍数','拼图与周长'].map((v,k)=>`<b>0${k+1}　${v}</b>`).join('')+'</div>':
      [svg(rect(40,50,460,260,'#fcd899')+rect(180,80,180,200,blue)+note(270,180,'课本')+note(95,180,'桌面')),grid(5,3,green),
      svg(rect(20,100,240,160)+rect(310,100,160,160,green)+line('M20 125h25v-25M310 125h25v-25')+note(140,180,'长方形')+note(390,180,'正方形'))][j];
    case 3: return svg(rect(134,45,380,268,j===2?'white':'#ffdc98')+(j<2?rect(144,313,25,36,'#d69458')+rect(478,313,25,36,'#d69458')+note(324,178,'桌面'):'')+
      `<g id="book" transform="translate(${j===1?state.book:[14,85]})">`+rect(0,0,130,180,j===2?'white':blue)+(j<2?rect(0,0,14,180,'#5797ed')+note(72,65,'数学')+rect(45,100,55,55,gold):'')+'</g>');
    case 4: return units(j);
    case 5: return paving(j);
    case 6: {
      const n=j>=3?11:state.side;
      return grid(j?n:5,j?n:3,j>=3?gold:k=>!j&&k%5>=3?gold:green,j===1&&n===3?'shrink':'')+
      (j===1||j===2?'<div class="row">'+range('side','边长',n,8)+'</div>':'')+
      formula(j===2?`正方形面积 = 边长 × 边长<br>S = a × a = ${n*n} cm²`:j===4?`11 × 11 = ${n*n} 平方厘米`:'');
    }
    case 7: return grid(j===2?3:5,3,j?green:'white',j===0?'edge':'')+formula(['周长 = (5 + 3) × 2 = 16 厘米','面积 = 5 × 3 = 15 平方厘米','周长 = 3 × 4 = 12 厘米<br>面积 = 3 × 3 = 9 平方厘米'][j]);
    case 8: return svg([
      '<path fill="#a4ceff" d="M70 55H270V175H470V295H70Z"/>',
      rect(65,55,200,240)+rect(275,175,200,120,green)+line('M270 175V295'),
      rect(70,55,200,240)+rect(270,175,200,120)+rect(270,55,200,120,gold)+note(370,115,'补入'),
      rect(70,55,200,240)+rect(270,175,200,120,green,'move')+line('M270 175H470V295H270'),
      rect(80,35,190,190)+rect(210,135,190,190,green)+rect(210,135,60,90,gold)+note(240,180,'重叠')][j]);
    case 9: return example(j);
    case 10:return '<div class="tree"><strong>组合图形</strong><div><b>分割法</b><b>添补法</b></div>'+(j?'<div><span>画辅助线<br>分成规则图形<br>面积相加</span><span>补齐缺口<br>求完整面积<br>减去补入部分</span></div>':'')+'</div>';
  }
}

// Object and unit square are comparisons of scale, not screen measurements.
function units(j){
  const unit=['1 cm','1 dm','1 m'][j];
  const object=[
    '<path d="M76 290V135a47 47 0 0 1 94 0v155" fill="#ffceaa"/>'+rect(92,108,62,62,'#fff0de'),
    '<circle cx="122" cy="180" r="95" fill="#f3c78b"/><circle cx="122" cy="180" r="74" fill="#fff5e1"/><circle cx="122" cy="180" r="58" fill="#d58e47"/><path d="M192 150q77 28 0 60" fill="none" stroke-width="12"/>',
    rect(12,100,222,145,green)+rect(22,110,202,125,'none')+'<circle cx="123" cy="172" r="31" fill="none"/><path d="M123 110V235"/>'+rect(22,150,45,45,gold)
  ];
  let drawing=object[j]+note(121,320,['指甲盖','杯垫','操场的一角'][j]);
  const n=j?10:1,u=206/n;
  drawing+=note(391,48,unit)+note(391,320,['1 平方厘米','1 平方分米','1 平方米'][j]);
  for(let i=0;i<n*n;i++)drawing+=rect(288+(i%n)*u,72+Math.floor(i/n)*u,u,u,i?blue:gold);
  return svg(drawing)+'<small>图示不按实际大小显示。'+['请用尺子量一量自己的指甲。','黄色小格为 1 平方厘米。','黄色小格为 1 平方分米。'][j]+'</small>';
}
