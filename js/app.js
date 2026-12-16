// Pomodoodle: the timer.
// focus → short break → focus → … → long break every N focus sessions.
import { sketchAll, redraw } from './sketch.js'
import { createScene } from './scene.js'
import * as sound from './sound.js'

const $ = (id) => document.getElementById(id)
// the Mac app (WebKit) or the Windows app (WebView2), or null on the website
const native = window.webkit?.messageHandlers?.pd ?? (window.chrome?.webview ? { postMessage: (m) => window.chrome.webview.postMessage(m) } : null)
const tell = (msg) => native?.postMessage(msg)

// ---------- settings + state (kept in this browser) ----------

const DEFAULTS = { focus: 25, short: 5, long: 15, every: 4, auto: false, bell: 0.8, ambient: 'off', ambVol: 0.55, pin: true }
const S = { ...DEFAULTS, ...JSON.parse(localStorage.getItem('pomodoodle-settings') || '{}') }
const saveSettings = () => localStorage.setItem('pomodoodle-settings', JSON.stringify(S))

const NAMES = { focus: 'Focus', short: 'Short break', long: 'Long break' }
const minutes = (phase) => S[phase] * 60_000

let st = JSON.parse(localStorage.getItem('pomodoodle-state') || 'null') || {
  phase: 'focus',
  session: 1, // which focus session you are on
  remaining: minutes('focus'),
  running: false,
  endAt: 0,
}
st.finished = false
const saveState = () => {
  const { finished, ...keep } = st
  localStorage.setItem('pomodoodle-state', JSON.stringify(keep))
}

// ---------- the timer ----------

let ringTimer = 0
let bellArmed = false // the bell is waiting on the audio clock for this timer
function armBell() {
  if (!st.running || native) return
  sound.scheduleBell((st.endAt - Date.now()) / 1000, st.phase)
  bellArmed = true
}
function start() {
  sound.audio()
  if (st.finished) return goNext()
  if (st.running || st.remaining <= 0) return
  st.running = true
  st.endAt = Date.now() + st.remaining
  armBell() // rings on time even if the tab sleeps
  tell({ type: 'schedule', endsAt: st.endAt, title: st.phase === 'focus' ? "Time's up! 🍅" : 'Break is over ✏️', body: st.phase === 'focus' ? 'Nice focus. Take a break.' : 'Ready for the next focus?' })
  saveState()
  render()
}

function pause() {
  if (!st.running) return
  st.remaining = Math.max(0, st.endAt - Date.now())
  st.running = false
  sound.cancelBell()
  bellArmed = false
  tell({ type: 'cancel' })
  saveState()
  render()
}

function restart() {
  stopRing()
  st.running = false
  st.finished = false
  sound.cancelBell()
  tell({ type: 'cancel' })
  st.remaining = minutes(st.phase)
  saveState()
  render()
}

function finish() {
  st.running = false
  st.remaining = 0
  st.finished = true
  saveState()
  // the bell was scheduled on the audio clock; ring now only if it wasn't
  if (!bellArmed) sound.scheduleBell(0, st.phase)
  bellArmed = false
  if (!native && 'Notification' in window && Notification.permission === 'granted' && document.hidden) {
    new Notification(st.phase === 'focus' ? "Time's up! 🍅" : 'Break is over ✏️', { body: st.phase === 'focus' ? 'Nice focus. Take a break.' : 'Ready for the next focus?', icon: 'icon-192.png' })
  }
  render()
  clearTimeout(ringTimer)
  ringTimer = setTimeout(() => goNext({ autoStart: S.auto }), 7000)
}

function stopRing() {
  clearTimeout(ringTimer)
  sound.cancelBell()
  bellArmed = false
}

function goNext({ quiet = false, autoStart = false } = {}) {
  if (!quiet) stopRing()
  st.finished = false
  if (st.phase === 'focus') st.phase = st.session % S.every === 0 ? 'long' : 'short'
  else {
    st.phase = 'focus'
    st.session++
  }
  st.remaining = minutes(st.phase)
  st.running = false
  saveState()
  render()
  if (autoStart) start()
}

function skip() {
  sound.cancelBell()
  bellArmed = false
  tell({ type: 'cancel' })
  st.running = false
  goNext()
}

// ---------- drawing it ----------

// the label always stays on one line ("Session 12 · Short break" is long): shrink the letters a bit if needed
let fitted = ''
function fitLabel(el) {
  if (fitted === el.textContent + el.clientWidth) return
  fitted = el.textContent + el.clientWidth
  let size = 22
  el.style.fontSize = size + 'px'
  el.style.letterSpacing = ''
  while (el.scrollWidth > el.clientWidth && size > 14) {
    size -= 1
    el.style.fontSize = size + 'px'
    el.style.letterSpacing = size < 19 ? '1px' : ''
  }
}

const scene = createScene($('scene'))
let shownTime = ''
function render() {
  const left = st.running ? Math.max(0, st.endAt - Date.now()) : st.remaining
  const secs = Math.ceil(left / 1000)
  const mm = String(Math.floor(secs / 60)).padStart(2, '0')
  const ss = String(secs % 60).padStart(2, '0')
  const text = `${mm}:${ss}`
  if (text !== shownTime) {
    shownTime = text
    $('time').innerHTML = [...text].map((c) => `<span class="${c === ':' ? 'colon' : ''}">${c}</span>`).join('')
  }
  const label = $('label')
  label.textContent = st.finished ? (st.phase === 'focus' ? "Time's up! 🍅" : 'Break is over!') : `Session ${st.session} · ${NAMES[st.phase]}`
  label.classList.toggle('ring', st.finished)
  fitLabel(label)

  $('playIcon').innerHTML = st.running
    ? '<path d="M10 8 L10.5 24 M21.5 8 L21 24" style="stroke-width:5"/>'
    : '<path d="M10 7 L24 16 L10 25 Z" class="solid"/>'
  $('play').setAttribute('aria-label', st.running ? 'Pause' : 'Start')
  $('play').title = st.running ? 'Pause (space)' : 'Start (space)'

  const total = minutes(st.phase)
  const progress = st.finished ? 1 : 1 - left / total
  scene.update({ phase: st.phase, progress, done: st.finished && st.phase === 'focus' })

  document.title = st.running || st.finished ? `${text} · ${NAMES[st.phase]} — Pomodoodle` : 'Pomodoodle'
}

setInterval(() => {
  if (st.running && Date.now() >= st.endAt) finish()
  else if (st.running) render()
}, 250)

// the Mac app calls this at the exact end time (its own timer never sleeps)
window.pdNative = {
  tick() {
    if (st.running && Date.now() >= st.endAt - 300) {
      st.endAt = Math.min(st.endAt, Date.now())
      finish()
    }
  },
}

// ---------- buttons ----------

$('play').onclick = () => {
  sound.pop()
  st.running ? pause() : start()
}
$('reset').onclick = () => (sound.audio(), sound.pop(), restart())
$('skip').onclick = () => (sound.audio(), sound.pop(), skip())

const pops = { soundPop: $('soundPop'), optsPop: $('optsPop') }
function toggle(id) {
  const el = pops[id]
  const open = el.hidden
  Object.values(pops).forEach((p) => (p.hidden = true))
  el.hidden = !open
  if (open) sketchAll(el)
  $('soundsBtn').classList.toggle('on', !pops.soundPop.hidden)
  redraw($('soundsBtn'))
}
$('soundsBtn').onclick = () => (sound.audio(), toggle('soundPop'))
$('opts').onclick = () => (sound.audio(), toggle('optsPop'))
document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => toggle(b.closest('.pop').id)))

// background sounds
$('chips').innerHTML = sound.AMBIENT_LIST.map(
  (a) => `<button class="chip sk" data-r="10" data-id="${a.id}" data-fill="${a.id === S.ambient ? '#f28c5c' : '#fff'}"><span>${a.icon}</span>${a.label}</button>`,
).join('')
$('chips').onclick = (e) => {
  const b = e.target.closest('.chip')
  if (!b) return
  S.ambient = b.dataset.id
  saveSettings()
  sound.playAmbient(S.ambient)
  $('chips').querySelectorAll('.chip').forEach((c) => {
    c.dataset.fill = c.dataset.id === S.ambient ? '#f28c5c' : '#fff'
    redraw(c)
  })
}
$('ambVol').value = S.ambVol
$('ambVol').oninput = (e) => {
  S.ambVol = Number(e.target.value)
  sound.setAmbientVolume(S.ambVol)
  saveSettings()
}

// options
document.querySelectorAll('.stepper').forEach((row) => {
  const key = row.dataset.key
  const out = row.querySelector('output')
  const [minus, plus] = row.querySelectorAll('button')
  const show = () => (out.textContent = S[key])
  const change = (d) => {
    S[key] = Math.min(Number(row.dataset.max), Math.max(Number(row.dataset.min), S[key] + d))
    saveSettings()
    show()
    // a new length applies right away if that timer hasn't started yet
    if (key === st.phase && !st.running && !st.finished && st.remaining >= minutes(key) - Math.abs(d) * 60_000) {
      st.remaining = minutes(key)
      saveState()
      render()
    }
  }
  minus.onclick = () => change(-1)
  plus.onclick = () => change(1)
  show()
})
$('auto').checked = S.auto
$('auto').onchange = (e) => ((S.auto = e.target.checked), saveSettings())
$('bellVol').value = S.bell
$('bellVol').oninput = (e) => ((S.bell = Number(e.target.value)), sound.setBellVolume(S.bell), saveSettings())
$('testBell').onclick = () => (sound.setBellVolume(S.bell), sound.testBell())
$('resetCount').onclick = () => {
  st.session = 1
  st.phase = 'focus'
  restart()
  toggle('optsPop')
}
if ('Notification' in window && !native) {
  const nb = $('notifyBtn')
  const upd = () => (nb.textContent = Notification.permission === 'granted' ? '🔔 Notifications are on' : "🔔 Tell me when time's up (notifications)")
  nb.onclick = () => Notification.requestPermission().then(upd)
  upd()
} else $('notifyBtn').hidden = true

// Windows app: drag the window by the title (the Mac app has its own drag strip)
$('titlebar').addEventListener('pointerdown', (e) => {
  if (e.button === 0 && !e.target.closest('button')) tell({ type: 'drag' })
})

// Mac / Windows window buttons
$('close').onclick = () => tell({ type: 'close' })
$('min').onclick = () => tell({ type: 'minimize' })
$('pin').onclick = () => {
  S.pin = !S.pin
  saveSettings()
  tell({ type: 'pin', on: S.pin })
  $('pin').classList.toggle('on', S.pin)
  redraw($('pin'))
}
$('pin').classList.toggle('on', S.pin)

// keyboard
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input')) return
  if (e.code === 'Space') {
    e.preventDefault()
    $('play').click()
  } else if (e.key === 'r' || e.key === 'R') $('reset').click()
  else if (e.key === 'n' || e.key === 'N') $('skip').click()
  else if (e.key === 'Escape') Object.values(pops).forEach((p) => (p.hidden = true))
})

// sound can only start after a click: wake it up (and the chosen background sound) on the first one
addEventListener(
  'pointerdown',
  () => {
    sound.audio()
    sound.setAmbientVolume(S.ambVol)
    sound.setBellVolume(S.bell)
    if (S.ambient !== 'off') sound.playAmbient(S.ambient)
    if (st.running && !bellArmed) armBell() // after a reload, the bell needs a click to be allowed again
  },
  { once: true },
)

// ---------- start ----------
// came back after the timer ended while the page was closed: move on quietly
if (st.running && st.endAt <= Date.now()) {
  st.running = false
  goNext({ quiet: true })
}
document.fonts.ready.then(() => {
  sketchAll()
  render()
  if (native) {
    tell({ type: 'pin', on: S.pin })
    // the Mac window is exactly the size of the drawn card, and follows it if it ever changes
    const fit = () => {
      const r = $('win').getBoundingClientRect()
      tell({ type: 'size', w: Math.ceil(r.width + 20), h: Math.ceil(r.height + 22) })
    }
    new ResizeObserver(fit).observe($('win'))
    fit()
  }
})
render()
