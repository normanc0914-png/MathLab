(function(kit) {
  'use strict';
  const {compute,tools,start,int}=kit.math;
  const clone=value=>JSON.parse(JSON.stringify(value));
  const names={geometry:'几何画板',fractions:'分数条',counter:'计数器',line:'数轴',area:'面积割补'};
  const icons={
    undo:'M10 5L3 11L10 17M3 11H14Q21 11 21 20',
    redo:'M14 5L21 11L14 17M21 11H10Q3 11 3 20',
    reset:'M4 4V10H10M4 10A9 9 0 1 1 5 17'
  };
  function create(host,kind,{storageKey='',initial=start(kind),tasks=[]}={}) {
    if(!tools.includes(kind)) throw new Error('未知工具');
    compute(kind,initial);
    for(const task of tasks) {
      compute(kind,task.initial??initial);
      if(typeof task.validate!=='function') throw new Error('请提供挑战判题函数');
    }
    const key='MathLab:math:1:'+storageKey+':'+kind;
    const el=document.createElement('section');
    el.className='mt';
    host.append(el);
    const find=selector=>el.querySelector(selector);
    const listeners=new Set();
    const seed=clone(initial);
    let history=[{s:seed,r:0}], cursor=0, teacher=false, dead=false, drag=null;
    let storageStatus='';
    const active=()=>history[cursor];
    const baseline=r=>tasks[r]?.initial??seed;
    history[0].s=clone(baseline(0));
    const snapshot=()=>clone({version:1,kind,cursor,history});
    el.innerHTML=`<div class="mt-head"><h2>${names[kind]}</h2>
      <div class="mt-row">${['撤销','重做','重置'].map((name,i)=>{
        const k=Object.keys(icons)[i];
        return `<button type="button" data-cmd="${k}" aria-label="${name}" title="${name}"><svg viewBox="0 0 24 24"><path d="${icons[k]}"/></svg><span>${name}</span></button>`;
      }).join('')}</div></div>
      <div class="mt-task"><strong></strong><span></span></div>
      <div class="mt-content"></div>
      <div class="mt-foot"><div class="mt-row"><button type="button" data-cmd="check">检查挑战</button>
      <button type="button" data-cmd="again">换一题</button></div><small></small></div>
      <div role="status"></div>
      <label class="mt-history" hidden>回看操作 <input type="range" min="0" aria-label="回看操作"><output></output></label>
      <details hidden><summary>教师引导与参考答案</summary><p></p></details>`;
    const content=find('.mt-content');
    find('.mt-task').hidden=!tasks.length;
    find('[data-cmd=check]').hidden=!tasks.length;
    find('[data-cmd=again]').hidden=tasks.length<2;
    const feedback=(text,good=false)=>{
      const node=find('[role=status]');
      node.className=good?'mt-ok':'';
      node.textContent=text;
    };
    function centerLine() {
      if(kind!=='line' || dead) return;
      const scroller=find('.mt-scroll');
      const {from,to}=active().s;
      const center=(30+((from+to)/2+10)*34)/740;
      scroller.scrollLeft=center*scroller.scrollWidth-scroller.clientWidth/2;
    }
    const resize=kind==='line' ? new ResizeObserver(centerLine) : null;
    if(resize) resize.observe(content);
    function paint() {
      drag=null;
      const {s,r}=active();
      const focused=document.activeElement;
      const focusKey=el.contains(focused)?focused.dataset.action:null;
      const task=tasks[r];
      find('.mt-task strong').textContent='挑战 '+(r+1);
      find('.mt-task span').textContent=task?.prompt||'';
      content.innerHTML=kit.views[kind](s,history[cursor-1]?.s);
      centerLine();
      if(focusKey) content.querySelector('[data-action="'+focusKey+'"]')?.focus({preventScroll:true});
      find('[data-cmd=undo]').disabled=cursor===0;
      find('[data-cmd=redo]').disabled=cursor===history.length-1;
      find('details').open=false;
      find('details').hidden=!teacher||!task;
      find('details p').textContent=teacher&&task?task.hint+'　参考答案：'+task.answer:'';
      find('small').textContent='第 '+cursor+' 步'+storageStatus;
      const track=find('.mt-history input');
      find('.mt-history').hidden=history.length<2;
      track.max=history.length-1;
      track.value=cursor;
      find('output').textContent=cursor+' / '+(history.length-1);
      feedback('');
    }
    function notify(reason) {
      if(dead) throw new Error("工具已销毁");
      paint();
      if(storageKey) {
        try {
          localStorage.setItem(key,JSON.stringify(snapshot()));
          storageStatus=' · 已存本机';
          find('small').textContent='第 '+cursor+' 步'+storageStatus;
        } catch {
          storageStatus=' · 仅本页';
          find('small').textContent='第 '+cursor+' 步'+storageStatus;
          feedback('无法保存到浏览器，请导出作品。');
        }
      }
      for(const listener of listeners) listener(clone(active().s),reason);
    }
    function commit(s,r=active().r) {
      compute(kind,s);
      if(JSON.stringify(active())===JSON.stringify({s,r})) {paint();return;}
      history.length=cursor+1;
      history.push({s:clone(s),r});
      if(history.length>301) history.shift();
      cursor=history.length-1;
      notify('change');
    }
    function restore(data) {
      if(!data || data.version!==1 || data.kind!==kind || !Array.isArray(data.history) ||
        data.history.length>301 || !int(data.cursor,0,data.history.length-1)) throw new Error('请导入当前工具的作品。');
      const frames=data.history.map(({s,r})=>{
        if(!int(r,0,Math.max(0,tasks.length-1))) throw new Error('挑战编号无效');
        compute(kind,s);
        return {s:clone(s),r};
      });
      history=frames;
      cursor=data.cursor;
      notify('restore');
    }
    function check() {
      const {s,r}=active();
      const test=tasks[r];
      if(!test) return null;
      const ok=test.validate(clone(s),compute(kind,s),clone(history.slice(0,cursor+1).map(frame=>frame.s)));
      feedback(ok?'挑战成功！'+test.answer:'再试试看。'+test.hint,ok);
      return ok;
    }
    const commands={
      undo(){if(cursor>0){cursor--;notify('undo');}},
      redo(){if(cursor<history.length-1){cursor++;notify('redo');}},
      reset(){commit(baseline(active().r));},
      again(){const r=(active().r+1)%tasks.length;commit(baseline(r),r);},
      check
    };
    function attempt(fn) {
      try { fn(); } catch(error) {paint();feedback(error.message);}
    }
    el.onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn || btn.disabled) return;
      const {cmd,action}=btn.dataset;
      if(cmd) commands[cmd]();
      if(action) attempt(()=>commit(kit.views.change(kind,active().s,action,null,baseline(active().r))));
    };
    el.onchange=e=>{
      if(e.target===find('.mt-history input')) {
        cursor=e.target.valueAsNumber;
        notify('review');
        return;
      }
      const {action}=e.target.dataset;
      if(action) attempt(()=>commit(kit.views.change(kind,active().s,action,e.target.valueAsNumber,baseline(active().r))));
    };
    function movePoint(index,x,y) {
      const next=clone(active().s);
      next[index]=[Math.min(12,Math.max(0,x)),Math.min(6,Math.max(0,y))];
      return next;
    }
    el.onkeydown=e=>{
      const index=e.target.dataset.point;
      const dir={ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1],ArrowLeft:[-1,0]}[e.key];
      if(index==null || !dir) return;
      e.preventDefault();
      const [x,y]=active().s[index];
      attempt(()=>commit(movePoint(index,x+dir[0],y+dir[1])));
      find('[data-point="'+index+'"]').focus({preventScroll:true});
    };
    el.onpointerdown=e=>{
      const index=e.target.dataset.point;
      if(index==null || e.button!==0 || drag) return;
      const [x,y]=active().s[index];
      drag={index,x,y,dx:e.clientX,dy:e.clientY,id:e.pointerId};
      el.setPointerCapture(e.pointerId);
    };
    function dragged(e) {
      const scale=find('.mt-grid').getBoundingClientRect().width/664*50;
      return movePoint(drag.index,drag.x+Math.round((e.clientX-drag.dx)/scale),
        drag.y+Math.round((e.clientY-drag.dy)/scale));
    }
    el.onpointermove=e=>{
      if(drag?.id!==e.pointerId) return;
      try {
        content.innerHTML=kit.views.geometry(dragged(e));
        feedback('');
      } catch(error) { feedback(error.message); }
    };
    el.onpointerup=e=>{
      if(drag?.id===e.pointerId) attempt(()=>commit(dragged(e)));
    };
    el.onpointercancel=el.onlostpointercapture=e=>{if(drag?.id===e.pointerId) paint();};
    paint();
    if(storageKey) {
      try {
        const raw=localStorage.getItem(key);
        if(raw) restore(JSON.parse(raw));
      } catch {feedback('未能读取本机记录，已打开初始画面。');}
    }
    return {
      getState:()=>clone(active().s), getResult:()=>clone(compute(kind,active().s)),
      exportJSON:()=>JSON.stringify(snapshot()),importJSON:text=>restore(JSON.parse(text)),
      restore,reset:commands.reset,undo:commands.undo,redo:commands.redo,check,
      onChange(fn){listeners.add(fn);return ()=>listeners.delete(fn);},
      setTeacher(enabled){teacher=!!enabled;paint();},
      destroy(){
        dead=true;
        resize?.disconnect();
        listeners.clear();
        el.onclick=el.onchange=el.onkeydown=el.onpointerdown=el.onpointermove=null;
        el.onpointerup=el.onpointercancel=el.onlostpointercapture=null;
        el.remove();
      }
    };
  }
  kit.create=create;
  kit.names=names;
})(MathLabTools);
