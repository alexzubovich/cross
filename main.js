// import './style.css'

/** Decode a sealed crossword answer (reversed + XOR + base64). */
function unlock(token) {
  const raw = decodeURIComponent(escape(atob(token)))
  return [...raw]
    .map((c, i) => String.fromCharCode(c.charCodeAt(0) ^ (7 + (i % 5))))
    .join('')
    .split('')
    .reverse()
    .join('')
}

const ROWS = 12
const COLS = 14

/**
 * Classic New Year crossword for kids.
 * Answers are sealed so they are not readable in source as plain text.
 * Layout follows classic run rules: every contiguous white row/column
 * segment of length >= 2 is exactly one listed word (no glued ghosts).
 */
const ENTRIES = [
  {
    id: 'sneg',
    num: 1,
    dir: 'down',
    row: 0,
    col: 6,
    seal: '0JTQndCU0Ks=',
    clue: 'Белый и пушистый, падает с неба',
  },
  {
    id: 'shar',
    num: 2,
    dir: 'down',
    row: 1,
    col: 8,
    seal: '0KfQmNCh',
    clue: 'Круглое блестящее украшение на ёлке',
  },
  {
    id: 'mandarin',
    num: 3,
    dir: 'down',
    row: 1,
    col: 11,
    seal: '0JrQkNCp0JrQn9Ca0JjQlQ==',
    clue: 'Оранжевый новогодний фрукт',
  },
  {
    id: 'salyut',
    num: 4,
    dir: 'down',
    row: 2,
    col: 13,
    seal: '0KXQptCS0JrQqg==',
    clue: 'Яркие вспышки в новогоднем небе',
  },
  {
    id: 'girlyanda',
    num: 5,
    dir: 'across',
    row: 3,
    col: 6,
    seal: '0JfQnNCU0KXQkNCn0JDQmg==',
    clue: 'Огоньки, которыми украшают ёлку',
  },
  {
    id: 'hlopushka',
    num: 6,
    dir: 'across',
    row: 5,
    col: 4,
    seal: '0JfQktCh0KnQlNCZ0JPQrA==',
    clue: 'Бах! — и летит конфетти',
  },
  {
    id: 'podarok',
    num: 7,
    dir: 'down',
    row: 5,
    col: 7,
    seal: '0J3QltCp0JrQn9CZ0Jc=',
    clue: 'Что лежит под ёлкой в красивой коробке',
  },
  {
    id: 'svecha',
    num: 8,
    dir: 'down',
    row: 7,
    col: 3,
    seal: '0JfQr9Cc0JjQqg==',
    clue: 'Горит на праздничном столе',
  },
  {
    id: 'zvezda',
    num: 9,
    dir: 'across',
    row: 8,
    col: 2,
    seal: '0JfQnNCe0J/QmdCQ',
    clue: 'Светит на самой макушке ёлки',
  },
  {
    id: 'sanki',
    num: 10,
    dir: 'across',
    row: 8,
    col: 9,
    seal: '0J/QktCU0JrQqg==',
    clue: 'На них весело мчатся с горки',
  },
  {
    id: 'moroz',
    num: 11,
    dir: 'across',
    row: 10,
    col: 6,
    seal: '0JDQltCp0JTQlw==',
    clue: 'Сильный зимний холод, щиплет щёки',
  },
  {
    id: 'elka',
    num: 12,
    dir: 'across',
    row: 11,
    col: 0,
    seal: '0JfQktCS0J8=',
    clue: 'Зелёная красавица в доме на праздник',
  },
]

const WORDS = ENTRIES.map((entry) => {
  const answer = unlock(entry.seal)
  return { ...entry, answer, length: answer.length }
})

function isDesktop() {
  const narrow = window.matchMedia('(max-width: 900px)').matches
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const short = window.matchMedia('(max-height: 500px) and (orientation: landscape)').matches
  return !(narrow || (coarse && window.innerWidth < 1100) || short)
}

function buildGridModel() {
  const cells = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => ({
      block: true,
      letter: '',
      expected: null,
      number: null,
      words: [],
    })),
  )

  for (const word of WORDS) {
    const dr = word.dir === 'down' ? 1 : 0
    const dc = word.dir === 'across' ? 1 : 0
    for (let i = 0; i < word.length; i += 1) {
      const r = word.row + dr * i
      const c = word.col + dc * i
      const cell = cells[r][c]
      cell.block = false
      cell.expected = word.answer[i]
      cell.words.push({ id: word.id, index: i, dir: word.dir })
      if (i === 0) {
        cell.number = word.num
      }
    }
  }

  return cells
}

const state = {
  cells: buildGridModel(),
  activeWordId: WORDS[0].id,
  activeIndex: 0,
  won: false,
}

function getWord(id) {
  return WORDS.find((w) => w.id === id)
}

function cellCoords(word, index) {
  const dr = word.dir === 'down' ? 1 : 0
  const dc = word.dir === 'across' ? 1 : 0
  return { r: word.row + dr * index, c: word.col + dc * index }
}

function readWord(word) {
  let text = ''
  for (let i = 0; i < word.length; i += 1) {
    const { r, c } = cellCoords(word, i)
    text += state.cells[r][c].letter || ' '
  }
  return text
}

function isWordSolved(word) {
  return readWord(word) === word.answer
}

function isComplete() {
  return WORDS.every(isWordSolved)
}

function preferWordAt(r, c, preferredDir) {
  const cell = state.cells[r][c]
  if (!cell || cell.block || cell.words.length === 0) return null
  if (preferredDir) {
    const match = cell.words.find((w) => w.dir === preferredDir)
    if (match) return match
  }
  if (state.activeWordId) {
    const current = cell.words.find((w) => w.id === state.activeWordId)
    if (current) return current
  }
  return cell.words[0]
}

function setActive(wordId, index) {
  state.activeWordId = wordId
  state.activeIndex = index
  render()
}

function moveWithinWord(delta) {
  const word = getWord(state.activeWordId)
  const next = Math.max(0, Math.min(word.length - 1, state.activeIndex + delta))
  setActive(word.id, next)
}

function typeLetter(ch) {
  if (state.won) return
  const word = getWord(state.activeWordId)
  const { r, c } = cellCoords(word, state.activeIndex)
  state.cells[r][c].letter = ch
  if (state.activeIndex < word.length - 1) {
    state.activeIndex += 1
  }
  render()
  checkWin()
}

function backspace() {
  if (state.won) return
  const word = getWord(state.activeWordId)
  let { r, c } = cellCoords(word, state.activeIndex)
  if (state.cells[r][c].letter) {
    state.cells[r][c].letter = ''
  } else if (state.activeIndex > 0) {
    state.activeIndex -= 1
    ;({ r, c } = cellCoords(word, state.activeIndex))
    state.cells[r][c].letter = ''
  }
  render()
}

function checkWin() {
  if (!isComplete() || state.won) return
  state.won = true
  render()
  celebrate()
}

function celebrate() {
  const board = document.querySelector('.board-wrap')
  const secret = document.querySelector('.secret')
  board?.classList.add('is-celebrating')
  secret?.classList.add('is-visible')
  spawnConfetti()
}

function spawnConfetti() {
  const layer = document.querySelector('.confetti')
  if (!layer) return
  layer.innerHTML = ''
  const colors = ['#e6b84d', '#c4283a', '#f4f7f2', '#2f9e6b', '#ffd166', '#fff']
  for (let i = 0; i < 80; i += 1) {
    const piece = document.createElement('i')
    piece.style.left = `${Math.random() * 100}%`
    piece.style.background = colors[i % colors.length]
    piece.style.animationDuration = `${2.2 + Math.random() * 2.4}s`
    piece.style.animationDelay = `${Math.random() * 0.8}s`
    piece.style.transform = `rotate(${Math.random() * 180}deg)`
    layer.appendChild(piece)
  }
}

function onKeyDown(event) {
  if (state.won) return
  if (!isDesktop()) return

  const key = event.key
  if (key === 'ArrowRight' || key === 'ArrowLeft' || key === 'ArrowUp' || key === 'ArrowDown') {
    event.preventDefault()
    const word = getWord(state.activeWordId)
    const { r, c } = cellCoords(word, state.activeIndex)

    if (key === 'ArrowRight' || key === 'ArrowLeft') {
      const delta = key === 'ArrowRight' ? 1 : -1
      if (word.dir === 'across') {
        moveWithinWord(delta)
      } else {
        const nextC = c + delta
        if (nextC >= 0 && nextC < COLS && !state.cells[r][nextC].block) {
          const link = preferWordAt(r, nextC, 'across') || preferWordAt(r, nextC)
          if (link) setActive(link.id, link.index)
        }
      }
      return
    }

    const delta = key === 'ArrowDown' ? 1 : -1
    if (word.dir === 'down') {
      moveWithinWord(delta)
    } else {
      const nextR = r + delta
      if (nextR >= 0 && nextR < ROWS && !state.cells[nextR][c].block) {
        const link = preferWordAt(nextR, c, 'down') || preferWordAt(nextR, c)
        if (link) setActive(link.id, link.index)
      }
    }
    return
  }

  if (key === 'Backspace') {
    event.preventDefault()
    backspace()
    return
  }

  if (key === ' ' || key === 'Enter' || key === 'Tab') {
    event.preventDefault()
    const cell = (() => {
      const word = getWord(state.activeWordId)
      const { r, c } = cellCoords(word, state.activeIndex)
      return state.cells[r][c]
    })()
    if (cell.words.length > 1) {
      const other = cell.words.find((w) => w.id !== state.activeWordId) || cell.words[0]
      setActive(other.id, other.index)
    }
    return
  }

  if (key.length === 1) {
    const letter = key.toUpperCase()
    if (/^[А-ЯЁ]$/i.test(letter) || /^[A-Z]$/.test(letter)) {
      event.preventDefault()
      // Map Latin lookalikes kids might type on EN layout for a few letters — keep Cyrillic only
      if (/^[А-ЯЁ]$/i.test(letter)) {
        typeLetter(letter.replace('Ё', 'Е'))
      }
    }
  }
}

function onCellClick(r, c) {
  if (state.won) return
  const cell = state.cells[r][c]
  if (cell.block) return

  const current = cell.words.find((w) => w.id === state.activeWordId)
  if (current && cell.words.length > 1 && state.activeWordId) {
    // Second click on same cell toggles direction when possible
    const activePos = cellCoords(getWord(state.activeWordId), state.activeIndex)
    if (activePos.r === r && activePos.c === c) {
      const other = cell.words.find((w) => w.id !== state.activeWordId)
      if (other) {
        setActive(other.id, other.index)
        return
      }
    }
  }

  const pick = preferWordAt(r, c)
  if (pick) setActive(pick.id, pick.index)
}

function renderMobileGate() {
  const gate = document.querySelector('.mobile-block')
  const page = document.querySelector('.page')
  const desktop = isDesktop()
  gate?.classList.toggle('is-visible', !desktop)
  if (page) page.hidden = !desktop
}

function renderBoard(root) {
  const activeWord = getWord(state.activeWordId)
  const activeCells = new Set()
  for (let i = 0; i < activeWord.length; i += 1) {
    const { r, c } = cellCoords(activeWord, i)
    activeCells.add(`${r}:${c}`)
  }
  const focus = cellCoords(activeWord, state.activeIndex)

  const board = document.createElement('div')
  board.className = 'crossword'
  board.setAttribute('role', 'grid')
  board.setAttribute('aria-label', 'Новогодний кроссворд')

  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const model = state.cells[r][c]
      const cell = document.createElement('div')
      cell.className = 'cell'
      cell.dataset.row = String(r)
      cell.dataset.col = String(c)

      if (model.block) {
        cell.classList.add('is-block')
        cell.setAttribute('aria-hidden', 'true')
      } else {
        cell.textContent = model.letter
        if (model.number) {
          const num = document.createElement('span')
          num.className = 'cell__num'
          num.textContent = String(model.number)
          cell.appendChild(num)
        }
        if (!state.won && activeCells.has(`${r}:${c}`)) cell.classList.add('is-in-word')
        if (!state.won && focus.r === r && focus.c === c) cell.classList.add('is-active')
        if (model.letter && model.letter === model.expected) cell.classList.add('is-correct')
        cell.tabIndex = !state.won && focus.r === r && focus.c === c ? 0 : -1
        cell.addEventListener('click', () => onCellClick(r, c))
      }
      board.appendChild(cell)
    }
  }

  root.replaceChildren(board)
  root.querySelector('.cell.is-active')?.focus({ preventScroll: true })
}

function renderClues(root) {
  const across = WORDS.filter((w) => w.dir === 'across')
  const down = WORDS.filter((w) => w.dir === 'down')

  const makeList = (title, list) => {
    const panel = document.createElement('section')
    panel.className = 'clues__panel'
    const h = document.createElement('h2')
    h.className = 'clues__title'
    h.textContent = title
    panel.appendChild(h)

    for (const word of list) {
      const row = document.createElement('button')
      row.type = 'button'
      row.className = 'clue'
      if (word.id === state.activeWordId) row.classList.add('is-active')
      if (isWordSolved(word)) row.classList.add('is-solved')
      row.innerHTML = `<span class="clue__n">${word.num}.</span><span>${word.clue}</span>`
      row.addEventListener('click', () => setActive(word.id, 0))
      panel.appendChild(row)
    }
    return panel
  }

  root.replaceChildren(makeList('По горизонтали', across), makeList('По вертикали', down))
}

function render() {
  const boardRoot = document.querySelector('[data-board]')
  const cluesRoot = document.querySelector('[data-clues]')
  const status = document.querySelector('[data-status]')
  if (!boardRoot || !cluesRoot) return

  renderBoard(boardRoot)
  renderClues(cluesRoot)

  const solved = WORDS.filter(isWordSolved).length
  if (status) {
    status.textContent = state.won
      ? 'Ура! Кроссворд разгадан!'
      : `Отгадано слов: ${solved} из ${WORDS.length}`
  }
}

function mount() {
  const app = document.querySelector('#app')
  app.innerHTML = `
    <div class="mobile-block" role="alert">
      <div>
        <div class="mobile-block__face" aria-hidden="true">
          <svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            <circle cx="60" cy="60" r="54" fill="#ffe08a" stroke="#c4283a" stroke-width="4"/>
            <circle cx="42" cy="52" r="8" fill="#1a221c"/>
            <circle cx="78" cy="52" r="8" fill="#1a221c"/>
            <circle cx="44" cy="50" r="2.5" fill="#fff"/>
            <circle cx="80" cy="50" r="2.5" fill="#fff"/>
            <ellipse cx="60" cy="78" rx="16" ry="10" fill="#c4283a"/>
            <ellipse cx="60" cy="74" rx="10" ry="4" fill="#ffe08a"/>
            <path d="M30 38 Q42 28 50 36" fill="none" stroke="#1a221c" stroke-width="3" stroke-linecap="round"/>
            <path d="M70 36 Q78 28 90 38" fill="none" stroke="#1a221c" stroke-width="3" stroke-linecap="round"/>
          </svg>
        </div>
        <p class="mobile-block__text">Не, так не пойдет, открой лучше на компьютере!</p>
      </div>
    </div>
    <div class="page">
      <header class="hero">
        <h1 class="hero__brand">Новогодний кроссворд</h1>
        <p class="hero__lead">
          12 праздничных слов. Кликни ячейку с номером и вводи буквы с клавиатуры.
          Пробел — сменить направление, если слово идёт и вниз, и вправо.
        </p>
      </header>
      <div class="layout">
        <div>
          <div class="board-wrap">
            <div data-board></div>
          </div>
          <p class="status" data-status></p>
          <p class="hint-bar">
            <span>Управление:</span>
            <kbd>буквы</kbd>
            <kbd>←↑→↓</kbd>
            <kbd>Backspace</kbd>
            <kbd>Пробел</kbd>
          </p>
        </div>
        <aside class="clues" data-clues></aside>
      </div>
    </div>
    <div class="secret" aria-live="polite">
      <div class="secret__phrase">Папа может</div>
    </div>
    <div class="confetti" aria-hidden="true"></div>
  `

  renderMobileGate()
  render()
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('resize', renderMobileGate)
}

mount()
