'use strict';
(() => {
const put=(id,text)=>$(id).textContent=text;
const html=(id,text)=>$(id).innerHTML=text;
const large=value=>{
  const text=String(value);
  return text.length<=36?text:'<details><summary>'+text.slice(0,10)+'…'+text.slice(-6)+'（'+text.length+' 位）</summary>'+text+'</details>';
};
const zeroNote=(a,b)=>a===0n && b===0n?'　0⁰ 需特殊约定。此处按空乘积取 1。':'';

// Mixed ranges and zero exponents require different validation per field.
const bounds=(min,max)=>typeof max==='bigint'?min+' 起，最多 60 位':min+'～'+max;
function fields(id,spec,update) {
  const box=$(id).querySelector('.fields');
  box.innerHTML='<div class="row">'+spec.map(([label,value,min,max])=>
    '<label>'+label+' <input inputmode="numeric" value="'+value+'" aria-describedby="'+id+'Error"> <small>'+bounds(min,max)+'</small></label>').join('')+
    '</div><div class="error" id="'+id+'Error" role="alert"></div>';
  const inputs=[...box.querySelectorAll('input')];
  function read() {
    let error='';
    const values=inputs.map((input,k)=>{
      const [label,,min,max]=spec[k];
      const text=input.value.trim();
      const v=/^\d+$/.test(text) && text.length<=String(max).length+12?BigInt(text):-1n;
      const invalid=v<min || v>max;
      input.setAttribute('aria-invalid',invalid);
      if (invalid) error=label+' 请输入 '+bounds(min,max)+' 的整数。';
      return v;
    });
    put(id+'Error',error);
    update(error?null:values);
  }
  inputs.forEach(el=>el.oninput=read);
  read();
  return {inputs,read};
}
const growth=player('growth');
fields('growth',[['底数',2,1,10],['指数',4,0,12]],values=>{
  growth();
  clear('growthView');
  if (!values) return;
  const chart=growthChart($('growthView'),values[0],Number(values[1]));
  growth(chart.buttons.length-1,chart.paint);
  chart.buttons.forEach((btn,k)=>btn.onclick=()=>growth.seek(k));
});

const tower=player('tower');
const cachedPowers=[];
let towerBase=null, target=null;
function rebuild() {
  tower();
  clear('chain','assembled');
  if (towerBase===null || target===null) return;
  const rows=doubling(towerBase,target,cachedPowers);
  html('chain',rows.map(({e,value,chosen})=>'<div class="node '+(chosen?'selected':'')+'"><strong>'+power(towerBase,e)+
    '</strong><span>'+(chosen?'✓ 选用':'备用')+'</span><div>'+large(value)+'</div><small>'+
    (e===1?'起点 · 底数':'来自 '+power(towerBase,e/2)+' 的平方')+'</small></div>').join(''));
  tower(rows.length-1,k=>{
    [...$('chain').children].forEach((node,i)=>node.classList.toggle('pending',i>k));
    const row=rows[k];
    const ready=row.e*2>target;
    const node=$('chain').children[k];
    if ($('chain').scrollWidth>$('chain').clientWidth) {
      $('chain').scrollLeft+=node.getBoundingClientRect().left-$('chain').getBoundingClientRect().left-32;
    }
    html('assembled','平方 '+k+' 次　从 1 累乘 '+row.acc+' 次　'+(ready?power(towerBase,target):'当前乘积')+' = '+large(row.product)+
      (ready && k<rows.length-1?'　目标已完成，后面仅演示继续倍增。':''));
  });
}
fields('tower',[['底数',2,1,100]],values=>{towerBase=values?.[0]??null; rebuild(); if (target!==null) showSplit(target);});
function showSplit(n) {
  const selected=[128,64,32,16,8,4,2,1].filter(w=>Math.floor(n/w)%2);
  const a=towerBase??'a';
  put('decomp',n+' = '+n.toString(2)+'₂　'+(n?selected.join(' + '):'空选择')+'　'+power(a,n)+' = '+
    (n?selected.map(w=>power(a,w)).join(' × '):'1（空乘积）'));
}
const bitReset=rangeInput('bits',0,255,[0,5,13,32,63,255],n=>{
  clear('bitTiles','division','decomp');
  target=$('bits').querySelector('input').getAttribute('aria-invalid')==='true'?null:n;
  rebuild();
  if (target===null) return;
  binaryBlocks($('bitTiles'),n,8,v=>{
    $('bits').querySelector('input').value=v;
    bitReset();
  });
  showSplit(n);
  const lines=[];
  for (let v=n;v;v=Math.floor(v/2)) lines.push('<span>'+v+' ÷ 2 = '+Math.floor(v/2)+' 余 <b>'+v%2+'</b></span>');
  html('division',lines.join('') || '0 的二进制表示就是 0。');
},13,'目标指数');

const sim=player('sim');
const small=[['底数 a',2,0,100],['指数 b',13,0,255]];
const totals=f=>'平方 '+f.square+'　累乘 '+f.acc+'　总乘法 '+f.total+'　循环 '+f.loops;
const simulator=fields('sim',small,values=>{
  sim();
  clear('simState','past');
  if (!values) return;
  const [a,b]=values;
  const {log,rounds}=runPower(a,b);
  const indexes=$('unit').selectedIndex?rounds:log.map((_,k)=>k);
  const rows=log.map((f,k)=>'<tr><td>'+k+'</td><td>'+f.note+'</td><td>'+large(f.a)+'</td><td>'+f.b+'</td><td>'+large(f.ans)+'</td></tr>');
  sim(indexes.length-1,k=>{
    const index=indexes[k], f=log[index];
    const binary=f.b.toString(2);
    const digit=f.b ? '　最低位权值 '+(2**(b.toString(2).length-binary.length)) : '';
    const focus=f.b?binary.slice(0,-1)+'<mark>'+binary.slice(-1)+'</mark>':'0';
    html('simState','<div class="result">'+power(a,b)+'　'+f.note+zeroNote(a,b)+'<div class="registers"><div>a<br>'+large(f.a)+
      '</div><div>b<br>'+f.b+' = '+focus+'₂'+digit+'</div><div>ans<br>'+large(f.ans)+'</div></div>'+totals(f)+
      (rounds.includes(index)?'<br>轮次边界 · ans × aᵇ = '+power(a,b)+' = '+large(log.at(-1).ans):'')+'</div>');
    html('past','<table><tr><th>步</th><th>动作</th><th>a</th><th>b</th><th>ans</th></tr>'+rows.slice(0,index+1).join('')+'</table>');
    $('past').scrollTop=$('past').scrollHeight;
  });
});
$('unit').onchange=simulator.read;

const modes=['plain','rec','loop'];
const labels=['普通连乘','递归快速幂','循环快速幂'];
const keys=['total','square','acc','loops','calls','depth'];
rangeInput('arena',0,1000000000,[0,13,32,1000,1000000000],n=>{
  clear('costs');
  $('measure').onchange=$('log').onchange=null;
  if ($('arena').querySelector('input').getAttribute('aria-invalid')==='true') return;
  const b=BigInt(n), actual=n<=1000;
  const rows=modes.map(mode=>actual?runPower(2n,b,mode,null,false).cost:powerEstimate(b,mode));
  function show() {
    const key=keys[$('measure').selectedIndex];
    html('costs','<p>'+(actual?'实际执行计数 · 底数 2':'公式推算 · 指数超过 1000，不生成完整整数')+
      ($('log').checked?'　柱长按 log(1 + 次数) 缩放':'')+'</p>'+bars(labels,rows.map(r=>r[key]),$('log').checked)+
      '<div class="scroll"><table><tr><th>算法</th>'+[...$('measure').options].map(o=>'<th>'+o.text+'</th>').join('')+'</tr>'+
      rows.map((r,i)=>'<tr><th>'+labels[i]+'</th>'+keys.map(k=>'<td>'+r[k]+'</td>').join('')+'</tr>').join('')+'</table></div>');
  }
  $('measure').onchange=$('log').onchange=show;
  show();
},13,'指数 b');

function plot(a,m) {
  const {values,start,period}=residueSeries(a,m);
  const bars=values.map((v,i)=>{
    const height=Number(v*100n/m);
    return '<div class="'+(period && i>=start?'cycle':'')+'"><span>'+v+'</span><i style="height:'+Math.max(2,height)+'px"></i><small>b='+i+'</small></div>';
  });
  html('curve','<div class="residues">'+bars.join('')+'</div><p>'+(period?
    '从 b = '+start+' 起循环，周期为 '+period+'。'+(start?'前 '+start+' 项为非周期部分。':'从第 0 项就开始循环。')+'绿色柱表示一个完整周期。':
    '仅展示前 32 项，尚未观察到余数重复。')+' 柱高相对模数缩放，0 用短线表示。</p>');
}
const equation=(x,y,m,r)=>x+' × '+y+' = '+x*y+'，除以 '+m+' 余 '+r;
const big=10n**60n-1n;
fields('modulo',[['底数 a',2,0,big],['指数 b',13,0,big],['模数 m',7,1,big]],values=>{
  clear('modResult','curve','modStats','fastLog','slowLog');
  $('modCompare').hidden=!values;
  if (!values) return;
  const [a,b,m]=values;
  const {log,cost,ans}=runPower(a,b,'mod',m);
  put('modResult',power(a,b)+' mod '+m+' = '+ans+zeroNote(a,b));
  plot(a,m);
  put('modStats','普通连乘 '+b+' 次（公式）　快速幂 '+cost.total+' 次（实测）。初始余数为 '+1n%m+'，底数取模为 '+a%m+'。');
  const entries=[];
  log.forEach((f,k)=>{
    if (!['square','acc','halve'].includes(f.key)) return;
    const prev=log[k-1];
    const square=f.key==='square';
    const msg=f.key==='halve'?'指数减半':equation(square?prev.a:prev.ans,prev.a,m,square?f.a:f.ans);
    entries.push('<div>'+msg+'　a = '+f.a+'，b = '+f.b+'，ans = '+f.ans+'</div>');
  });
  html('fastLog',entries.join('') || '指数为 0，无需乘法。');
  // Seek to any page using only modular powers; each visible ordinary step is then executed.
  const last=b?(b-1n)/12n*12n:0n;
  function page(from) {
    const lines=[];
    let r=runPower(a,from,'mod',m,false).ans;
    for (let k=from;k<b && k<from+12n;k++) {
      const next=r*(a%m)%m;
      lines.push('<div>第 '+(k+1n)+' 次 · '+equation(r,a%m,m,next)+'</div>');
      r=next;
    }
    html('slowLog',lines.join('') || '指数为 0，无需乘法。');
    $('prev').disabled=!from;
    $('next').disabled=$('last').disabled=from===last;
    $('prev').onclick=()=>page(from-12n);
    $('next').onclick=()=>page(from+12n);
    $('last').onclick=()=>page(last);
  }
  page(0n);
});

const program=player('program');
let source='';
bindCopy(()=>source);
const programFields=fields('program',[...small,['模数 m',7,1,46340]],values=>{
  program();
  clear('notice','vars','code','stack','safe');
  $('copy').disabled=true;
  if (!values) return;
  const [a,b,m]=values;
  const mode=$('algo').value, python=$('lang').selectedIndex===1;
  const {log,ans}=runPower(a,b,mode,m);
  if (!python && ans>2147483647n) {
    put('safe','结果超出 C++98 示例的安全范围，请减小输入或切换到 Python。');
    return;
  }
  source=displaySource(powerSource(mode,python,a,b,m));
  $('copy').disabled=false;
  put('safe',zeroNote(a,b));
  program(log.length-1,k=>{
    const f=log[k];
    const active=$('code').querySelector('[data-key="'+f.key+'"]');
    $('code').querySelector('.active')?.classList.remove('active');
    active.classList.add('active');
    const pre=$('code').parentElement;
    pre.scrollTop+=active.getBoundingClientRect().top-pre.getBoundingClientRect().top-pre.clientHeight/2;
    put('vars',f.note+'　a = '+f.a+'　b = '+f.b+'　ans = '+(f.ans??'—')+(mode==='mod'?'　m = '+m:'')+'　'+totals(f));
    if (mode==='rec') put('stack','调用栈 · '+(f.stack.map(e=>'fast('+a+', '+e+')').join(' → ') || '已全部返回')+'　调用 '+f.calls+' 次　最大深度 '+f.depth);
  });
});
function switchCode() {
  const field=programFields.inputs[2];
  field.parentElement.hidden=$('algo').value!=='mod';
  if (field.parentElement.hidden) field.value=7;
  programFields.read();
}
$('algo').onchange=$('lang').onchange=switchCode;
switchCode();
$('mathOnly').onchange=()=>{
  const math=$('mathOnly').checked;
  document.body.classList.toggle('math',math);
  if (math) for (const btn of document.querySelectorAll('.coding .controls button:first-child')) {
    if (btn.textContent==='暂停') btn.click();
  }
};
})();
