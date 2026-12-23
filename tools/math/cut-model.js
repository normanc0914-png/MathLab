// Screen coordinates in grid units. Clockwise rings, with optional cutouts per piece.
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
  // Outer contours and holes are simple rings. Boundary points may belong
  // to both neighbours; the topmost piece wins when picking on a shared edge.
  const edges=v=>v.map((p,i)=>[p,v[(i+1)%v.length]]);
  const onEdge=(a,b,p)=>Math.abs(cross(a,b,p))<=eps &&
    (p[0]-a[0])*(p[0]-b[0])+(p[1]-a[1])*(p[1]-b[1])<=eps;
  const opposite=(x,y)=>(x>eps&&y< -eps)||(x< -eps&&y>eps);
  const crosses=(a,b,c,d)=>opposite(cross(a,b,c),cross(a,b,d))&&opposite(cross(c,d,a),cross(c,d,b));
  function validateRing(v) {
    assert(Array.isArray(v)&&v.length>=3&&v.length<=40&&v.every(point));
    const lines=edges(v);
    for(let i=0;i<v.length;i++) {
      const [a,b]=lines[i], c=v[(i+2)%v.length];
      assert(distance(a,b)>eps && !onEdge(a,b,c) && !onEdge(b,c,a),'请勿重复选点或沿原路折返。');
      for(let j=i+2;j<v.length;j++) {
        if(i===0&&j===v.length-1) continue;
        const [u,w]=lines[j];
        assert(!(crosses(a,b,u,w)||onEdge(a,b,u)||onEdge(a,b,w)||onEdge(u,w,a)||onEdge(u,w,b)),
          '轮廓不能交叉，请按顺序选择顶点。');
      }
    }
    assert(area(v)>eps,'轮廓需要围成有面积的图形。');
  }
  function locate(v,p) {
    let inside=false;
    for(const [a,b] of edges(v)) {
      if(onEdge(a,b,p)) return 0;
      if((a[1]>p[1])!==(b[1]>p[1]) && (cross(a,b,p)>0)===(b[1]>a[1])) inside=!inside;
    }
    return inside?1:-1;
  }
  const holesAt=(s,i)=>s.holes?.[i]||[];
  const hasPoint=(s,i,p)=>locate(s.pieces[i],p)>=0 && !holesAt(s,i).some(h=>locate(h,p)>0);
  function owner(s,p) {
    for(let i=s.pieces.length-1;i>=0;i--) if(hasPoint(s,i,p)) return i;
    return -1;
  }
  // Between successive vertex heights, non-crossing edges keep their order.
  // Comparing intervals in each band handles concavity and shared boundaries.
  function intervals(v,y) {
    const xs=[];
    for(const [a,b] of edges(v)) {
      if((a[1]>y)!==(b[1]>y)) xs.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]));
    }
    xs.sort((a,b)=>a-b);
    return xs.filter((_,i)=>i%2===0).map((x,i)=>[x,xs[2*i+1]]);
  }
  function compatible(v,w,within) {
    const boundary=edges(w);
    if(edges(v).some(([a,b])=>boundary.some(([c,d])=>crosses(a,b,c,d)))) return false;
    const ys=[...v,...w].map(p=>p[1]).sort((a,b)=>a-b);
    for(let i=1;i<ys.length;i++) {
      if(ys[i]-ys[i-1]<eps) continue;
      const mid=(ys[i]+ys[i-1])/2, spans=intervals(w,mid);
      for(const [a,b] of intervals(v,mid)) {
        if(within ? !spans.some(([l,r])=>l<=a+eps && b<=r+eps)
                  : spans.some(([l,r])=>l<b-eps && r>a+eps)) return false;
      }
    }
    return true;
  }
  function measure(s) {
    assert(s && Array.isArray(s.pieces) && s.pieces.length && s.pieces.length<=32,'最多可分成 32 块。');
    assert(s.holes===undefined || (Array.isArray(s.holes)&&s.holes.length===s.pieces.length));
    const areas=s.pieces.map((v,i)=>{
      validateRing(v);
      const holes=holesAt(s,i);
      assert(Array.isArray(holes)&&holes.length<=31);
      let remaining=area(v);
      holes.forEach((h,j)=>{
        validateRing(h);
        assert(compatible(h,v,true),'请在同一个图块内选点。');
        assert(holes.slice(0,j).every(other=>compatible(h,other,false)),'选区不能跨过已有缺口。');
        remaining-=area(h);
      });
      assert(remaining>eps,'请保留一部分原图形。');
      return remaining;
    });
    assert(Array.isArray(s.labels)&&s.labels.length<=64,'最多可放置 64 个数字。');
    for(const l of s.labels) {
      assert(l && number(l.text) && point(l.at) && Number.isInteger(l.on) &&
        (l.on===-1 || (l.on>=0 && l.on<areas.length && hasPoint(s,l.on,l.at))));
    }
    return {areas,total:areas.reduce((a,b)=>a+b,0)};
  }
  // Return a closed contour for an open polyline ending on the outer border.
  // Compare both boundary walks and prefer the shorter valid one.
  function alongEdge(s,points) {
    assert(points.length>=2 && points.every(point),'请从外边选起点，最后回到外边。');
    const first=points[0],last=points.at(-1);
    const options=[];
    for(const v of s.pieces) {
      const lines=edges(v);
      const edgeOf=p=>lines.findIndex(([a,b])=>onEdge(a,b,p));
      const i=edgeOf(first),j=edgeOf(last);
      if(i<0||j<0) continue;
      for(const step of [1,-1]) {
        const extra=[];
        let k=j;
        if(i===j && (distance(v[i],last)-distance(v[i],first))*step>0) continue;
        while(k!==i) {
          const vertex=lines[k][step===1?1:0];
          if(distance(vertex,last)>eps&&distance(vertex,first)>eps) extra.push(vertex);
          k=(k+v.length+step)%v.length;
        }
        const ring=[...points,...extra];
        if(ring.length<3||ring.length>12) continue;
        const path=[last,...extra,first];
        const length=path.slice(1).reduce((total,p,n)=>total+distance(path[n],p),0);
        try {
          validateRing(area(ring)<0?ring.slice().reverse():ring);
          if(compatible(ring,v,true)) options.push({ring,length});
        } catch { /* This boundary walk crosses or retraces the line. */ }
      }
    }
    assert(options.length,'首尾两点要在同一图块的外边上，中间的点放在内部。');
    return options.sort((a,b)=>a.length-b.length)[0].ring;
  }
  function createShape(s,points,append=false) {
    assert(Array.isArray(points)&&points.length>=3&&points.length<=32&&points.every(point),'请按轮廓选择 3～32 个顶点。');
    const ring=points.map(p=>p.slice());
    if(area(ring)<0) ring.reverse();
    validateRing(ring);
    const next=append ? {
      pieces:[...s.pieces,ring],
      labels:s.labels.slice(),
      ...(s.holes?{holes:[...s.holes,[]]}:{})
    } : {pieces:[ring],labels:[]};
    measure(next);
    return next;
  }
  function cutout(s,points) {
    assert(Array.isArray(points)&&points.length>=3&&points.length<=12&&points.every(point),'请依次选择 3～12 个顶点。');
    const ring=area(points)<0 ? points.slice().reverse() : points.slice();
    validateRing(ring);
    const holes=s.pieces.map((_,i)=>holesAt(s,i).slice());
    let source=s.pieces.length-1;
    while(source>=0 && !(compatible(ring,s.pieces[source],true) &&
      holes[source].every(h=>compatible(ring,h,false)))) source--;
    assert(source>=0,'选区应完整落在同一个图块内，且不能跨过缺口。');
    holes[source].push(ring);
    holes.push([]);
    const next={pieces:[...s.pieces,ring],holes,labels:s.labels.map(l=>
      l.on===source&&locate(ring,l.at)>=0?{...l,on:s.pieces.length}:l)};
    assert(Math.abs(measure(next).total-measure(s).total)<1e-6,'切除前后面积不一致，请调整选点。');
    return next;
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
    const pieces=[],holes=[],labels=s.labels.map(l=>({...l}));
    s.pieces.forEach((v,i)=>{
      const parts=split(v,a,b);
      // A single straight split can only produce two connected regions.
      if(parts.length===2) {
        for(const ring of [v,...holesAt(s,i)]) {
          const signs=ring.map(p=>cross(a,b,p)).filter(d=>Math.abs(d)>eps);
          const changes=signs.filter((d,k)=>opposite(d,signs[(k+1)%signs.length])).length;
          assert(changes<=2,'切线多次穿过同一轮廓，请改用多点切除。');
        }
      }
      const partHoles=parts.map(()=>[]);
      for(const h of holesAt(s,i)) {
        const fragments=parts.length===1?[h]:split(h,a,b);
        for(const fragment of fragments) {
          const k=parts.findIndex(t=>compatible(fragment,t,true));
          assert(k>=0,'切线经过缺口，请调整端点。');
          partHoles[k].push(fragment);
        }
      }
      holes.push(...partHoles);
      labels.forEach((l,j)=>{
        if(s.labels[j].on===i) l.on=pieces.length+parts.findIndex((t,k)=>locate(t,l.at)>=0&&!partHoles[k].some(h=>locate(h,l.at)>0));
      });
      pieces.push(...parts);
    });
    assert(pieces.length>s.pieces.length,'切线需穿过图形的两条边。试试从图形外侧划到另一侧。');
    const next={pieces,labels,...(s.holes?{holes}:{})};
    assert(Math.abs(measure(next).total-measure(s).total)<1e-6,'切割精度不足，请换一条切线。');
    return next;
  }
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  function move(s,i,dx,dy) {
    const v=s.pieces[i], xs=v.map(p=>p[0]),ys=v.map(p=>p[1]);
    dx=clamp(dx,-Math.min(...xs),W-Math.max(...xs));
    dy=clamp(dy,-Math.min(...ys),H-Math.max(...ys));
    const shift=([x,y])=>[x+dx,y+dy];
    return {...s,...(s.holes?{holes:s.holes.map((hs,k)=>i===k?hs.map(h=>h.map(shift)):hs)}:{}),
      pieces:s.pieces.map((p,k)=>i===k?p.map(shift):p),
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
  const api={W,H,measure,start,createShape,move,slice,cutout,alongEdge,mark,owner,clamp,distance};
  if(typeof module==='object') module.exports=api;
  else root.MathLabCut=api;
})(globalThis);
