'use strict';
const {stages,patterns,cards,mixed,review,solve,shapes,angles,triangle,expression,combine}=moon;
const btn=(action,label,on=false)=>`<button data-do="${action}" aria-pressed="${on}">${label}</button>`;
const tabs=(key,labels,value)=>'<div class="tabs">'+labels.map((l,k)=>btn(key+':'+k,l,value===k)).join('')+'</div>';
const note=t=>`<div class="result" role="status">${t}</div>`;
const input=(name,value,min=0,max=9999)=>`<input aria-label="${name}" type="number" value="${value}" min="${min}" max="${max}" required>`;
const reveal=(id,q,a)=>btn('show:'+id,q+' = '+(state.shown[id]?a:'？'),!!state.shown[id]);
function intro(){
  return `<div class="spaceHero"><div><strong>三年级　/　第 01 讲　·　小复习（1）</strong><h1>登月数学任务</h1><p>${stages[0][1]}</p>${btn('go:1','开始任务　→')}</div></div>
  <div class="route">${stages.slice(1,7).map(([title],i)=>btn('go:'+(i+1),'<b>0'+(i+1)+'</b>'+title)).join('')}</div>`;
}
function pattern(){
  const {patternIndex:k,ab:[a,b]}=state;
  const minus=k<4;
  const bar=(x,y)=>`<div class="segment"><b style="width:${x/10}%">${minus?"？":x}</b><b style="width:${y/10}%">${y}</b></div>`;
  const calc=minus?a-b:a+b;
  return tabs('pattern',['减法规律','加法辨析'],+!minus)+`<div class="pair"><div class="sums">${patterns.map((nums,i)=>Math.floor(i/4)===Math.floor(k/4)?btn('patternRow:'+i,expression(nums)+' = '+(state.shown['p'+i]?nums[0]+nums[1]:'？'),k===i):'').join('')}</div>
  <section class="box"><h3>比较线段 · 每条底轨表示 1000</h3>
  <label>${minus?'被减数':'第一个加数'} <input type="range" min="${minus?230:100}" max="${minus?1000:500}" step="10" value="${a}" id="a"> ${a}</label>
  ${minus?'':`<label>第二个加数 <input type="range" id="b" min="100" max="500" step="10" value="${b}"> ${b}</label>`}
  <small>参照 · ${minus?'820 − 130':'180 ＋ 320'}</small>${minus?bar(690,130):bar(180,320)}
  <small>当前 · ${minus?'蓝段是差，橙段是减数':'两段合起来是和'}</small>${bar(minus?calc:a,b).replace('>'+calc+'</b>', '>？</b>')}
  ${btn('patternResult',a+(minus?' − ':' ＋ ')+b+' = '+(state.patternAnswer?calc:'？'))}
  ${btn('patternReset','还原本题')}</section></div>`;
}
function tricks(){
  const {card:k,pick}=state,nums=cards[k];
  return tabs('card',cards.map((_,i)=>(i<4?'例 ':'练 ')+(i%4+1)),k)+
    `<section class="box center"><small>${k<4?'共同探究':'独立练习'} · 选择两张卡，运算符跟着数字走</small>
    <div class="cards">${nums.map((n,i)=>btn('pick:'+i,i?moon.sign(n):n,pick.includes(i))).join('')}</div>
    ${pick.length===2?btn('combine','看这两张怎样合并'):'请选择两个数'} ${btn('clearPick','重选')}
    ${state.combined?note(combine(nums,pick)):''}</section>`;
}
function symmetry(){
  const {name,hint,rows}=shapes[state.shape];
  const {paint:filled,checked}=drawing();
  const correct=target();
  const status=checked?(correct.length===filled.length&&correct.every(n=>filled.includes(n))?'两边能完全重合！':'还没有完全重合。逐行检查到轴的距离。'):'';
  return `<div class="pair"><div id="rocketGrid" class="rocket" aria-label="轴对称练习 · ${name}">${rows.map((row,r)=>row.split('').map((v,c)=>{
    const n=r*10+c;
    return c<5?`<i class="${v==='1'?'solid':''}"></i>`:`<button data-pixel="${n}" aria-label="第${r+1}行第${c+1}列" aria-pressed="${filled.includes(n)}"></button>`;
  }).join('')).join('')}</div><section class="mirrors">
  ${tabs('shape',shapes.map(s=>s.name),state.shape)}
  <h2>${state.shape+1} / 4　${name}</h2>
  <p>${hint}</p><small>沿红线对折，同一行的对应格到轴的距离相等。</small>
  <div class="row">${btn('backPaint','撤销')+btn('clearPaint','重置')+btn('check','检查')+btn('correct','查看正确图形')}</div>${note(status)}</section></div>`;
}
const target=()=>shapes[state.shape].rows.join('').split('').flatMap((v,i)=>v==='1'&&i%10>=5?[i]:[]);
function power(){
  const {power:[a,b,n],minus,mode}=state;
  const rows=minus?a-b:a+b;
  const op=minus?'−':'＋';
  return `<div class="row">${btn('power:0','4×9＋5×9')+btn('power:1','7×3−5×3')}
    <form id="groups">${input('原有排数',a,1,9)} <select aria-label="加或减"><option>＋</option><option ${minus?'selected':''}>−</option></select> ${input('变化排数',b,1,9)} 排，每排 ${input('每排数量',n,1,9)} 节 <button>更新</button></form></div>
    ${tabs('mode',['实物 · 电池','点阵 · 分组','算式 · 合并'],mode)}
    <div class="pair"><div id="array" aria-label="电池排列"></div><section class="box center">
    <h2>${a} × ${n} ${op} ${b} × ${n}</h2>
    <p>${minus?'取走':'添上'} ${b} 排，每排依然有 ${n} 节。</p>
    ${mode===2?`<p>（${a} ${op} ${b}）× ${n}</p><form id="answer">（${input('合并后的排数', '',0,18)}）× ${n} = ${input('电池总数','',0,162)} <button>核对</button></form><output id="feedback"></output>${reveal('power','总数',rows?MathLabRectangle.measure(rows,n).area:0)}`:btn('mode:'+(mode+1),'继续观察 →')}</section></div>`;
}
function batteryGrid(){
  const {power:[a,b,n],minus,mode}=state;
  const host=$('array');
  const rows=minus?a:a+b;
  MathLabRectangle.draw(host,{rows,cols:n},rows,n);
  host.querySelectorAll('text').forEach(el=>el.remove());
  host.querySelectorAll('svg > g > g[transform]').forEach((cell,k)=>{
    const other=k>=(minus?a-b:a)*n,c=other?'#ed9827':'#2674ec';
    cell.innerHTML=mode?`<circle cx="16" cy="16" r="10" fill="${c}"/>`:
      `<rect x="12" y="2" width="8" height="4" rx="1" fill="#294475"/><rect x="7" y="5" width="18" height="25" rx="4" fill="${c}"/><path stroke="white" stroke-width="2" d="M11 13h10m-5-5v10m-4 6h8"/>`;
    if(other&&minus)cell.innerHTML+='<path d="M3 3L29 29" stroke="#9d2836" stroke-width="3"/>';
  });
}
function crater(){
  const {group,vertical,calc:[a,b,op],step}=state;
  let html=tabs('vertical',['混合运算','竖式计算'],vertical);
  if(!vertical)return html+tabs('group',['第一组','第二组','第三组','补充 · 除加'],group)+
  '<div class="questions">'+mixed[group].map((q,i)=>reveal('m'+group+i,q,solve(q))).join('')+'</div><small>点击一道算式，单独揭晓或收起答案。</small>';
  const frames=MathLabColumns(a,b,op),frame=frames[step];
  const size=Math.max(String(a).length,String(b).length)+(op==='+'?1:0);
  const line=(values,prefix='',style='')=>`<div class="digits ${style}"><b>${prefix}</b>`+Array.from({length:size},(_,k)=>size-k-1).map(i=>`<span class="${frame.index===i?'active':''}">${values[i]??''}</span>`).join('')+'</div>';
  return html+`<div class="row">${btn('sum:0','763 ＋ 238')+btn('sum:1','1203 − 678')}
  <form id="calc">${input('第一个数',a)}<select aria-label="竖式运算"><option>+</option><option ${op==='-'?'selected':''}>-</option></select>${input('第二个数',b)}<button>更新</button></form></div>
  <div class="pair"><div class="column">
  ${line(['个','十','百','千','万'],'','heads')+line(frame.marks,'','mark')+line([...String(a)].reverse())+line([...String(b)].reverse(),op==='-'?'−':'+')+line(frame.answer,'','bottom')}</div>
  <section><small>第 ${step+1} / ${frames.length} 步　·　橙色数字表示${op==='+'?'进位':'退位后的值'}</small><p>${frame.text}</p>
  <div class="row">${btn('step:-1','上一步')+btn('step:1','下一步')+btn('step:0','重置')}</div></section></div>`;
}
function triangleView(points){
  const {name,degrees}=angles(points);
  const view=MathLabTools.views.geometry(points);
  return view+`<div class="angles">${degrees.map((n,i)=>'∠'+'ABC'[i]+' ≈ '+Number(n.toFixed(1))+'°').join('　')}<br><b>${name}</b></div>`;
}
const statements=['锐角三角形有 3 个锐角。','钝角三角形有 3 个钝角。','直角三角形中没有锐角。'];
const vertices=[[250,46],[55,286],[185,286],[315,286],[445,286]];
function triangles(){
  const {count,selected,found}=state;
  const header=tabs('count',['拖动与判断','有序数图形'],count);
  if(!count)return header+`<div class="pair"><div id="geometry"></div><div><h3>先判断，再点句子核对</h3>
  ${statements.map((t,i)=>btn('show:t'+i,t+(state.shown['t'+i]?['　✓ 对','　× 错','　× 错'][i]:''))).join('')}
  <details><summary>展开小结</summary>三角形内角和为 180°。两个角如果都不小于 90°，第三个角就没有空间了。所以至少有两个锐角。</details></div></div>`;
  const poly=selected.map(i=>vertices[i]).join(' ');
  return header+`<div class="pair"><div class="fan"><svg viewBox="0 0 500 340"><path d="M55 286H445 ${vertices.slice(1).map(([x,y])=>'M250 46L'+x+' '+y).join(' ')}" fill="none" stroke="#2454a6" stroke-width="4"/>
  <polygon points="${poly}" fill="#56d6b977" stroke="#098d75" stroke-width="5"/></svg>
  ${vertices.map(([x,y],i)=>`<button style="left:${x/5}%;top:${y/3.4}%" data-do="vertex:${i}" aria-pressed="${selected.includes(i)}">${'ABCDE'[i]}</button>`).join('')}</div>
  <section><h3>依次点三个顶点</h3><div class="row">${btn('record','记录三角形')+btn('deselect','取消选择')+btn('empty','重新计数')}</div>
  ${note(state.message)}<h3>已找到 ${found.length} 个</h3>
  <div class="row">${found.map((t,i)=>btn('review:'+i,[...t].map(k=>'ABCDE'[k]).join(''))).join('')}</div>
  <details><summary>分类提示</summary>固定 A 点，把底边跨 1 段、2 段、3 段的三角形分别数一遍。</details>
  <details><summary>核对总数</summary>3 ＋ 2 ＋ 1 = 6 个。</details></section></div>`;
}
function recap(){
  const {home}=state;
  const classwork=[0,3,5,6,9];
  return tabs('home',['课堂独立完成','课后练习','方法回顾'],home)+(home===2?
  ['加减法的变化规律｜减数不变，被减数增加多少，差就增加多少。两加数一增一减相同的量，和不变。',
  '巧算｜先找能凑整或抵消的数，保留各自的运算符号。',
  '混合运算｜先乘除后加减，同级运算从左到右。',
  '竖式计算｜相同数位对齐，从个位起算，记清进位与退位。',
  '轴对称｜对应点的连线垂直于对称轴，两个点到轴距离相等。',
  '三角形｜至少有两个锐角。数图时固定顶点，按底边跨过的段数分类。'].map(s=>{const [a,b]=s.split('｜');return '<details><summary>'+a+'</summary>'+b+'</details>';}).join(''):
  '<div class="questions">'+review.map((q,i)=>classwork.includes(i)===!home?`<details><summary>${q}</summary>= ${solve(q)}</details>`:'').join('')+'</div>');
}
const views=[intro,pattern,tricks,symmetry,power,crater,triangles,recap];
