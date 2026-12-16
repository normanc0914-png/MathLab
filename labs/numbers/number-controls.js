'use strict';
const $ = id => document.getElementById(id);
const gcd = (a, b) => runGcd(a, b).answer;
// Shared input validation and an independent reversible player per panel.
function inputs(id, max, samples, update, labels = ['A', 'B']) {
  const box = $(id).querySelector('.inputs');
  box.innerHTML = '<div class="row">' + labels.map((label, j) =>
    '<label>' + label + ' <input inputmode="numeric" aria-describedby="' + id + 'Error" value="' +
    samples[0][j] + '"></label>').join('') + '<small>1～' + max + '</small></div>' +
    '<div class="row shortcuts"></div><div class="error" role="alert" id="' + id + 'Error"></div>';
  const fields = Array.from(box.querySelectorAll('input'));
  const buttons = box.querySelector('.shortcuts');
  function read() {
    const values = fields.map(field => {
      const v = field.value.trim();
      const valid = /^\d+$/.test(v) && +v > 0 && +v <= max;
      field.setAttribute('aria-invalid', !valid);
      return valid ? +v : 0;
    });
    const valid = values.every(Boolean);
    $(id + 'Error').textContent = valid ? '' : '两个输入都必须是 1～' + max + ' 的正整数。';
    for (const button of buttons.children) button.setAttribute('aria-pressed', button.value === values.join());
    update(...(valid ? values : [0, 0]));
  }
  if (samples.length > 1) for (const pair of samples) {
    const button = document.createElement('button');
    button.value = pair.join();
    button.textContent = pair.join(id === 'cut' ? ' × ' : '，');
    button.onclick = () => {
      fields.forEach((field, j) => field.value = pair[j]);
      read();
    };
    buttons.append(button);
  }
  fields.forEach(field => field.oninput = read);
  read();
  return read;
}

function player(id, batch = () => 1, interval = 750, immediate = true) {
  const row = $(id).querySelector('.controls');
  row.className = 'controls actions row';
  row.innerHTML = '<button>开始</button><button>上一步</button><button>下一步</button>' +
    '<button>重置</button><button>看结果</button><label>速度 <select>' +
    [0.5, 1, 2, 5, 10].map(v => '<option value="' + v + '">' + v + '×</option>').join('') + '</select></label>';
  const [play, back, next, reset, finish] = row.querySelectorAll('button');
  const speed = row.querySelector('select');
  speed.value = '1';
  let cursor, end, draw, timer = null;
  function pause() {
    clearInterval(timer);
    timer = null;
  }
  function seek(index, playing = false) {
    cursor = Math.max(0, Math.min(end, index));
    if (!playing || cursor === end) pause();
    play.textContent = timer !== null ? '暂停' : cursor && cursor < end ? '继续' : '开始';
    play.disabled = !end;
    reset.disabled = cursor === 0 && timer === null;
    back.disabled = cursor === 0;
    next.disabled = finish.disabled = cursor === end;
    if (draw) draw(cursor);
  }
  window.addEventListener('pagehide', () => {
    if (timer !== null) seek(cursor);
  });
  function run() {
    pause();
    timer = setInterval(() => seek(cursor + batch(end), true), interval / +speed.value);
  }
  play.onclick = () => {
    if (timer !== null) return seek(cursor);
    if (cursor === end) cursor = 0;
    run();
    seek(immediate ? cursor + batch(end) : cursor, true);
  };
  speed.onchange = () => { if (timer !== null) run(); };
  back.onclick = () => seek(cursor - 1);
  next.onclick = () => seek(cursor + 1);
  reset.onclick = () => seek(0);
  finish.onclick = () => seek(end);
  const load = (length = 0, paint = null, start = 0) => { end = length; draw = paint; seek(start); };
  load.seek = index => seek(index);
  return load;
}

function clear(...ids) {
  ids.forEach(id => $(id).replaceChildren());
}

function bindCopy(getSource) {
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(getSource());
      $('notice').textContent = '已复制代码';
    } catch {
      const area = document.createElement('textarea');
      area.value = getSource();
      $('notice').replaceChildren('请选择并复制下方代码', area);
      area.select();
    }
  };
}

// Discard deferred batches on navigation, including pages kept in the back-forward cache.
function arenaLifecycle(cancel, refresh) {
  window.addEventListener('pagehide', cancel);
  window.addEventListener('pageshow', event => {
    if (event.persisted) refresh();
  });
}
