# 三年级第 2 讲 · 正方形组成的图形——多连块

从校内同步 → 三年级进入，或在项目根目录直接打开 `labs/school/grade3/lesson02/index.html`。不需要构建。按左右键翻页，F 切换全屏。目录可跳转，授课备注藏在目录下方，展开时投屏可见。无倒计时。

## 教师使用

| 环节 | 建议分钟 | 操作 |
| --- | ---: | --- |
| 认识正方形 | 5 | 从一个方格出发，指出四条等长的边和四个直角，再自由拼画。 |
| 怎样才算连在一起 | 5 | 选择横排图块，点右转，与纵排对比。切到只碰角，再检查连接。 |
| 三连块 | 8 | 在二连块旁添一格，收集图形。点复原，改试另一处。 |
| 四连块 | 12 | 先用直条，再用拐角。可加位置用圆点标出。切换起始图形保留本环节的收集区。 |
| 五连块（选做） | 5 | 从五种四连块任选一种添格。相同图形会显示重合步骤。按需揭示一种或全部。 |
| 拼图 | 15 | 先选图块，可转向或翻转，再点目标格。以最上行最左边的实格定位。拖动挪位。2×4 要求至少两种形状，3×5 和 4×4 自选，最后逐一尝试同型四连块。参考图与学生画布分开。 |
| 作品 | 10 | 展开回顾问题。独立创作，点作品，输入名称，保存或导出 PNG。下次在同一活动选择本机作品，点打开。 |

方格模式下点击增减，按住拖动画或擦。相邻同色格自动连成一块。选择模式下可点选多个图块，选中后拖动或操作。只允许共边连通的组合。清空只清画布，收集记录保留；需要新一轮时可以另用一个存储键。各拼图与限定类型独立保存。PNG 只含名称和画布，板书独立保存。浏览器存储按来源隔离，清除站点数据会丢失作品，离线文件的存储策略取决于浏览器。

## 工作台接口

参照 `tools/math/demo.html` 的加载顺序，在公共工具 widget.js 之后加载 poly.js 和 poly-board.js，并引入 tools.css 和 poly.css。公共工具入口 `tools/math/demo.html#poly` 可切换模式和导入导出 JSON。

```js
const board = MathLabTools.create(document.querySelector('#board'), 'poly', {
  storageKey: 'my-course:activity-1',
  locked: true,
  initial: {
    mode: 'collect', w: 12, h: 7, n: 4,
    pieces: [{cells: [[4,2],[5,2],[6,2]], color: 0}]
  }
});
const off = board.onChange((state, reason) => console.log(reason, state.pieces));
const json = board.exportJSON();
board.importJSON(json);
off();
board.destroy();
```

- `mode` 支持 free、collect、fill。locked 固定活动模式、收集格数和填充目标。网格宽高各 1～24，坐标从左上角 [0,0] 开始，向右、下递增。颜色编号 0～5。收集格数 n 为 1～5。
- 填充示例 `{mode:'fill', w:4, h:4, type:'T'}`。type 留空允许二、三、四连块，different 为 true 要求至少两种形状。参考求解仅支持不超过 16 格的矩形。
- `getState()` 读取当前画布副本，`getResult()` 返回覆盖格数 covered、剩余 left、限制提示 issue 和完成标记 complete。后两项用于填充。用 `restore(JSON.parse(json))` 恢复含历史的快照。undo、redo、reset 可由课程调用。setStarter(pieces) 更换探索起点并保留发现。历史最多回退 100 次。为不同课堂指定独立 storageKey。
- 纯模型 `tools/math/poly.js` 从单格逐层加共边邻格，平移归一化后取八种对称变换中字典序最小的键。字母标签与生成清单逐项核对。拼图枚举所有方向、位置，以首个空格递归搜索，拒绝越界与重叠。I、O、L、T 分别有解，S 无解。

## 验证

运行 `node tests/lesson02.cjs` 和 `python -B tests/lesson02_browser.py`。后者使用已有 Playwright 和 Chromium，模拟 GitHub Pages 子目录。覆盖分类、等价、连通、七个可行拼图及 S 无解、操作历史、独立存档、导出、全屏及六种视口。未做真实教室投影仪、iPad Safari 或线上 Pages 验收。
