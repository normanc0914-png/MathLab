'use strict';

// Keep the same statement keys as countDivisors in both languages.
function divisorSource(value,method,python,spf) {
  const lines=[];
  function line(key,depth,cpp,py) {
    const text=python?py:cpp;
    if (text) lines.push([key,'  '.repeat(depth)+text]);
  }
  const close = depth => line('',depth,'}');
  line('',0,'#include <iostream>');
  if (method===3) {
    line('',0,'// SPF table from the linear sieve','# SPF table from the linear sieve');
    line('',0,'int spf[] = {'+spf.join(', ')+'};','spf = ['+spf.join(', ')+']');
  }
  if (method===4) line('',0,'int cnt['+(value+1)+'];');
  line('',0,'int main() {');
  const d=python?0:1;
  line('',d,'int originalN = '+value+';','originalN = '+value);
  line('',d,'int n = originalN;','n = originalN');
  if (method===4) line('',d,null,'cnt = [0] * (n + 1)');
  const init = method===2 || method===3 ? 1 : 0;
  line('',d,'int ans = '+init+';','ans = '+init);
  const start=method===2?2:1;
  line('init',d,'int i = '+start+';','i = '+start);
  const cond = ['i <= n','i <= n / i','i <= n / i','n > 1','i <= n'][method];
  line('outer',d,'while ('+cond+') {','while '+cond.replace('/','//')+':');
  if (method<2) {
    line('test',d+1,'if (n % i == 0) {','if n % i == 0:');
    line('hit',d+2,'ans++;','ans += 1');
    if (method===1) {
      line('pair',d+2,'if (i != n / i) {','if i != n // i:');
      line('other',d+3,'ans++;','ans += 1');
      close(d+2);
    }
    close(d+1);
  } else if (method<4) {
    if (method===3) line('read',d+1,'i = spf[n];','i = spf[n]');
    line('zero',d+1,'int cnt = 0;','cnt = 0');
    if (method===2) line('test',d+1,'while (n % i == 0) {','while n % i == 0:');
    else line('test',d+1,'while (n > 1 && spf[n] == i) {','while n > 1 and spf[n] == i:');
    line('divide',d+2,'n /= i;','n //= i');
    line('inc',d+2,'cnt++;','cnt += 1');
    close(d+1);
    if (method===2) line('has',d+1,'if (cnt > 0) {','if cnt > 0:');
    line('update',d+(method===2?2:1),'ans *= cnt + 1;','ans *= cnt + 1');
    if (method===2) close(d+1);
  } else {
    line('start',d+1,'int j = i;','j = i');
    line('inner',d+1,'while (j <= n) {','while j <= n:');
    line('give',d+2,'cnt[j]++;','cnt[j] += 1');
    line('jump',d+2,'j += i;','j += i');
    close(d+1);
  }
  if (method!==3) line('next',d+1,'i++;','i += 1');
  close(d);
  if (method===2) {
    line('left',d,'if (n > 1) {','if n > 1:');
    line('last',d+1,'i = n; int cnt = 1;','i = n; cnt = 1');
    line('lastUpdate',d+1,'ans *= cnt + 1;','ans *= cnt + 1');
    close(d);
  }
  if (method===4) line('answer',d,'ans = cnt[n];','ans = cnt[n]');
  line('done',d,'std::cout << ans << std::endl;','print(ans)');
  line('',d,'return 0;');
  close(0);
  return lines;
}
