/* Progressive enhancement for the Macro-Breath Depth Explorer.
   Without JS, the full semantic comparison table inside the figure remains visible. */
(() => {
  const root = document.querySelector('[data-mb-explorer]');
  if (!root) return;
  const dataEl = root.querySelector('script[type="application/json"]');
  if (!dataEl) return;

  let payload;
  try {
    payload = JSON.parse(dataEl.textContent);
  } catch {
    return;
  }

  const btns = [...root.querySelectorAll('.mb-depth-btns button[data-cfg]')];
  const panel = root.querySelector('.mb-exp-panel');
  const pipeEl = root.querySelector('[data-pipe]');
  const kpisEl = root.querySelector('[data-kpis]');
  const subjsEl = root.querySelector('[data-subjs]');
  const noteEl = root.querySelector('[data-note]');
  const rows = [...root.querySelectorAll('table.mb-fallback tbody tr[data-cfg]')];

  if (panel) panel.hidden = false;

  const base = payload.configs.find((c) => c.id === 'base_p3');
  const subjOrder = [
    ['formal_logic', 'Formal Logic'],
    ['college_computer_science', 'College CS'],
    ['college_physics', 'College Physics'],
    ['computer_security', 'Computer Security'],
    ['electrical_engineering', 'Electrical Eng.'],
    ['college_mathematics', 'College Math'],
    ['machine_learning', 'Machine Learning'],
    ['abstract_algebra', 'Abstract Algebra'],
  ];

  function renderPipeline(cfg) {
    if (!pipeEl) return;
    const count = cfg.passes / 3;
    const bridge = count > 1 ? ' · ' + (count - 1) + (count === 2 ? ' bridge' : ' bridges') + ' · β = ' + cfg.beta.toFixed(2) : ' · Stock';
    pipeEl.innerHTML = '<strong>' + cfg.passes + ' passes' + bridge + '</strong>' +
      '<div class="mb-steps">' + Array.from({length:count}, (_, i) =>
        '<span title="Breath ' + (i + 1) + ' · TQ4 anchor, then two LD2 updates">' +
        [0,1,2].map(j => '<b>' + (3*i+j+1) + '</b>').join('') + '</span>').join('<i>→</i>') +
      '</div><small>L0–5 prelude → shared L6–17 cycles → L18–23 coda</small>';
  }

  function renderKpis(cfg) {
    if (!kpisEl) return;
    const delta = (cfg.mmlu_correct - base.mmlu_correct) * 100 / 320;
    const dStr = cfg.id === 'base_p3' ? 'Stock 3-pass baseline' : `${delta >= 0 ? '+' : ''}${delta.toFixed(2)} pp (${cfg.mcnemar})`;
    const isGood = delta >= 2.0;
    const cards = [
      {
        label: 'MMLU-Hard-320 (0-CoT)',
        val: `${cfg.mmlu_acc.toFixed(2)}%`,
        sub: dStr,
        good: isGood,
      },
      {
        label: 'WT2 PPL / ARC-C',
        val: `${cfg.wt2_ppl.toFixed(3)} / ${cfg.arc_acc.toFixed(1)}%`,
        sub: `LAMBADA PPL ${cfg.lambada_ppl.toFixed(2)}`,
        good: false,
      },
      {
        label: 'Decode / 48K TTFT',
        val: `${cfg.decode_tps.toFixed(1)} tok/s`,
        sub: `48K TTFT ${cfg.ttft_48k.toFixed(2)}s (${cfg.prefill_48k.toFixed(0)} tok/s)`,
        good: false,
      },
      {
        label: '128K VRAM',
        val: `${(cfg.vram_mib / 1024).toFixed(2)} GiB`,
        sub: cfg.part2_summary,
        good: cfg.id === 'mb_4x3',
      },
    ];
    kpisEl.innerHTML = cards
      .map(
        (c) =>
          `<div class="mb-kpi${c.good ? ' is-good' : ''}"><small>${c.label}</small><strong>${c.val}</strong><em>${c.sub}</em></div>`
      )
      .join('');
  }

  function renderSubjects(cfg) {
    if (!subjsEl) return;
    subjsEl.innerHTML = subjOrder
      .map(([key, label]) => {
        const val = cfg.by_subject[key];
        const bval = base.by_subject[key];
        const diff = val - bval;
        const cls = diff > 0.01 ? 'pos' : diff < -0.01 ? 'neg' : '';
        const diffTxt =
          cfg.id === 'base_p3'
            ? ''
            : ` <span class="${cls}">${diff >= 0 ? '+' : ''}${diff.toFixed(1)}</span>`;
        return `<div class="mb-subj-row">
          <span class="mb-subj-name">${label}</span>
          <span class="mb-subj-bar" title="Stock 3×: ${bval.toFixed(1)}% · Current: ${val.toFixed(1)}%">
            <i class="mb-subj-fill ${cls}" style="width:${val.toFixed(1)}%"></i>
            <i class="mb-subj-base" style="left:${bval.toFixed(1)}%"></i>
          </span>
          <span class="mb-subj-val">${val.toFixed(1)}%${diffTxt}</span>
        </div>`;
      })
      .join('');
  }

  function select(id) {
    const cfg = payload.configs.find((c) => c.id === id) || payload.configs[1];
    btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cfg === cfg.id)));
    rows.forEach((r) => r.classList.toggle('is-active', r.dataset.cfg === cfg.id));
    renderPipeline(cfg);
    renderKpis(cfg);
    renderSubjects(cfg);
    if (noteEl) noteEl.textContent = cfg.note;
  }

  btns.forEach((b) => {
    b.addEventListener('click', () => select(b.dataset.cfg));
  });
  rows.forEach((r) => {
    r.style.cursor = 'pointer';
    r.addEventListener('click', () => select(r.dataset.cfg));
  });

  document.querySelectorAll('[data-jump]').forEach(link =>
    link.addEventListener('click', () => select(link.dataset.jump)));
  select('mb_2x3');
  // The published table is the only source for the pass sweep.
  const sweep = document.querySelector('.mb-sweep');
  if (sweep) {
    const samples = [...sweep.nextElementSibling.querySelectorAll('tbody tr')];
    const series = samples.map(row => Number(row.cells[2].textContent));
    const chart = sweep.querySelector('[data-sweep]');
    const x = i => (i + .5) * 100 / series.length;
    const y = value => 100 * (1.60 - value) / .19;
    const path = series.map((v,i) => x(i) + ',' + y(v)).join(' ');
    chart.innerHTML = '<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline fill="none" stroke="#6156ac" stroke-width="2" vector-effect="non-scaling-stroke" points="' + path + '"/></svg>';
    const buttons = samples.map((row, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', 'Pass ' + (i+3) + ', mean NLL ' + series[i]);
      button.style.setProperty('--height', y(series[i]) + '%');
      button.innerHTML = '<i></i><b>' + (i+3) + '</b>';
      button.onclick = () => {
        buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
        samples.forEach(r => r.classList.toggle('picked', r === row));
        sweep.querySelector('output').textContent = 'Pass ' + (i+3) + ' · ' + ['Exhale','Inhale','Refine'][i%3] +
          '   /   NLL ' + series[i].toFixed(4) + '   /   Drift ' + row.cells[4].textContent +
          (i ? '   /   NLL +' + (series[i] - series[0]).toFixed(4) + ' vs stock' : '   /   Stock baseline');
      };
      chart.append(button);
      return button;
    });
    buttons[2].click();
    sweep.hidden = false;
  }

})();
