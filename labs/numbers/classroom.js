'use strict';

// The first five labs keep the mathematical controls outside the code panels.
(() => {
  const toggle = document.getElementById('mathOnly');
  function applyMode() {
    if (toggle.checked) {
      for (const button of document.querySelectorAll('.coding .controls button:first-child')) {
        if (button.textContent === '暂停') button.click();
      }
    }
    document.body.classList.toggle('math', toggle.checked);
  }
  toggle.addEventListener('change', applyMode);
  applyMode();
})();
