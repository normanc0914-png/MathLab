// Equal sharing and grouping. Keep counts independent of the rendering.
(function(root){
  'use strict';
  function divide(n,a,max=120){
    if(![n,a].every(v=>/^\d+$/.test(String(v)) && Number.isSafeInteger(+v) && +v>=1 && +v<=max))
      throw new RangeError('请填写 1～'+max+' 的正整数，除数不能为 0。');
    return {n:+n,a:+a,q:Math.floor(n/a),r:n%a};
  }
  function check(shares,left){
    if(!shares.every(x=>x===shares[0]))return '每人拿到的一样多吗？再调一调。';
    if(left>=shares.length)return '每人一样多了。还能再分一轮吗？';
    return '每人 '+shares[0]+' 个，还剩 '+left+' 个。'+(left?'不够再分一轮。':'正好分完！');
  }
  const api={divide,check};
  if(typeof module==='object')module.exports=api;
  else root.MathLabCPA.grouping=api;
})(globalThis);
