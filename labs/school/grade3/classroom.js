'use strict';

(() => {
  const find = id => document.getElementById(id);
  const lesson = find('lesson');
  const player = lesson.querySelector('.player');
  const tools = find('toolPanel');
  const toggle = find('toggleTools');
  const select = find('toolChoice');
  const present = find('present');
  const file = find('workFile');
  const status = find('workStatus');
  const instances = new Map();
  let exercise = '';
  const slot = () => select.value === 'cut' && exercise ? exercise : select.value;
  const state = () => instances.get(slot()).api;

  for (const [key,name] of Object.entries(MathLabTools.names)) {
    select.add(new Option(name,key));
  }

  function showTool() {
    const key = select.value;
    const id = slot();
    if (!instances.has(id)) {
      const host = document.createElement('div');
      find('toolWork').append(host);
      const options = {storageKey:'school.grade3.rectangle.'+id};
      if (id !== key) options.initial = {pieces:[steps[current].shape],labels:[]};
      const api = MathLabTools.create(host,key,options);
      instances.set(id,{host,api});
    }
    for (const [name,item] of instances) item.host.hidden = name !== id;
    status.textContent = '';
    tools.scrollTop = 0;
  }
  function setToolbox(open) {
    tools.hidden = !open;
    player.hidden = open;
    toggle.setAttribute('aria-expanded',String(open));
    toggle.querySelector('span').textContent = open ? '返回课堂' : '数学工具箱';
    if (open) showTool();
    else toggle.focus({preventScroll:true});
  }
  toggle.onclick = () => {
    if (tools.hidden) exercise = '';
    setToolbox(tools.hidden);
  };
  find('sendCut').onclick = () => {
    exercise = 'lecture-'+current;
    select.value = 'cut';
    setToolbox(true);
  };
  select.onchange = showTool;
  find('saveWork').onclick = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([state().exportJSON()],{type:'application/json'}));
    link.download = 'MathLab-'+select.value+'.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1500);
  };
  find('loadWork').onclick = () => file.click();
  file.onchange = async () => {
    const src = file.files[0];
    if (!src) return;
    file.value = '';
    try {
      if (src.size>6000000) throw new Error('文件不能超过 6 MB');
      const data = JSON.parse(await src.text());
      if (!Object.hasOwn(MathLabTools.names,data.kind)) throw new Error('此文件不是数学工具箱作品');
      select.value = data.kind;
      showTool();
      state().restore(data);
      status.textContent = '作品已导入';
    } catch (error) {
      status.textContent = '导入失败，请检查作品文件。';
    }
  };

  // Keep the toolbox inside the same fullscreen element. Some tablets and
  // embedded browsers only allow filling the viewport.
  const isPresenting = () => lesson.classList.contains('presenting');
  function layout(on) {
    lesson.classList.toggle('presenting',on);
    document.body.classList.toggle('in-lesson',on);
    present.setAttribute('aria-pressed',String(on));
    present.querySelector('span').textContent = on ? '退出全屏' : '全屏授课';
    if (on) {
      find('teacher').checked = false;
      find('teacher').dispatchEvent(new Event('change'));
    }
    lesson.querySelector('.paper').scrollTop=0;
  }
  present.onclick = async () => {
    if (isPresenting()) {
      if (document.fullscreenElement===lesson) {
        try { await document.exitFullscreen(); } catch { /* Sync below. */ }
      }
      layout(false);
      return;
    }
    layout(true);
    try {
      await lesson.requestFullscreen();
    } catch {
      if (isPresenting()) present.querySelector('span').textContent='退出投屏布局';
    }
  };
  document.addEventListener('fullscreenchange',()=>{
    if (!document.fullscreenElement) layout(false);
  });
  document.addEventListener('keydown',e=>{
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    if (e.key==='Escape' && isPresenting() && !document.fullscreenElement) {
      layout(false);
      return;
    }
    if (!tools.hidden || e.target.closest('input,select,textarea,[contenteditable=true]')) return;
    if (['ArrowLeft','ArrowRight','PageDown','PageUp'].includes(e.key)) {
      e.preventDefault();
      find(['ArrowRight','PageDown'].includes(e.key)?'next':'prev').click();
    }
  });
})();

// Each slide owns its annotations. Switching slides never changes the free board.
(() => {
  const board = get('board');
  let pen;
  board.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    board.setPointerCapture(e.pointerId);
    const line = document.createElementNS(board.namespaceURI,'polyline');
    if (!strokes.has(current)) strokes.set(current,[]);
    strokes.get(current).push(line);
    get('ink').append(line);
    pen = {line,id:e.pointerId};
    board.onpointermove(e);
  };
  board.onpointermove = e => {
    if (pen?.id !== e.pointerId || !pen.line.isConnected) return;
    const p = board.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    pen.line.points.appendItem(p.matrixTransform(board.getScreenCTM().inverse()));
  };
  board.onlostpointercapture = () => { pen = null; };
  get('undoInk').onclick = () => strokes.get(current)?.pop()?.remove();
  get('clearInk').onclick = () => {
    strokes.delete(current);
    get('ink').replaceChildren();
  };
})();
