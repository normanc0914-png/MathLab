'use strict';
const areaLabs = (() => {
  const {measure,options,cornerCells,draw}=MathLabRectangle;
  const names={TR:'右上',BL:'左下',TL:'左上',BR:'右下'};
  const setups={
    shapes:{plans:options('area',24),field:'perimeter',ask:'哪种形状用的围栏最短？'},
    cut:{rows:4,cols:6,size:2},
    fence:{plans:options('perimeter',20),field:'area',ask:'哪种围法能种花的面积最大？'}
  };
  const label=p=>p.rows+' × '+p.cols;
  const buttons=(plans,attr)=>plans.map(p=>
    `<button type="button" data-${attr}="${p.rows}">${label(p)}</button>`).join('');
  const instances=new Map();

  function create(key) {
    const spec=setups[key], storageKey='MathLab:grade3:area:1:'+key;
    const panel=document.createElement('section');
    panel.className='area-lab';
    document.getElementById('experiments').append(panel);
    const find=s=>panel.querySelector(s);
    let rounds=[[]], saved=true;
    const valid=event=>Array.isArray(event) && event.length===2 &&
      Number.isInteger(event[1]) && (event[0]==='reset' || (key==='cut' ?
      (event[0]==='cell' && event[1]>=0 && event[1]<24 ||
       event[0]==='guess' && event[1]>=0 && event[1]<=24) :
      ['plan','guess'].includes(event[0]) && spec.plans.some(p=>p.rows===event[1])));
    try {
      const data=JSON.parse(localStorage.getItem(storageKey));
      if(Array.isArray(data) && data.length && data.every(a=>Array.isArray(a) && a.every(valid))) rounds=data;
    } catch {saved=false;}
    function save() {
      try {localStorage.setItem(storageKey,JSON.stringify(rounds));saved=true;}
      catch {saved=false;}
    }
    function record(action,value) {
      rounds.at(-1).push([action,value]);
      save();
      render();
    }
    function describe([action,n]) {
      if(action==='reset') return '重置';
      if(action==='cell') return '点第 '+(Math.floor(n/spec.cols)+1)+' 行第 '+(n%spec.cols+1)+' 格';
      const value=spec.plans ? label(spec.plans.find(p=>p.rows===n)) : n;
      return (action==='guess'?'作答 ':'观察 ')+value;
    }
    function render() {
      const history=rounds.at(-1);
      const events=history.slice(history.map(e=>e[0]).lastIndexOf('reset')+1);
      const active=document.activeElement;
      const focusKey=active && panel.contains(active) ? active.getAttribute('data-focus') : null;
      const open=find('details')?.open;
      panel.innerHTML=`
        <div class="lab-task"></div>
        <div class="lab-feedback" role="status"></div>
        <div class="lab-question"></div>
        <div class="lab-controls">
          <small>第 ${rounds.length} 轮 · ${saved?'记录保留在本机':'仅本页保留，刷新将丢失'}</small>
          <button type="button" data-reset>重置</button>
          <button type="button" data-again>重新挑战</button>
        </div>
        <details class="lab-log"><summary>我的操作记录（本轮 ${history.length} 步）</summary></details>`;
      if(spec.plans) compare(events);
      else cut(events);
      const log=find('details');
      log.open=!!open;
      for(let i=rounds.length-1;i>=0;i--) {
        const line=document.createElement('p');
        line.textContent='第 '+(i+1)+' 轮 · '+(rounds[i].map(describe).join(' → ') || '还没有操作');
        log.append(line);
      }
      if(focusKey) find('[data-focus="'+focusKey+'"]')?.focus({preventScroll:true});
    }

    function compare(events) {
      const {plans,field,ask}=spec;
      const fence=key==='fence';
      const order=rounds.length%2 ? plans : [...plans].reverse();
      const tried=events.filter(([op])=>op==='plan').map(e=>e[1]);
      const seen=plans.filter(p=>tried.includes(p.rows));
      const p=plans.find(t=>t.rows===tried.at(-1)) || order[0];
      const unit=fence?' 米':' 单位', square=fence?' 平方米':' 平方单位';
      const area=t=>t.area+square, perimeter=t=>t.perimeter+unit;
      find('.lab-task').innerHTML=`
        <div class="lab-choices">${buttons(order,'plan')}</div>
        <div class="lab-picture"><div class="lab-grid"></div>
          <div class="lab-key"><b>${p.rows} 行 × ${p.cols} 列</b><span>草坪 · 面积</span><span>围栏 · 周长</span></div>
        </div>
        <div class="lab-readings">
          <div>面积<strong>${tried.length ? label(p)+' = '+area(p) : fence?'？':'24 平方单位'}</strong></div>
          <div>周长<strong>${tried.length ? '2 × ('+p.rows+' + '+p.cols+') = '+perimeter(p) : fence?'20 米':'？'}</strong></div>
        </div>`;
      draw(find('.lab-grid'),p,plans.at(-1).rows,plans[0].cols,fence?'m':'');
      for(const btn of panel.querySelectorAll('[data-plan]')) {
        const n=Number(btn.dataset.plan);
        btn.dataset.focus='plan'+n;
        btn.setAttribute('aria-pressed',tried.length>0 && p.rows===n);
        if(tried.includes(n)) btn.textContent+=' ✓';
      }
      const feedback=find('.lab-feedback');
      feedback.textContent=tried.length ? (fence?
        '沿外圈数，两条长边和两条宽边共 20 米。看一看里面有多少个 1 平方米的格子。':
        '每行 '+p.cols+' 格，共 '+p.rows+' 行。外圈的边长相加就是周长。') :
        '图中先摆出 '+label(p)+'。点选上方方案，记录你的观察。';
      if(tried.length>1) {
        const prev=plans.find(t=>t.rows===tried.at(-2));
        const diff=p[field]-prev[field];
        if(diff) feedback.textContent+=' 和上次相比，'+(fence?'面积':'周长')+
          (diff>0?'增加了 ':'减少了 ')+Math.abs(diff)+(fence?square:unit)+'。';
      }
      if(seen.length) {
        find('.lab-task').insertAdjacentHTML('beforeend',`
          <table><caption>我的比较表 · 已观察 ${seen.length} / ${plans.length}</caption>
          <thead><tr><th>方案</th><th>面积</th><th>周长</th></tr></thead><tbody>
          ${seen.map(t=>`<tr class="${p===t?'current':''}"><td>${label(t)}</td><td>${area(t)}</td><td>${perimeter(t)}</td></tr>`).join('')}
          </tbody></table>`);
      }
      if(seen.length!==plans.length) return;
      const q=find('.lab-question');
      q.innerHTML='<strong>'+ask+'</strong><div class="lab-choices">'+buttons(order,'guess')+'</div>';
      const best=plans.reduce((a,b)=>(fence ? a[field]>b[field] : a[field]<b[field])?a:b);
      const guess=events.filter(e=>e[0]==='guess').at(-1)?.[1];
      for(const btn of q.querySelectorAll('button')) {
        btn.dataset.focus='guess'+btn.dataset.guess;
        btn.setAttribute('aria-pressed',Number(btn.dataset.guess)===guess);
      }
      if(guess) result(guess===best.rows,fence?
        '这五种整米围法的长与宽相加都是 10 米。两边越接近，面积越大。'+label(best)+' 的 '+area(best)+' 最大。':
        '四种形状都铺了 24 格，周长却不同。'+label(best)+' 的外圈最短，只有 '+perimeter(best)+'。',
        fence?'再比较表中的面积，找一个更大的数。':'再看周长这一列，哪一个数更小？');
    }
    function result(ok,why,hint) {
      const line=document.createElement('p');
      line.className=ok?'correct':'retry';
      line.textContent=ok?'答对了！'+why:'再试试。'+hint;
      find('.lab-question').append(line);
    }

    function cut(events) {
      const {rows,cols,size}=spec;
      const corner=Object.keys(names)[(rounds.length-1)%4];
      const target=cornerCells(rows,cols,size,corner);
      const removed=new Set();
      for(const [action,n] of events) {
        if(action==='cell' && target.includes(n)) {
          if(removed.has(n)) removed.delete(n);
          else removed.add(n);
        }
      }
      const total=measure(rows,cols).area, done=removed.size===target.length;
      find('.lab-task').innerHTML=`
        <div class="lab-picture">
          <strong>${names[corner]}角 · 挖去 ${size} × ${size} 的正方形</strong>
          <div class="cut-grid" style="--cols:${cols}"></div>
          <div class="lab-key">6 列 × 4 行 · 已挖 ${removed.size} / ${target.length} 格</div>
        </div>`;
      const grid=find('.cut-grid');
      for(let n=0;n<total;n++) {
        const cell=document.createElement('button');
        cell.type='button';
        cell.dataset.cell=n;
        cell.dataset.focus='cell'+n;
        cell.className=removed.has(n)?'hole':target.includes(n)?'marked':'';
        cell.textContent=removed.has(n)?'＋':target.includes(n)?'−':'';
        cell.setAttribute('aria-label',describe(['cell',n])+(removed.has(n)?'，补回':target.includes(n)?'，挖去':'，保留'));
        grid.append(cell);
      }
      const last=events.at(-1);
      find('.lab-feedback').textContent=last?.[0]==='cell' && !target.includes(last[1]) ?
        '这一格在缺口外，请保留。找找带减号的格子。' : done ?
        '缺口挖好了。可以从整块中减去缺口，也可以把剩下的草坪分成两个长方形。' :
        '点减号挖去一格，点加号补回。每格代表 1 平方单位。';
      if(!done) return;
      find('.lab-question').innerHTML=`<form>
        <label>6 × 4 − 2 × 2 = <input data-focus="answer" type="number" min="0" max="${total}" required inputmode="numeric" aria-label="剩余面积"> 平方单位</label>
        <button type="submit">检查</button></form>`;
      if(last[0]==='guess') {
        find('input').value=last[1];
        const left=total-measure(size,size).area;
        result(last[1]===left,'6 × 4 − 2 × 2 = '+total+' − '+target.length+' = '+left+' 平方单位。分成两块也能验证，6 × 2 + 4 × 2 = '+left+'。','先数缺口有几行，每行有几格，再从整块面积中减去。');
      }
    }

    panel.onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn) return;
      const data=btn.dataset;
      if('reset' in data || 'again' in data) {
        if('again' in data) rounds.push([]);
        else rounds.at(-1).push(['reset',0]);
        save();
        render();
      } else {
        for(const op of ['plan','cell','guess']) if(op in data) record(op,Number(data[op]));
      }
    };
    panel.onsubmit=e=>{
      e.preventDefault();
      record('guess',find('input').valueAsNumber);
    };
    render();
    return panel;
  }
  return {
    show(key) {
      if(key && !instances.has(key)) instances.set(key,create(key));
      for(const [id,panel] of instances) panel.hidden=id!==key;
    }
  };
})();
