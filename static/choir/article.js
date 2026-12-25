// The tables and recorded answers are also available without scripting.
function showDepth(figure) {
  const controls = figure.querySelector('.depth-controls')
  const buttons = controls.querySelectorAll('button')
  const rows = figure.querySelectorAll('tbody tr')
  const strip = figure.querySelector('.unroll')

  function choose(index) {
    const passes = Number(buttons[index].textContent)
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === index))
    rows.forEach((row, i) => row.classList.toggle('picked', i === index))
    strip.replaceChildren()
    for (let i = 0; i <= passes + 1; i++) {
      const end = i === 0 || i === passes + 1
      const block = document.createElement('div')
      const layers = document.createElement('i')
      for (let j = 0; j < (end ? 2 : 6); j++) layers.append(document.createElement('b'))
      block.append(layers, i === 0 ? 'Prelude' : end ? 'Coda' : String(i))
      strip.append(block)
    }
    controls.querySelector('output').textContent = `2 + 6 × ${passes} + 2 = ${4 + 6 * passes} layers`
  }

  buttons.forEach((button, i) => button.addEventListener('click', () => choose(i)))
  choose(2)
  strip.hidden = controls.hidden = false
}

function showAnswers(figure) {
  const picker = figure.querySelector('.passages')
  const choices = picker.querySelectorAll('button')
  const answers = figure.querySelectorAll('.answer')
  const filters = figure.querySelector('.filters')
  const voices = [...filters.querySelectorAll('button')]
  const reader = figure.querySelector('.reader')
  const [back, next] = reader.querySelectorAll('button')
  const tokenNumber = reader.querySelector('input')
  const readout = reader.querySelector('output')
  const entropy = reader.querySelector('.entropy')
  const bars = voices.slice(1).map(button => {
    const row = document.createElement('div')
    row.className = button.className
    const track = document.createElement('span')
    const fill = document.createElement('i')
    const value = document.createElement('b')
    track.append(fill)
    row.append(button.textContent, track, value)
    reader.querySelector('.weights').append(row)
    return { row, fill, value }
  })

  let tokens, current, activeVoice = 0
  function inspect(i) {
    const token = tokens[i]
    if (!token || token === current) return
    current?.classList.remove('selected')
    current = token
    token.classList.add('selected')
    const position = document.createElement('small')
    position.textContent = `Token ${i + 1} of ${tokens.length}`
    const label = token.textContent.trim() || (token.textContent.includes('\n') ? 'Line break' : 'Space')
    readout.replaceChildren(position, label)
    tokenNumber.value = i + 1
    back.disabled = i === 0
    next.disabled = i === tokens.length - 1
    // Recordings store all nine softmax shares in ten-thousandths.
    const weights = token.dataset.w.split(',').map(Number)
    const leader = weights.indexOf(Math.max(...weights))
    tokenNumber.setAttribute('aria-valuetext', `${position.textContent}, ${label}, led by ${voices[leader + 1].textContent}`)
    bars.forEach(({row, fill, value}, k) => {
      row.classList.toggle('leader', k === leader)
      fill.style.width = weights[k] / 100 + '%'
      value.textContent = (weights[k] / 100).toFixed(1) + '%'
    })
    entropy.textContent = 'Next-token entropy ' + Number(token.dataset.h).toFixed(2)
  }

  function choose(index) {
    choices.forEach((button, i) => button.setAttribute('aria-pressed', i === index))
    answers.forEach((answer, i) => { answer.hidden = i !== index })
    tokens = [...answers[index].querySelectorAll('.voice')]
    tokenNumber.max = tokens.length
    highlight()
    inspect(index === 0 ? 7 : 0) // Begin on “no” in the opening sentence.
  }

  function highlight() {
    let count = 0
    voices.forEach((button, i) => button.setAttribute('aria-pressed', i === activeVoice))
    for (const token of tokens) {
      const match = token.classList.contains('v' + (activeVoice - 1))
      if (match) count++
      token.classList.toggle('hit', match)
      token.classList.toggle('dim', activeVoice !== 0 && !match)
    }
    figure.querySelector('.filter-count').textContent = activeVoice
      ? `${voices[activeVoice].textContent} led on ${count} of ${tokens.length} tokens in this answer.` : ''
  }

  // The prose can link to a specific recording. Its text is still present without JS.
  function followLink() {
    const index = [...answers].findIndex(answer => '#' + answer.id === location.hash)
    if (index < 0) return
    choose(index)
    figure.scrollIntoView({block: 'start'})
  }
  choices.forEach((button, i) => button.addEventListener('click', () => {
    choose(i)
    if ([...answers].some(answer => '#' + answer.id === location.hash)) {
      history.replaceState(null, '', '#' + answers[i].id)
    }
  }))
  voices.forEach((button, i) => button.addEventListener('click', () => {
    activeVoice = activeVoice === i ? 0 : i
    highlight()
  }))
  tokenNumber.addEventListener('input', () => inspect(tokenNumber.valueAsNumber - 1))
  back.addEventListener('click', () => inspect(tokenNumber.valueAsNumber - 2))
  next.addEventListener('click', () => inspect(tokenNumber.valueAsNumber))
  const transcripts = figure.querySelector('.transcripts')
  function pick(event) {
    if (event.target.matches('.voice')) inspect(tokens.indexOf(event.target))
  }
  transcripts.addEventListener('click', pick)
  transcripts.addEventListener('pointerover', event => {
    if (event.pointerType === 'mouse') pick(event)
  })
  choose(0)
  picker.hidden = reader.hidden = filters.hidden = false
  figure.querySelectorAll('.instructions').forEach(note => { note.hidden = false })
  window.addEventListener('hashchange', followLink)
  followLink()
}

showDepth(document.querySelector('#passes'))
showAnswers(document.querySelector('#choir-wrap'))
