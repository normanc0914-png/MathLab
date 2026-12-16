(function(kit) {
  'use strict';
  const {compute,shapes,board}=kit.math;
  const range=n=>Array.from({length:n},(_,i)=>i);
  const button=(action,text,pressed,extra='')=>`<button type="button" data-action="${action}" ${pressed==null?'':'aria-pressed="'+pressed+'"'} ${extra}>${text}</button>`;
  const row=(...content)=>'<div class="mt-row">'+content.join('')+'</div>';
  const note=text=>'<div class="mt-note">'+text+'</div>';
  const measures=(...pairs)=>'<div class="mt-measures">'+pairs.map(([title,value])=>`<div>${title}<strong>${value}</strong></div>`).join('')+'</div>';
  const slider=(id,title,min,max,value)=>`<label>${title} <input aria-label="${title}" type="range" min="${min}" max="${max}" value="${value}" data-action="${id}"> <b>${value}</b></label>`;
  const length=v=>Number.isInteger(v)?v:'≈ '+v.toFixed(2);
  const xy=([x,y])=>[32+x*50,32+y*50];
  const shapeNames={rectangle:'长方形',triangle:'三角形',trapezoid:'梯形'};
  function geometry(s) {
    const r=compute('geometry',s);
    const edge=s.map((p,i)=>{
      const [x,y]=xy(p),[u,v]=xy(s[(i+1)%s.length]);
      return `<text x="${(x+u)/2}" y="${(y+v)/2+6}">${length(r.sides[i])}</text>`;
    }).join('');
    const points=s.map((p,i)=>`<button type="button" class="mt-point" data-point="${i}" aria-label="顶点 ${'ABCD'[i]}，横向 ${p[0]}，向下 ${p[1]}" style="left:${xy(p)[0]/664*100}%;top:${xy(p)[1]/364*100}%">${'ABCD'[i]}</button>`).join('');
    return row(...Object.keys(shapes).map(k=>button(k,shapeNames[k],JSON.stringify(shapes[k])===JSON.stringify(s))))+
      `<div class="mt-grid"><svg viewBox="0 0 664 364" aria-label="每格边长为 1">
      <path stroke="#d6e4fb" d="${range(13).map(i=>'M'+(32+i*50)+' 32v300').join('')+range(7).map(i=>'M32 '+(32+i*50)+'h600').join('')}"/>
      <polygon fill="#70c5ff66" stroke="#245ff2" stroke-width="3" points="${s.map(xy).join(' ')}"/>
      ${range(7).map(y=>range(13).map(x=>`<circle cx="${32+x*50}" cy="${32+y*50}" r="2" fill="#97afd6"/>`).join('')).join('')}
      ${edge}</svg>${points}</div>`+
      measures(['面积',r.area+' 平方单位'],['周长',length(r.perimeter)+' 单位'])+
      note('每格边长为 1。拖动字母或用方向键移动顶点。数整格和半格，试试保持面积不变。');
  }
  function fractions(s) {
    const {left,right,common,sign}=compute('fractions',s);
    return [0,2].map(i=>{
      const n=s[i],d=s[i+1];
      return `<div class="mt-frac">${row('<strong>'+(i?'下条':'上条')+'　'+n+' / '+d+'</strong>',slider('den:'+i,'等分',1,12,d),button('shade:'+i+':0','清空'))}
        <div class="mt-strip">${range(d).map(j=>button('shade:'+i+':'+(j+1),j+1,j<n,'aria-label="涂至第 '+(j+1)+' 份"')).join('')}</div></div>`;
    }).join('')+measures(['比较长度',s[0]+'/'+s[1]+' '+sign+' '+s[2]+'/'+s[3]],['通分后',left+'/'+common+' '+sign+' '+right+'/'+common])+
      note('两条一样长。点第几格就涂到第几格。改变等分数时保留已涂份数，最多涂满一条。');
  }
  const places=['千','百','十','个'];
  function counter(s,previous) {
    const digits=compute('counter',s);
    let hint='每根杆表示一个数位。点＋加一颗，点−减一颗。';
    if(previous!=null && previous!==s) {
      const delta=s-previous, amount=Math.abs(delta);
      hint=previous+(delta<0?' − ':' + ')+amount+' = '+s+'。';
      if([1,10,100,1000].includes(amount) && Math.floor(s/(10*amount))!==Math.floor(previous/(10*amount)))
        hint+=delta>0?'满十进一，高一位要接住进来的珠子。':'退位时，向高一位借 1 换成 10。如果高一位也是 0，就继续向前借。';
    }
    return row(button('zero','清零'),button('start','回到起点'))+
      '<div class="mt-rods">'+digits.map((n,i)=>`<div style="--bead:${['#965be3','#2473ee','#0baa84','#ef8720'][i]}">
        <strong>${places[i]}位 · ${n}</strong>
        ${button('add:'+i,'＋',null,'aria-label="'+places[i]+'位加一"')}
        <div class="mt-rod">${'<i></i>'.repeat(n)}</div>
        ${button('sub:'+i,'−',null,'aria-label="'+places[i]+'位减一"')}</div>`).join('')+'</div>'+
      measures(['当前数',s],['按数位展开',digits.map((d,i)=>d*10**(3-i)).filter(Boolean).join(' + ')||0])+note(hint);
  }
  function line(s) {
    const delta=s.to-s.from;
    const x=n=>30+(n+10)*34;
    const direction=Math.sign(delta);
    const arrow=delta?`<path d="M${x(s.from)} 125 Q${(x(s.from)+x(s.to))/2} 1 ${x(s.to)} 125" fill="none" stroke="#215ff9" stroke-width="4"/>
      <path d="M${x(s.to)} 125l${-direction*15} -7l${direction*11} -10Z" fill="#215ff9"/>`:'';
    return row(slider('step','步长',1,10,s.step),button('left','← 向左跳'),button('right','向右跳 →'))+
      `<div class="mt-scroll"><div class="mt-axis"><svg viewBox="0 0 740 212" aria-label="从 ${s.from} 到 ${s.to}">
      <path d="M10 144H730l-12 -7m12 7l-12 7" stroke="#42638f" fill="none" stroke-width="3"/>
      ${range(21).map(i=>`<path d="M${x(i-10)} 133v22" stroke="#42638f" stroke-width="2"/>
        <text x="${x(i-10)}" y="185">${i-10}</text>`).join('')}
      ${arrow}<circle cx="${x(s.from)}" cy="144" r="8" fill="#e38014"/>
      <circle cx="${x(s.to)}" cy="144" r="10" fill="#215ff9" stroke="white" stroke-width="2"/>
      </svg>${range(21).map(i=>button('origin:'+(i-10),'',null,'style="left:'+x(i-10)/740*100+'%" aria-label="起点 '+(i-10)+'"')).join('')}</div></div>`+
      measures(['当前位置',s.to],['最近一跳',delta?s.from+(delta<0?' − ':' + ')+Math.abs(delta)+' = '+s.to:'选好起点，再跳一步'])+
      note('点刻度设起点，小屏可左右滑动。蓝点表示现在的位置，橙点表示上一跳的起点。向右加，向左减。');
  }
  function area(s) {
    const {area,total,perimeter}=compute('area',s);
    return row(slider('cols','列',2,10,s.cols),slider('rows','行',2,6,s.rows),button('cut','挖去右上角'),button('fill','补满'))+
      `<div class="mt-tiles" style="grid-template-columns:repeat(${s.cols},1fr);max-width:${s.cols*56}px">
      ${range(total).map(n=>{
        const filled=s.cells.includes(n);
        return button('tile:'+n,filled?'':'＋',filled,'aria-label="第 '+(Math.floor(n/s.cols)+1)+' 行第 '+(n%s.cols+1)+' 列，'+(filled?'挖去':'补回')+'"');
      }).join('')}</div>`+
      measures(['剩余面积',total+' − '+(total-area)+' = '+area],['边界总长',perimeter+' 单位'])+
      note('点绿色格挖去，点加号补回。边界总长包含孔洞和分离部分的所有边。改变行列会重新铺满。');
  }
  function change(kind,state,action,value,baseline) {
    const [op,index,n]=action.split(':');
    const i=Number(index);
    switch(kind) {
      case 'geometry':return shapes[op];
      case 'fractions': {
        const next=state.slice();
        if(op==='den') {
          next[i+1]=value;
          next[i]=Math.min(value,next[i]);
        } else next[i]=Number(n);
        return next;
      }
      case 'counter':
        if(op==='zero') return 0;
        if(op==='start') return baseline;
        return state+(op==='add'?1:-1)*10**(3-i);
      case 'line':
        if(op==='step') return {...state,step:value};
        if(op==='origin') return {...state,from:i,to:i};
        return {...state,from:state.to,to:state.to+(op==='right'?1:-1)*state.step};
      case 'area':
        if(op==='tile') return {...state,cells:state.cells.includes(i)?state.cells.filter(v=>v!==i):state.cells.concat(i)};
        if(op==='cut') {
          const kept=new Set(board(state.cols,state.rows,true).cells);
          return {...state,cells:state.cells.filter(n=>kept.has(n))};
        }
        return board(op==='cols'?value:state.cols,op==='rows'?value:state.rows);
    }
  }
  kit.views={geometry,fractions,counter,line,area,change};
})(MathLabTools);
