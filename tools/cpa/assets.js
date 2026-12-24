(function (cpa) {
  'use strict';
  const labels = {apple:'苹果',ball:'篮球',child1:'小雨',child2:'小宇',child3:'乐乐',child4:'安安',
    square:'单位正方形',circle:'圆形',triangle:'三角形',number:'数字卡片'};
  const art = {
    apple: '<path d="M32 20Q30 10 36 5" stroke="#744827" stroke-width="4" fill="none"/><path fill="#30ac64" d="M31 15Q29 2 14 5Q17 18 31 15"/><path fill="#dc3348" d="M32 18C10 7 1 29 13 50Q21 63 32 57Q44 63 52 49C65 25 52 8 32 18"/><path fill="#ff5352" d="M32 18C11 8 4 27 13 44Q35 62 53 35Q57 8 32 18"/><path d="M17 31Q17 25 23 23" stroke="white" stroke-width="4" fill="none"/>',
    ball: '<circle cx="32" cy="32" r="27" fill="#ff922e" stroke="#ca571b" stroke-width="2"/><path d="M8 45Q38 66 56 21A27 27 0 0 1 8 45" fill="#ed681f"/><g transform="rotate(-25 32 32)" stroke="#67381e" stroke-width="2.6" fill="none"><path d="M5 32H59M32 5V59M13 13Q38 32 13 51M51 13Q26 32 51 51"/></g>',
    square:'<rect x="1" y="1" width="62" height="62" rx="3" fill="#5591ff" stroke="#215ff9" stroke-width="2"/><path d="M5 58V5H58" fill="none" stroke="#8dbbff" stroke-width="3"/>',
    circle:'<circle cx="32" cy="32" r="28" fill="#26bc92" stroke="#11a67d" stroke-width="2"/>',
    triangle:'<path d="M32 6L61 57H3Z" fill="#ffbe43" stroke="#eca021" stroke-linejoin="round" stroke-width="3"/>'
  };
  const kids = [
    ['#f8c89e','#4d3030','#fc7778','<circle cx="13" cy="19" r="10"/><circle cx="51" cy="19" r="10"/>'],
    ['#ffd3a8','#212943','#3578fc','<path d="M16 16L14 4L26 9L41 2L40 14Z"/>'],
    ['#b9784f','#362027','#a675ed','<circle cx="20" cy="14" r="10"/><circle cx="32" cy="11" r="10"/><circle cx="45" cy="14" r="10"/>'],
    ['#ffd3a8','#754131','#13b99a','<rect x="9" y="17" width="46" height="32" rx="11"/>']
  ];
  kids.forEach(([skin,hair,shirt,style],i) => {
    art['child'+(i+1)] = '<g fill="'+hair+'">'+style+'<circle cx="32" cy="26" r="22"/></g>'+
      '<path d="M11 61Q12 43 32 43Q52 43 53 61Z" fill="'+shirt+'"/><path fill="white" d="M25 46L32 54L39 46Z"/>'+
      '<path fill="'+skin+'" d="M14 25Q24 25 29 15Q34 23 50 24V31C50 54 14 54 14 31Z"/>'+
      '<g fill="#332634"><circle cx="24" cy="30" r="2"/><circle cx="40" cy="30" r="2"/></g>'+
      '<path d="M28 37Q32 41 36 37" fill="none" stroke="#853b37" stroke-width="2"/>';
  });
  function icon(type,value=1) {
    const card = '<rect x="9" y="5" width="46" height="54" rx="8" fill="#eeeaff" stroke="#9777ed" stroke-width="2"/>'+
      '<text x="32" y="42" text-anchor="middle" fill="#6142b6" font-size="28" font-weight="bold">'+Number(value)+'</text>';
    return '<svg aria-hidden="true" viewBox="0 0 64 64" stroke-linecap="round">'+(art[type] || card)+'</svg>';
  }
  cpa.art = {labels,icon};
})(MathLabCPA);
