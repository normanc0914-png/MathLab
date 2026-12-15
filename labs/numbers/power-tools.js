'use strict';

// A geometric progression with one column per term, regardless of its magnitude.
function growthChart(host,ratio,end) {
  let term=1n;
  const values=[term];
  for (let i=1;i<=end;i++) values.push(term*=ratio);
  host.innerHTML='<div class="result"></div><div class="columns"></div><small>柱高按目标值等比缩放，极小值以细线标记。点击任一列可查看准确数量。</small>';
  const columns=host.querySelector('.columns');
  const buttons=values.map((v,i)=>{
    const btn=document.createElement('button');
    btn.title=power(ratio,i)+' = '+v;
    btn.setAttribute('aria-label',btn.title);
    btn.innerHTML='<div><i style="height:'+Number(v)*100/Number(term)+'%"></i></div><span>'+i+'</span>';
    columns.append(btn);
    return btn;
  });
  return {buttons,paint(index) {
    host.firstChild.textContent='当前 '+power(ratio,index)+' = '+values[index]+'　目标 '+power(ratio,end)+' = '+term;
    buttons.forEach((btn,k)=>{
      btn.setAttribute('aria-pressed',index===k);
      btn.classList.toggle('future',k>index);
    });
  }};
}

// Each button toggles one place without requiring bitwise operators.
function binaryBlocks(host,value,width,change) {
  const fragment=document.createDocumentFragment();
  for (let k=width-1;k>=0;k--) {
    const weight=2**k;
    const on=Math.floor(value/weight)%2===1;
    const button=document.createElement('button');
    button.setAttribute('aria-pressed',on);
    button.innerHTML='<b>'+Number(on)+'</b><span>'+weight+'</span>';
    button.setAttribute('aria-label','权值 '+weight);
    button.onclick=()=>{
      change(value+(on?-weight:weight));
      host.children[width-1-k]?.focus({preventScroll:true});
    };
    fragment.append(button);
  }
  host.replaceChildren(fragment);
}
