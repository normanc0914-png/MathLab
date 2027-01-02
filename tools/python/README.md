# Python Lab

按顺序加载 lab.css、lab.js，保留 worker.js 和 pyodide-0.27.7 子目录。在浏览器的独立 Worker 中运行 CPython 3.12.7。无需后端解释器。

```js
const engine = PythonLab.runtime({timeout:5000, loadTimeout:60000});
engine.load(); // 可在封面按需调用
const lab = PythonLab.mount(document.querySelector('#lab'), {
  engine,
  storageKey: 'my-course:activity-1',
  template: 'print(int(input()) % int(input()))',
  stdin: '12\n5',
  tests: ['12\n3','15\n4','24\n6'],
  onChange(draft) { console.log(draft.last?.status); }
});
const results = await lab.runTests();
lab.getState();
lab.destroy();
engine.stop();
```

- 一个 engine 同时服务一个活动。传入 initial 的 source、stdin、last 可从课程自己的存档恢复。若使用 storageKey，将优先恢复该键下的草稿。W01 使用课程自管的 onChange。不要用 innerHTML 展示学生文本。
- engine.watch 订阅加载和运行状态，返回取消函数。每次运行重新建立全局字典和标准输入输出。测试按顺序独立传入多行字符串，返回 stdin、out、err、status。普通异常继续下一例，停止、超时、超过输出限制或加载失败结束本批。
- worker.js 通过 compile 和 exec 执行完整编辑区文本。每次执行限时 5 秒，加载默认限时 60 秒。标准输出和错误合计最多保留 12000 个 Python 字符。导入 UTF-8 .py 限 64 KB。无交互式终端、包安装界面或调试器。
- Worker 可被终止，但不构成完整安全沙箱。模块缓存、解释器进程内资源与虚拟文件系统可能跨运行保留。停止并重载会创建新解释器。无硬内存隔离，极端分配可能导致浏览器崩溃。避免运行来历不明的代码。不要在同源放置密钥、敏感文件或特权接口。建议独立静态域名、限制网络访问。不向 Python 主动传递页面对象或凭据。学生输入仅用于本机执行，应用不进行远程代码提交。
- 固定依赖来自 [pyodide 0.27.7](https://registry.npmjs.org/pyodide/-/pyodide-0.27.7.tgz)，已按 npm 公布的 SHA-512 校验原包。仅保留 pyodide.js、pyodide.asm.js、pyodide.asm.wasm、pyodide-lock.json、python_stdlib.zip，未改动。未打包额外第三方 Python 库。详见目录中的 LICENSE 和 LICENSE-CPython。对应源代码可从 [Pyodide 0.27.7](https://github.com/pyodide/pyodide/tree/0.27.7) 和 [CPython 3.12.7](https://github.com/python/cpython/tree/v3.12.7) 获取。
