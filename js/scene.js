// The little picture that changes with the timer, drawn in code (SVG), in a hand-drawn style.
//  focus       → morning: the sun rises and a tomato plant grows, from a sprout to a ripe tomato
//  short break → pink evening: the tomato rests next to a cup of tea, fireflies
//  long break  → starry night: the harvest in a basket, a shooting star

const INK = '#4a2e22'
const W = 240, H = 200

function rng(seed) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t))
const n = (v) => v.toFixed(1)

// ---------- small drawings ----------

function leaf(x, y, angle, len, fill = '#7cc15a') {
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(angle)})">
    <path d="M0,0 C${n(len * 0.3)},${n(-len * 0.42)} ${n(len * 0.78)},${n(-len * 0.34)} ${n(len)},0 C${n(len * 0.74)},${n(len * 0.3)} ${n(len * 0.3)},${n(len * 0.36)} 0,0Z" fill="${fill}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M2,0 Q${n(len * 0.5)},-1.5 ${n(len * 0.86)},0" fill="none" stroke="${INK}" stroke-width="1" opacity=".55"/>
  </g>`
}

function flower(x, y, s = 1) {
  let p = ''
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2
    p += `<circle cx="${n(x + Math.cos(a) * 3.4 * s)}" cy="${n(y + Math.sin(a) * 3.4 * s)}" r="${n(2.7 * s)}" fill="#ffe066" stroke="${INK}" stroke-width="1"/>`
  }
  return p + `<circle cx="${n(x)}" cy="${n(y)}" r="${n(1.8 * s)}" fill="#f29a3b" stroke="${INK}" stroke-width=".9"/>`
}

function tomato(x, y, r, color, { shine = true } = {}) {
  let calyx = ''
  for (let k = 0; k < 5; k++) {
    const a = -90 + k * 72 + 18
    calyx += `<g transform="translate(${n(x)} ${n(y - r * 0.84)}) scale(1 .55) rotate(${a})">
      <path d="M0,0 C${n(r * 0.18)},${n(-r * 0.12)} ${n(r * 0.42)},${n(-r * 0.08)} ${n(r * 0.6)},0 C${n(r * 0.42)},${n(r * 0.1)} ${n(r * 0.18)},${n(r * 0.12)} 0,0Z" fill="#6fae45" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/></g>`
  }
  const rx = r * 1.1
  return `<g>
    <path d="M${n(x - rx)},${n(y)} C${n(x - rx)},${n(y - r * 1.02)} ${n(x - r * 0.25)},${n(y - r * 1.05)} ${n(x)},${n(y - r * 0.86)}
             C${n(x + r * 0.25)},${n(y - r * 1.05)} ${n(x + rx)},${n(y - r * 1.02)} ${n(x + rx)},${n(y)}
             C${n(x + rx)},${n(y + r * 1.08)} ${n(x - rx)},${n(y + r * 1.08)} ${n(x - rx)},${n(y)}Z"
          fill="${color}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M${n(x - r * 0.35)},${n(y - r * 0.75)} Q${n(x - r * 0.55)},${n(y)} ${n(x - r * 0.3)},${n(y + r * 0.75)}" fill="none" stroke="${INK}" stroke-width="1.1" opacity=".3"/>
    <path d="M${n(x + r * 0.35)},${n(y - r * 0.75)} Q${n(x + r * 0.55)},${n(y)} ${n(x + r * 0.3)},${n(y + r * 0.75)}" fill="none" stroke="${INK}" stroke-width="1.1" opacity=".3"/>
    ${shine ? `<path d="M${n(x - r * 0.72)},${n(y - r * 0.18)} Q${n(x - r * 0.68)},${n(y - r * 0.62)} ${n(x - r * 0.28)},${n(y - r * 0.7)}" fill="none" stroke="#fff" stroke-width="${n(Math.max(1.6, r * 0.16))}" stroke-linecap="round" opacity=".75"/>` : ''}
    ${calyx}
    <path d="M${n(x)},${n(y - r * 0.86)} q1,-4 4,-6" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
  </g>`
}

function star(x, y, s, twinkle, delay) {
  const d = `M${n(x)},${n(y - s)} Q${n(x + s * 0.18)},${n(y - s * 0.18)} ${n(x + s)},${n(y)} Q${n(x + s * 0.18)},${n(y + s * 0.18)} ${n(x)},${n(y + s)} Q${n(x - s * 0.18)},${n(y + s * 0.18)} ${n(x - s)},${n(y)} Q${n(x - s * 0.18)},${n(y - s * 0.18)} ${n(x)},${n(y - s)}Z`
  return `<path d="${d}" fill="#fff6c8" stroke="${INK}" stroke-width="1" stroke-linejoin="round">${
    twinkle ? `<animate attributeName="opacity" values="1;.25;1" dur="${twinkle}s" begin="${delay}s" repeatCount="indefinite"/>` : ''
  }</path>`
}

function cloud(x, y, s, drift) {
  return `<g opacity=".95"><g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0,10 C-2,2 8,-2 12,3 C14,-5 28,-6 30,2 C38,-1 44,6 40,11 C42,15 36,17 32,15 L4,15 C-2,15 -3,12 0,10Z" fill="#fffaf0" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
  </g><animateTransform attributeName="transform" type="translate" values="0 0; ${drift} 0; 0 0" dur="38s" repeatCount="indefinite"/></g>`
}

function grass(seed, yTop, color, count = 46) {
  const r = rng(seed)
  let d = ''
  for (let i = 0; i < count; i++) {
    const x = r() * W
    const y = yTop + 6 + r() * (H - yTop - 8)
    const h = 4 + r() * 6
    const lean = (r() - 0.5) * 5
    d += `M${n(x)},${n(y)} q${n(lean * 0.3)},${n(-h * 0.6)} ${n(lean)},${n(-h)} M${n(x + 2.5)},${n(y)} q${n(lean * 0.2)},${n(-h * 0.4)} ${n(lean + 2)},${n(-h * 0.7)} `
  }
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/>`
}

function hills(back, front, seed, grassColor) {
  return `
    <path d="M-10,128 C40,108 85,118 120,126 C160,134 200,110 250,118 L250,210 L-10,210Z" fill="${back}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M-10,150 C40,138 90,144 130,146 C170,148 205,136 250,142 L250,210 L-10,210Z" fill="${front}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    ${grass(seed, 142, grassColor)}`
}

function fireflies(seed, count) {
  const r = rng(seed)
  let g = ''
  for (let i = 0; i < count; i++) {
    const x = 20 + r() * 200, y = 70 + r() * 80, dx = (r() - 0.5) * 30, dy = (r() - 0.5) * 20, dur = 5 + r() * 5
    g += `<g><circle cx="${n(x)}" cy="${n(y)}" r="5" fill="#fff59a" opacity=".35"/><circle cx="${n(x)}" cy="${n(y)}" r="1.8" fill="#fff8b0" stroke="${INK}" stroke-width=".6"/>
      <animateTransform attributeName="transform" type="translate" values="0 0; ${n(dx)} ${n(dy)}; 0 0" dur="${n(dur)}s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="1;.2;1" dur="${n(dur / 2.5)}s" repeatCount="indefinite"/></g>`
  }
  return g
}

function sparkles(cx, cy, count = 6, rad = 30) {
  let g = ''
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2
    g += star(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.8, 4 + (i % 2) * 2, 0.9, i * 0.12)
  }
  return `<g>${g}<animateTransform attributeName="transform" type="rotate" values="0 ${cx} ${cy}; 12 ${cx} ${cy}; 0 ${cx} ${cy}" dur="1.6s" repeatCount="indefinite"/></g>`
}

// ---------- the growing plant ----------

function plant(p, done) {
  const bx = 120, by = 163
  const len = lerp(10, 66, p / 0.72)
  const top = by - len
  const at = (f) => [bx + Math.sin(f * 3) * 2.5, by - len * f]
  let g = `<ellipse cx="${bx}" cy="${by + 1}" rx="24" ry="6.5" fill="#9b6544" stroke="${INK}" stroke-width="2"/>
    <path d="M${bx},${by} C${bx + 3},${n(by - len * 0.35)} ${bx - 3},${n(by - len * 0.7)} ${n(at(1)[0])},${n(top)}" fill="none" stroke="#4f8a34" stroke-width="3.4" stroke-linecap="round"/>`
  const leaves = [
    [0, 1, -1], [0, 1, 1],
    [0.16, 0.42, -1], [0.26, 0.6, 1], [0.36, 0.28, 1], [0.46, 0.78, -1], [0.56, 0.5, -1],
  ]
  for (const [t, f, side] of leaves) {
    if (p < t) continue
    const grow = Math.min(1, (p - t) / 0.08)
    const [x, y] = at(f)
    const size = (f === 1 ? 11 : 16) * (0.35 + 0.65 * grow)
    g += leaf(x, y, side > 0 ? -28 : 208, size)
  }
  // a branch with flowers, then the fruit
  const [fx, fy] = at(0.72)
  if (p >= 0.4) {
    g += `<path d="M${n(fx)},${n(fy)} q9,-6 17,-2" fill="none" stroke="#4f8a34" stroke-width="2.2" stroke-linecap="round"/>`
  }
  if (p >= 0.42 && p < 0.7) g += flower(fx + 18, fy - 2, Math.min(1, (p - 0.42) / 0.06))
  if (p >= 0.5 && p < 0.74) {
    const [x2, y2] = at(0.5)
    g += flower(x2 - 15, y2 - 3, 0.85 * Math.min(1, (p - 0.5) / 0.06))
  }
  if (p >= 0.66 || done) {
    const ripe = done ? 1 : Math.max(0, (p - 0.86) / 0.14)
    const r = done ? 17 : lerp(6, 14, (p - 0.66) / 0.2) + ripe * 2
    const color = ripe <= 0 ? '#a7d16a' : mix('#a7d16a', '#e9462f', ripe)
    const tx = fx + 18, ty = fy + r + 3
    g += `<path d="M${n(fx + 17)},${n(fy - 2)} L${n(tx)},${n(ty - r * 0.86)}" stroke="#4f8a34" stroke-width="1.8"/>`
    g += tomato(tx, ty, r, color)
    if (done) g += sparkles(tx, ty, 6, 30)
  }
  return g
}

function mix(a, b, t) {
  const ca = a.match(/\w\w/g).map((x) => parseInt(x, 16))
  const cb = b.match(/\w\w/g).map((x) => parseInt(x, 16))
  return '#' + ca.map((v, i) => Math.round(v + (cb[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

// ---------- the three scenes ----------

function sky(id, stops) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join('')}</linearGradient><rect x="-10" y="-10" width="260" height="220" fill="url(#${id})"/>`
}

function sunGroup() {
  let rays = ''
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2
    rays += `M${n(Math.cos(a) * 31)},${n(Math.sin(a) * 31)} L${n(Math.cos(a) * 40)},${n(Math.sin(a) * 40)} `
  }
  let spiral = ''
  for (let i = 0; i <= 60; i++) {
    const a = i * 0.27, rr = 2 + i * 0.27
    spiral += `${i ? 'L' : 'M'}${n(Math.cos(a) * rr)},${n(Math.sin(a) * rr)} `
  }
  return `<g id="sun"><g><path d="${rays}" stroke="#f2a13b" stroke-width="2.6" stroke-linecap="round"/>
      <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="60s" repeatCount="indefinite"/></g>
    <circle r="25" fill="#ffd95a" stroke="${INK}" stroke-width="2.2"/>
    <path d="${spiral}" fill="none" stroke="#f2a13b" stroke-width="1.8" stroke-linecap="round"/></g>`
}

function focusScene() {
  return `${sky('skyF', [[0, '#f8b4c8'], [0.55, '#fcd6a8'], [1, '#fff1bd']])}
    ${star(30, 28, 4, 3, 0)}${star(210, 22, 5, 2.6, 0.8)}${star(60, 62, 3, 3.4, 1.2)}${star(196, 70, 3.5, 2.8, 0.4)}
    ${sunGroup()}
    ${cloud(18, 40, 0.9, 14)}${cloud(168, 88, 0.75, -12)}
    ${hills('#b7d777', '#86b955', 11, '#4f8a34')}
    <g id="plant"></g>`
}

function shortScene() {
  return `${sky('skyS', [[0, '#b8a4e6'], [0.5, '#f1b6cf'], [1, '#ffd8b4']])}
    <mask id="moonCut"><rect width="240" height="200" fill="#fff"/><circle cx="68" cy="33" r="14" fill="#000"/></mask>
    <clipPath id="moonIn"><circle cx="58" cy="40" r="17"/></clipPath>
    <circle cx="58" cy="40" r="17" fill="#fff3b0" stroke="${INK}" stroke-width="2" mask="url(#moonCut)"/>
    <circle cx="68" cy="33" r="14" fill="none" stroke="${INK}" stroke-width="2" clip-path="url(#moonIn)"/>
    ${star(100, 24, 3.5, 2.5, 0)}${star(150, 40, 4, 3.1, 0.6)}${star(200, 22, 3, 2.2, 1.1)}${star(214, 64, 3.5, 3.6, 0.3)}${star(124, 64, 2.5, 2.9, 1.5)}
    ${hills('#9fbf6f', '#78a44f', 23, '#4a7d32')}
    <ellipse cx="104" cy="168" rx="22" ry="4" fill="${INK}" opacity=".15"/>
    ${tomato(104, 150, 19, '#e9462f')}
    <g transform="translate(148 146)">
      <path d="M0,4 L22,4 L19,24 C18,27 4,27 3,24Z" fill="#fff5e6" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M22,8 C30,8 30,18 20,18" fill="none" stroke="${INK}" stroke-width="2"/>
      <path d="M4,12 L18,12" stroke="#f29a9a" stroke-width="2.5" stroke-linecap="round"/>
      <g fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round" opacity=".7">
        <path d="M7,0 q-3,-5 0,-9 q3,-4 0,-9"><animateTransform attributeName="transform" type="translate" values="0 2; 0 -3; 0 2" dur="3s" repeatCount="indefinite"/><animate attributeName="opacity" values=".2;.9;.2" dur="3s" repeatCount="indefinite"/></path>
        <path d="M15,0 q3,-5 0,-9 q-3,-4 0,-9"><animateTransform attributeName="transform" type="translate" values="0 -2; 0 2; 0 -2" dur="3.4s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;.2;.9" dur="3.4s" repeatCount="indefinite"/></path>
      </g>
    </g>
    ${fireflies(5, 6)}`
}

function longScene() {
  let stars = ''
  const r = rng(77)
  for (let i = 0; i < 18; i++) stars += star(8 + r() * 224, 8 + r() * 90, 1.8 + r() * 3, 2 + r() * 3, r() * 2)
  let basket = ''
  const fruit = [[-16, 0, 11], [16, 0, 11], [0, -6, 12], [-6, -14, 10]]
  for (const [x, y, rr] of fruit) basket += tomato(120 + x, 140 + y, rr, '#e9462f', { shine: rr > 10.5 })
  let weave = ''
  for (let i = 0; i < 6; i++) weave += `M${92 + i * 11},146 q2,10 0,20 `
  return `${sky('skyL', [[0, '#27306a'], [0.55, '#4a3f86'], [1, '#7f5f9f']])}
    ${stars}
    <circle cx="186" cy="44" r="20" fill="#fff4bf" stroke="${INK}" stroke-width="2"/>
    <circle cx="180" cy="38" r="4" fill="#f1e3a0" stroke="${INK}" stroke-width="1"/><circle cx="193" cy="51" r="3" fill="#f1e3a0" stroke="${INK}" stroke-width="1"/>
    <g opacity="0"><path d="M30,20 l26,12" stroke="#fff6c8" stroke-width="2.4" stroke-linecap="round"/>${star(57, 32, 3.4, 0, 0)}
      <animateTransform attributeName="transform" type="translate" values="0 0; 70 32" dur="6s" repeatCount="indefinite" keyTimes="0;1"/>
      <animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;.7;.78;.9;1" dur="6s" repeatCount="indefinite"/></g>
    ${hills('#4f6d5a', '#3e5d47', 31, '#2e4a36')}
    <ellipse cx="120" cy="170" rx="34" ry="4" fill="#000" opacity=".18"/>
    ${basket}
    <path d="M88,144 L152,144 L146,168 C145,171 95,171 94,168Z" fill="#d9a066" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="${weave}" fill="none" stroke="${INK}" stroke-width="1" opacity=".45"/>
    <path d="M90,154 L150,154" stroke="${INK}" stroke-width="1" opacity=".45"/>
    <path d="M86,143 C90,138 150,138 154,143" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
    ${fireflies(9, 5)}`
}

// ---------- the scene object ----------

export function createScene(svg) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
  svg.innerHTML = `
    <defs>
      <filter id="rough" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence id="boil" type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="1"/>
        <feDisplacementMap in="SourceGraphic" scale="2.6"/>
      </filter>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/>
        <feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .16"/></feComponentTransfer></filter>
    </defs>
    <g id="world" filter="url(#rough)"></g>
    <rect width="${W}" height="${H}" filter="url(#grain)" pointer-events="none"/>`
  const world = svg.querySelector('#world')
  const boil = svg.querySelector('#boil')

  // the "boiling" lines of hand-drawn animation
  if (!reduce) {
    let s = 1
    setInterval(() => boil.setAttribute('seed', (s = (s % 3) + 1)), 320)
  }

  let shown = ''
  let lastPlant = ''
  return {
    update({ phase, progress, done }) {
      if (phase !== shown) {
        shown = phase
        lastPlant = ''
        world.innerHTML = phase === 'focus' ? focusScene() : phase === 'short' ? shortScene() : longScene()
      }
      if (phase === 'focus') {
        const sun = world.querySelector('#sun')
        sun?.setAttribute('transform', `translate(${n(lerp(70, 168, progress))} ${n(lerp(118, 48, progress))})`)
        const p = Math.round(progress * 400) / 400
        const key = `${p}|${done}`
        if (key !== lastPlant) {
          lastPlant = key
          world.querySelector('#plant').innerHTML = plant(p, done)
        }
      }
    },
  }
}
