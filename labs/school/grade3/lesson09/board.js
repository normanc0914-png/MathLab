'use strict';
const ink=$('ink'),svgNS=ink.namespaceURI;
let draft=false,stroke;
const pageKey=()=>draft?(state.draftKey||'draft'):state.i+'-'+state.j;
const marks=()=>state.ink[pageKey()]??=[];
const undone={};
const redoStack=()=>undone[pageKey()]??=[];
function paintInk(){
  ink.replaceChildren();
  for(const [index,m] of marks().entries()){
    const node=document.createElementNS(svgNS,m.type==='文字'?'text':'polyline');
    node.dataset.index=index;
    const [a,b]=m.points;
    if(m.type==='文字'){
      node.setAttribute('x',a[0]);node.setAttribute('y',a[1]);
      node.setAttribute('font-size',22+m.size*2);
      node.setAttribute('fill',m.color);
      node.textContent=m.text;
    }else{
      let points=m.points;
      if(m.type==='箭头'&&b){
        const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
        const head=t=>[b[0]-20*Math.cos(angle+t),b[1]-20*Math.sin(angle+t)];
        points=[a,b,head(.5),b,head(-.5)];
      }
      node.setAttribute('points',points.join(' '));
      node.setAttribute('stroke',m.color);
      node.setAttribute('fill','none');
      node.setAttribute('stroke-width',m.size*(m.type==='荧光笔'?5:1));
      if(m.type==='虚线')node.setAttribute('stroke-dasharray','12 10');
      if(m.type==='荧光笔')node.setAttribute('opacity','.35');
    }
    ink.append(node);
  }
}
function draftMode(on){
  draft=on;ink.classList.toggle('draft',on);
  $('blank').textContent=on?'返回题面':'草稿板';paintInk();
}
function endPen(){
  stroke=null;
  $('pens').hidden=true;
  $('pen').setAttribute('aria-pressed','false');
  ink.classList.remove('active');draftMode(false);
}
$('pen').onclick=()=>{
  if(!$('pens').hidden)return endPen();
  $('pens').hidden=false;
  $('pen').setAttribute('aria-pressed','true');ink.classList.add('active');
};
$('end').onclick=endPen;
$('blank').onclick=()=>draftMode(!draft);
function point(e){
  const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(ink.getScreenCTM().inverse());
  return [Math.round(x),Math.round(y)];
}
ink.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  const type=$('brush').value;
  if(type==='橡皮擦'){
    if(e.target!==ink){marks().splice(+e.target.dataset.index,1);redoStack().length=0;paintInk();save();}
    return;
  }
  const text=type==='文字'?prompt('输入文字或数字'):'';
  if(type==='文字'&&!text)return;
  const m={points:[point(e)],type,text,color:$('color').value,size:+$('size').value};
  marks().push(m);redoStack().length=0;
  if(!text){stroke=m;ink.setPointerCapture(e.pointerId);}
  paintInk();save();
};
ink.onpointermove=e=>{
  if(!stroke||!ink.hasPointerCapture(e.pointerId))return;
  const p=stroke.points;
  if(['画笔','荧光笔'].includes(stroke.type))p.push(point(e));else p[1]=point(e);
  paintInk();
};
ink.onlostpointercapture=()=>{stroke=null;save();};
$('undo').onclick=()=>{if(marks().length)redoStack().push(marks().pop());paintInk();save();};
$('redo').onclick=()=>{if(redoStack().length)marks().push(redoStack().pop());paintInk();save();};
$('wipe').onclick=()=>{redoStack().length=0;marks().length=0;paintInk();save();};
render();
new ResizeObserver(()=>ink.style.setProperty('--height',screenEl.offsetHeight+'px')).observe(screenEl);
