'use strict';

// Each cell corresponds to one pair of choices. The caller owns the labels and values.
function combinationGrid(host, columns, rows, label, choose) {
  const table = document.createElement('table');
  const header = table.insertRow();
  for (const name of ['×', ...columns]) {
    const th = document.createElement('th');
    th.textContent = name;
    header.append(th);
  }
  rows.forEach((name, y) => {
    const row = table.insertRow();
    const th = document.createElement('th');
    th.textContent = name;
    row.append(th);
    columns.forEach((_, x) => {
      const button = document.createElement('button');
      button.textContent = label(x,y);
      button.onclick = () => choose(x,y,button);
      row.insertCell().append(button);
    });
  });
  host.append(table);
}
