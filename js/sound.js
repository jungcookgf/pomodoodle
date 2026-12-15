// All the sounds are made in code with the Web Audio API (no music files):
// the kitchen-timer bell, and four background sounds: rain, lo-fi, forest, fireplace.

let ctx = null
let master = null // background sounds
let bellBus = null // the bell has its own volume

export function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)()
    master = ctx.createGain()
    master.connect(ctx.destination)
    bellBus = ctx.createGain()
    bellBus.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

export function setAmbientVolume(v) {
  audio()
  master.gain.setTargetAtTime(v * v, ctx.currentTime, 0.05)
}
export function setBellVolume(v) {
  audio()
  bellBus.gain.setTargetAtTime(v * v, ctx.currentTime, 0.02)
}

// ---------- noise ----------

const buffers = {}
function noise(kind) {
  if (buffers[kind]) return buffers[kind]
  const len = ctx.sampleRate * 4
  const buf = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    let b0 = 0, b1 = 0, b2 = 0, last = 0
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1
      if (kind === 'pink') {
        b0 = 0.99765 * b0 + w * 0.099046
        b1 = 0.963 * b1 + w * 0.2965164
        b2 = 0.57 * b2 + w * 1.0526913
        d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.16
      } else if (kind === 'brown') {
        last = (last + 0.02 * w) / 1.02
        d[i] = last * 3.2
      } else d[i] = w * 0.5
    }
  }
  return (buffers[kind] = buf)
}

function loop(kind, dest) {
  const s = ctx.createBufferSource()
  s.buffer = noise(kind)
  s.loop = true
  s.loopStart = Math.random()
  s.connect(dest)
  s.start()
  return s
}

function filter(type, freq, q = 0.7) {
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  return f
}

function chain(...nodes) {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1])
  return nodes[0]
}

function gainNode(v) {
  const g = ctx.createGain()
  g.gain.value = v
  return g
}

// short burst of noise (crackles, drops, drums)
function burst(t, dest, { dur = 0.02, freq = 3000, type = 'bandpass', q = 1, gain = 0.3, kind = 'white' } = {}) {
  const s = ctx.createBufferSource()
  s.buffer = noise(kind)
  const f = filter(type, freq, q)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(gain, t + 0.002)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  chain(s, f, g, dest)
  s.start(t, Math.random() * 3)
  s.stop(t + dur + 0.05)
}

function tone(t, dest, { freq, dur = 1, gain = 0.2, type = 'sine', attack = 0.01, detune = 0, glideTo }) {
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur * 0.6)
  o.detune.value = detune
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(gain, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  chain(o, g, dest)
  o.start(t)
  o.stop(t + dur + 0.05)
  return o
}

// ---------- background sounds ----------
// each one returns stop(); a small scheduler adds the random bits (drops, birds, beats) a bit ahead of time

function scheduler(step) {
  let next = ctx.currentTime + 0.1
  const id = setInterval(() => {
    while (next < ctx.currentTime + 1.6) next = step(next)
  }, 200)
  return () => clearInterval(id)
}

const AMBIENTS = {
  rain(out) {
    const hiss = loop('pink', chain(filter('highpass', 500), filter('lowpass', 7000), gainNode(0.55), out))
    const rumble = loop('brown', chain(filter('lowpass', 500), gainNode(0.35), out))
    const stopDrops = scheduler((t) => {
      burst(t, out, { dur: 0.03 + Math.random() * 0.04, freq: 2500 + Math.random() * 3500, q: 2, gain: 0.04 + Math.random() * 0.08 })
      return t + Math.random() * 0.12
    })
    return () => (hiss.stop(), rumble.stop(), stopDrops())
  },

  fireplace(out) {
    const roar = loop('brown', chain(filter('lowpass', 380), gainNode(0.7), out))
    const air = loop('pink', chain(filter('bandpass', 900, 0.4), gainNode(0.06), out))
    const stopCrackle = scheduler((t) => {
      const pops = Math.random() < 0.25 ? 3 : 1
      for (let i = 0; i < pops; i++)
        burst(t + i * 0.015, out, { dur: 0.008 + Math.random() * 0.03, freq: 1500 + Math.random() * 4000, q: 1.5, gain: 0.12 + Math.random() * 0.35 })
      return t + 0.05 + Math.random() * 0.4
    })
    return () => (roar.stop(), air.stop(), stopCrackle())
  },

  forest(out) {
    const windGain = gainNode(0.18)
    const wind = loop('pink', chain(filter('bandpass', 500, 0.5), windGain, out))
    const lfo = ctx.createOscillator()
    const lfoGain = gainNode(0.1)
    lfo.frequency.value = 0.08
    chain(lfo, lfoGain, windGain.gain)
    lfo.start()
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null
    const birdOut = pan ? chain(pan, out) : out
    const stopBirds = scheduler((t) => {
      if (pan) pan.pan.setValueAtTime(Math.random() * 1.6 - 0.8, t)
      const base = 2600 + Math.random() * 2200
      const notes = 2 + Math.floor(Math.random() * 4)
      for (let i = 0; i < notes; i++) {
        const st = t + i * (0.09 + Math.random() * 0.06)
        tone(st, birdOut, { freq: base * (0.9 + Math.random() * 0.25), glideTo: base * (1.15 + Math.random() * 0.3), dur: 0.07 + Math.random() * 0.06, gain: 0.05, attack: 0.005 })
      }
      return t + 1.2 + Math.random() * 3.5
    })
    return () => (wind.stop(), lfo.stop(), stopBirds())
  },

  lofi(out) {
    const bpm = 72
    const beat = 60 / bpm
    const warm = chain(filter('lowpass', 2600, 0.5), out)
    // tape "wow": everything wobbles a tiny bit in pitch
    const wow = ctx.createOscillator()
    wow.frequency.value = 0.4
    const wowDepth = gainNode(7)
    chain(wow, wowDepth)
    wow.start()
    const crackle = loop('pink', chain(filter('highpass', 3000), gainNode(0.025), out))
    const keys = gainNode(0.9)
    keys.connect(warm)
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12)
    // Fmaj7 – Em7 – Dm7 – Cmaj7 (+ a gentle melody note now and then)
    const chords = [
      [53, 57, 60, 64],
      [52, 55, 59, 62],
      [50, 53, 57, 60],
      [48, 52, 55, 59],
    ]
    const scale = [72, 74, 76, 79, 81, 84]
    let bar = 0
    const stopMusic = scheduler((t) => {
      const ch = chords[bar % 4]
      ch.forEach((m, i) => {
        const o = tone(t + i * 0.012, keys, { freq: hz(m), dur: beat * 3.8, gain: 0.05, attack: 0.03 })
        wowDepth.connect(o.detune)
        tone(t + i * 0.012, keys, { freq: hz(m + 12), dur: beat * 2, gain: 0.012, type: 'triangle', attack: 0.03 })
      })
      tone(t, warm, { freq: hz(ch[0] - 12), dur: beat * 1.6, gain: 0.13, attack: 0.02 })
      tone(t + beat * 2.5, warm, { freq: hz(ch[0] - 12), dur: beat * 1.2, gain: 0.1, attack: 0.02 })
      for (let b = 0; b < 4; b++) {
        const bt = t + b * beat
        if (b === 0 || b === 2) tone(bt, out, { freq: 110, glideTo: 42, dur: 0.32, gain: 0.32, attack: 0.003 })
        if (b === 1 || b === 3) burst(bt, out, { dur: 0.18, freq: 1700, q: 0.8, gain: 0.08, kind: 'pink' })
        burst(bt + beat * 0.58, out, { dur: 0.04, freq: 8000, type: 'highpass', gain: 0.025 })
        burst(bt, out, { dur: 0.03, freq: 8000, type: 'highpass', gain: 0.035 })
      }
      if (Math.random() < 0.6) {
        const m = scale[Math.floor(Math.random() * scale.length)]
        tone(t + beat * (1 + Math.floor(Math.random() * 3)), keys, { freq: hz(m), dur: 1.6, gain: 0.03, attack: 0.01 })
      }
      bar++
      return t + beat * 4
    })
    return () => (wow.stop(), crackle.stop(), stopMusic())
  },
}

export const AMBIENT_LIST = [
  { id: 'off', label: 'Off', icon: '∅' },
  { id: 'rain', label: 'Rain', icon: '🌧' },
  { id: 'lofi', label: 'Lo-fi', icon: '🎧' },
  { id: 'forest', label: 'Forest', icon: '🌳' },
  { id: 'fireplace', label: 'Fireplace', icon: '🔥' },
]

let current = null // { id, stop, bus }
export function playAmbient(id) {
  audio()
  if (current?.id === id) return
  if (current) {
    const old = current
    old.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.4)
    setTimeout(() => {
      old.stop()
      old.bus.disconnect()
    }, 1800)
    current = null
  }
  if (!id || id === 'off' || !AMBIENTS[id]) return
  const bus = ctx.createGain()
  bus.gain.value = 0
  bus.connect(master)
  bus.gain.setTargetAtTime(1, ctx.currentTime, 0.6)
  current = { id, bus, stop: AMBIENTS[id](bus) }
}

// ---------- the bell ----------

function ding(t, dest, f = 1568, vol = 0.32) {
  // a small bell: a few out-of-tune partials that fade at different speeds
  const parts = [
    [1, 1, 1.6],
    [2.0, 0.45, 0.9],
    [2.76, 0.32, 0.7],
    [5.4, 0.14, 0.35],
    [8.93, 0.06, 0.2],
  ]
  for (const [ratio, g, dur] of parts) tone(t, dest, { freq: f * ratio, gain: vol * g, dur, attack: 0.002 })
}

let scheduled = [] // the bell waiting for the end of the timer
/** Rings the bell at `when` seconds from now, on the audio clock (keeps time even when the tab is in the background). */
export function scheduleBell(secondsFromNow, kind) {
  cancelBell()
  if (!ctx) return
  const out = ctx.createGain()
  out.connect(bellBus)
  const t0 = ctx.currentTime + Math.max(0, secondsFromNow)
  if (kind === 'focus') {
    // "ding-ding-ding", three times: about 6 seconds
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) ding(t0 + r * 2.2 + i * 0.32, out)
  } else {
    // end of a break: a softer "time to focus" chime
    for (let r = 0; r < 2; r++) {
      ding(t0 + r * 1.6, out, 1046.5, 0.26)
      ding(t0 + r * 1.6 + 0.28, out, 1568, 0.26)
    }
  }
  scheduled.push(out)
}
export function cancelBell() {
  for (const out of scheduled) {
    out.gain.cancelScheduledValues(0)
    out.gain.setValueAtTime(0, ctx.currentTime)
    setTimeout(() => out.disconnect(), 100)
  }
  scheduled = []
}
export function testBell() {
  audio()
  const out = ctx.createGain()
  out.connect(bellBus)
  ding(ctx.currentTime + 0.05, out)
}

// a soft "pop" for buttons
export function pop() {
  if (!ctx) return
  tone(ctx.currentTime, bellBus, { freq: 600, glideTo: 300, dur: 0.09, gain: 0.08, attack: 0.003 })
}
