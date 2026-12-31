(() => {
  const el = document.querySelector('#xt-data');
  const root = document.querySelector('.xt-explorer');
  if (!el || !root) return;
  const { runs, thresholds } = JSON.parse(el.textContent);
  const tabsWrap = root.querySelector('.xt-tabs');
  const titleEl = root.querySelector('[data-xt-title]');
  const badgeEl = root.querySelector('[data-xt-badge]');
  const kpiEls = [...root.querySelectorAll('.xt-kpi')];
  const segEls = [...root.querySelectorAll('.xt-stack i')];
  const mLblEl = root.querySelector('[data-xt-manifold-lbl]');
  const domWrap = root.querySelector('.xt-doms');
  const noteEl = root.querySelector('[data-xt-note]');

  const fmt = n => n.toLocaleString('en-US');
  const domOrder = ['cosmopedia', 'fineweb', 'gutenberg', 'finemath', 'code', 'wikipedia'];
  const domNames = {
    cosmopedia: 'Cosmopedia',
    fineweb: 'FineWeb-Edu',
    gutenberg: 'Gutenberg',
    finemath: 'FineMath',
    code: 'Code',
    wikipedia: 'Wikipedia',
  };

  function render(run) {
    titleEl.textContent = run.name + '  ·  ' + run.tokens;
    badgeEl.textContent = run.badge;
    badgeEl.className = 'xt-badge ' + run.status;

    const kpis = [
      ['Mean r ↑', run.sae_r ? run.sae_r.toFixed(4) : '—', run.sae_delta, run.sae_cls],
      ['Weak matches ↓', run.unvoiced ? fmt(run.unvoiced) : '—', run.unv_delta, run.unv_cls],
      ['Avg-7 ↑', run.avg7.toFixed(2) + '%', run.avg7_delta, run.avg7_cls],
      ['WT103 BPB ↓', run.wt103.toFixed(4), run.wt_delta, run.wt_cls],
    ];
    kpiEls.forEach((box, i) => {
      box.querySelector('small').textContent = kpis[i][0];
      box.querySelector('b').textContent = kpis[i][1];
      const sp = box.querySelector('span');
      sp.textContent = kpis[i][2];
      sp.className = kpis[i][3] || 'neu';
    });

    const tot = 14438;
    const m = run.matched || 0;
    const u = run.unvoiced || 0;
    const p = Math.max(0, tot - m - u);
    segEls[0].style.width = (100 * m / tot) + '%';
    segEls[1].style.width = (100 * p / tot) + '%';
    segEls[2].style.width = (100 * u / tot) + '%';
    mLblEl.innerHTML =
      '<span>Matched (r ≥ 0.55): <b>' + fmt(m) + '</b> (' + (100 * m / tot).toFixed(1) + '%)</span>' +
      '<span>Partial <b>' + fmt(p) + '</b></span>' +
      '<span>Weak (r &lt; 0.25): <b>' + fmt(u) + '</b> (' + (100 * u / tot).toFixed(1) + '%)</span>';

    domWrap.innerHTML = '';
    for (const dk of domOrder) {
      const val = run.domains ? run.domains[dk] : null;
      const d = document.createElement('div');
      d.className = 'xt-dom';
      if (val == null) {
        d.innerHTML = '<div class="xt-dom-top"><span>' + domNames[dk] + '</span><span>—</span></div><div class="xt-dom-track"><div class="xt-dom-fill" style="width:0%"></div></div>';
      } else {
        const w = val * 2;
        const base = runs[0].domains[dk] * 2;
        const cls = run.status === 'fail' ? ' is-fail' : '';
        d.innerHTML =
          '<div class="xt-dom-top"><span>' + domNames[dk] + '</span><span>' + val.toFixed(1) + '%</span></div>' +
          '<div class="xt-dom-track" style="--base:' + base + '%"><div class="xt-dom-fill' + cls + '" style="width:' + w.toFixed(1) + '%"></div></div>';
      }
      domWrap.appendChild(d);
    }

    noteEl.className = 'xt-note ' + (run.status === 'fail' ? 'fail' : (run.status === 'ok' ? 'ok' : ''));
    noteEl.textContent = run.note;
  }

  runs.forEach((run, idx) => {
    const b = document.createElement('button');
    b.textContent = run.short;
    if (run.status === 'fail') b.classList.add('is-trap');
    if (run.id === 'xt') b.classList.add('is-win');
    b.setAttribute('aria-pressed', run.id === 'xt' ? 'true' : 'false');
    b.onclick = () => {
      [...tabsWrap.querySelectorAll('button')].forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      render(run);
    };
    tabsWrap.appendChild(b);
  });

  render(runs.find(r => r.id === 'xt') || runs[runs.length - 1]);
  root.hidden = false;

  const cut = document.querySelector('.xt-cut');
  if (!cut || !thresholds) return;
  const slider = cut.querySelector('input');
  const domain = cut.querySelector('select');
  const bars = cut.querySelectorAll('i');
  function update() {
    const [total, counts] = thresholds[domain.value];
    const weak = counts[slider.value - 5];
    const strong = total - counts[50];
    const limit = (slider.value / 100).toFixed(2);
    slider.setAttribute('aria-valuetext', limit);
    cut.querySelector('output').textContent = limit;
    [strong, total - weak - strong, weak].forEach((n,i) => {
      bars[i].style.width = (100 * n / total) + '%';
    });
    cut.querySelector('.xt-reading').textContent =
      fmt(weak) + ' of ' + fmt(total) + ' weak (' + (100 * weak / total).toFixed(1) +
      '%)  ·  ' + fmt(total - weak - strong) + ' partial  ·  ' + fmt(strong) + ' matched';
  }
  slider.oninput = domain.onchange = update;
  cut.querySelector('button').onclick = () => { slider.value = 25; update(); };
  update();
  cut.hidden = false;
})();
