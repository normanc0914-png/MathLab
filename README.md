# MathLab 数学实验室

## 本地浏览
解压整个项目，保持目录结构，双击 index.html。网站仅使用 HTML5、CSS3 和本地 SVG，无需安装依赖或联网。

若浏览器限制打开本地文件，可在装有 Python 3 的电脑上进入 MathLab 目录，执行：

    python3 -m http.server 8000 --bind 127.0.0.1

打开 http://127.0.0.1:8000/ ，按 Ctrl+C 停止服务。

## 文件结构
- index.html 提供首页、导航与四张卡片。搜索为禁用占位。
- css/home.css 定义配色、排版与响应式布局。宽度不超过 560px 时单列，561 至 1000px 时双列，更宽时四列。
- assets/logo.svg 和 assets/torus.svg 分别是品牌标志与环面插图。
- labs/ 预留实验页面，目录内有扩展说明。

## 部署到 GitHub Pages
1. 在 GitHub 新建公开仓库，例如 mathlab。
2. 解压后将 MathLab 目录内的文件与子目录上传到 main 分支根目录，确保根目录直接包含 index.html。提交更改。
3. 打开仓库 Settings → Pages，在 Build and deployment 的 Source 下选择 Deploy from a branch。
4. 选择 main 和 / (root)，点击 Save。
5. 等待部署完成，从 Pages 设置页打开站点，地址通常为 https://用户名.github.io/mathlab/ 。检查样式、插图和导航。后续提交到 main 即可更新。

发布前请确认仓库内只包含可公开的内容。