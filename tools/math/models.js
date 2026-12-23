// Pure integer-grid and rational arithmetic, shared by the browser and Node tests.
(function (root) {
  'use strict';
  const rectangle = typeof module === 'object' ? require('../cpa/rectangle-grid.js') : root.MathLabRectangle;
  const int = (n,a,b) => Number.isInteger(n) && n>=a && n<=b;
  function requireThat(ok,message='作品数据无效') {
    if(!ok) throw new Error(message);
  }
  function polygon(points) {
    requireThat(Array.isArray(points) && int(points.length,3,4) &&
      points.every(p=>Array.isArray(p) && p.length===2 && int(p[0],0,12) && int(p[1],0,6)));
    const at=i=>points[i%points.length];
    const turn=([a,b],[c,d],[e,f])=>(c-a)*(f-b)-(d-b)*(e-a);
    const sides=[];
    let twice=0;
    for(let i=0;i<points.length;i++) {
      const [x,y]=at(i), [u,v]=at(i+1);
      requireThat(turn(at(i),at(i+1),at(i+2))!==0,'顶点不能重合，也不能让相邻三点排成一条直线。');
      twice+=x*v-u*y;
      sides.push(Math.hypot(u-x,v-y));
    }
    if(points.length===4) {
      for(let i=0;i<2;i++) {
        const [a,b,c,d]=[0,1,2,3].map(j=>at(i+j));
        requireThat(turn(a,b,c)*turn(a,b,d)>0 || turn(c,d,a)*turn(c,d,b)>0,'两条边相交了，请换一个格点。');
      }
    }
    return {area:Math.abs(twice)/2,perimeter:sides.reduce((s,v)=>s+v,0),sides};
  }
  function fraction([a,b,c,d]) {
    requireThat(int(b,1,12)&&int(d,1,12)&&int(a,0,b)&&int(c,0,d));
    let u=b,v=d;
    while(v) [u,v]=[v,u%v];
    const common=b*d/u;
    return {left:a*(common/b),right:c*(common/d),common,sign:a*d===b*c?'=':a*d>b*c?'>':'<'};
  }
  function digits(value) {
    requireThat(int(value,0,9999),'计数器范围是 0 到 9999。');
    return String(value).padStart(4,'0').split('').map(Number);
  }
  function jump(start,delta) {
    requireThat(int(start,-10,10)&&int(delta,-20,20)&&int(start+delta,-10,10),'这一步会跳出数轴，请换一个方向或减小步长。');
    return start+delta;
  }
  function tiles(state) {
    const {cols,rows,cells}=state;
    requireThat(int(cols,2,10)&&int(rows,2,6)&&Array.isArray(cells));
    const total=rectangle.measure(rows,cols).area;
    requireThat(cells.length<=total && cells.every(n=>int(n,0,total-1)) && new Set(cells).size===cells.length);
    const filled=new Set(cells);
    let perimeter=0;
    for(const n of cells) {
      if(!filled.has(n-cols)) perimeter++;
      if(!filled.has(n+cols)) perimeter++;
      if(n%cols===0 || !filled.has(n-1)) perimeter++;
      if(n%cols===cols-1 || !filled.has(n+1)) perimeter++;
    }
    return {total,area:filled.size,perimeter};
  }
  function board(cols=6,rows=4,cut=false) {
    const holes=cut ? rectangle.cornerCells(rows,cols,2,'TR') : [];
    return {cols,rows,cells:Array.from({length:cols*rows},(_,i)=>i).filter(i=>!holes.includes(i))};
  }
  const shapes={
    rectangle:[[2,1],[10,1],[10,5],[2,5]],
    triangle:[[2,5],[6,1],[10,5]],
    trapezoid:[[4,1],[8,1],[10,5],[2,5]]
  };
  const cut=typeof module==='object'?require('./cut-model.js'):root.MathLabCut;
  const initial={
    cut:cut.start(),
    geometry:shapes.trapezoid, fractions:[1,2,2,4], counter:298,
    line:{from:-3,to:-3,step:2}, area:board()
  };
  const tools=Object.keys(initial);
  function compute(kind,s) {
    if(kind==='cut') return cut.measure(s);
    if(kind==='geometry') return polygon(s);
    if(kind==='fractions') {
      requireThat(Array.isArray(s)&&s.length===4);
      return fraction(s);
    }
    if(kind==='counter') return digits(s);
    if(kind==='line') {
      requireThat(int(s.step,1,10) && Number.isInteger(s.to));
      return jump(s.from,s.to-s.from);
    }
    if(kind==='area') return tiles(s);
    throw new Error('未知工具');
  }
  const start=kind=>JSON.parse(JSON.stringify(initial[kind]));
  const api={shapes,tools,compute,board,int,start};
  if(typeof module==='object' && module.exports) module.exports=api;
  else root.MathLabTools={math:api};
})(globalThis);
