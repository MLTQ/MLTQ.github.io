(() => {
  const data = JSON.parse(document.querySelector('#fc-data').textContent);
  const hero = document.querySelector('.fc-hero');
  const tabs = hero.querySelector('.fc-tabs');
  const image = hero.querySelector('img');
  const base = image.src.slice(0, image.src.lastIndexOf('/') + 1);
  const format = n => n.toLocaleString('en-US');
  const buttons = [...tabs.querySelectorAll('button')];
  tabs.hidden = false;
  for (const button of buttons) {
    button.onclick = () => {
      const task = button.textContent;
      const {counts, passes} = data.live9[task];
      const total = counts.reduce((a, b) => a + b);
      for (const b of buttons) b.setAttribute('aria-pressed', b === button);
      image.parentElement.href = image.src = base + 'exits-' + task.toLowerCase() + '.svg';
      image.alt = task + ' averages ' + passes.toFixed(2) + ' passes. ' +
        counts.map((n,i) => format(n) + ' exits at ' + (i+1)*3 + ' passes').join(', ');
      hero.querySelector('[data-counts]').textContent =
        format(counts[0]) + ' of ' + format(total) + ' ' + task + ' tokens exit after three passes.';
    };
  }
  const gate = document.querySelector('.fc-gate');
  const slider = gate.querySelector('input');
  const sample = gate.querySelector('select');
  const labels = ['Improved','Worsened','Small change','Stopped at 3'];
  function render() {
    const rows = data.sweep[sample.value];
    const row = rows.find(d => d.threshold === Number(slider.value));
    gate.querySelector('output').textContent = row.threshold.toFixed(2);
    gate.querySelector('[data-result]').textContent =
      format(row.sent) + ' of ' + format(row.total) + ' loop again  ·  ' +
      (3 + 3 * row.sent / row.total).toFixed(2) + ' passes/token  ·  NLL ' + row.nll.toFixed(5);
    [row.gain,row.loss,row.sent-row.gain-row.loss,row.total-row.sent].forEach((n,i) => {
      gate.querySelectorAll('.fc-bars i')[i].style.width = 100*n/row.total + '%';
      gate.querySelectorAll('.fc-key span')[i].textContent = labels[i] + ' · ' + format(n);
    });
  }
  slider.oninput = sample.onchange = render;
  render();
  gate.hidden = false;
})();
