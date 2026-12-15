'use strict';

function factors(n) {
  const list = [];
  for (let i = 1; i <= n; i++) if (n % i === 0) list.push(i);
  return list;
}

// Linear axis. Stagger labels near 1 where several divisors can be close.
function drawAxis(n, list = factors(n)) {
  for (const item of document.querySelectorAll('#examples > button')) {
    item.setAttribute('aria-pressed', +item.textContent === n);
  }
  const root = Math.sqrt(n);
  const left = list.filter(a => a <= root);
  const width = Math.max(520, document.getElementById('axis').clientWidth);
  const x = value => n === 1 ? width / 2 : 22 + (width - 52) * (value - 1) / (n - 1);
  const green = '#007754';
  const blue = '#215ff9';
  const purple = '#7641cb';
  const labels = [];
  const paths = left.map((a, index) => {
    const b = n / a;
    labels.push('<span><b>' + a + '</b> × ' + b + '</span>');
    const h = 12 + 110 * index / left.length;
    if (a === b) return '<circle cx="' + x(a) + '" cy="137" r="13" stroke="' + purple + '"/>';
    return '<path d="M' + x(a) + ' 150 C' + x(a) + ' ' + h + ' ' + x(b) + ' ' + h + ' ' + x(b) + ' 150"/>';
  });
  const lanes = [];
  const ticks = list.map(a => {
    let row = 0;
    while (x(a) - lanes[row] < 44) row++;
    lanes[row] = x(a);
    const color = a < root ? green : a === root ? purple : blue;
    const y = 174 + row * 19;
    return '<g fill="' + color + '"><circle cx="' + x(a) + '" cy="150" r="4"/>' +
      '<path stroke="' + color + '" opacity=".4" d="M' + x(a) + ' 155 V' + (y - 13) + '"/>' +
      '<text x="' + x(a) + '" y="' + y + '" text-anchor="middle">' + a + '</text></g>';
  });
  const label = '√' + n + (Number.isInteger(root) ? ' = ' + root : ' ≈ ' + root.toFixed(2));
  document.getElementById('axis').innerHTML = '<svg width="' + width + '" height="' + (174 + lanes.length * 19) +
    '" role="img" aria-label="因数配对数轴，' + label + '">' +
    '<path stroke="#91a4c2" d="M8 150 H' + (width - 8) + '"/>' +
    '<g stroke="#76a6f9" stroke-width="2" fill="none">' + paths.join('') + '</g>' +
    '<path stroke="' + purple + '" stroke-dasharray="5 4" d="M' + x(root) + ' 26 V155"/>' +
    '<text fill="' + purple + '" x="' + (x(root) - 14) + '" y="19">' + label + '</text>' + ticks.join('') + '</svg>';
  document.getElementById('pairList').innerHTML = labels.join('');
  document.getElementById('proof').textContent = '绿色表示平方根左侧的因数。' + (Number.isInteger(root) ?
    root + ' 正好在界线上，紫色小环表示它与自己配对，只记一次。' :
    '界线落在 ' + Math.floor(root) + ' 和 ' + Math.ceil(root) + ' 之间，只要试到 ' + Math.floor(root) + '。');
}
