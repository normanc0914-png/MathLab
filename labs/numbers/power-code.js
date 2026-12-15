'use strict';

function powerSource(mode,python,a,b,m) {
  const lines=[];
  const rec=mode==='rec', mod=mode==='mod', bit=mode==='bit';
  function line(key,depth,cpp,py) {
    const text=python?py:cpp;
    if (text) lines.push([key,'  '.repeat(depth)+text]);
  }
  const close=d=>line('',d,'}');
  line('',0,'#include <iostream>');
  line('call',0,'long fast(long a, long b'+(mod?', long m':'')+') {','def fast(a, b'+(mod?', m':'')+'):');
  if (rec) {
    line('base',1,'if (b <= 1) {','if b <= 1:');
    line('baseReturn',2,'return b == 0 ? 1 : a;','return 1 if b == 0 else a');
    close(1);
    line('half',1,'long ans = fast(a, b / 2);','ans = fast(a, b // 2)');
    line('square',1,'ans = ans * ans;','ans = ans * ans');
    line('odd',1,'if (b % 2 == 1) {','if b % 2 == 1:');
    line('acc',2,'ans = ans * a;','ans = ans * a');
    close(1);
  } else {
    const suffix=mod?' % m':'';
    if (mod) line('reduce',1,'a %= m;','a %= m');
    line('init',1,'long ans = 1'+suffix+';','ans = 1'+suffix);
    line('test',1,'while (b > 0) {','while b > 0:');
    if (mode==='plain') {
      line('acc',2,'ans *= a;','ans *= a');
      line('dec',2,'b--;','b -= 1');
    } else {
      const condition=bit?'(b & 1) == 1':'b % 2 == 1';
      line('odd',2,'if ('+condition+') {','if '+condition+':');
      line('acc',3,'ans = ans * a'+suffix+';','ans = ans * a'+suffix);
      close(2);
      line('halve',2,bit?'b >>= 1;':'b /= 2;',bit?'b >>= 1':'b //= 2');
      line('more',2,'if (b > 0) {','if b > 0:');
      line('square',3,'a = a * a'+suffix+';','a = a * a'+suffix);
      close(2);
    }
    close(1);
  }
  line('return',1,'return ans;','return ans');
  close(0);
  const call='fast('+[a,b,...(mod?[m]:[])].join(', ')+')';
  line('',0,'int main() {');
  line('done',python?0:1,'std::cout << '+call+' << std::endl;','print('+call+')');
  line('',1,'return 0;');
  close(0);
  return lines;
}
