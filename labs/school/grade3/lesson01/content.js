'use strict';
const moon=(()=>{
  const stages=[
    ['登月数学任务','中国探月工程把探索的脚步带到了月球。出发前，先想一想，哪一步最需要算得准？','让学生在纸上画一条从地球到月球的路线，说说中国的嫦娥探测器可以做哪些工作。再按顺序介绍六个任务。'],
    ['数字规律','先独立口算，再比较相邻两题。哪一个数在变？','被减数每次增加 10，减数不变，差也增加 10。前三道加法一增一减同样多。最后一题从 200 到 310 增加了 110，另一个加数只少 10，和变成 600。'],
    ['巧算密码','先自己圈出想先算的两个数，再点两张卡片试一试。','先凑整、抵消，再讨论连续减法。连减两个数相当于减去它们的和。调整顺序时，数字前的符号跟着数字走。'],
    ['修复火箭','先数到对称轴有几格，再点击或拖画右半边。再涂一次可以擦除。','沿竖直对称轴对折。对应格在同一行，格心到轴的距离相等。请学生指出最靠近轴的一对格。'],
    ['火箭动力','每排装同样多的电池。先在纸上列式，再填写空格。','先数每排的电池，再数排数。合并或移走的是整排，每排数量不变。4 加 5 是 9 排，共 81 节。7 减 5 剩 2 排，共 6 节。'],
    ['环形山计算','圈出先算的部分，在练习本上算完再核对。','有乘除和加减，先乘除。同级从左到右。竖式先对齐数位，从个位算起。请用 1000 − 1 说明借位如何跨过连续的零。'],
    ['三角形探索','先画一个三角形，猜猜它是哪一类。拖动顶点验证，再按顺序数一数。','内角和是 180°，最多只有一个不小于 90° 的角。计数时固定顶点，底边四点任选两点，按跨 1、2、3 段分别有 3、2、1 个。'],
    ['月面回顾','选一个方法讲给同桌听，再独立完成课堂题。其余题目留作课后练习。','请学生说明先算什么、为什么。错题先找原因，再换一种方式检查。最后回看数字规律中最后一题。']
  ];
  const patterns=[[820,-130],[830,-130],[840,-130],[850,-130],[180,320],[190,310],[200,300],[310,290]];
  const cards=[[440,96,204],[750,165,-165],[548,-296,-104],[808,-799,91],[506,298,94],[112,429,71],[933,295,-933],[686,391,-486]];
  const mixed=[['49−6×7','86−9×9','73−8×9','37−5×7','29−3×8','22−3×6'],['1×2×3','2×3×4','3×4×5','4×5×6','5×6×0'],['7×8＋5','7×8＋6','6×9＋6','6×9＋7','5×7＋5','5×7＋6'],['24÷6＋8']];
  const review=['367＋124＋276','328＋289＋172','535−296−135','778−219−289','18×6','8×5＋3×8','54−7×7','6×5×2','763＋238','1203−678'];
  // Only the fixed, unsigned operands in the question bank are accepted.
  function solve(q){
    const terms=q.split(/([＋−×÷])/);
    let total=0,part=Number(terms[0]);
    for(let i=1;i<terms.length;i+=2){
      const op=terms[i],n=Number(terms[i+1]);
      if(op==='×')part*=n;
      else if(op==='÷')part/=n;
      else {total+=part;part=op==='＋'?n:-n;}
    }
    return total+part;
  }
  const left=['00001','00011','00111','01111','01100','01100','01111','01111','11111','11011','10010','00011'];
  const shapes=[
    ['正方形','观察每行的格数。补完以后，四条边一样长吗？',[0,0,0,0,2,2,2,2,0,0,0,0]],
    ['长方形','先找上边和下边，再一行一行补齐。',[0,0,0,0,4,4,4,4,0,0,0,0]],
    ['圆形','方格近似表示圆。观察从上到下，每行涂色的格数怎样变化。',[0,0,2,3,4,4,4,4,3,2,0,0]],
    ['火箭','先找箭头，再看舷窗和尾翼。注意哪些格子需要留白。']
  ].map(([name,hint,widths])=>({
    name,hint,rows:mirror(widths?widths.map(w=>'1'.repeat(w).padStart(5,'0')):left)
  }));
  function mirror(half){return half.map(s=>s+s.split('').reverse().join(''));}
  function angles(points){
    const dots=[],degrees=points.map(([x,y],i)=>{
      const [a,b]=points[(i+1)%3],[c,d]=points[(i+2)%3];
      const dot=(a-x)*(c-x)+(b-y)*(d-y),cross=Math.abs((a-x)*(d-y)-(b-y)*(c-x));
      if(!cross)throw Error('三点不能共线');
      dots.push(dot);
      return Math.atan2(cross,dot)*180/Math.PI;
    });
    // Integer grid dot products give an exact right-angle test before rounding.
    const type=Math.min(...dots);
    return {degrees,name:(type===0?'直角':type<0?'钝角':'锐角')+'三角形'};
  }
  function triangle(indices){
    const ids=[...new Set(indices)].sort((a,b)=>a-b);
    return ids.length===3&&ids[0]===0&&ids[1]>=1&&ids[2]<=4?ids.join(''):'';
  }
  const sign=n=>(n<0?'−':'＋')+Math.abs(n);
  const expression=nums=>nums[0]+nums.slice(1).map(sign).join('');
  function combine(nums,pair){
    const [a,b]=pair.map(i=>nums[i]).sort((x,y)=>y-x),c=nums.find((_,i)=>!pair.includes(i));
    const sum=a+b;
    // Avoid negative intermediate quantities for primary school.
    const line=sum<0&&a<0&&b<0?c+'−('+(-a)+'＋'+(-b)+')':
      sum<0?c+'−('+(-Math.min(a,b))+"−"+Math.max(a,b)+')':'('+a+sign(b)+')'+sign(c);
    return line+' = '+(sum<0?c+sign(sum):sum+sign(c))+' = '+(sum+c);
  }
  return {stages,patterns,cards,mixed,review,solve,shapes,angles,triangle,sign,expression,combine};
})();
if(typeof module==='object')module.exports=moon;
