# 实验室扩展

建议分别创建 numbers、patterns、algorithms 和 search 子目录，每个子目录以 index.html 为入口。可先从质数筛选实验开始。

页面上线后，把首页对应卡片的“即将开放”替换为真实链接，例如：

    <a href="labs/numbers/index.html">进入实验室</a>

子页面用 ../../index.html#labs 返回首页。使用相对路径以兼容本地浏览与 GitHub Pages 子路径部署。