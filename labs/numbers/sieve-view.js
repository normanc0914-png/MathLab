'use strict';

function rangeInput(id, min, max, values, update, initial = 100, title = '上限 n') {
  const box = $(id).querySelector('.range');
  box.innerHTML = '<div class="row"><label>' + title + '　<input inputmode="numeric" value="' + initial + '" aria-describedby="' +
    id + 'Error"></label><small>' + min + '～' + max + '</small></div><div class="error" id="' +
    id + 'Error" role="alert"></div>';
  const input = box.querySelector('input');
  function read() {
    const text = input.value.trim();
    const valid = /^\d+$/.test(text) && +text >= min && +text <= max;
    input.setAttribute('aria-invalid',!valid);
    $(id+'Error').textContent = valid ? '' : '请输入 ' + min + '～' + max + ' 的整数。';
    for (const item of box.querySelectorAll('button')) item.setAttribute('aria-pressed', valid && +item.textContent === +text);
    update(valid ? +text : 0);
  }
  for (const value of values) {
    const button = document.createElement('button');
    button.textContent = value;
    button.onclick = () => { input.value = value; read(); };
    box.firstChild.append(button);
  }
  input.oninput = read;
  read();
  return read;
}

const labels = {
  special:'非', waiting:'·', yes:'质', pivot:'筛', target:'标', no:'×', examine:'查'
};
const names = {
  special:'既非质数也非合数', waiting:'待确认', yes:'已确认质数', pivot:'当前筛选质数',
  target:'当前标记', no:'已排除合数', examine:'检查中'
};

function matrixView(host, model, select) {
  const linear = model.method === 'linear';
  const cells = numberMatrix(host,model.n,(cell,v) => {
    if (select) cell.onclick = () => select(v);
    else cell.disabled = true;
  });
  host.scrollTop = 0;
  return k => {
    const f = model.frames[k];
    const trial = model.method === 'trial';
    const checking = ['start','increment','inner','mark','check','innerEnd'].includes(f.key);
    const focus = linear ? (f.key === 'mark' ? f.product : f.i) : f.key === 'mark' || (!trial && f.key === 'inner') ? f.j : f.i;
    for (let v = 1; v <= model.n; v++) {
      const cell = cells[v];
      let status = v === 1 ? 'special' : model.rejected[v] <= k ? 'no' :
        model.confirmed[v] <= k ? 'yes' : 'waiting';
      if (linear) {
        if (v === f.i && f.key !== 'advance' && f.key !== 'init') status = 'examine';
        if (v === f.product && f.key === 'mark') status = 'target';
      } else {
        if (v === f.i && !trial && checking && !f.skip) status = 'pivot';
        if (v === f.i && (f.key === 'outer' || trial && !['report','break'].includes(f.key))) status = 'examine';
        if (!trial && v === f.j && f.key === 'inner') status = 'examine';
        if (v === f.j && f.key === 'mark') status = 'target';
      }
      if (cell.className !== status) {
        cell.className = status;
        cell.dataset.badge = labels[status];
        cell.title = v + ' · ' + names[status];
        cell.setAttribute('aria-label',cell.title);
      }
    }
    if (cells[focus]) {
      const cell = cells[focus];
      const offset = cell.getBoundingClientRect().top - host.getBoundingClientRect().top;
      if (offset < 0 || offset + cell.offsetHeight > host.clientHeight) host.scrollTop += offset - 12;
    }
  };
}

function displaySource(lines) {
  $('code').replaceChildren(...lines.map(([key,text]) => {
    const row = document.createElement('span');
    row.dataset.key = key;
    row.textContent = text;
    return row;
  }));
  return lines.map(line => line[1]).join('\n');
}

async function runBatch(task, cancelled) {
  let step = task.next();
  while (!step.done) {
    await new Promise(resolve => setTimeout(resolve,0));
    if (cancelled()) return null;
    step = task.next();
  }
  return step.value;
}
