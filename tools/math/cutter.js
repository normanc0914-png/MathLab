(function(kit,math) {
  'use strict';
  const {W,H,clamp,measure}=math;
  const colors=[['#b6d8ff','#2662d6'],['#a2e8d4','#148469'],['#ffe0a2','#c37912'],
    ['#dac9ff','#8051c6'],['#ffc7d3','#c24164'],['#a3e6f5','#047b9a']];
  const shapes={rectangle:'长方形',square:'正方形',triangle:'三角形',trapezoid:'梯形',parallelogram:'平行四边形'};
  const hints={
    slice:'拖出一条穿过图形的线，或依次点起点、终点。可以连续切割。',
    move:'拖动任意图块重新拼摆。附在图块上的数字会跟随移动。',
    label:'输入数字，再点画布放置。点已有数字可改写或删除，拖动可换位置。',
    edit:'拖动圆点改变形状。只支持凸多边形，切割前可调整顶点。'
  };
  const modes={slice:'切割',move:'移动',label:'标数字',edit:'调形'};
  const icons={slice:'M9 8L20 19M9 16L20 5M10 6a4 4 0 1 1-8 0a4 4 0 1 1 8 0M10 18a4 4 0 1 1-8 0a4 4 0 1 1 8 0',
    move:'M12 2V22M2 12H22M8 6L12 2L16 6M8 18L12 22L16 18M6 8L2 12L6 16M18 8L22 12L18 16',
    label:'M9 3L6 21M18 3L15 21M4 8H21M3 16H20',
    edit:'M4 7H8V11H4ZM16 3H20V7H16ZM16 16H20V20H16ZM8 8L16 5M18 7V16M8 11L16 18'};
  const fmt=n=>Number.isInteger(n)?n:Number(n.toFixed(3));
  const pos=p=>p.map(v=>v*40).join(',');
  function mount(host,read,commit,feedback) {
    host.innerHTML=`<div class="cut-toolbar">
      <select aria-label="更换图形"><option value="">选择图形</option>
      ${Object.entries(shapes).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
      <div class="mt-row">${Object.entries(modes).map(([k,v])=>
        `<button type="button" data-mode="${k}"><svg viewBox="0 0 24 24"><path d="${icons[k]}"/></svg>${v}</button>`).join('')}</div>
      <label><input type="checkbox" checked>吸附</label>
      </div>
      <div class="cut-editor mt-row" hidden>
        <label>数字 <input type="text" maxlength="10" placeholder="如 3.5" autocomplete="off" aria-label="标注数字"></label>
        <button type="button" data-edit>修改</button><button type="button" data-remove>删除</button>
        <button type="button" data-new>新标注</button>
      </div>
      <div class="cut-tip"><span></span><button type="button" hidden>取消起点</button></div>
      <svg class="cut-board" viewBox="-24 -24 688 408" aria-label="图形切割与数字标注画布"></svg>
      <div class="mt-measures"></div><div class="cut-stats"></div>`;
    const find=q=>host.querySelector(q);
    const svg=find('.cut-board'), input=find('input[type=text]'), snap=find('[type=checkbox]');
    let mode='slice', first=null, drag=null, selected=-1;
    const grid=Array.from({length:W+1},(_,i)=>'M'+i*40+' 0v360').join('')+
      Array.from({length:H+1},(_,i)=>'M0 '+i*40+'h640').join('');
    const dots=Array.from({length:(W+1)*(H+1)},(_,i)=>
      `<circle cx="${i%(W+1)*40}" cy="${Math.floor(i/(W+1))*40}" r="1.7"/>`).join('');
    function draw(s,end) {
      const pieces=s.pieces.map((v,i)=>{
        const [fill,stroke]=colors[i%colors.length];
        return `<polygon points="${v.map(pos).join(' ')}" fill="${fill}" fill-opacity=".81" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>`;
      }).join('');
      const scale=clamp(520/(svg.clientWidth||688),1,1.55);
      const labels=s.labels.map(({at,text},i)=>{
        const w=Math.max(34,text.length*13+16)*scale;
        const x=clamp(at[0]*40,w/2-22,662-w/2);
        const y=clamp(at[1]*40,17*scale-22,382-17*scale);
        return `<g data-mark="${i}" transform="translate(${x},${y})">
          <rect x="${-w/2}" y="${-17*scale}" width="${w}" height="${34*scale}" rx="9" fill="#fff" stroke="${selected===i?'#ee8910':'#1d4387'}" stroke-width="2"/>
          <text text-anchor="middle" y="${7*scale}" fill="#102047" font-size="${21*scale}" font-weight="bold">${text}</text></g>`;
      }).join('');
      const handles=mode==='edit'?s.pieces[0].map((p,i)=>
        `<circle data-handle="${i}" cx="${p[0]*40}" cy="${p[1]*40}" fill="#215ff9" stroke="white" stroke-width="3" r="${12*scale}"/>`).join(''):'';
      const guide=first?`<path d="M${pos(first)}L${pos(end||first)}" stroke="#d83e46" stroke-width="3" stroke-dasharray="8 4"/>
        <circle cx="${first[0]*40}" cy="${first[1]*40}" r="6" fill="#d83e46"/>`:'';
      svg.innerHTML=`<path d="${grid}" stroke="#d3e3f7"/>${pieces}<g pointer-events="none" fill="#6b8fbd" opacity=".6">${dots}</g>${labels}${handles}${guide}`;
    }
    function controls() {
      const multi=read().pieces.length>1;
      if(multi&&mode==='edit') mode='slice';
      for(const btn of host.querySelectorAll('[data-mode]')) {
        btn.setAttribute('aria-pressed',btn.dataset.mode===mode);
        btn.disabled=btn.dataset.mode==='edit'&&multi;
        if(btn.disabled) btn.title='请先撤销切割或选择新图形';
        else btn.removeAttribute('title');
      }
      svg.dataset.tool=mode;
      find('.cut-editor').hidden=mode!=='label';
      find('[data-edit]').disabled=find('[data-remove]').disabled=selected<0;
      find('.cut-tip span').textContent=first?'请再点一下切线终点。':hints[mode];
      find('.cut-tip button').hidden=!first;
    }
    function render() {
      first=drag=null;
      selected=-1;
      const s=read(),{areas,total}=measure(s);
      controls();
      draw(s);
      find('.mt-measures').innerHTML=`<div>图块数量<strong>${areas.length} 块</strong></div>
        <div>总面积<strong>${fmt(total)} 平方单位</strong></div>`;
      find('.cut-stats').innerHTML=areas.map((a,i)=>
        `<span style="--swatch:${colors[i%colors.length][1]}">第 ${i+1} 块 · ${Math.abs(a-fmt(a))>1e-9?'≈ ':''}${fmt(a)}</span>`).join('');
    }
    function attempt(fn) {
      feedback('');
      try {fn();} catch(error) {render();feedback(error.message);}
    }
    function modify(fn) {
      if(selected<0) return;
      attempt(()=>{const s=read();commit(fn(s,s.labels[selected]));});
    }
    find('[data-edit]').onclick=()=>modify((s,l)=>math.mark(s,selected,l.at,input.value.trim()));
    find('[data-remove]').onclick=()=>modify(s=>({...s,labels:s.labels.filter((_,i)=>i!==selected)}));
    find('[data-new]').onclick=()=>{render();input.select();input.focus();};
    input.onkeydown=e=>{if(e.key==='Enter') {e.preventDefault();find('[data-edit]').click();}};
    find('.cut-tip button').onclick=render;
    for(const btn of host.querySelectorAll('[data-mode]')) btn.onclick=()=>{
      mode=btn.dataset.mode;
      feedback('');
      render();
      if(mode==='label') {input.focus();input.select();}
    };
    find('select').onchange=e=>{
      const name=e.target.value;
      e.target.value='';
      if(name) attempt(()=>commit(math.start(name)));
    };
    function coords(e) {
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      return [clamp(p.x/40,0,W),clamp(p.y/40,0,H)];
    }
    const round=x=>snap.checked?Math.round(x):Math.round(x*1000)/1000;
    const precise=p=>p.map(x=>Math.round(x*1000)/1000);
    function changed(p) {
      const s=read(), i=drag.index;
      if(mode==='move') return math.move(s,i,round(p[0]-drag.from[0]),round(p[1]-drag.from[1]));
      if(mode==='label') return math.mark(s,i,precise(p),s.labels[i].text);
      const v=s.pieces[0].slice();
      v[i]=p.map(round);
      const next={pieces:[v],labels:s.labels.map(l=>({...l,on:math.owner({pieces:[v]},l.at)}))};
      measure(next);
      return next;
    }
    svg.onpointerdown=e=>{
      if(e.button!==0||drag) return;
      const from=coords(e);
      let index=-1;
      if(mode==='label') index=Number(e.target.closest('[data-mark]')?.dataset.mark??-1);
      if(mode==='move') index=math.owner(read(),from);
      if(mode==='edit') index=Number(e.target.dataset.handle??-1);
      if(index<0 && (mode==='move'||mode==='edit')) return;
      feedback('');
      drag={id:e.pointerId,from,index,second:!!first};
      svg.setPointerCapture(e.pointerId);
      if(mode==='slice') {first=first||from.map(round);draw(read(),from.map(round));}
    };
    svg.onpointermove=e=>{
      if(!drag||e.pointerId!==drag.id) return;
      const p=coords(e);
      if(mode==='slice') draw(read(),p.map(round));
      else if(drag.index>=0) {
        try {draw(changed(p));} catch { /* Keep the last valid preview until release. */ }
      }
    };
    svg.onpointerup=e=>{
      if(!drag||e.pointerId!==drag.id) return;
      const p=coords(e),{index,from,second}=drag;
      const moved=math.distance(from,p)>.14;
      attempt(()=>{
        if(mode==='slice') {
          if(!second&&!moved) {controls();draw(read());}
          else commit(math.slice(read(),first,p.map(round)));
        } else if(mode==='label'&&!moved) {
          const s=read();
          if(index<0) commit(math.mark(s,s.labels.length,precise(p),input.value.trim()));
          else {
            selected=index;input.value=s.labels[index].text;
            controls();draw(s);input.focus({preventScroll:true});input.select();
          }
        } else if(index>=0&&moved) commit(changed(p));
        else render();
      });
      drag=null;
    };
    svg.onpointercancel=svg.onlostpointercapture=e=>{if(drag?.id===e.pointerId) render();};
    const observer=new ResizeObserver(()=>{
      if(!drag && svg.clientWidth) draw(read());
    });
    observer.observe(svg);
    return {render,destroy(){
      observer.disconnect();
      host.replaceChildren();
    }};
  }
  kit.cutter=mount;
})(MathLabTools,MathLabCut);
