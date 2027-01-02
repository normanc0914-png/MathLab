'use strict';
const finder=`n = int(input())

for i in range(1, n+1):
    if n % i == 0:
        print(i)`;
function python(template,stdin){
  const key=state.draftKey,previous=state.drafts[key];
  const initial=previous?.example===stdin?previous:{source:previous?.source??template};
  lab=PythonLab.mount($('lab'),{engine,template,stdin,initial,validate:camp.validate,onChange:data=>{
    state.drafts[key]={...data,example:stdin};save();
  }});
}
// The short final row always stays separate from the complete rows.
function arrayPicture({n,a,q,r},fruit=false){
  const width=Math.min(a,n),size=Math.min(64,510/width,265/Math.ceil(n/a));
  return `<div class="arrayBox"><div class="array" style="--cols:${width};--unit:${size}px">`+
    Array.from({length:n},(_,i)=>`<span class="${i>=q*a?'extra':''}">${fruit?apples(1):''}</span>`).join('')+
    `</div></div><strong>${q} 行 × ${a} 个${r?'，另剩 '+r+' 个':'，正好排满'}</strong>`;
}
