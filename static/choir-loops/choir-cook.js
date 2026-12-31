(() => {
  const dataEl = document.querySelector('#cc-data');
  if (!dataEl) return;
  const data = JSON.parse(dataEl.textContent);
  // Each curve carries all four coordinates together. Only the scores are empirical.
  const swap = document.querySelector('#swap');
  if (swap) {
    const map = swap.querySelector('.cc-map');
    const buttons = [...swap.querySelectorAll('button')];
    const scores = [[1.78862, 1.79476], [1.79030, 1.79786], [1.79059, 1.79568]];
    const colors = ['#5142ac','#007568','#ad521b','#35628e'];
    function draw(mode) {
      buttons.forEach((b,i) => b.setAttribute('aria-pressed', i === mode));
      const dest = mode === 1 ? [2,0,3,1] : [0,1,2,3];
      const x = i => 124 + 148*i;
      const label = (a,b,t,c) => `<text x="${a}" y="${b}" fill="${c}" text-anchor="middle" font-size="20" font-weight="600">${t}</text>`;
      let paths = '', ends = '';
      dest.forEach((j,i) => {
        const c = mode === 2 ? '#838999' : colors[i];
        ends += label(x(i),26,'P'+(i+1),c) + label(x(j),221,'P'+(j+1),c);
        if (mode === 2) {
          ends += label(x(i),120,'center','#626b7c');
          paths += `<path d="M${x(i)} 135v54" stroke="${c}" stroke-dasharray="4 4" stroke-width="2"/>`;
          return;
        }
        for (const d of [-15,-5,5,15]) {
          const a=x(i)+d, b=x(j)+d;
          paths += `<path d="M${a} 47 C${a} 115 ${b} 115 ${b} 187" stroke="${c}" stroke-width="3"/>`;
          ends += `<circle cx="${a}" cy="47" r="4" fill="${c}"/><circle cx="${b}" cy="187" r="4" fill="${c}"/>`;
        }
      });
      map.innerHTML = `<svg aria-hidden="true" viewBox="0 0 692 240" fill="none">${paths}${ends}</svg>`;
      const note = ['Each position receives its own update.', 'Updates travel together to another position.', 'Each position receives only the fitted center.'][mode];
      swap.querySelector('.cc-scores').innerHTML = `<span>${note}</span><span>All <b>${scores[mode][0].toFixed(5)}</b></span><span>Held out <b>${scores[mode][1].toFixed(5)}</b></span>`;
    }
    buttons.forEach((b,i) => b.onclick = () => draw(i));
    draw(0);
    map.hidden = swap.querySelector('.fc-tabs').hidden = false;
    swap.hidden = false;
  }

  const format = n => n.toLocaleString('en-US');

  // 1) Interactive Live RTX 4090 Workload Exit Tabs
  const hero = document.querySelector('.fc-hero');
  if (hero && data.live) {
    const tabs = hero.querySelector('.fc-tabs');
    const image = hero.querySelector('img');
    const base = image.src.slice(0, image.src.lastIndexOf('/') + 1);
    const buttons = [...tabs.querySelectorAll('button')];
    tabs.hidden = false;
    for (const button of buttons) {
      button.onclick = () => {
        const task = button.textContent.trim();
        const item = data.live[task];
        if (!item) return;
        const { counts, passes } = item;
        const total = counts.reduce((a, b) => a + b, 0);
        for (const b of buttons) b.setAttribute('aria-pressed', b === button);
        image.parentElement.href = image.src = base + 'exits-' + task.toLowerCase() + '.svg';
        image.alt = task + ' averages ' + passes.toFixed(2) + ' passes. ' +
          counts.map((n, i) => format(n) + ' exits at ' + (i + 1) * 4 + ' passes').join(', ');
        const span = hero.querySelector('[data-counts]');
        if (span) {
          span.textContent =
            format(counts[0]) + ' of ' + format(total) + ' ' + task +
            ' decisions stopped at four passes (' + (100 * counts[0] / Math.max(total, 1)).toFixed(1) + '%).';
        }
      };
    }
  }

  // 2) Interactive Pre-Coda Muse-Entropy vs Post-Coda Top-2 Gap Gate Replay
  const gate = document.querySelector('.fc-gate');
  if (gate && data.sweep) {
    const signalSel = gate.querySelector('[data-signal]');
    const sampleSel = gate.querySelector('[data-sample]');
    const slider = gate.querySelector('input[type="range"]');
    const out = gate.querySelector('output');
    const promptLbl = gate.querySelector('[data-gate-label]');
    const scaleMin = gate.querySelector('[data-scale-min]');
    const scaleMax = gate.querySelector('[data-scale-max]');
    const resultEl = gate.querySelector('[data-result]');
    const bars = [...gate.querySelectorAll('.fc-bars i')];
    const keys = [...gate.querySelectorAll('.fc-key span')];
    const labels = ['Improved', 'Worsened', 'Small change', 'Stopped at 4'];

    function syncSliderBounds() {
      const sig = signalSel.value;
      const rows = data.sweep[sig][sampleSel.value];
      slider.min = 0;
      slider.max = rows.length - 1;
      slider.step = 1;
      if (sig === 'muse') {
        // Default at corpus median (H > 0.83 -> 50% loop, beats both 4x and 8x on held-out test)
        let idx = rows.findIndex(r => r.threshold >= 0.83);
        if (idx < 0) idx = Math.floor(rows.length / 2);
        slider.value = idx;
        promptLbl.textContent = 'Loop again when Muse entropy H/ln(9) >';
        scaleMin.textContent = rows[0].threshold.toFixed(2) + ' · Loop more';
        scaleMax.textContent = rows[rows.length - 1].threshold.toFixed(2) + ' · Exit sooner';
      } else {
        let idx = rows.findIndex(r => r.threshold >= 3.5);
        if (idx < 0) idx = Math.floor(rows.length / 2);
        slider.value = idx;
        promptLbl.textContent = 'Loop again when Top-2 logit gap <';
        scaleMin.textContent = rows[0].threshold.toFixed(2) + ' · Exit sooner';
        scaleMax.textContent = rows[rows.length - 1].threshold.toFixed(2) + ' · Loop more';
      }
    }

    function render() {
      const sig = signalSel.value;
      const rows = data.sweep[sig][sampleSel.value];
      const idx = Math.max(0, Math.min(rows.length - 1, Number(slider.value)));
      const row = rows[idx];
      out.textContent = row.threshold.toFixed(2);
      const avgPasses = 4 + 4 * row.sent / Math.max(row.total, 1);
      const baseline = sampleSel.value === 'test' ? 1.79372 : 1.78859;
      const delta = row.nll - baseline;
      const tag = (delta > 0 ? '+' : '') + delta.toFixed(5) + ' vs. native four';
      slider.setAttribute('aria-valuetext', row.threshold.toFixed(2));
      resultEl.textContent =
        format(row.sent) + ' of ' + format(row.total) + ' loop to 8×  ·  ' +
        avgPasses.toFixed(2) + ' passes/token  ·  NLL ' + row.nll.toFixed(5) + '  ·  ' + tag;
      const counts = [row.gain, row.loss, Math.max(0, row.sent - row.gain - row.loss), row.total - row.sent];
      counts.forEach((n, i) => {
        bars[i].style.width = (100 * n / Math.max(row.total, 1)) + '%';
        keys[i].textContent = labels[i] + ' · ' + format(n);
      });
    }

    signalSel.onchange = () => { syncSliderBounds(); render(); };
    sampleSel.onchange = render;
    slider.oninput = render;
    syncSliderBounds();
    render();
    gate.hidden = false;
  }
})();
