# MathLab 数学工具箱

[自由工具箱](demo.html)提供七个工具。默认进入图形切割，也可在地址末尾加 #cut、#geometry、#fractions、#counter、#line、#area、#poly。当前版本移除了工具箱的题目、判题和教师答案接口。旧版作品可继续读取，忽略旧的题号。原有课程页独立运行。

## 图形切割

1. **自由画图**。在空白画布按顺序点 3～32 个转角，可以画出 L 形、阶梯形和其他凹多边形。不必再次点起点，检查虚线后点“生成图形”。勾选“保留原图”可添加新图块。单块图形可用“调形”拖动顶点。轮廓不能交叉。
2. **多点切除**。默认进入此模式。在同一个图块内依次点 3～12 个顶点，点“退一点”逐个修正，或“取消”放弃。点击“切除”才会分色、记录历史并切换到移动模式。把新块拖开就能看到缺口。未确认的点只作预览，不会保存。
3. **沿外边闭合**。首尾两点放在同一图块外边，中间点可在内部。自动沿较短的有效外边路径补齐轮廓。例如在默认长方形内点上边、内部拐点、右边，预览右上角矩形后点“切除”。
4. **直线切割**。拖动或依次点两个端点，穿过两条边后立即切开。若直线反复进出同一个凹轮廓，请改用多点切除。打开吸附时端点取整数格。
5. **标数字和移动**。数字可修改、删除，附在图块上的数字随图块移动，空白处数字固定。共边标注只归属一块。数字支持整数、小数、分数，最多 10 个字符。
6. 切出的部分保留为可移动的新块。总面积包含所有块，重叠时分别计入。每格边长 1，最多 32 块和 64 个标注。一次多点切除只作用于一个图块，不能跨已有的缺口。单次切除后若余块在视觉上分成几部分，它们仍作为一组移动。

| 工具 | 试一试 | 初始数据格式与范围 |
| --- | --- | --- |
| 图形切割 | 切开图形、移动、标数 | cut 为 {pieces,labels,holes}，可选的 holes 按图块编号保存各自的缺口轮廓数组。每块按屏幕顺时针记录 [x,y] 顶点，画布 16 × 9。标注为 {text,at,on}，at 是坐标，on 是从 0 起的图块编号或空白处的 −1 |
| 几何画板 | 切换图形，用鼠标、触摸或方向键移动字母顶点。观察面积和周长 | geometry 使用 3 或 4 个按边界顺序给出的 [x,y] 格点，横坐标 0～12、纵坐标 0～6，向右、向下为正。拒绝自交、重合与连续三点共线 |
| 分数条 | 调整等分数，点击要涂到的位置，再比较通分结果 | fractions 为 [上分子,上分母,下分子,下分母]，分母为 1～12，分子在 0 与分母之间 |
| 计数器 | 试试连续进位和退位，查看数位展开式 | counter 为 0～9999 整数 |
| 数轴 | 点刻度设起点，选步长，再左右跳。小屏可以横向滑动 | line 为 {from,to,step}，端点在 −10～10，步长 1～10 |
| 面积割补 | 挖格、补格，比较同面积的形状，观察内外边界 | area 为 {cols,rows,cells}，2～10 列，2～6 行，cells 是从左上起按行编号的保留格，首格编号 0。边界统计含孔洞和分离部分 |

几何画板用有向面积求和计算面积，边长用欧氏距离，周长由未舍入的边长相加。带 ≈ 的显示取两位小数。分数条先求最小公分母再比较。割补使用四邻边计数，共用边不计入边界。

## 接入课程

以下路径从仓库根目录起算。复用 tools/cpa/rectangle-grid.js 的矩形测量与角落选格。无需加载演示页的 demo.js 或 demo.css。

```html
<link rel="stylesheet" href="tools/math/tools.css">
<div id="my-tool"></div>
<script src="tools/cpa/rectangle-grid.js"></script>
<script src="tools/math/cut-model.js"></script>
<script src="tools/math/models.js"></script>
<script src="tools/math/views.js"></script>
<script src="tools/math/cutter.js"></script>
<script src="tools/math/widget.js"></script>
<script>
  const tool = MathLabTools.create(document.querySelector('#my-tool'), 'cut', {
    storageKey: 'grade3.cut.free.v1',
    initial: MathLabCut.start('rectangle')
  });
  const stop = tool.onChange((state, reason) => console.log(state, reason));
  // 离开页面前可以调用 stop()、tool.destroy()
</script>
```

- getState() 返回当前状态副本，getResult() 对切割工具返回 {areas,total}，其他工具返回几何量、通分结果、数位、落点或面积统计。
- reset()、undo()、redo() 分别重置当前工具、撤销和重做。在回看滑块上选择历史步骤后可以恢复，也可以从这里开始新的分支。新操作会替换该步之后的记录。保留最近 300 次变化和起始快照，重置也进入历史。
- exportJSON()、importJSON(text) 与 restore(JSON.parse(text)) 用于保存、恢复当前工具。导入前验证每帧的类型、范围及几何约束。演示页限制上传 6 MB。导入会替换当前工具历史，请先导出需要保留的记录。
- storageKey 可选。传入后按浏览器来源、键名与工具类型保存最新状态。独立课程、不同学生或题目版本请使用不同的键。演示版本共用本机记录，既不收集姓名也不区分同一浏览器的使用者。文件模式下本机存储依浏览器而异，换设备前请导出 JSON。
- onChange(fn) 返回取消订阅函数。destroy() 移除节点、监听器和尺寸观察器，保留本机作品。

## 复测

在根目录执行 node tests/math-tools.cjs 和 python -B tests/math_tools_browser.py。后者沿用仓库已有的 Playwright、Chromium 和本地子目录服务器。可用 python -m http.server 8765 在浏览器访问 /tools/math/demo.html。

## 多连块

打开[自由工作台](demo.html#poly)。使用原工具箱脚本后，再加载 poly.js、poly-board.js 及样式 poly.css。用 `MathLabTools.create(host, 'poly', options)` 嵌入。[课程配置、存储与接口](../../docs/lesson02.md)
