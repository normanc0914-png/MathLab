'use strict';

// Two periodic event streams. The caller supplies the first common time and unit.
function periodTimeline(host, periods, first, unit, names, transport = false) {
  const end = first * 2;
  const percent = t => (100 * t / end) + '%';
  host.innerHTML = '<div class="clock"></div><div class="lanes"></div><div class="meeting"></div>';
  const lanes = host.querySelector('.lanes');
  const rows = periods.map((period,index) => {
    const row = document.createElement('div');
    row.className = 'lane';
    row.innerHTML = '<div class="lamp"></div><div class="reading"><b></b><span></span>' +
      '<progress max="' + period + '" value="0"></progress></div><div class="axis"></div>';
    row.querySelector('b').textContent = names[index] + ' · 每 ' + period + ' ' + unit;
    const axis = row.querySelector('.axis');
    // Keep every event dot, but label only a subset with enough room on a phone.
    const stride = Math.ceil(first / period / 2);
    for (let t = 0; t <= end; t += period) {
      const mark = document.createElement('i');
      mark.style.left = percent(t);
      if (first / period > 12 && t % first) mark.className = 'dense';
      mark.title = t + ' ' + unit;
      if (t && t % first === 0) mark.className = 'joint';
      const pos = t % first;
      if (!pos || (pos === stride * period && first >= 2 * period && first - pos >= first/3)) {
        mark.innerHTML = '<small>' + t + '</small>';
      }
      axis.append(mark);
    }
    lanes.append(row);
    return { row, period, status: row.querySelector('span'), progress: row.querySelector('progress') };
  });
  const message = host.querySelector('.meeting');
  return time => {
    host.querySelector('.clock').textContent = '当前时间　' + time + ' ' + unit;
    host.style.setProperty('--position', percent(time));
    for (const { row, period, status, progress } of rows) {
      const phase = time % period;
      const flash = phase === 0;
      row.classList.toggle('on', flash);
      progress.value = flash && time ? period : phase;
      status.textContent = (transport ? flash ? '发车' : '等待' : flash ? '亮起' : '熄灭') +
        '　' + progress.value + ' / ' + period;
    }
    message.classList.toggle('coincide', time > 0 && time % first === 0);
    const together = transport ? '共同发车' : '同时亮起';
    message.textContent = !time ? '0 ' + unit + ' 同时启动 · 绿色标记为正公倍数' :
      time === first ? '首次' + together + '！最小公倍数是 ' + first + '。' :
      time === end ? '再次' + together + '，' + end + ' = 2 × ' + first :
      '距离下次' + together + '还有 ' + (first - time % first) + ' ' + unit;
  };
}
