'use strict';

// Build once per range. Callers can update the returned cells by integer index.
function numberMatrix(host, n, setup) {
  const fragment = document.createDocumentFragment();
  const cells = [null];
  for (let value = 1; value <= n; value++) {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.textContent = value;
    setup(cell, value);
    cells.push(cell);
    fragment.append(cell);
  }
  host.replaceChildren(fragment);
  return cells;
}
