# 实验室扩展

数论实验室入口为 [numbers/index.html](numbers/index.html)，已开放[因数探索](numbers/factors.html)、[质数与合数](numbers/primes.html)、[质因数分解](numbers/factorization.html)、[最大公约数](numbers/gcd.html)、[最小公倍数](numbers/lcm.html)、[埃氏筛法](numbers/sieve.html)、[线性筛法](numbers/linear.html)、[约数统计](numbers/divisors.html)和[快速幂](numbers/power.html)。新增实验时，在 numbers 目录增加页面和脚本，复用 ../../css/home.css 与 ../../css/numbers.css。页面可用后再把对应的开发中卡片改成链接。

建议为其他模块分别创建 patterns、algorithms 和 search 目录。子页面用 ../../index.html#labs 返回首页，保持相对路径以兼容本地浏览与 GitHub Pages 子路径部署。
