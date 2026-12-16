# MathLab CPA 数学操作台 V1.0

课程决定活动目标、素材和规则，操作台只处理摆放、计数和作品。无需框架、账号或外部图片。开发验收页为 [demo.html](demo.html)，不在首页导航展示。

## 快速接入

以下相对路径以项目根目录为例。先加载样式与三个脚本，再对已存在的容器调用工厂函数。可选用项目 css/home.css 的字体和配色。

```html
<link rel="stylesheet" href="tools/cpa/workbench.css">
<div id="tiles"></div>
<script src="tools/cpa/model.js"></script>
<script src="tools/cpa/assets.js"></script>
<script src="tools/cpa/workbench.js"></script>
<script>
  const tiles = MathLabCPA.create(document.querySelector('#tiles'), {
    cols: 4, rows: 3, allowed: ['square'], snap: true, lockSnap: true,
    overlap: false, storageKey: 'grade3.area.lesson1.tiles'
  });
  const stop = tiles.onChange((state, reason) => {
    console.log(reason, state.items.length);
  });
  // 离开课程时调用 stop() 和 tiles.destroy()
</script>
```

每个实例有独立的画布、选中对象、事件和历史记录。共享脚本仅注册 MathLabCPA 命名空间。组件不会自动读取旧作品。

## 配置

| 字段 | 默认值 | 规则 |
| --- | --- | --- |
| cols、rows | 12、6 | 各 1～40，按容器等比缩放，每格最大 110 CSS 像素 |
| allowed | 全部 | apple 苹果、ball 篮球、child1 至 child4 人物、square 单位正方形、circle 圆形、triangle 三角形、number 数字卡片 |
| initial | [] | 初始数组，例如 `[{type:'number',value:5,x:2,y:0}]`，数字为 0～99，默认 1 |
| counts | {} | 在 initial 之后按行填入，例如 `{apple:12,child1:3}` |
| grid | true | 控制方格，关闭即空白背景 |
| snap、lockSnap | false、false | 松手时吸附到最近格点。开启锁定后学生不能切换。非锁定模式切换只影响后续拖动，保留已放置对象的位置 |
| overlap | true | 关闭后以一个单位格的外接正方形检测相交，边相接合法，冲突回到原位 |
| outside | false | 开启后四周增加一格缓冲区，可以完整拖出并拖回 |
| allowAdd、allowDelete | true、true | 分别控制添加和复制、删除和清空。固定数量时两项都设为 false |
| showCount | true | 显示对象总数 |
| storageKey | 空字符串 | 留空禁用本机保存。每门课和每个独立活动须指定不同键，同键会共用一份作品 |

坐标以画布左上角为 (0,0)，向右、下递增，每个物件占 1×1，位置精度为千分之一格。允许重叠时优先寻找空位。关闭重叠时，添加会寻找整数格空位，拖动仍按吸附设置执行。

## 实例方法

| 方法 | 作用 |
| --- | --- |
| getState() | 返回独立副本，包含 version、cols、rows、grid、snap、items、actions、cursor |
| restore(state) | 以当前课程初始布局重放操作并核对对象，失败抛错且原作品不变 |
| exportJSON()、importJSON(text) | 导出字符串、校验并恢复字符串。界面可下载或选择 JSON 文件 |
| save()、load() | 在当前浏览器使用 localStorage，前缀 MathLab:CPA:1:。load 无存档返回 false，成功返回 true；未授权存储、容量不足等错误由调用者捕获 |
| undo()、redo() | 逐次回退、重做。一次拖放计为一步，清空可撤销 |
| reset() | 恢复当前配置的初始布局并清空历史，保留显示设置和本机存档 |
| updateConfig(patch) | 合并配置。传入 initial、counts、allowed、cols、rows、storageKey 任一字段即重新开始，调用前请保存。其余变更重验已有记录，冲突时抛错并保留原状态 |
| onChange(fn) | 数据变更后调用 fn(state, reason)，返回取消订阅函数。原因有 add、copy、move、delete、clear、undo、redo、reset、restore、config |
| destroy() | 移除实例节点及事件，保留本机存档。重新使用需重新创建实例 |

items 每项含 id、type、x、y，数字卡片另含 value。actions 为有效操作序列，cursor 为当前已执行步数，后面的操作仍可重做。撤销后新增操作会替换后续分支。仅保存当前历史分支，不记录指针轨迹、姓名或选中状态。作品需要配合同版本、同配置的活动使用，请在改变初始布局时更换存储键。重置前可先导出，刷新后点击“读取作品”。本机存储受浏览器和站点来源限制，离线文件或跨设备推荐 JSON。

## 验收

在项目根目录启动 `python -m http.server 8765`，浏览器打开 /tools/cpa/demo.html。

- A 自由操作。点击图标添加，选择后复制或删除，拖动分组。修改卡片数字后再点数字卡片。试试隐藏方格、吸附、清空与撤销。
- B 平均分配。将底部 12 个苹果拖到 3 个小朋友下方，每人 4 个。禁用增删，允许重叠，教师可观察摆放过程。
- C 面积探索。添加方块并拖至别处，尝试拖到已占格。铺满 12 格后继续添加应被拒绝。
- 分场景保存，刷新后分别读取。导出后清空并导入，检查历史和重做。可同时挂载多个容器，见 demo.js。

运行 `node tests/cpa.cjs` 和 `python -B tests/cpa_browser.py`。后者复用仓库的 Playwright 与 Chromium，运行页面无需安装这些测试工具。

单实例最多 200 个对象、5000 步，界面导入文件上限 2 MB。课堂宜按设备宽度减少列数，避免触控目标过小。当前不判分、不做云同步；后续可由课程根据 items 判断分组，或根据 actions 增加操作回放。
