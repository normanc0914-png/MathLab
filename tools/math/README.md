# MathLab 数学工具箱

[开发验收页](demo.html)一次挂载五个实例，没有新增首页入口。用工具栏切换，或在地址末尾加 #geometry、#fractions、#counter、#line、#area 直达。演示默认开启挑战，允许自由操作，点击检查后才反馈。教师模式只控制显示，任何人均可开启。

| 工具 | 试一试 | 初始数据格式与范围 |
| --- | --- | --- |
| 几何画板 | 切换图形，用鼠标、触摸或方向键移动字母顶点。观察面积和周长 | geometry 使用 3 或 4 个按边界顺序给出的 [x,y] 格点，横坐标 0～12、纵坐标 0～6，向右、向下为正。拒绝自交、重合与连续三点共线 |
| 分数条 | 调整等分数，点击要涂到的位置，再比较通分结果 | fractions 为 [上分子,上分母,下分子,下分母]，分母为 1～12，分子在 0 与分母之间 |
| 计数器 | 试试连续进位和退位，查看数位展开式 | counter 为 0～9999 整数 |
| 数轴 | 点刻度设起点，选步长，再左右跳。小屏可以横向滑动 | line 为 {from,to,step}，端点在 −10～10，步长 1～10 |
| 面积割补 | 挖格、补格，比较同面积的形状，观察内外边界 | area 为 {cols,rows,cells}，2～10 列，2～6 行，cells 是从左上起按行编号的保留格，首格编号 0。边界统计含孔洞和分离部分 |

几何画板用有向面积求和计算面积，边长用欧氏距离，周长由未舍入的边长相加。带 ≈ 的显示取两位小数。分数条先求最小公分母再比较。割补使用四邻边计数，共用边不计入边界。

## 接入课程

以下路径从仓库根目录起算。复用 tools/cpa/rectangle-grid.js 的矩形测量与角落选格。无需加载演示页的 challenges.js、demo.js 或 demo.css。

```html
<link rel="stylesheet" href="tools/math/tools.css">
<div id="my-tool"></div>
<script src="tools/cpa/rectangle-grid.js"></script>
<script src="tools/math/models.js"></script>
<script src="tools/math/views.js"></script>
<script src="tools/math/widget.js"></script>
<script>
  const tool = MathLabTools.create(document.querySelector('#my-tool'), 'counter', {
    storageKey: 'grade2.unit1.example1.v1',
    initial: 99,
    tasks: [{
      prompt: '从 99 开始，给个位加 1。',
      hint: '个位和十位都到了 9，下一颗珠子会怎样？',
      answer: '99 + 1 = 100。',
      validate: (value, result, history) => value === 100 && history.at(-2) === 99
    }]
  });
  const stop = tool.onChange((state, reason) => console.log(state, reason));
  // 离开页面前可以调用 stop()、tool.destroy()
</script>
```

- 不传 tasks 即自由操作。每道题可指定 initial 覆盖工具起点。validate 收到当前状态、计算结果与截至当前的状态序列，按需判断操作过程。题目由课程提供，作品文件不携带判题代码。
- getState() 返回当前状态副本，getResult() 返回几何量、通分结果、四位数字数组、数轴落点或面积信息。check() 反馈当前挑战，无题时返回 null。setTeacher(true) 提供可展开的教师提示。
- reset()、undo()、redo() 分别重置当前题、撤销和重做。在回看滑块上选择历史步骤后可以恢复，也可以从这里开始新的分支。新操作会替换该步之后的记录。保留最近 300 次变化和起始快照，切题、重置也进入历史。
- exportJSON()、importJSON(text) 与 restore(JSON.parse(text)) 用于保存、恢复当前工具。导入前验证每帧的类型、范围及几何约束。演示页限制上传 1 MB。导入会替换当前工具历史，请先导出需要保留的记录。
- storageKey 可选。传入后按浏览器来源、键名与工具类型保存最新状态。独立课程、不同学生或题目版本请使用不同的键。演示版本共用本机记录，既不收集姓名也不区分同一浏览器的使用者。文件模式下本机存储依浏览器而异，换设备前请导出 JSON。
- onChange(fn) 返回取消订阅函数。destroy() 移除节点、监听器和尺寸观察器，保留本机作品。

## 复测

在根目录执行 node tests/math-tools.cjs 和 python -B tests/math_tools_browser.py。后者沿用仓库已有的 Playwright、Chromium 和本地子目录服务器。可用 python -m http.server 8765 在浏览器访问 /tools/math/demo.html。
