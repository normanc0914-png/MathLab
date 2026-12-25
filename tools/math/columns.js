// Digits are indexed from the units column. Each frame owns its annotations.
(function(root){
  'use strict';
  function columns(a,b,op){
    if(![a,b].every(x=>Number.isInteger(x)&&x>=0&&x<=9999)||!['+','-'].includes(op)||op==='-'&&a<b)
      throw Error('请输入 0～9999 的整数，减法中被减数不能小于减数。');
    const size=String(Math.max(a,b)).length;
    const digits=n=>String(n).padStart(size,'0').split('').reverse().map(Number);
    const top=digits(a),bot=digits(b),answer=[],marks=[],frames=[];
    const names=['个位','十位','百位','千位','万位'];
    const push=(index,text)=>frames.push({index,text,answer:answer.slice(),marks:marks.slice()});
    push(0,'数位对齐，从个位开始。');
    for(let i=0;i<size;i++){
      if(op==='+'){
        const carry=marks[i]||0;
        const total=top[i]+bot[i]+carry;
        answer[i]=total%10;
        if(total>=10)marks[i+1]=1;
        push(i,names[i]+'：'+top[i]+' + '+bot[i]+(carry?' + 1':'')+' = '+total+(total>=10?'，写 '+answer[i]+'，向前一位进 1。':'。'));
      }else{
        if(top[i]<bot[i]){
          let from=i+1;
          while(top[from]===0)from++;
          for(let k=from;k>i;k--){
            marks[k]=--top[k];
            marks[k-1]=top[k-1]+=10;
            push(k-1,names[k]+'退 1，余 '+top[k]+'，'+names[k-1]+'增加 10，变为 '+top[k-1]+'。');
          }
        }
        answer[i]=top[i]-bot[i];
        push(i,names[i]+'：'+top[i]+' − '+bot[i]+' = '+answer[i]+'。');
      }
    }
    if(op==='+'&&marks[size]){answer.push(1);push(size,'最高位还有进位，写 1。');}
    while(answer.length>1&&answer.at(-1)===0)answer.pop();
    push(-1,'验算结果为 '+answer.slice().reverse().join('')+'。');
    return frames;
  }
  if(typeof module==='object')module.exports=columns;
  else root.MathLabColumns=columns;
})(globalThis);
