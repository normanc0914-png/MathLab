(function(kit,math) {
  'use strict';
  const {W,H,clamp,measure}=math;
  const colors=[['#b6d8ff','#2662d6'],['#a2e8d4','#148469'],['#ffe0a2','#c37912'],
    ['#dac9ff','#8051c6'],['#ffc7d3','#c24164'],['#a3e6f5','#047b9a']];
  const shapes={rectangle:'长方形',square:'正方形',triangle:'三角形',trapezoid:'梯形',parallelogram:'平行四边形'};
  const hints={
    create:'按顺序点出轮廓的转角，可向内凹。虚线自动封口，不用重复点起点。',
    outline:'在同一图块内依次点四个角，虚线会自动闭合。点「切除」后分色。',
    slice:'拖出一条穿过图形的线，或依次点起点、终点。可以连续切割。',
    move:'拖动任意图块重新拼摆。附在图块上的数字会跟随移动。',
    label:'输入数字，再点画布放置。点已有数字可改写或删除，拖动可换位置。',
    edit:'拖动圆点改变形状。可向内凹，但边不能交叉。'
  };
  const modes={create:'自由画图',outline:'多点切除',slice:'直线切割',move:'移动',label:'标数字',edit:'调形'};
  const icons={create:'M3 21L4 15L16 3L21 8L9 20ZM13 6L18 11M4 15L9 20',outline:'M5 5H19V19H5ZM3 3H7V7H3ZM17 3H21V7H17ZM17 17H21V21H17ZM3 17H7V21H3Z',slice:'M9 8L20 19M9 16L20 5M10 6a4 4 0 1 1-8 0a4 4 0 1 1 8 0M10 18a4 4 0 1 1-8 0a4 4 0 1 1 8 0',
    move:'M12 2V22M2 12H22M8 6L12 2L16 6M8 18L12 22L16 18M6 8L2 12L6 16M18 8L22 12L18 16',
    label:'M9 3L6 21M18 3L15 21M4 8H21M3 16H20',
    edit:'M4 7H8V11H4ZM16 3H20V7H16ZM16 16H20V20H16ZM8 8L16 5M18 7V16M8 11L16 18'};
  const fmt=n=>Number.isInteger(n)?n:Number(n.toFixed(3));
  const pos=p=>p.map(v=>v*40).join(',');
  let serial=0;
  function mount(host,read,commit,feedback) {
    const clipPrefix='ml-cut-'+(++serial)+'-';
    host.innerHTML=`<div class="cut-toolbar">
      <select aria-label="更换图形"><option value="">选择图形</option>
      ${Object.entries(shapes).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
      <div class="mt-row">${Object.entries(modes).map(([k,v])=>
        `<button type="button" data-mode="${k}"><svg viewBox="0 0 24 24"><path d="${icons[k]}"/></svg>${v}</button>`).join('')}</div>
      <label><input type="checkbox" checked>吸附</label>
      </div>
      <div class="cut-draft" hidden>
        <label><input type="checkbox" data-border>沿外边闭合</label>
        <label><input type="checkbox" data-append>保留原图</label>
        <span data-count aria-live="polite"></span>
        <button type="button" data-back>退一点</button>
        <button type="button" data-cancel>取消</button>
        <button type="button" data-apply>切除</button>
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
    const border=find('[data-border]'), append=find('[data-append]');
    let draft=[];
    let mode='outline', first=null, drag=null, selected=-1;
    const grid=Array.from({length:W+1},(_,i)=>'M'+i*40+' 0v360').join('')+
      Array.from({length:H+1},(_,i)=>'M0 '+i*40+'h640').join('');
    const dots=Array.from({length:(W+1)*(H+1)},(_,i)=>
      `<circle cx="${i%(W+1)*40}" cy="${Math.floor(i/(W+1))*40}" r="1.7"/>`).join('');
    const color=i=>colors[i]||['hsl('+i*137%360+' 70% 80%)','hsl('+i*137%360+' 60% 36%)'];
    const contour=s=>border.checked?math.alongEdge(s,draft):draft;
    function preview(s,scale) {
      if(!['outline','create'].includes(mode)||!draft.length) return '';
      let ring=draft;
      if(mode==='outline'&&border.checked) {
        try {ring=contour(s);} catch {ring=null;}
      }
      const line='<polyline points="'+draft.map(pos).join(' ')+'" fill="none" stroke="#b64216" stroke-width="3"/>';
      const close=ring&&ring.length>=3?
        '<polyline points="'+[draft.at(-1),...ring.slice(draft.length),draft[0]].map(pos).join(' ')+'" fill="none" stroke="#b64216" stroke-width="3" stroke-dasharray="7 5"/>':'';
      const pins=draft.map((p,i)=>`<g transform="translate(${pos(p)}) scale(${scale})" data-pin="${i}">
        <circle r="11" fill="#a0370c" stroke="white" stroke-width="2"/>
        <text y="4.5" fill="white" font-size="12" font-weight="bold" text-anchor="middle">${i+1}</text></g>`).join('');
      return line+close+pins;
    }
    function draw(s,end) {
      const blank=mode==='create'&&!append.checked;
      const pieces=blank?'':s.pieces.map((v,i)=>{
        const [fill,stroke]=color(i);
        if(s.holes?.[i]?.length) {
          const path=[v,...s.holes[i]].map(r=>'M'+r.map(pos).join('L')+'Z').join('');
          // Clip the stroke too, so removed corners don't leave an outline in empty space.
          const id=clipPrefix+i;
          return `<clipPath id="${id}"><path d="${path}" clip-rule="evenodd"/></clipPath>
            <path d="${path}" fill-rule="evenodd" fill="${fill}" fill-opacity=".81" clip-path="url(#${id})" stroke="${stroke}" stroke-width="5" stroke-linejoin="round"/>`;
        }
        return `<polygon points="${v.map(pos).join(' ')}" fill="${fill}" fill-opacity=".81" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>`;
      }).join('');
      const scale=clamp(520/(svg.clientWidth||688),1,1.55);
      const labels=blank?'':s.labels.map(({at,text},i)=>{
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
      svg.innerHTML=`<path d="${grid}" stroke="#d3e3f7"/>${pieces}<g pointer-events="none" fill="#6b8fbd" opacity=".6">${dots}</g>${labels}${handles}${guide}${preview(s,scale)}`;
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
      const creating=mode==='create';
      find('.cut-draft').hidden=mode!=='outline'&&!creating;
      border.parentNode.hidden=creating;
      append.parentNode.hidden=!creating;
      find('[data-apply]').textContent=creating?'生成图形':'切除';
      find('.mt-measures').hidden=find('.cut-stats').hidden=creating&&!append.checked;
      if(creating&&append.checked) find('[data-apply]').textContent='添加图形';
      find('[data-count]').textContent='已选 '+draft.length+' 点';
      find('[data-back]').disabled=find('[data-cancel]').disabled=!draft.length;
      find('[data-apply]').disabled=draft.length<(!creating&&border.checked?2:3);
      find('.cut-editor').hidden=mode!=='label';
      find('[data-edit]').disabled=find('[data-remove]').disabled=selected<0;
      find('.cut-tip span').textContent=first?'请再点一下切线终点。':hints[mode];
      if(creating&&append.checked) find('.cut-tip span').textContent='在当前画布上画出新的轮廓，生成后可单独移动。';
      if(mode==='outline'&&border.checked) find('.cut-tip span').textContent='首尾点放在外边，中间可加拐点。虚线沿较短的外边闭合。';
      find('.cut-tip button').hidden=!first;
    }
    function render() {
      draft=[];
      first=drag=null;
      selected=-1;
      const s=read(),{areas,total}=measure(s);
      controls();
      draw(s);
      find('.mt-measures').innerHTML=`<div>图块数量<strong>${areas.length} 块</strong></div>
        <div>总面积<strong>${fmt(total)} 平方单位</strong></div>`;
      find('.cut-stats').innerHTML=areas.map((a,i)=>
        `<span style="--swatch:${color(i)[1]}">${s.holes?.[i]?.length?'余块':'图块'} ${i+1} · ${Math.abs(a-fmt(a))>1e-9?'≈ ':''}${fmt(a)}</span>`).join('');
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
    function refreshDraft() {
      feedback('');
      controls();
      draw(read());
    }
    border.onchange=append.onchange=refreshDraft;
    find('[data-back]').onclick=()=>{draft.pop();refreshDraft();};
    find('[data-cancel]').onclick=()=>{
      if(mode==='create') mode='outline';
      draft=[];refreshDraft();
    };
    find('[data-apply]').onclick=()=>{
      try {
        const s=read();
        if(mode==='create') {
          const next=math.createShape(s,draft,append.checked);
          mode='outline';
          border.checked=false;
          commit(next);
          feedback('已生成 '+next.pieces.at(-1).length+' 边形。现在可以在图形上选点切除。',true);
          return;
        }
        const next=math.cutout(s,contour(s));
        const {areas}=measure(next);
        const source=next.holes.findIndex((hs,i)=>hs.length>(s.holes?.[i]?.length||0));
        mode='move';
        commit(next);
        feedback('切出 '+fmt(areas.at(-1))+' 平方单位，原图块还剩 '+fmt(areas[source])+' 平方单位。拖动新图块就能看到缺口。',true);
      } catch(error) {
        feedback(error.message);
        find('.cut-tip span').textContent=error.message;
      }
    };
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
      if(name) {mode='outline';attempt(()=>commit(math.start(name)));}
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
      if(mode==='outline'||mode==='create') {
        drag=null;
        const vertex=p.map(round);
        let error='';
        const max=mode==='create'?32:12;
        if(draft.length>=max) error='最多选 '+max+' 个点，请先确认或退一点。';
        else if(draft.some(q=>math.distance(q,vertex)<1e-8)) error='已选过这个点。轮廓会自动封口，不用重复选起点。';
        else if(mode==='outline'&&math.owner(read(),vertex)<0) error='请点在图块内或边界上。';
        if(error) find('.cut-tip span').textContent=error;
        else {draft.push(vertex);refreshDraft();}
        return;
      }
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
