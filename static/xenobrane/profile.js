/* A small, offline companion to the recorded 3D viewer. No model requests. */
(() => {
  const panel = document.querySelector('[data-depth-profile]')
  if (!panel) return
  const data = JSON.parse(panel.querySelector('script[type="application/json"]').textContent)
  const range = panel.querySelector('input')
  const out = panel.querySelector('output')
  const rows = panel.querySelectorAll('tbody tr')
  const controls = panel.querySelectorAll('button')
  const render = () => {
    const i = Number(range.value) - 1
    out.textContent = data.words[i] + '  ·  ' + (i + 1) + ' / ' + data.words.length
    range.setAttribute('aria-valuetext', out.textContent)
    controls[0].disabled = i === 0
    controls[1].disabled = i === data.words.length - 1
    rows.forEach((row, n) => {
      const cells = row.querySelectorAll('td')
      ;[data.cumulative, data.instant].forEach((series, col) => {
        const value = series[rows.length - n - 1][i]
        const x = (value + 0.2) / 0.9 * 100
        cells[col].querySelector('b').textContent = value.toFixed(3).replace('-', '−')
        const bar = cells[col].querySelector('i')
        bar.style.left = Math.min(x, 100 * 2/9) + '%'
        bar.style.width = Math.abs(x - 100 * 2/9) + '%'
      })
    })
  }
  controls.forEach((button, k) => button.addEventListener('click', () => {
    range.value = String(Number(range.value) + (k ? 1 : -1))
    render()
  }))
  range.addEventListener('input', render)
  render()
  panel.querySelector('.ap-scrub').hidden = false
})()
