(function(kit,P){
  'use strict';
  const palette=['#3374ed','#06a78e','#f89a29','#9155df','#ed5571','#168ea8'];
  const copy=x=>JSON.parse(JSON.stringify(x));
  const point=([x,y])=>x+','+y;
  const flat=pieces=>pieces.flatMap(p=>p.cells);
  const same=(p,q)=>point(p)===point(q);
  const button=(cmd,text,on=false)=>`<button type="button" data-poly="${cmd}" aria-pressed="${on}">${text}</button>`;
  const dims=c=>[Math.max(...c.map(p=>p[0]))+1,Math.max(...c.map(p=>p[1]))+1];
  function blocks(pieces,selection=[]){
    return pieces.map(({cells,color},k)=>{
      const group=new Set(cells.map(point));
      return cells.map(([x,y])=>{
        const d=[[0,-1],[1,0],[0,1],[-1,0]].map(([dx,dy],i)=>group.has(point([x+dx,y+dy]))?'':['M0 0h1','M1 0v1','M0 1h1','M0 0v1'][i]).join('');
        return `<g transform="translate(${x} ${y})"><rect width="1" height="1" fill="${palette[color]}" stroke="#ffffff99" stroke-width=".035"/><path d="${d}" fill="none" stroke="${selection.includes(k)?'#102652':'#ffffff'}" stroke-width="${selection.includes(k)?.075:.045}"/></g>`;
      }).join('');
    }).join('');
  }
  function mini(c,color=0){
    const cells=P.norm(c),[w,h]=dims(cells);
    return `<svg class="po-mini" viewBox="-.08 -.08 ${w+.16} ${h+.16}">${blocks([{cells,color}])}</svg>`;
  }
  function drawing(pieces,w,h,extra=''){
    const lines=Array.from({length:w+1},(_,i)=>'M'+i+' 0v'+h).join('')+Array.from({length:h+1},(_,i)=>'M0 '+i+'h'+w).join('');
    return `<svg class="po-board" xmlns="http://www.w3.org/2000/svg" viewBox="-.07 -.07 ${w+.14} ${h+.14}" aria-label="${w} 列 ${h} 行方格画布">
    <rect width="${w}" height="${h}" fill="white"/><path d="${lines}" stroke="#bfd1ea" stroke-width=".025"/>
    <rect width="${w}" height="${h}" stroke="#6184b7" stroke-width=".05" fill="none"/>
    <g class="po-cells">${blocks(pieces)}</g>${extra}</svg>`;
  }
  function validate(s){
    if(!s||!Array.isArray(s.pieces)||!Array.isArray(s.found)||s.found.length>12||
      !s.pieces.every(p=>Number.isInteger(p.color)&&palette[p.color]&&Array.isArray(p.cells)&&p.cells.length<=s.w*s.h)||
      ![s.w,s.h].every(n=>Number.isInteger(n)&&n>=1&&n<=24)||!Number.isInteger(s.n)||s.n<1||s.n>5||
      !['free','collect','fill'].includes(s.mode)||!['','I','O','L','T','S'].includes(s.type)||typeof s.different!=='boolean')throw Error('作品参数有误');
    const seen=new Set();
    for(const c of s.found){
      if(!Array.isArray(c)||c.length!==s.n||!c.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isSafeInteger))||
        !P.connected(c)||seen.has(P.key(c)))throw Error('收集记录有误');
      seen.add(P.key(c));
    }
    const result=P.inspect(s.pieces,s);
    if(s.type&&result.issue)throw Error(result.issue);
    return result;
  }
  function create(host,{storageKey='',initial={},locked=false,album=false}={}){
    const seed=copy({w:12,h:8,mode:'free',type:'',different:false,n:4,pieces:[],found:[],...initial});
    validate(seed);
    const base='MathLab:poly:1:'+storageKey;
    const el=document.createElement('section');
    el.className='mt po';
    host.append(el);
    const find=q=>el.querySelector(q);
    const listeners=new Set();
    let history=[copy(seed)],cursor=0,selected=[],color=0,tool='draw',hint=false,shown=0,fold=false,drag=null,stamp=null,compare=null;
    const active=()=>history[cursor];
    const snapshot=()=>copy({version:1,kind:'poly',history,cursor});
    const error=text=>{find('.po-msg').textContent=text;};
    function notify(reason){
      paint();
      if(storageKey)try{localStorage.setItem(base,JSON.stringify(snapshot()));}catch{error('浏览器空间不足，请导出作品。');}
      listeners.forEach(fn=>fn(copy(active()),reason));
    }
    function commit(next,sel=[]){
      validate(next);
      history.splice(cursor+1);
      history.push(next);
      if(history.length>101)history.shift();
      cursor=history.length-1;
      selected=sel;compare=null;
      notify('change');
    }
    function clearSelection(){
      selected=[];stamp=null;compare=null;hint=false;shown=0;tool='draw';
    }
    function jump(n){
      if(!history[n])return;
      clearSelection();cursor=n;notify('review');
    }
    function restore(data){
      if(data?.version!==1||data.kind!=='poly'||!Array.isArray(data.history)||data.history.length>101||
         !Number.isInteger(data.cursor)||!data.history[data.cursor])throw Error('无效作品');
      for(const s of data.history){
        validate(s);
        if(locked&&['mode','n','type','different',...(seed.mode==='fill'?['w','h']:[])].some(k=>s[k]!==seed[k]))throw Error('请选择同一活动的作品');
      }
      clearSelection();history=copy(data.history);cursor=data.cursor;notify('restore');
    }
    function named(){
      try{return JSON.parse(localStorage.getItem(base+':names')||'[]');}catch{return [];}
    }
    function showFiles(){
      const list=named();
      find('.po-extra').innerHTML='<div class="po-tools"><input maxlength="36" aria-label="作品名称" placeholder="作品名称">'+button('save','保存作品')+button('png','导出 PNG')+
        '<select aria-label="本机作品"><option value="">本机作品</option></select>'+button('load','打开')+'</div>';
      list.forEach((name,i)=>find('.po-extra select').add(new Option(name,i)));
    }
    function png(){
      const s=active(),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      const name=find('.po-extra input')?.value.trim()||'我的多连块';
      const scale=Math.min(160,1800/Math.max(s.w,s.h));
      canvas.width=Math.max(720,s.w*scale+80);canvas.height=s.h*scale+160;
      ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.font='bold 35px sans-serif';ctx.fillStyle='#153875';ctx.fillText(name,40,65,canvas.width-80);
      const image=new Image();
      image.onload=()=>{
        ctx.drawImage(image,(canvas.width-s.w*scale)/2,110,s.w*scale,s.h*scale);
        const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download=name+'.png';a.click();
      };
      image.onerror=()=>error('图片生成失败。');
      image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(drawing(s.pieces,s.w,s.h).replace('<svg ',`<svg width="${s.w*scale}" height="${s.h*scale}" `));
    }
    function paint(){
      const s=active(),fill=s.mode==='fill',collect=s.mode==='collect',r=validate(s);
      const toggle=button('fold',fold?'☰ 工具':'收起 ›');
      const options=locked?'':`<select aria-label="工作模式" data-mode>${['自由拼搭','探索与收集','区域填充'].map((x,i)=>'<option '+(s.mode===['free','collect','fill'][i]?'selected':'')+'>'+x+'</option>').join('')}</select>`;
      const status=fill?`已覆盖 ${r.covered} 格 · 剩余 ${r.left} 格${r.complete?'　✓ 拼好了':!r.left?'　'+r.issue:''}`:collect?`${r.covered} / ${s.n} 格　已收集 ${s.found.length} 种`:`共 ${r.covered} 格`;
      const paletteHTML=palette.map((c,i)=>button('color:'+i,`<i style="background:${c}"></i><span hidden>颜色 ${i+1}</span>`,color===i)).join('');
      const tools=[['draw','＋ 方格'],['select','⌖ 选择'],['join','⊞ 组合'],['split','⊟ 拆分'],['ccw','↶ 左转'],['cw','↷ 右转'],['flip','↔ 左右翻'],['up','↕ 上下翻'],['copy','▣ 复制'],['delete','× 删除']];
      const actions=tools.filter(([k])=>!fill||!['draw','join','split'].includes(k)).map(([k,name])=>button(k,name,tool===k&&!stamp)).join('');
      const occupied=flat(s.pieces);
      const tips=hint?P.border(occupied).filter(([x,y])=>x>=0&&x<s.w&&y>=0&&y<s.h).map(([x,y])=>`<circle cx="${x+.5}" cy="${y+.5}" r=".14" fill="#eb8b09"/>`).join(''):'';
      const choices=(s.type?P.catalog[4].filter(t=>t.name===s.type):[...P.catalog[2],...P.catalog[3],...P.catalog[4]]);
      const stamps=fill?'<div class="po-tools po-stamps">'+choices.map(({cells},i)=>button('stamp:'+i,mini(cells,i%6),stamp?.id===i)).join('')+'</div>':'';
      const placeholder=album&&collect?'<span class="missing">'+(s.found.length<P.catalog[s.n].length?'?':'已集齐')+'</span>':'';
      const shelf=collect?'<div class="po-tools po-shelf"><b>'+(album?'我的图鉴':'收集区')+'</b>'+
        button('clearAlbum','清空图鉴')+'<div class="po-tools po-confirm" hidden>清空本环节的 '+s.found.length+' 种图形？保留画布。'+
        button('cancelClear','取消')+button('confirmClear','确认清空')+'</div>'+s.found.map((c,i)=>button('reuse:'+i,mini(c,i%6))).join('')+
        placeholder+button('one','揭示一种')+button('all',shown===P.catalog[s.n].length?'收起示例':'展示全部图形')+'</div>':'';
      const answers=shown?'<div class="po-tools po-gallery">'+P.catalog[s.n].slice(0,shown).map(t=>mini(t.cells)+t.name).join('')+(shown===P.catalog[s.n].length?'　共 '+shown+' 种':'')+'</div>':'';
      el.innerHTML=`<div class="po-tools po-head">${options}<strong>${status}</strong>
        <span class="po-space"></span>${button('undo','↶ 撤销')+button('redo','↷ 重做')+button('reset','复原')+button('wipe',collect?'清空画布':'清空')+button('files','作品')+toggle}</div>
        <div class="po-extra"></div>
        <div class="po-body"><div class="po-canvas">${drawing(s.pieces,s.w,s.h,tips+'<g class="po-ghost" opacity=".65"></g>')}</div>
        <aside ${fold?'hidden':''}>${stamps}<div class="po-tools po-colors">${paletteHTML}</div>
        <div class="po-actions">${actions}</div>
        ${collect?button('hint','可加位置',hint)+button('collect','收集图形'):''}
        ${fill?button('answer','参考摆法'):button('test','检查连接')}
        ${!fill||!locked?button('size','网格设置'):''}
        </aside></div>
        <div class="po-msg" role="status"></div>${shelf+answers}<div class="po-demo"></div>`;
      find('.po-cells').innerHTML=blocks(s.pieces,selected);
      find('[data-poly=undo]').disabled=!cursor;
      find('[data-poly=redo]').disabled=cursor===history.length-1;
      if(collect)find('[data-poly=clearAlbum]').disabled=!s.found.length;
      find('[data-poly=one]')?.toggleAttribute('disabled',shown>=P.catalog[s.n].length);
      if(stamp)find('.po-msg').innerHTML=mini(stamp.cells,color)+'点空格放置，点旋转或翻转调整方向。';
      else error(fill?'先选图块，再点格子放置。拖动已放好的图块可以移动。':tool==='draw'?'点击增减方格，按住拖动画一笔。相邻同色方格自动连成一块。':'点图块选中或取消，可多选。拖动移位，点空白取消选择。');
      if(compare){
        showComparison();
        find('.po-demo').scrollIntoView({block:'nearest'});
      }
    }
    function showComparison(){
      const {source,index,flip,rot}=compare;
      let next=P.norm(source),steps=mini(next)+' 平移对齐 ';
      if(flip){next=P.turn(next,'flip');steps+=' → 左右翻 '+mini(next);}
      for(let i=0;i<rot;i++){next=P.turn(next,'cw');steps+=' → 右转 90° '+mini(next);}
      error('与第 '+(index+1)+' 个图形相同。');
      find('.po-demo').innerHTML='<div class="po-tools">'+steps+' = '+mini(active().found[index],index%6)+' 完全重合</div>';
    }
    function adjustSize(){
      const s=active();
      const input=(id,label,n,max)=>`<label>${label}<input data-dim="${id}" type="number" min="1" max="${max}" value="${n}"></label>`;
      const select=s.mode==='fill'?'<select aria-label="限制类型"><option value="">不限类型</option>'+[...'IOLTS'].map(t=>'<option '+(s.type===t?'selected':'')+'>'+t+'</option>').join('')+'</select>':'';
      find('.po-extra').innerHTML='<div class="po-tools">'+input('w','列',s.w,24)+input('h','行',s.h,24)+(s.mode==='collect'&&!locked?input('n','格数',s.n,5):'')+select+button('apply','应用')+'</div>';
    }
    function components(cells,color){
      const rest=new Map(cells.map(p=>[point(p),p])),out=[];
      while(rest.size){
        const group=[rest.values().next().value];rest.delete(point(group[0]));
        for(const cell of group)for(const p of P.border([cell]))if(rest.delete(point(p)))group.push(p);
        out.push({cells:group,color});
      }
      return out;
    }
    function ink(s,p,add){
      const i=s.pieces.findIndex(piece=>piece.cells.some(q=>same(q,p)));
      if(i>=0&&!add){
        const old=s.pieces[i];
        s.pieces.splice(i,1,...components(old.cells.filter(q=>!same(q,p)),old.color));
      }else if(i<0&&add){
        const near=P.border([p]).map(point);
        const cells=[p];
        s.pieces=s.pieces.filter(piece=>{
          if(piece.color!==color||!piece.cells.some(q=>near.includes(point(q))))return true;
          cells.push(...piece.cells);return false;
        });
        s.pieces.push({cells,color});
      }
    }
    function attempt(f){try{f();}catch(e){error(e.message);}}
    function action(cmd,arg){
      const s=copy(active()),parts=s.pieces,sel=selected.map(i=>parts[i]),cells=flat(sel);
      const rest=parts.filter((_,i)=>!selected.includes(i));
      switch(cmd){
        case 'undo':return jump(cursor-1);
        case 'redo':return jump(cursor+1);
        case 'reset':{const start=locked?copy(seed):{...s,pieces:[]};if(s.mode==='collect'&&s.n===start.n)start.found=s.found;clearSelection();return commit(start);}
        case 'clearAlbum':
        case 'cancelClear':{
          const ask=cmd==='clearAlbum';
          find('.po-confirm').hidden=!ask;
          find('[data-poly=clearAlbum]').hidden=ask;
          find(ask?'[data-poly=cancelClear]':'[data-poly=clearAlbum]').focus();
          return;
        }
        case 'confirmClear':
          if(!s.found.length||find('.po-confirm').hidden)return;
          s.found=[];shown=0;
          commit(s,selected);
          return error('已清空本环节的图鉴。需要恢复时，点「撤销」。');
        case 'wipe':clearSelection();s.pieces=[];return commit(s);
        case 'fold':fold=!fold;break;
        case 'files':return showFiles();
        case 'png':return png();
        case 'save':{
          const name=find('.po-extra input').value.trim();
          if(!name)throw Error('请填写作品名称。');
          const list=named();
          if(list.includes(name)&&!confirm('更新同名作品？'))return;
          localStorage.setItem(base+':work:'+name,JSON.stringify(snapshot()));
          localStorage.setItem(base+':names',JSON.stringify([...new Set([...list,name])]));
          showFiles();return error('作品已保存在本机。');
        }
        case 'load':{
          const name=named()[find('.po-extra select').value];
          if(!name)throw Error('请选择作品。');
          return restore(JSON.parse(localStorage.getItem(base+':work:'+name)));
        }
        case 'size':return adjustSize();
        case 'apply':{
          for(const input of el.querySelectorAll('[data-dim]')){
            if(!input.value||!input.reportValidity())return;
            s[input.dataset.dim]=input.valueAsNumber;
          }
          if(active().n!==s.n)s.found=[];
          if(s.mode==='fill')s.type=find('.po-extra select').value;
          clearSelection();return commit(s);
        }
        case 'hint':hint=!hint;break;
        case 'one':shown++;break;
        case 'all':shown=shown===P.catalog[s.n].length?0:P.catalog[s.n].length;break;
        case 'test':return error(P.connected(flat(parts))?'全部方格通过整条边相连。':'还没有连成一块，只有顶点相碰不算。');
        case 'collect':{
          const source=flat(parts),match=P.collect(source,s.n,s.found);
          if(match.index!==undefined){compare={...match,source};return paint();}
          s.found.push(match.cells);commit(s);return error('已收集。复原后试试另一种拼法。');
        }
        case 'reuse':{
          const c=s.found[arg],[w,h]=dims(c);
          s.pieces=[{cells:P.shift(c,Math.floor((s.w-w)/2),Math.floor((s.h-h)/2)),color}];
          return commit(s,[0]);
        }
        case 'answer':{
          const solution=P.solve(s);
          const area=find('.po-demo');
          area.innerHTML=area.innerHTML?'':'<div class="po-tools"><b>参考摆法</b>'+(solution?drawing(solution,s.w,s.h):'已遍历所有朝向与位置，无法铺满。观察边角会留下什么空格？')+button('answer','收起')+'</div>';
          if(area.innerHTML)area.scrollIntoView({block:'nearest'});
          return;
        }
        case 'stamp':{
          const choices=s.type?P.catalog[4].filter(t=>t.name===s.type):[...P.catalog[2],...P.catalog[3],...P.catalog[4]];
          stamp={id:arg,cells:choices[arg].cells};selected=[];break;
        }
        case 'draw':case 'select':tool=cmd;selected=[];stamp=null;break;
        case 'color':
          color=arg;
          if(sel.length){sel.forEach(p=>p.color=color);return commit(s,selected);}
          break;
        default:{
          if(stamp&&['cw','ccw','flip','up'].includes(cmd)){stamp.cells=P.turn(stamp.cells,cmd);break;}
          if(!cells.length)throw Error('请先选择图块。');
          if(cmd==='delete'){s.pieces=rest;return commit(s);}
          if(cmd==='join'||cmd==='split'){
            if(cmd==='join'&&!P.connected(cells))throw Error('只有整边相连的图块才能组合。');
            s.pieces=rest.concat(cmd==='join'?[{cells,color:sel[0].color}]:cells.map(p=>({cells:[p],color})));
            return commit(s,cmd==='join'?[rest.length]:[]);
          }
          if(cmd==='copy'){
            for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){
              const [u,v]=P.bounds(cells);
              const copies=sel.map(p=>({cells:P.shift(p.cells,x-u,y-v),color:p.color}));
              s.pieces=parts.concat(copies);
              try{validate(s);}catch{continue;}
              return commit(s,copies.map((_,i)=>parts.length+i));
            }
            throw Error('没有足够的空位。');
          }
          const [u,v]=P.bounds(cells),[w,h]=dims(P.norm(cells));
          const map=([x,y])=>({cw:[h-1-y,x],ccw:[y,w-1-x],flip:[w-1-x,y],up:[x,h-1-y]})[cmd];
          const swap=cmd==='cw'||cmd==='ccw';
          sel.forEach(p=>p.cells=P.shift(P.shift(p.cells,-u,-v).map(map),Math.min(u,s.w-(swap?h:w)),Math.min(v,s.h-(swap?w:h))));
          return commit(s,selected);
        }
      }
      paint();
      if(shown)find('.po-gallery').scrollIntoView({block:'nearest'});
    }
    el.onclick=e=>{
      const b=e.target.closest('[data-poly]');
      if(!b||drag)return;
      const [cmd,arg]=b.dataset.poly.split(':');
      attempt(()=>action(cmd,+arg));
    };
    el.onchange=e=>{
      if(!e.target.matches('[data-mode]'))return;
      const mode=['free','collect','fill'][e.target.selectedIndex];
      clearSelection();commit({...seed,mode,pieces:[],found:[],type:'',different:false,w:mode==='fill'?4:12,h:mode==='fill'?4:8});
    };
    function coords(e){
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(find('.po-board').getScreenCTM().inverse());
      return [Math.floor(p.x),Math.floor(p.y)];
    }
    function preview(e){
      const [x,y]=coords(e),[a,b]=drag.start;
      const next=drag.next;
      if(drag.kind==='ink'){
        if(x<0||y<0||x>=next.w||y>=next.h)return;
        const [i,j]=drag.last,n=Math.max(1,Math.abs(x-i),Math.abs(y-j));
        for(let k=1;k<=n;k++)ink(next,[Math.round(i+(x-i)*k/n),Math.round(j+(y-j)*k/n)],drag.add);
        drag.last=[x,y];find('.po-cells').innerHTML=blocks(next.pieces);
      }else{
        drag.moved=x!==a||y!==b;
        const moved=drag.ids.map(id=>{
          const piece=next.pieces[id];
          piece.cells=P.shift(active().pieces[id].cells,x-a,y-b);return piece;
        });
        find('.po-ghost').innerHTML=blocks(moved);
      }
    }
    el.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||drag||!e.target.closest('.po-canvas svg'))return;
      const start=coords(e),[x,y]=start,s=active();
      if(x<0||y<0||x>=s.w||y>=s.h)return;
      const hit=s.pieces.findIndex(p=>p.cells.some(q=>same(q,start)));
      const next=copy(s);
      if(s.mode==='fill'&&hit<0&&stamp){
        const [a,b]=stamp.cells[0];
        next.pieces.push({cells:P.shift(stamp.cells,x-a,y-b),color});
        return attempt(()=>{commit(next);color=(color+1)%palette.length;paint();});
      }
      if(s.mode!=='fill'&&tool==='draw'){
        selected=[];drag={kind:'ink',start,last:start,next,add:hit<0,id:e.pointerId};
      }else{
        stamp=null;
        if(hit<0){selected=[];return paint();}
        const ids=selected.includes(hit)?selected:[hit];
        drag={kind:'move',start,next,ids,hit,id:e.pointerId};
      }
      el.setPointerCapture(e.pointerId);preview(e);
    };
    el.onpointermove=e=>{if(drag?.id===e.pointerId)preview(e);};
    el.onpointerup=e=>{
      if(drag?.id!==e.pointerId)return;
      preview(e);
      const {kind,hit,next,ids,moved}=drag;drag=null;
      if(kind==='move'&&!moved){
        selected=selected.includes(hit)?selected.filter(i=>i!==hit):next.mode==='fill'?[hit]:[...selected,hit];
        return paint();
      }
      try{commit(next,ids||[]);}catch(err){paint();error(err.message);}
    };
    el.onpointercancel=el.onlostpointercapture=e=>{if(drag?.id===e.pointerId){drag=null;paint();}};
    paint();
    if(storageKey)try{
      const raw=localStorage.getItem(base);
      if(raw)restore(JSON.parse(raw));
    }catch{error('存档不可用，已打开初始画布。');}
    return {getState:()=>copy(active()),getResult:()=>validate(active()),restore,
      exportJSON:()=>JSON.stringify(snapshot()),importJSON:text=>restore(JSON.parse(text)),
      hideExamples(){shown=0;hint=false;compare=null;paint();},
      setHint(on){hint=Boolean(on);paint();},
      setStarter(pieces){
        const start={...seed,pieces:copy(pieces),found:active().found};
        validate(start);
        seed.pieces=copy(pieces);
        clearSelection();commit(start);
      },
      reset:()=>action('reset'),undo:()=>jump(cursor-1),redo:()=>jump(cursor+1),
      onChange(fn){listeners.add(fn);return ()=>listeners.delete(fn);},
      destroy(){listeners.clear();el.remove();}};
  }
  kit.names.poly='多连块';
  kit.poly=create;
})(MathLabTools,MathLabPoly);
