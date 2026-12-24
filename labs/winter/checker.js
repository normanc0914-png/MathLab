'use strict';
const readTwo='n = int(input("请输入一个正整数："))\na = int(input("请输入另一个正整数："))';
const finalCode=readTwo+`

if n % a == 0:
    print(a, "是", n, "的因数")
else:
    print(a, "不是", n, "的因数")`;
