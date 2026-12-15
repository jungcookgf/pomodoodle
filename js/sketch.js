// Hand-drawn boxes: any element with class "sk" gets a wobbly, pen-drawn rounded box behind it.
// data-fill, data-stroke, data-shadow (colours), data-r (corner radius), data-seed (keeps the wobble the same).

const NS = 'http://www.w3.org/2000/svg'

// tiny seeded random, so a box always wobbles the same way
function rng(seed) {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return ((s >>> 0) % 10000) / 10000
  }
}

// points around a rounded rectangle, every ~step px
function roundRectPoints(x, y, w, h, r, step = 14) {
  r = Math.min(r, w / 2, h / 2)
  const pts = []
  const line = (x1, y1, x2, y2) => {
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / step))
    for (let i = 0; i < n; i++) pts.push([x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n])
  }
  const arc = (cx, cy, a1, a2) => {
    const n = Math.max(2, Math.round((r * Math.abs(a2 - a1)) / step))
    for (let i = 0; i < n; i++) {
      const a = a1 + ((a2 - a1) * i) / n
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)])
    }
  }
  line(x + r, y, x + w - r, y)
  arc(x + w - r, y + r, -Math.PI / 2, 0)
  line(x + w, y + r, x + w, y + h - r)
  arc(x + w - r, y + h - r, 0, Math.PI / 2)
  line(x + w - r, y + h, x + r, y + h)
  arc(x + r, y + h - r, Math.PI / 2, Math.PI)
  line(x, y + h - r, x, y + r)
  arc(x + r, y + r, Math.PI, Math.PI * 1.5)
  return pts
}

// smooth closed path through points (Catmull-Rom → Bézier)
function smoothPath(pts) {
  const n = pts.length
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
  }
  return d + 'Z'
}

function wobblyBox(w, h, r, seed, jitter) {
  const rand = rng(seed)
  const pts = roundRectPoints(2, 2, w - 4, h - 4, r).map(([x, y]) => [x + (rand() - 0.5) * jitter, y + (rand() - 0.5) * jitter])
  return smoothPath(pts)
}

function hash(str) {
  let h = 2166136261
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}

let auto = 1
function draw(el) {
  const w = el.offsetWidth, h = el.offsetHeight
  if (!w || !h) return
  const pad = 6
  const W = w + pad * 2, H = h + pad * 2
  const seed = Number(el.dataset.seed) || hash(el.id || el.className) + (el._skSeed ??= auto++)
  const r = Number(el.dataset.r ?? 12)
  const jitter = Number(el.dataset.j ?? 2.2)
  const fill = el.dataset.fill || 'transparent'
  const stroke = el.dataset.stroke || 'var(--ink)'
  const shadow = el.dataset.shadow
  const sw = Number(el.dataset.sw ?? 2.4)

  let svg = el.querySelector(':scope > svg.sk-bg')
  if (!svg) {
    svg = document.createElementNS(NS, 'svg')
    svg.classList.add('sk-bg')
    svg.setAttribute('aria-hidden', 'true')
    el.prepend(svg)
  }
  svg.setAttribute('width', W)
  svg.setAttribute('height', H)
  svg.setAttribute('viewBox', `${-pad} ${-pad} ${W} ${H}`)
  const body = wobblyBox(w, h, r, seed, jitter)
  const line2 = wobblyBox(w, h, r, seed + 7, jitter * 1.3)
  svg.innerHTML =
    (shadow ? `<path d="${body}" fill="${shadow}" transform="translate(2.5 3.5)"/>` : '') +
    `<path d="${body}" fill="${fill}"/>` +
    `<path d="${body}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<path d="${line2}" fill="none" stroke="${stroke}" stroke-width="${sw * 0.45}" stroke-linecap="round" opacity=".55"/>`
}

const ro = new ResizeObserver((entries) => entries.forEach((e) => draw(e.target)))

function wrapText(el) {
  for (const node of [...el.childNodes]) {
    if (node.nodeType === 3 && node.textContent.trim()) {
      const span = document.createElement('span')
      node.replaceWith(span)
      span.append(node)
    }
  }
}

export function sketchAll(root = document) {
  root.querySelectorAll('.sk').forEach((el) => {
    wrapText(el)
    if (!el._skWatched) {
      el._skWatched = true
      ro.observe(el)
    }
    draw(el)
  })
}

export function redraw(el) {
  draw(el)
}
