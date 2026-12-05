const hero = () => document.querySelector('.aura-stage svg[data-dots]') as SVGElement | null

export type Source = { x: number; y: number; size: number }
type Grain = { el: HTMLElement; ox: number; oy: number; x: number; y: number }

/** Zerlegt ein SVG-Symbol in Pixel-Punkte (Mittelpunkt und Größe im Viewport). */
export async function iconPixels(svg: Element, cells = 12): Promise<Source[]> {
  const r = svg.getBoundingClientRect()
  const geo = geometryPixels(svg, r, cells)
  if (geo.length) return geo
  const markup = new XMLSerializer().serializeToString(svg).replace(/currentColor/g, '#fff').replace(/<svg /, '<svg xmlns="http://www.w3.org/2000/svg" ')
  const img = new Image()
  img.width = 96; img.height = 96
  const loaded = new Promise<boolean>((res) => { img.onload = () => res(true); img.onerror = () => res(false); setTimeout(() => res(false), 600) })
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup)
  const ok = await loaded
  if (!ok) return fallbackPixels(r, cells)
  const N = cells * 4
  const cv = document.createElement('canvas'); cv.width = N; cv.height = N
  const ctx = cv.getContext('2d')!
  let data: Uint8ClampedArray
  try { ctx.drawImage(img, 0, 0, N, N); data = ctx.getImageData(0, 0, N, N).data } catch { return fallbackPixels(r, cells) }
  const out: Source[] = []
  const cw = r.width / cells, ch = r.height / cells
  for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
    let a = 0
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) a += data[((cy * 4 + y) * N + cx * 4 + x) * 4 + 3]
    if (a / 16 > 70) out.push({ x: r.left + (cx + 0.5) * cw, y: r.top + (cy + 0.5) * ch, size: Math.max(2.4, cw * 0.95) })
  }
  return out.length ? out : fallbackPixels(r, cells)
}

/**
 * Zuverlässigster Weg (auch auf iOS): Die Linien des Symbols direkt per SVG-Geometrie abtasten,
 * ohne Bild und Leinwand. So behält jedes Symbol seine eigene Form (Tropfen, Besteck, Mond, Pille).
 */
function geometryPixels(svg: Element, r: DOMRect, cells: number): Source[] {
  try {
    const root = svg as SVGSVGElement
    const vb = root.viewBox?.baseVal
    const vw = vb?.width || 24, vh = vb?.height || 24
    const els = [...svg.querySelectorAll('path,circle,line,rect,ellipse,polyline,polygon')] as SVGGeometryElement[]
    if (!els.length || typeof els[0].isPointInStroke !== 'function') return []
    const out: Source[] = []
    const cw = r.width / cells, ch = r.height / cells, S = 4
    for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
      let hit = 0
      for (let sy = 0; sy < S && hit < 2; sy++) for (let sx = 0; sx < S && hit < 2; sx++) {
        const pt = new DOMPoint(((cx + (sx + 0.5) / S) / cells) * vw, ((cy + (sy + 0.5) / S) / cells) * vh)
        if (els.some((e) => e.isPointInStroke(pt))) hit++
      }
      if (hit >= 1) out.push({ x: r.left + (cx + 0.5) * cw, y: r.top + (cy + 0.5) * ch, size: Math.max(2.4, cw * 0.95) })
    }
    return out
  } catch { return [] }
}

/** Notlösung: schräge Kapsel aus Punkten, falls der Browser das Symbol nicht rastern kann. */
function fallbackPixels(r: DOMRect, cells: number): Source[] {
  const out: Source[] = []
  const cw = r.width / cells, ch = r.height / cells
  for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
    const u = (cx + 0.5 - cells / 2) / cells, v = (cy + 0.5 - cells / 2) / cells
    const a = (u + v) / Math.SQRT2, b = (u - v) / Math.SQRT2
    if (Math.abs(b) < 0.2 && Math.abs(a) < 0.42) out.push({ x: r.left + (cx + 0.5) * cw, y: r.top + (cy + 0.5) * ch, size: Math.max(2.4, cw * 0.95) })
  }
  return out
}

/**
 * Pixel-Auflösung: Die Punkte der Quelle steigen nach oben in die große Zahl, dort wird der neue Stand
 * geschrieben, und sie setzen sich zur neuen Zahl zusammen. Die echte Zahl bleibt dabei unsichtbar.
 */
export function pixelRain(source: Source[], change: () => void, wait = 1600) {
  const root = document.documentElement
  const old = hero()
  root.dataset.swarm = '1'
  const layer = document.createElement('div')
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:200'
  document.body.appendChild(layer)
  const done = () => { layer.remove(); delete root.dataset.swarm }
  const hr = old?.getBoundingClientRect()
  const cx = hr ? hr.left + hr.width / 2 : window.innerWidth / 2
  const cy = hr ? hr.top + hr.height / 2 : window.innerHeight * 0.45
  const minY = Math.min(...source.map((s) => s.y)), maxY = Math.max(...source.map((s) => s.y))
  const mk = (s: Source): Grain => {
    const el = document.createElement('span')
    el.style.cssText = `position:absolute;left:${s.x - s.size / 2}px;top:${s.y - s.size / 2}px;width:${s.size}px;height:${s.size}px;border-radius:50%;background:#fff;box-shadow:0 0 6px rgba(255,255,255,.9)`
    layer.appendChild(el)
    return { el, ox: s.x, oy: s.y, x: 0, y: 0 }
  }
  const grains = source.map((s) => {
    const g = mk(s)
    const tx = cx + (Math.random() - 0.5) * 120, ty = cy + 30 + (Math.random() - 0.5) * 70
    g.x = tx - s.x; g.y = ty - s.y
    // obere Punkte lösen sich zuerst, die Auflösung läuft von oben nach unten
    const delay = ((s.y - minY) / Math.max(1, maxY - minY)) * 260 + Math.random() * 120
    g.el.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1, easing: 'cubic-bezier(.2,.5,.3,1)' },
      { transform: `translate(${g.x * 0.15}px,${-18 - Math.random() * 14}px) scale(1.15)`, opacity: 1, offset: 0.18, easing: 'cubic-bezier(.3,.5,.3,1)' },
      { transform: `translate(${g.x}px,${g.y}px) scale(.9)`, opacity: 1 },
    ], { duration: 760 + Math.random() * 200, delay, fill: 'both' })
    return g
  })
  const rain = (h: Element) => {
    const t = [...h.querySelectorAll('circle')].map((c) => c.getBoundingClientRect())
    const size0 = source[0]?.size ?? 4
    const total = Math.max(grains.length, t.length)
    let last = 0
    for (let i = 0; i < total; i++) {
      let g = grains[i]
      if (!g) {
        const s = source[i % source.length]
        g = mk(s)
        g.x = cx + (Math.random() - 0.5) * 120 - s.x; g.y = cy + 30 + (Math.random() - 0.5) * 70 - s.y
        g.el.animate([{ transform: `translate(${g.x}px,${g.y}px)`, opacity: 0 }, { transform: `translate(${g.x}px,${g.y}px)`, opacity: 1 }], { duration: 160, fill: 'both' })
      }
      const tr = t[i % Math.max(1, t.length)]
      const extra = !tr || i >= t.length
      const dur = 520 + Math.random() * 240, delay = Math.random() * 280
      last = Math.max(last, dur + delay)
      const to = extra
        ? { transform: `translate(${g.x}px,${g.y - 60}px) scale(.4)`, opacity: 0 }
        : { transform: `translate(${tr.left + tr.width / 2 - g.ox}px,${tr.top + tr.height / 2 - g.oy}px) scale(${tr.width / size0})`, opacity: 1 }
      g.el.animate([{ transform: `translate(${g.x}px,${g.y}px) scale(.9)`, opacity: 1, easing: 'cubic-bezier(.3,1.2,.5,1)' }, to], { duration: dur, delay, fill: 'both' })
    }
    setTimeout(done, last + 140)
  }
  change()
  const t0 = performance.now()
  const poll = () => {
    const h = hero()
    if (h && h !== old && h.isConnected) setTimeout(() => { try { const n = hero(); if (n) rain(n); else done() } catch { done() } }, 320)
    else if (performance.now() - t0 > wait) { try { const n = hero(); if (n) rain(n); else done() } catch { done() } }
    else setTimeout(poll, 50)
  }
  setTimeout(poll, 60)
}
