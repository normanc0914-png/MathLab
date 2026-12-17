// Screen coordinates in grid units. Every piece stays convex and clockwise.
(function(root) {
  'use strict';
  const W=16,H=9,eps=1e-8;
  const presets={
    rectangle:[[4,2],[12,2],[12,7],[4,7]],
    square:[[5,1],[11,1],[11,7],[5,7]],
    triangle:[[8,1],[13,7],[3,7]],
    trapezoid:[[5,2],[11,2],[14,7],[2,7]],
    parallelogram:[[6,2],[14,2],[10,7],[2,7]]
  };
  const cross=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x);
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&
    p[0]>=-eps&&p[0]<=W+eps&&p[1]>=-eps&&p[1]<=H+eps;
  function assert(ok,msg='图形数据无效') {if(!ok) throw new Error(msg);}
  function area(v) {
    return v.reduce((sum,p,i)=>sum+cross([0,0],p,v[(i+1)%v.length]),0)/2;
  }
  function number(value) {
    return typeof value==='string' && value.length<=10 && /^-?(?:\d+(?:\.\d+)?|\.\d+|\d+\/[1-9]\d*)$/.test(value);
  }
  function contains(v,p) {
    return v.every((a,i)=>cross(a,v[(i+1)%v.length],p)>=-eps);
  }
  function owner(s,p) {
    for(let i=s.pieces.length-1;i>=0;i--) if(contains(s.pieces[i],p)) return i;
    return -1;
  }
  function measure(s) {
    assert(s && Array.isArray(s.pieces) && s.pieces.length && s.pieces.length<=32,'最多可分成 32 块。');
    const areas=s.pieces.map(v=>{
      assert(Array.isArray(v)&&v.length>=3&&v.length<=40&&v.every(point));
      const a=area(v);
      assert(a>eps && v.every((p,i)=>distance(p,v[(i+1)%v.length])>eps &&
        v.every(q=>cross(p,v[(i+1)%v.length],q)>=-eps)), '请保持凸多边形，避免交叉或重合。');
      return a;
    });
    assert(Array.isArray(s.labels)&&s.labels.length<=64,'最多可放置 64 个数字。');
    for(const l of s.labels) {
      assert(l && number(l.text) && point(l.at) && Number.isInteger(l.on) &&
        (l.on===-1 || (l.on>=0 && l.on<areas.length && contains(s.pieces[l.on],l.at))));
    }
    return {areas,total:areas.reduce((a,b)=>a+b,0)};
  }
  function start(name='rectangle') {
    const pieces=[presets[name].map(p=>p.slice())];
    return {pieces,labels:[]};
  }
  // Clip both half-planes. A finite stroke must cover the whole chord.
  function split(v,a,b) {
    const positive=[],negative=[],hits=[];
    for(let i=0;i<v.length;i++) {
      const p=v[i],q=v[(i+1)%v.length];
      const d=cross(a,b,p),e=cross(a,b,q);
      if(d>=-eps) positive.push(p);
      if(d<=eps) negative.push(p);
      if(Math.abs(d)<=eps) hits.push(p);
      if((d>eps&&e< -eps)||(d< -eps&&e>eps)) {
        const hit=p.map((x,k)=>x+(q[k]-x)*d/(d-e));
        positive.push(hit);
        negative.push(hit);
        hits.push(hit);
      }
    }
    if(area(positive)<=eps || area(negative)<=eps) return [v];
    const covers=hits.every(p=>p.reduce((s,x,k)=>s+(x-a[k])*(x-b[k]),0)<=eps);
    return covers?[positive,negative]:[v];
  }
  function slice(s,a,b) {
    assert(point(a)&&point(b)&&distance(a,b)>eps,'请在不同位置选取起点和终点。');
    const pieces=[],labels=s.labels.map(l=>({...l}));
    s.pieces.forEach((v,i)=>{
      const parts=split(v,a,b);
      labels.forEach((l,j)=>{
        if(s.labels[j].on===i) l.on=pieces.length+parts.findIndex(t=>contains(t,l.at));
      });
      pieces.push(...parts);
    });
    assert(pieces.length>s.pieces.length,'切线需穿过图形的两条边。试试从图形外侧划到另一侧。');
    const next={pieces,labels};
    assert(Math.abs(measure(next).total-measure(s).total)<1e-6,'切割精度不足，请换一条切线。');
    return next;
  }
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  function move(s,i,dx,dy) {
    const v=s.pieces[i], xs=v.map(p=>p[0]),ys=v.map(p=>p[1]);
    dx=clamp(dx,-Math.min(...xs),W-Math.max(...xs));
    dy=clamp(dy,-Math.min(...ys),H-Math.max(...ys));
    const shift=([x,y])=>[x+dx,y+dy];
    return {pieces:s.pieces.map((p,k)=>i===k?p.map(shift):p),
      labels:s.labels.map(l=>l.on===i?{...l,at:shift(l.at)}:l)};
  }
  function mark(s,i,at,text) {
    assert(number(text),'请输入整数、小数或分数，如 6、2.5、1/2，最多 10 个字符。');
    const labels=s.labels.slice();
    labels[i]={at,text,on:owner(s,at)};
    const next={...s,labels};
    measure(next);
    return next;
  }
  const api={W,H,measure,start,move,slice,mark,owner,clamp,distance};
  if(typeof module==='object') module.exports=api;
  else root.MathLabCut=api;
})(globalThis);
