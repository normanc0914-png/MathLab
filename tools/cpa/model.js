// One unit is one cell, independent of CSS pixels and viewport size.
(function (root) {
  'use strict';
  const types = ['apple','ball','child1','child2','child3','child4','square','circle','triangle','number'];
  const defaults = {
    cols: 12, rows: 6, grid: true, snap: false, lockSnap: false, overlap: true, outside: false,
    showCount: true, allowAdd: true, allowDelete: true, allowed: types,
    counts: {}, initial: [], storageKey: ''
  };
  const copy = value => JSON.parse(JSON.stringify(value));
  function check(ok, msg = '作品格式不正确') {
    if (!ok) throw new Error(msg);
  }
  function config(options) {
    const c = {...defaults, ...options};
    for (const key of Object.keys(defaults)) {
      if (typeof defaults[key] === 'boolean') check(typeof c[key] === 'boolean', key);
    }
    for (const size of [c.cols,c.rows]) check(Number.isInteger(size) && size >= 1 && size <= 40, '行列范围为 1～40');
    check(Array.isArray(c.allowed) && c.allowed.every(k => types.includes(k)), '未知素材');
    check(typeof c.storageKey === 'string' && Array.isArray(c.initial) && c.counts && typeof c.counts === 'object');
    c.allowed = [...new Set(c.allowed)];
    return copy(c);
  }

  function position(c, x, y) {
    check(Number.isFinite(x) && Number.isFinite(y), '坐标无效');
    function fit(v, size) {
      const n = c.snap ? Math.round(v) : Math.round(v * 1000) / 1000;
      // The renderer reserves one cell beyond each edge when enabled.
      const margin = c.outside ? 1 : 0;
      return Math.max(-margin, Math.min(size - 1 + margin, n)) || 0;
    }
    return {x:fit(x,c.cols), y:fit(y,c.rows)};
  }
  function collides(items, point, except) {
    return items.some(t => t.id !== except && Math.abs(t.x-point.x) < 0.999999 &&
      Math.abs(t.y-point.y) < 0.999999);
  }
  function space(c, items) {
    for (let y=0; y<c.rows; y++) {
      for (let x=0; x<c.cols; x++) if (!collides(items,{x,y})) return {x,y};
    }
    check(c.overlap, '没有可放置的空格');
    return {x:0,y:0};
  }
  function piece(c, items, raw, id) {
    check(raw && c.allowed.includes(raw.type), '此处不能使用该素材');
    // Free moves made before switching snap on remain valid history.
    const {x,y} = position(c.lockSnap ? c : {...c,snap:false},raw.x,raw.y);
    check(x === raw.x && y === raw.y, '位置超出范围或不符合吸附规则');
    check(c.overlap || !collides(items,{x,y},id), '此处已被占用');
    const item = {id,type:raw.type,x,y};
    if (raw.type === 'number') {
      item.value = raw.value ?? 1;
      check(Number.isInteger(item.value) && item.value >= 0 && item.value <= 99, '数字范围为 0～99');
    }
    return item;
  }
  function seed(c) {
    const items = [];
    function put(raw) {
      check(items.length < 200, '最多放置 200 个对象');
      items.push(piece(c,items,raw,items.length+1));
    }
    c.initial.forEach(put);
    for (const [type,n] of Object.entries(c.counts)) {
      check(c.allowed.includes(type) && Number.isInteger(n) && n >= 0 && n <= 200, '初始数量无效');
      for (let i=0;i<n;i++) put({type,...space(c,items)});
    }
    return items;
  }

  // Replaying validated commands also reconstructs the undo/redo cursor after import.
  function model(options = {}) {
    const c = config(options);
    const initial = seed(c);
    const frames = [initial];
    const actions = [];
    let cursor = 0;
    const current = () => frames[cursor];
    function apply(action) {
      const items = current();
      const {op,id} = action;
      const item = items.find(t => t.id === id);
      const next = items.slice();
      let event;
      if (op === 'add' || op === 'copy') {
        check(c.allowAdd && items.length < 200, '不能再添加对象');
        if (op === 'copy') check(item, '请先选择对象');
        const raw = op === 'copy' ? {...item,...space(c,items)} : action;
        const added = piece(c,items,raw,initial.length+cursor+1);
        next.push(added);
        event = op === 'copy' ? {op,id} : {...added,op};
      } else if (op === 'move') {
        check(item);
        const moved = piece(c,items,{...item,x:action.x,y:action.y},id);
        if (moved.x === item.x && moved.y === item.y) return false;
        next[next.indexOf(item)] = moved;
        event = {op,id,x:moved.x,y:moved.y};
      } else if (op === 'delete' || op === 'clear') {
        check(c.allowDelete, '本活动不允许删除');
        if (op === 'delete') {
          check(item);
          next.splice(next.indexOf(item),1);
          event = {op,id};
        } else {
          if (!items.length) return false;
          next.length = 0;
          event = {op};
        }
      } else throw new Error('未知操作');
      check(cursor < 5000, '记录已达 5000 步，请导出后重置');
      actions.length = cursor;
      frames.length = cursor+1;
      actions.push(event);
      frames.push(next);
      cursor++;
      return true;
    }
    function state() {
      return copy({version:1,cols:c.cols,rows:c.rows,grid:c.grid,snap:c.snap,items:current(),actions,cursor});
    }
    function restore(data) {
      check(data && data.version === 1 && data.cols === c.cols && data.rows === c.rows &&
        Array.isArray(data.actions) && data.actions.length <= 5000 &&
        Number.isInteger(data.cursor) && data.cursor >= 0 && data.cursor <= data.actions.length);
      check(typeof data.grid === 'boolean' && typeof data.snap === 'boolean' &&
        (!c.lockSnap || data.snap === c.snap), '作品吸附设置不兼容');
      const temp = model({...c,grid:data.grid,snap:data.snap});
      for (const event of data.actions) check(temp.apply(event));
      while (temp.cursor > data.cursor) temp.undo();
      const replay = temp.items;
      check(Array.isArray(data.items) && data.items.length === replay.length &&
        replay.every((t,i) => data.items[i] && Object.keys(t).every(k => t[k] === data.items[i][k])),
        '作品与当前活动或记录不匹配');
      return temp;
    }
    return {
      get options(){return copy(c);}, get items(){return copy(current());},
      get cursor(){return cursor;}, get length(){return actions.length;},
      state, restore, apply,
      undo(){if (!cursor) return false; cursor--; return true;},
      redo(){if (cursor === actions.length) return false; cursor++; return true;},
      add(type,value){return apply({op:'add',type,value,...space(c,current())});},
      move(id,x,y){return apply({op:'move',id,...position(c,x,y)});}
    };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = {model,position};
  else root.MathLabCPA = {model,position};
})(globalThis);
