// Reusable geometry and presentation. No lesson answers or persisted state here.
(function(root) {
  'use strict';
  function measure(rows,cols) {
    if (![rows,cols].every(n=>Number.isSafeInteger(n) && n>0 && n<=1000))
      throw new RangeError('边长须为 1～1000 的整数');
    return {rows,cols,area:rows*cols,perimeter:2*(rows+cols)};
  }

  function options(fixed,value) {
    if (!['area','perimeter'].includes(fixed) || !Number.isInteger(value) || value<1 || value>1000)
      throw new RangeError('请检查固定条件');
    const choices=[];
    for(let r=1; r<=value; r++) {
      const c=fixed==='area' ? value/r : value/2-r;
      if(c<r) break;
      if(Number.isInteger(c)) choices.push(measure(r,c));
    }
    return choices;
  }

  function cornerCells(rows,cols,size,corner) {
    measure(rows,cols);
    if (!Number.isInteger(size) || size<1 || size>Math.min(rows,cols) ||
        !['TR','TL','BR','BL'].includes(corner)) throw new RangeError('缺口参数无效');
    const x0=corner[1]==='R' ? cols-size : 0;
    const y0=corner[0]==='B' ? rows-size : 0;
    return Array.from({length:size*size},(_,i)=>
      (y0+Math.floor(i/size))*cols+x0+i%size);
  }

  // Unit squares retain the same scale across every plan in a comparison.
  function draw(host,{rows,cols},maxRows,maxCols,unit='') {
    const w=maxCols*32+66, h=maxRows*32+68;
    const x=(w-cols*32)/2, y=(h-rows*32)/2+8;
    let cells='';
    for(let r=0;r<rows;r++) {
      for(let c=0;c<cols;c++) {
        cells+='<g transform="translate('+c*32+' '+r*32+')">'+
          '<rect width="32" height="32" fill="'+((r+c)%2?'#a4e5cc':'#8dddbc')+'" stroke="#effff9"/>'+
          '<path d="M16 21Q16 13 10 14Q10 20 16 21Q22 21 23 11Q15 12 16 21" fill="#53c197"/></g>';
      }
    }
    const width=cols*32, height=rows*32;
    host.innerHTML=`<svg role="img" aria-label="${rows} 行，${cols} 列的长方形" viewBox="0 0 ${w} ${h}" width="${w}">
      <g transform="translate(${x} ${y})">
        ${cells}
        <rect width="${width}" height="${height}" stroke="#c5741d" stroke-width="4" fill="none"/>
        <rect width="${width}" height="${height}" stroke="#ffda83" stroke-width="2" stroke-dasharray="6 2" fill="none"/>
        <g fill="#163e78" font-size="17" font-weight="bold" text-anchor="middle">
          <text x="${width/2}" y="-13"></text><text x="-17" y="${height/2+6}"></text>
        </g>
      </g></svg>`;
    const labels=host.querySelectorAll('text');
    labels[0].textContent=cols+unit;
    labels[1].textContent=rows+unit;
  }
  const api={measure,options,cornerCells,draw};
  if(typeof module!=='undefined' && module.exports) module.exports=api;
  else root.MathLabRectangle=api;
})(globalThis);
