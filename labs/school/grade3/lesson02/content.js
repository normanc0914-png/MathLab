'use strict';
const course=[
  ['认识正方形','数一数边和角，再用同样大的正方形拼一幅画。','正方形四条边一样长，四个角都是直角。请学生描一条边、指一个直角。'],
  ['怎样才算连在一起？','换一种摆法，检查两块方格有没有共用一整条边。','横排与竖排可以通过旋转重合。只碰一个角不算相连。试着选中横排后右转，再与竖排比较。'],
  ['探索三连块','给二连块添一格。换一个位置，得到的图形一定不同吗？','可以拼成直条或拐角，共 2 种。收集后点复原，换一个位置继续。'],
  ['探索四连块','从两种三连块出发，每次添一格。分组寻找，再合并想法。','共有 I、O、L、T、S 五种。先找共边的空格，再排除旋转或翻转后相同的形状。'],
  ['探索五连块 · 选做','从四连块出发添一格，找几种有趣的形状。也可以直接跳过。','共有 F、I、L、N、P、T、U、V、W、X、Y、Z 十二种。不要求找全。'],
  ['多连块拼图','用图块把区域铺满，不重叠、不出界、不留空。','第一题至少两种形状。最后一题分别尝试五种四连块。I、O、L、T 能铺满，S 不能。先让学生观察，再看参考摆法。'],
  ['我的多连块作品','独立拼一幅作品。点「作品」取名字、保存或导出图片。','完整共边、连成一体。平移、旋转或翻转能重合的算同一种。三连块 2 种、四连块 5 种。展示作品时请学生说说拼摆顺序。']
];
const questions=['什么是多连块？','怎样判断两个图形相同？','三连块和四连块各有几种？','怎样铺满规定区域？'];
const types=['I','O','L','T','S'];
function plan(i,variant,type){
  const w=12,h=7;
  const piece=cells=>({cells:MathLabPoly.shift(cells,4,2),color:0});
  switch(i){
    case 0:return {w:9,h:5,pieces:[piece([[0,0]])]};
    case 1:return {w:9,h:5,pieces:variant===2?[piece([[0,0]]),piece([[1,1]])]:
      [piece(variant?[[0,0],[0,1]]:[[0,0],[1,0]])]};
    case 2:case 3:case 4:return {mode:'collect',n:i+1,w,h,pieces:[piece(MathLabPoly.catalog[i][variant].cells)]};
    case 5:{
      const [h,w]=[[2,4],[3,5],[4,4],[4,4]][variant];
      return {mode:'fill',w,h,different:variant===0,type:variant===3?types[type]:''};
    }
    default:return {w:16,h:9};
  }
}
