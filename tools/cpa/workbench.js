(function (cpa) {
  'use strict';
  const {labels,icon} = cpa.art;
  const glyph = {
    undo:'M9 5L3 11L9 17M3 11H14Q21 11 21 20',
    redo:'M15 5L21 11L15 17M21 11H10Q3 11 3 20',
    copy:'M8 8H21V21H8ZM4 16H3V3H16V4',
    delete:'M4 6H20M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17',
    reset:'M4 4V10H10M4 10A9 9 0 1 1 5 17',
    save:'M4 3H17L21 7V21H4ZM8 3V9H16V3M8 21V14H17V21'
  };
  function button(key,text) {
    const svg = glyph[key] ? '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+glyph[key]+'"/></svg>' : '';
    return '<button type="button" data-act="'+key+'">'+svg+text+'</button>';
  }

  function create(container,options={}) {
    let m = cpa.model(options);
    let cfg = m.options;
    let selected = null, drag = null, dead = false;
    const listeners = new Set();
    const root = document.createElement('div');
    root.className = 'cpa';
    const find = s => root.querySelector(s);
    const control = name => find('[data-act="'+name+'"]');
    root.innerHTML = `
      <div class="cpa-bar">
        ${button('undo','撤销')+button('redo','重做')+button('copy','复制')+button('delete','删除')}
        <span class="cpa-spacer"></span>
        <label><input type="checkbox" name="grid">方格</label>
        <label><input type="checkbox" name="snap">吸附</label>
        ${button('clear','清空')+button('reset','重置')}
      </div>
      <div class="cpa-body">
        <div class="cpa-tray"><strong>素材库</strong><div class="cpa-library"></div>
          <label class="cpa-number">卡片数字 <input type="number" min="0" max="99" value="1"></label>
        </div>
        <div class="cpa-stage"><div class="cpa-board" aria-label="操作区域"></div></div>
      </div>
      <div class="cpa-info"><strong></strong><span role="status"></span></div>
      <div class="cpa-files">${button('save','保存到本机')+button('load','读取作品')+button('export','导出 JSON')+button('import','导入 JSON')}
        <input type="file" accept=".json,application/json" hidden>
      </div>`;
    container.append(root);
    const board = find('.cpa-board'), tray = find('.cpa-library');
    const file = find('[type=file]'), number = find('[type=number]');
    const message = text => {find('[role=status]').textContent = text;};
    function ready() {if (dead) throw new Error('操作台已销毁');}
    function storageKey() {
      if (!cfg.storageKey) throw new Error('请配置作品存储键');
      return 'MathLab:CPA:1:'+cfg.storageKey;
    }
    function place(el,t) {
      el.style.left = (100*t.x/cfg.cols)+'%';
      el.style.top = (100*t.y/cfg.rows)+'%';
    }
    function select(id) {
      selected = id;
      for (const el of board.children) el.setAttribute('aria-pressed', Number(el.dataset.id) === id);
      control('copy').disabled = !id || !cfg.allowAdd;
      control('delete').disabled = !id || !cfg.allowDelete;
    }
    function render(moving=false) {
      drag = null;
      const items = m.items;
      const pad = cfg.outside ? 2 : 0;
      const stage = find('.cpa-stage');
      stage.style.aspectRatio = (cfg.cols+pad)+' / '+(cfg.rows+pad);
      stage.style.maxWidth = (cfg.cols+pad)*110+'px';
      board.style.width = (100*cfg.cols/(cfg.cols+pad))+'%';
      board.style.height = (100*cfg.rows/(cfg.rows+pad))+'%';
      board.style.setProperty('--cw',100/cfg.cols+'%');
      board.style.setProperty('--ch',100/cfg.rows+'%');
      board.classList.toggle('cpa-grid',cfg.grid);
      find('[name=grid]').checked = cfg.grid;
      find('[name=snap]').checked = cfg.snap;
      // A course can lock snapping; grid visibility never changes the math.
      find('[name=snap]').disabled = !!cfg.lockSnap;
      find('.cpa-number').hidden = !cfg.allowed.includes('number') || !cfg.allowAdd;
      if (!moving) {
        tray.replaceChildren();
        for (const type of cfg.allowed) {
          const el = document.createElement('button');
          el.type = 'button';
          el.dataset.type = type;
          el.disabled = !cfg.allowAdd;
          el.innerHTML = icon(type)+'<span>'+labels[type]+'</span>';
          tray.append(el);
        }
        board.replaceChildren();
        for (const t of items) {
          const el = document.createElement('button');
          el.type = 'button';
          el.dataset.id = t.id;
          el.dataset.type = t.type;
          el.setAttribute('aria-label',labels[t.type]+(t.value ?? '')+' · '+t.id);
          el.innerHTML = icon(t.type,t.value);
          place(el,t);
          board.append(el);
        }
      } else {
        for (const el of board.children) {
          place(el,items.find(t=>t.id===Number(el.dataset.id)));
        }
      }
      select(items.some(t => t.id === selected) ? selected : null);
      control('clear').disabled = !cfg.allowDelete || !items.length;
      control('undo').disabled = !m.cursor;
      control('redo').disabled = m.cursor === m.length;
      control('load').disabled = control('save').disabled = !cfg.storageKey;
      find('.cpa-info strong').textContent = cfg.showCount ? '共 '+items.length+' 个对象' : '';
      message(selected ? '已选中 · '+labels[items.find(t=>t.id===selected).type] :
        (cfg.allowAdd ? '点击素材添加，拖动调整位置' : '拖动调整位置，数量固定'));
    }
    function notify(reason) {
      render(reason === 'move');
      for (const fn of listeners) fn(m.state(),reason);
    }
    function restore(data) {
      ready();
      m = m.restore(data);
      cfg = m.options;
      selected = null;
      notify('restore');
    }
    function attempt(fn) {
      try {fn();} catch (err) {render();message(err.message);}
    }
    function updateConfig(patch) {
      ready();
      const next = cpa.model({...cfg,...patch});
      const restart = ['initial','counts','cols','rows','allowed','storageKey'].some(k => k in patch);
      m = restart ? next : next.restore({...m.state(),snap:next.options.snap,grid:next.options.grid});
      cfg = m.options;
      if (restart) selected = null;
      notify('config');
    }
    const api = {
      getState(){ready();return m.state();},
      restore,updateConfig,
      reset(){ready();m=cpa.model(cfg);selected=null;notify('reset');},
      undo(){ready();if (m.undo()) notify('undo');},
      redo(){ready();if (m.redo()) notify('redo');},
      onChange(fn){ready();listeners.add(fn);return () => listeners.delete(fn);},
      exportJSON(){return JSON.stringify(api.getState());},
      importJSON(text){ready();restore(JSON.parse(text));},
      save(){ready();localStorage.setItem(storageKey(),api.exportJSON());},
      load(){
        ready();
        const data = localStorage.getItem(storageKey());
        if (data === null) return false;
        api.importJSON(data);
        return true;
      },
      destroy(){
        dead=true;
        listeners.clear();
        root.remove();
        root.onchange=root.onclick=board.onpointerdown=board.onpointermove=null;
        board.ontouchmove=board.onpointerup=board.onpointercancel=board.onlostpointercapture=null;
        drag=null;
      }
    };
    const commands = {
      undo:api.undo, redo:api.redo, reset:api.reset,
      save(){api.save();message('已保存到本机');},
      load(){message(api.load() ? '已恢复作品' : '本机还没有保存的作品');},
      export(){
        const link=document.createElement('a');
        link.href=URL.createObjectURL(new Blob([api.exportJSON()],{type:'application/json'}));
        link.download='MathLab-CPA.json';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      },
      import(){file.click();}
    };
    root.onclick = e => attempt(() => {
      const el = e.target.closest('button');
      if (!el || el.disabled) return;
      if (board.contains(el)) {
        if (e.detail === 0) select(Number(el.dataset.id));
        return;
      }
      const op = el.dataset.act;
      if (commands[op]) return commands[op]();
      if (el.dataset.type) m.add(el.dataset.type,number.valueAsNumber);
      else m.apply({op,id:selected});
      selected = !op || op==='copy' ? m.items.at(-1).id : null;
      notify(op || 'add');
    });
    root.onchange = async e => {
      const input = e.target;
      if (input.type==='checkbox') {
        attempt(()=>updateConfig({[input.name]:input.checked}));
      } else if (input===file && file.files.length) {
        const source=file.files[0];
        file.value='';
        try {
          if (source.size>2000000) throw new Error('文件超过 2 MB');
          const text=await source.text();
          if (!dead) {api.importJSON(text);message('已导入作品');}
        } catch (err) {message('导入失败，原作品保留。'+err.message);}
      }
    };
    // Block native swipe handling only during a piece drag.
    board.ontouchmove = e => { if (drag && e.cancelable) e.preventDefault(); };
    board.onpointerdown = e => {
      if (drag || e.button!==0) return;
      const el=e.target.closest('button');
      select(el ? Number(el.dataset.id) : null);
      if (!el) {message('已取消选择');return;}
      const item=m.items.find(t=>t.id===selected);
      message('已选中 · '+labels[item.type]);
      el.setPointerCapture(e.pointerId);
      drag={pointer:e.pointerId,el,item,x:e.clientX,y:e.clientY};
      el.classList.add('moving');
    };
    function target(e) {
      const rect=board.getBoundingClientRect();
      return cpa.position(cfg,drag.item.x+(e.clientX-drag.x)*cfg.cols/rect.width,
        drag.item.y+(e.clientY-drag.y)*cfg.rows/rect.height);
    }
    board.onpointermove = e => {
      if (drag?.pointer===e.pointerId) place(drag.el,target(e));
    };
    board.onpointerup = e => {
      if (drag?.pointer!==e.pointerId) return;
      const {x,y}=target(e);
      const {item,el}=drag;
      drag=null;
      el.classList.remove('moving');
      attempt(()=>{if (m.move(item.id,x,y)) notify('move');});
    };
    board.onpointercancel=board.onlostpointercapture=e=>{
      if (drag?.pointer===e.pointerId) render();
    };
    render();
    return api;
  }
  cpa.create=create;
})(MathLabCPA);
