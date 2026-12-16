// Demo curriculum, optional when embedding the tools in another course.
(function(root) {
  'use strict';
  const rectangle=typeof module==='object'?require('../cpa/rectangle-grid.js'):root.MathLabRectangle;
  const challenges={
    geometry:[
      ['在格点上画一个面积为 12 的三角形。','先选三角形。底不变时，怎样改变高？','底 6 格，高 4 格。6 × 4 ÷ 2 = 12。', (s,r)=>s.length===3&&r.area===12],
      ['画一个面积为 24、周长为 20 的四边形。','先试试用 24 个小方格拼长方形。','长 6、宽 4，面积 24，周长 20。',(s,r)=>s.length===4&&r.area===24&&Math.abs(r.perimeter-20)<1e-8]
    ],
    fractions:[
      ['上条涂 2/3，下条分成 6 份，涂出同样长的一段。','上条每份再分成两份，下条要涂几份？','2/3 = 4/6。分子、分母同时乘 2。',([a,b,c,d],r)=>a===2&&b===3&&d===6&&r.sign==='='],
      ['上条涂 3/4，下条分成 8 份，比上条少涂 1/8。','把两条都看成八等份。','3/4 = 6/8，6/8 − 1/8 = 5/8。',([a,b,c,d])=>a===3&&b===4&&c===5&&d===8]
    ],
    counter:[
      ['从 298 开始，只给个位加 1，试着数到 300。','个位放满 9 颗后再加 1，十位会发生什么？','298 → 299 → 300，个位和十位依次满十进一。',(s,r,path)=>s===300&&path.slice(-3).join()==='298,299,300'],
      ['从 1000 开始，给个位减 1。','个位没有珠子，该向哪一位借？','1000 − 1 = 999，连续退位。',(s,r,path)=>s===999&&path.at(-2)===1000]
    ],
    line:[
      ['从 −3 出发，一次向右跳到 2。','先到 0，再从 0 到 2，一共走几格？','向右 5 格，−3 + 5 = 2。',s=>s.from===-3&&s.to===2],
      ['从 4 出发，一次向左跳到 −2。','从正数跨过 0 到负数，要走几格？','向左 6 格，4 − 6 = −2。',s=>s.from===4&&s.to===-2]
    ],
    area:[
      ['在 6 × 4 方格的任意一角挖去一个 2 × 2 的正方形。','缺口占几行、几列？','24 − 4 = 20。角上减少的外边与新增的内边等长。',(s,r)=>s.cols===6&&s.rows===4&&r.area===20&&['TR','TL','BR','BL'].some(c=>rectangle.cornerCells(4,6,2,c).every(n=>!s.cells.includes(n)))],
      ['在 6 × 4 方格里也留下 20 格，让边界总长超过 20。','把缺口移到边的中间，边界怎么变？','挖去上边中间的 2 × 2，面积 20，边界总长 24。',(s,r)=>s.cols===6&&s.rows===4&&r.area===20&&r.perimeter>20]
    ]
  };
  for(const [kind,tasks] of Object.entries(challenges)) {
    challenges[kind]=tasks.map(([prompt,hint,answer,validate])=>({prompt,hint,answer,validate}));
  }
  challenges.counter[1].initial=1000;
  challenges.line[1].initial={from:4,to:4,step:2};
  if(typeof module==='object') module.exports=challenges;
  else root.MathLabTools.challenges=challenges;
})(globalThis);
