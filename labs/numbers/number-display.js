'use strict';
const power = (p,e) => p + String(e).replace(/\d/g,d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);

function bars(labels,values,log=false) {
  const scale = x => log ? Math.log1p(x) : x;
  const top = scale(Math.max(...values)) || 1;
  return labels.map((s,k)=>'<div class="band"><span>'+s+'</span><i style="width:'+100*scale(values[k])/top+'%"></i><b>'+values[k]+'</b></div>').join('');
}
