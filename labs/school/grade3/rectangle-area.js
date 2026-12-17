'use strict';

// The outline, mobile menu and suggested timings all use this single lesson plan.
const garden = [
  { name: '校内知识', steps: [
    {
      title: '情境导入', minutes: 5,
      prompt: '你想为梦想花园铺草坪、围篱笆。看一看下面的图，这两件事分别要量哪里？',
      tip: '请学生用手指沿草坪边缘走一圈，再用手掌扫过草坪内部。',
      ask: '如果只知道篱笆有多长，能确定要买多少草皮吗？',
      answer: '围篱笆要量边界的总长度，铺草坪要知道内部的面积。周长相同的长方形可以有不同面积。'
    },
    {
      title: '面积概念', minutes: 7,
      prompt: '用手摸一摸课桌面和练习本的封面。哪一个面更大？你能想出一种公平的比较方法吗？',
      tip: '先让学生估计，再讨论重叠比较和用小方片测量。',
      ask: '两位同学用大小不同的方片来量，能直接比较方片的块数吗？',
      answer: '面积表示面的大小。直接比较块数需要用同样大的方片，而且不能有空隙或重叠。'
    },
    {
      title: '具体操作', tag: 'Concrete', minutes: 12,
      prompt: '用同样大的正方形纸片，在桌上摆出一块长方形草坪。怎样摆才能让别人一眼看出用了多少片？',
      tip: '准备边长 1 厘米的纸片。让学生先摆满，再按自己的方法数。',
      ask: '如果每行摆 5 片，一共摆 3 行，怎样检查有没有漏数？',
      answer: '每行 5 片，共 3 行，5 + 5 + 5 = 15 片。每片面积是 1 平方厘米，总面积是 15 平方厘米。'
    },
    {
      title: '图像模型', tag: 'Pictorial', minutes: 12,
      prompt: '把刚才摆出的草坪画在方格纸上。圈出一行，再标出有几行。怎样把图介绍给没看到纸片的同学？',
      tip: '先保留全部格线，再遮住中间部分，让学生描述行与列。',
      ask: '转动方格纸后，行数和每行格数发生了什么变化？',
      answer: '转动四分之一圈后，两者互换。小方格总数没有变，面积也不变。'
    },
    {
      title: '抽象公式', tag: 'Abstract', minutes: 10,
      prompt: '想一想，长方形的长和宽与小方格的排列有什么关系？如果花坛是正方形，又可以怎样表示面积？',
      tip: '由每行格数与行数过渡到长和宽。提醒先统一长度单位。',
      ask: '为什么正方形可以把同一条边的长度用两次？',
      answer: '长方形面积 = 长 × 宽。正方形的长和宽相等，所以正方形面积 = 边长 × 边长。结果用平方单位。'
    },
    {
      title: '校内独立练习', minutes: 8,
      prompt: '一块草坪长 8 米、宽 3 米，一座正方形花坛边长 5 米。请在纸上分别求出面积，再比较哪一块更大。',
      tip: '先独立列式，再同桌检查单位。插图只提供情境，尺寸以题目为准。',
      ask: '两块地相差多少平方米？',
      answer: '草坪 8 × 3 = 24 平方米，花坛 5 × 5 = 25 平方米。花坛大 1 平方米。'
    }
  ]},
  { name: '超前学习', steps: [
    {
      lab: 'shapes', title: '面积相同、形状不同', minutes: 9,
      prompt: '用 24 个单位方格铺草坪。换一种排法，面积和周长分别会怎样变化？',
      tip: '请学生按每行格数从小到大排列作品。',
      ask: '把草坪转个方向算新方案吗？怎样确定找全了？哪种最省围栏？',
      answer: '24 的因数配对有 1 × 24、2 × 12、3 × 8、4 × 6。面积都是 24 平方单位，周长依次为 50、28、22、20 单位。4 × 6 最省围栏。'
    },
    {
      lab: 'cut', title: '不规则图形割补', minutes: 9,
      prompt: '从长 6 格、宽 4 格的草坪一角挖去一个 2 × 2 的花池。剩下的草坪有多大？',
      tip: '请两组同学分别尝试补回缺口和把剩余部分分成两个长方形。',
      ask: '怎样用两种方法互相检查？',
      answer: '补回后相减为 6 × 4 − 2 × 2 = 20，分成上下两块为 6 × 2 + 4 × 2 = 20，单位都是小方格。'
    },
    {
      lab: 'fence', title: '固定周长求最大面积', minutes: 9,
      prompt: '用 20 米篱笆围一个长方形花园，边长都是整米，正方形也可以。哪种围法能留出最多种花的地方？',
      tip: '只讨论题目中的整米边长。把所有不同围法列在同一张表里。',
      ask: '一条长边和一条宽边合起来有几米？',
      answer: '长与宽之和是 10 米。1 × 9、2 × 8、3 × 7、4 × 6、5 × 5 的面积依次为 9、16、21、24、25 平方米。5 × 5 最大。'
    }
  ]},
  { name: '逻辑训练', steps: [
    {
      title: '花园条件约束设计', minutes: 6,
      prompt: '请在纸上设计一块长方形花坛。边长都是整米，面积要有 24 平方米，围一圈最多用 20 米篱笆。怎样验证你的方案？',
      tip: '先请学生逐条读出条件，再给同桌检查草图。',
      ask: '只算出面积就够了吗？',
      answer: '例如选 6 米和 4 米，面积是 24 平方米，周长是 20 米，两条限制都满足。'
    },
    {
      title: '课堂总结及作品保存', minutes: 3,
      prompt: '请给纸上的作品写上尺寸和单位，再用一句话解释你是怎样求面积的。把作品收进学习夹，下次带来分享。',
      tip: '可回看三个实验的本机操作记录。邀请一位学生从摆纸片、画方格讲到写算式。',
      ask: '怎样向低年级同学解释面积和周长的区别？',
      answer: '可以用铺满草坪和围一圈篱笆来说明。面积描述面的大小，周长描述边界的总长度。'
    }
  ]}
];

const get = id => document.getElementById(id);
let steps, phases;
const buttons = [];
let current = 0;

function showNotes() {
  const enabled = get('teacher').checked;
  get('notes').hidden = !enabled;
  get('solution').open = false;
  for (const key of ['tip','ask','answer']) {
    get(key).textContent = enabled ? steps[current][key] : '';
  }
}

function goTo(index) {
  if (!steps[index]) return;
  current = index;
  document.querySelector('.paper').scrollTop = 0;
  const step = steps[index];
  const phase = phases.find(group => group.steps.includes(step));
  const start = steps.slice(0,index).reduce((sum,item) => sum + item.minutes,0);
  get('progress').value = index + 1;
  get('position').textContent = '课程进度　'+(index+1)+' / '+steps.length+' 步';
  get('jump').value = index;
  buttons.forEach((button,i) => {
    if (i === index) button.setAttribute('aria-current','step');
    else button.removeAttribute('aria-current');
  });
  get('phase').textContent = phase.name + (step.tag ? ' · '+step.tag : '');
  get('duration').textContent = '建议 '+step.minutes+' 分钟 · '+start+'–'+(start+step.minutes)+' 分钟';
  get('step').textContent = step.title;
  get('prompt').textContent = step.prompt;
  document.querySelector('.stage figure').hidden = !!step.lab || !!step.drawing;
  get('diagram').hidden = !step.drawing;
  get('model').innerHTML = step.drawing || '';
  get('sendCut').hidden = !step.shape;
  get('ink').replaceChildren(...(strokes.get(index)||[]));
  document.querySelector('.reserved').hidden = phases === lecture09;
  const list = get('outline');
  const active = buttons[index];
  if (active.offsetTop < list.scrollTop || active.offsetTop + active.offsetHeight > list.scrollTop + list.clientHeight)
    list.scrollTop = active.offsetTop - list.clientHeight / 2;
  areaLabs.show(step.lab);
  const hash = phases === lecture09 ? '#lecture-'+(index+1) : step.lab ? '#'+step.lab : '';
  if (location.hash !== hash && location.protocol !== 'file:') {
    history.replaceState(null,'',location.href.split('#')[0]+hash);
  }
  get('prev').disabled = index === 0;
  get('next').disabled = index === steps.length-1;
  get('next').textContent = get('next').disabled ? '最后一步' : '下一步 →';
  showNotes();
}

const strokes = new Map();
function loadPlan(plan) {
  phases = plan;
  steps = phases.flatMap(phase => phase.steps);
  buttons.length = 0;
  get('outline').replaceChildren();
  get('jump').replaceChildren();
  get('teacher').checked = false;
  get('bookPlan').setAttribute('aria-current', String(plan === lecture09));
  get('gardenPlan').setAttribute('aria-current', String(plan === garden));
  for (const phase of phases) {
    const heading = document.createElement('h3');
    const minutes = phase.steps.reduce((sum,item) => sum + item.minutes,0);
    heading.textContent = phase.name+' · '+minutes+' 分钟';
    get('outline').append(heading);
    const group = document.createElement('optgroup');
    group.label = heading.textContent;
    get('jump').append(group);
    for (const step of phase.steps) {
      const index = buttons.length;
      const label = (index+1)+'. '+step.title;
      const button = document.createElement('button');
      const duration = document.createElement('span');
      duration.textContent = step.minutes+' 分';
      button.append(label,duration);
      button.onclick = () => goTo(index);
      get('outline').append(button);
      buttons.push(button);
      group.append(new Option(label,index));
    }
  }
  get('progress').max = steps.length;
}
get('prev').onclick = () => goTo(current-1);
get('next').onclick = () => goTo(current+1);
get('jump').onchange = event => goTo(Number(event.target.value));
get('teacher').onchange = showNotes;
get('teacher').checked = false;
function openExperiment() {
  const book = /^#lecture(?:-(\d+))?$/.exec(location.hash);
  const plan = book ? lecture09 : garden;
  if (plan !== phases) loadPlan(plan);
  if (book) return goTo(steps[Number(book[1])-1] ? Number(book[1])-1 : 0);
  const index = steps.findIndex(s => s.lab && '#'+s.lab === location.hash);
  goTo(Math.max(0,index));
}
window.addEventListener('hashchange',openExperiment);
openExperiment();

window.addEventListener('pagehide', () => {
  get('teacher').checked = false;
  showNotes();
});
