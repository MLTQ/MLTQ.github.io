/* Offline interactive Qwen 4 L29 Thick Brane bipolar token scrubber.
   Reads embedded JSON directly from the figure; zero network calls. */
(() => {
  const root = document.querySelector('[data-thick-scrubber]');
  if (!root) return;
  const payload = JSON.parse(root.querySelector('script[type="application/json"]').textContent);
  const range = root.querySelector('input[type="range"]');
  const tokOut = root.querySelector('[data-tok]');
  const pillOut = root.querySelector('[data-pill]');
  const oobOut = root.querySelector('[data-oob]');
  const meter = root.querySelector('[data-meter]');
  const navBtns = root.querySelectorAll('[data-step]');
  const flightBtns = root.querySelectorAll('[data-flight]');
  const rows = root.querySelectorAll('tbody tr[data-key]');

  const trace = root.querySelector('.tb-trace');
  const presets = root.querySelectorAll('[data-token]');
  let activeFlight = 'flightB';

  const cleanTok = (raw, idx) => {
    const a = raw.indexOf('“');
    const b = raw.indexOf('”');
    if (a >= 0 && b > a) return `t${idx} “${raw.slice(a + 1, b)}”`;
    return raw || `t${idx}`;
  };

  const setFlight = (key, initialIdx) => {
    activeFlight = key;
    const arr = payload[activeFlight] || [];
    flightBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.flight === key)));
    // A common scale for both flights, with the crust at 70% of chart height.
    const scale = Math.min(...Object.values(payload).flat().map(t =>
      (t.altY < 0 ? 29 : 69) / Math.max(.01, Math.abs(t.altY))));
    trace.replaceChildren(...arr.map(t => {
      const bar = document.createElement('i');
      const height = Math.max(1, Math.abs(t.altY) * scale);
      bar.style.height = height + '%';
      bar.style.top = (70 - (t.altY > 0 ? height : 0)) + '%';
      bar.classList.toggle('negative', t.altY < 0);
      return bar;
    }));
    range.min = '0';
    range.max = String(Math.max(0, arr.length - 1));
    range.value = String(Math.max(0, Math.min(arr.length - 1, initialIdx)));
    render();
  };

  const render = () => {
    const arr = payload[activeFlight] || [];
    if (!arr.length) return;
    const i = Math.max(0, Math.min(arr.length - 1, Number(range.value)));
    const t = arr[i];
    trace.style.setProperty('--cursor', ((i + .5) * 100 / arr.length) + '%');
    trace.querySelector('.current')?.classList.remove('current');
    trace.children[i].classList.add('current');
    presets.forEach(b => b.setAttribute('aria-pressed', String(activeFlight === 'flightB' && i === +b.dataset.token)));
    navBtns[0].disabled = i === 0;
    navBtns[1].disabled = i === arr.length - 1;

    tokOut.textContent = `${cleanTok(t.tok || '', i)}  ·  ${i + 1} / ${arr.length}`;
    const y = Number(t.altY || 0);
    const yStr = (y >= 0 ? '+' : '−') + Math.abs(y).toFixed(2);
    pillOut.textContent = `y = ${yStr} · ${y > 0.14 ? 'ABOVE (+y)' : (y < -0.05 ? 'BELOW (−y)' : 'NEAR CRUST')}`;
    range.setAttribute('aria-valuetext', tokOut.textContent + ', ' + pillOut.textContent);
    pillOut.className = 'tb-scrub-pill ' + (y > 0.14 ? 'above' : (y < -0.05 ? 'below' : 'crust'));
    oobOut.textContent = `Legacy OOB amp ${Number(t.oobAmp || 0).toFixed(1)}% · Above ${Number(t.above || 0).toFixed(1)}% · Crust ${Number(t.crust || 0).toFixed(1)}% · Below ${Number(t.below || 0).toFixed(1)}%`;

    const segs = [
      { v: Number(t.xeno || 0), c: '#65a30d' },
      { v: Number(t.opLift || 0), c: '#b45309' },
      { v: Number(t.dense || 0), c: '#0e7490' },
      { v: Number(t.crust || 0), c: '#4b409f' },
      { v: Number(t.damped || 0), c: '#2563eb' },
      { v: Number(t.mach || 0), c: '#475569' },
      { v: Number(t.sink || 0), c: '#4338ca' },
    ];
    meter.innerHTML = segs.map(s => `<span style="width:${Math.max(0, s.v).toFixed(2)}%;background:${s.c}"></span>`).join('');

    rows.forEach(tr => {
      const k = tr.dataset.key;
      const val = Number(t[k] || 0);
      tr.querySelector('i').style.width = `${Math.max(0, Math.min(100, val)).toFixed(2)}%`;
      tr.querySelector('td:last-child').textContent = `${val.toFixed(1)}%`;
    });
  };

  navBtns.forEach(b => b.addEventListener('click', () => {
    range.value = String(Number(range.value) + Number(b.dataset.step));
    render();
  }));
  flightBtns.forEach(b => b.addEventListener('click', () => {
    setFlight(b.dataset.flight, b.dataset.flight === 'flightB' ? 52 : 56);
  }));
  presets.forEach(b => b.addEventListener('click', () => setFlight('flightB', +b.dataset.token)));
  const scrub = e => {
    const box = trace.getBoundingClientRect();
    range.value = String(Math.floor((e.clientX - box.left) / box.width * payload[activeFlight].length));
    render();
  };
  trace.addEventListener('pointerdown', e => {
    trace.setPointerCapture(e.pointerId);
    scrub(e);
  });
  trace.addEventListener('pointermove', e => {
    if (trace.hasPointerCapture(e.pointerId)) scrub(e);
  });
  range.addEventListener('input', render);

  root.querySelector('.tb-scrub-bar').hidden = false;
  setFlight('flightB', 52);
  document.querySelector("[data-example]")?.addEventListener("click", () => setFlight("flightA", 56));
})();

// Keep the chapter descriptions readable without JavaScript.
(() => {
  const video = document.querySelector('#fig-video video');
  if (!video) return;
  const starts = [0, 4, 6.5, 10];
  // The archive preview server serves whole files without byte-range requests.
  // Buffer a seekable copy only on demand when a chapter cannot be reached.
  let buffered, request = 0;
  const jump = async seconds => {
    const id = ++request;
    const play = () => {
      if (id !== request) return;
      video.currentTime = seconds;
      video.play().catch(() => video.focus());
    };
    const source = video.querySelector('source').src;
    if (seconds && /^https?:/.test(source) &&
        (!video.seekable.length || video.seekable.end(video.seekable.length - 1) < seconds)) {
      try {
        buffered ??= fetch(source).then(response => {
          if (!response.ok) throw new Error(response.statusText);
          return response.blob();
        }).then(blob => URL.createObjectURL(blob));
        const url = await buffered;
        if (id !== request) return;
        if (video.src !== url) video.src = url;
        if (!video.readyState) {
          video.addEventListener('loadedmetadata', play, {once: true});
          return;
        }
      } catch {
        buffered = null;
      }
    }
    play();
  };
  const chapters = Array.from(document.querySelectorAll('.tb-chapters > div'), (entry, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.append(...entry.childNodes);
    button.addEventListener('click', () => jump(starts[index]));
    entry.replaceWith(button);
    return button;
  });
  video.addEventListener('timeupdate', () => chapters.forEach((button, i) => {
    button.setAttribute('aria-current', String(video.currentTime >= starts[i] &&
      video.currentTime < (starts[i + 1] ?? Infinity)));
  }));
})();
