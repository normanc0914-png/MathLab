// Free polyominoes on an integer lattice. Positive y points down the screen.
(function(root){
  'use strict';
  const shift=(cells,u,v)=>cells.map(([x,y])=>[x+u,y+v]);
  const bounds=c=>[Math.min(...c.map(p=>p[0])),Math.min(...c.map(p=>p[1]))];
  function norm(c){
    const [x,y]=bounds(c);
    return shift(c,-x,-y).sort(([a,b],[u,v])=>b-v||a-u);
  }
  function turn(c,op){
    return norm(c.map(([x,y])=>({cw:[-y,x],ccw:[y,-x],flip:[-x,y],up:[x,-y]})[op]));
  }
  const str=c=>norm(c).join(';');
  function variants(c){
    const out=new Map();
    for(const flip of [false,true]){
      let cells=flip?turn(c,'flip'):norm(c);
      for(let i=0;i<4;i++){
        const id=str(cells);
        if(!out.has(id))out.set(id,{cells,flip,rot:i});
        cells=turn(cells,'cw');
      }
    }
    return out;
  }
  const key=c=>[...variants(c).keys()].sort()[0];
  const neighbors=([x,y])=>[[x+1,y],[x-1,y],[x,y+1],[x,y-1]];
  function connected(c){
    const rest=new Set(c.map(String));
    if(!c.length||rest.size!==c.length)return false;
    const q=[c[0]];
    rest.delete(String(c[0]));
    for(const p of q)for(const n of neighbors(p))if(rest.delete(String(n)))q.push(n);
    return !rest.size;
  }
  function border(c){
    const out=new Map(c.flatMap(neighbors).map(p=>[String(p),p]));
    c.forEach(p=>out.delete(String(p)));
    return [...out.values()];
  }
  // Generate by adding an edge neighbour, independently of the letter labels.
  const levels=[[],[[[0,0]]]];
  for(let n=2;n<=5;n++){
    const map=new Map();
    for(const c of levels[n-1])for(const p of border(c)){
      const added=norm([...c,p]);
      map.set(key(added),added);
    }
    levels.push([...map.values()]);
  }
  // Each two-digit token is a coordinate. Labels do not supply the counts.
  const names=[{}, {O:'00'}, {I:'00 10'}, {I:'00 10 20',L:'00 01 11'},
    {I:'00 10 20 30',O:'00 10 01 11',L:'00 01 02 12',T:'00 10 20 11',S:'10 20 01 11'},
    {F:'10 20 01 11 12',I:'00 10 20 30 40',L:'00 01 02 03 13',N:'00 01 11 12 13',
     P:'00 10 01 11 02',T:'00 10 20 11 12',U:'00 20 01 11 21',V:'00 01 02 12 22',
     W:'00 01 11 12 22',X:'10 01 11 21 12',Y:'00 01 11 02 03',Z:'00 10 11 12 22'}];
  const catalog=names.map((group,n)=>{
    const unused=new Set(levels[n].map(key));
    const list=Object.entries(group).map(([name,code])=>{
      const cells=code.split(' ').map(s=>[+s[0],+s[1]]);
      if(!unused.delete(key(cells)))throw Error('形状标签错误 '+n+name);
      return {name,cells,id:key(cells)};
    });
    if(unused.size)throw Error('存在未分类的图形');
    return list;
  });
  function collect(c,n,found){
    if(c.length!==n)throw Error('需要 '+n+' 格，现在有 '+c.length+' 格。');
    if(!connected(c))throw Error('请让所有方格通过整条边连起来，只碰角不算。');
    const paths=variants(c);
    const index=found.findIndex(f=>paths.has(str(f)));
    return index<0?{cells:norm(c)}:{index,...paths.get(str(found[index]))};
  }
  function inspect(pieces,{w,h,type='',different=false}){
    const used=new Set(),kinds=new Set();
    let wrong=false;
    for(const {cells} of pieces){
      for(const [x,y] of cells){
        if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=w||y<0||y>=h)throw Error('超出边界，请移回方格内。');
        if(used.has(x+','+y))throw Error('这里已经有方格，不能重叠。');
        used.add(x+','+y);
      }
      if(!connected(cells))throw Error('请让同一个图块的方格共边相连。');
      if(type||different){
        const id=key(cells);
        kinds.add(id);
        if(type&&!catalog[4].some(t=>t.name===type&&t.id===id))wrong=true;
      }
    }
    const left=w*h-used.size;
    const issue=wrong?'只允许 '+type+' 型四连块。':different&&kinds.size<2?'请至少使用两种不同形状。':'';
    return {covered:used.size,left,issue,complete:!left&&!issue};
  }
  // Exhaustive exact cover for the classroom rectangles (at most 16 cells).
  function solve(config){
    const {w,h,type,different}=config;
    if(w*h>16||w<1||h<1)throw Error('参考摆法仅用于 16 格以内的区域。');
    const pool=type?catalog[4].filter(t=>t.name===type):[...catalog[3],...catalog[4],...catalog[2]];
    const at=Array.from({length:w*h},()=>[]);
    for(const {cells} of pool)for(const {cells:v} of variants(cells).values()){
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const placed=shift(v,x,y);
        if(placed.some(([a,b])=>a>=w||b>=h))continue;
        const indices=placed.map(([a,b])=>b*w+a);
        at[Math.min(...indices)].push({cells:placed,mask:indices.reduce((m,k)=>m|(1<<k),0)});
      }
    }
    const full=(1<<(w*h))-1,stack=[];
    function search(mask){
      if(mask===full)return !different||new Set(stack.map(p=>key(p.cells))).size>1;
      let i=0;
      while(mask&(1<<i))i++;
      for(const piece of at[i]){
        if(mask&piece.mask)continue;
        stack.push(piece);
        if(search(piece.mask|mask))return true;
        stack.pop();
      }
      return false;
    }
    if(!search(0))return null;
    const result=stack.map(({cells},i)=>({cells,color:i%6}));
    if(!inspect(result,config).complete)throw Error('参考图校验失败');
    return result;
  }
  const api={norm,bounds,shift,turn,variants,key,connected,border,levels,catalog,collect,inspect,solve};
  if(typeof module==='object')module.exports=api;
  else root.MathLabPoly=api;
})(globalThis);
