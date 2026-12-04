const hero = () => document.querySelector('.aura-stage svg[data-dots]') as SVGElement | null

type Grain = { el: HTMLElement; x: number; y: number }

/**
 * Pixel-Regen: aus der Bruchstelle (seam) rieseln Körner, sammeln sich unter ihr und fallen in die Ziffern der neuen Zahl.
 * `change` schreibt den neuen Stand; die echte Zahl bleibt unsichtbar, bis die Punkte gelandet sind.
 */
export function pixelRain(seam: { x: number; y: number }, change: () => void) {
  const root = document.documentElement
  const old = hero()
  root.dataset.swarm = '1'
  const layer = document.createElement('div')
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:200'
  document.body.appendChild(layer)
  const done = () => { layer.remove(); delete root.dataset.swarm }
  const mk = (size: number) => {
    const el = document.createElement('span')
    el.style.cssText = `position:absolute;left:${seam.x - size / 2}px;top:${seam.y - size / 2}px;width:${size}px;height:${size}px;border-radius:50%;background:#fff;box-shadow:0 0 7px rgba(255,255,255,.9);opacity:0`
    layer.appendChild(el); return el
  }
  const spill = (size: number, delay: number): Grain => {
    const el = mk(size)
    const x = (Math.random() - 0.5) * 120, y = 24 + Math.random() * 70
    el.animate([
      { transform: 'translate(0,0) scale(.3)', opacity: 0, easing: 'ease-out' },
      { transform: `translate(${x * 0.3}px,${y * 0.45}px) scale(.9)`, opacity: 1, offset: 0.35, easing: 'cubic-bezier(.4,0,.8,.7)' },
      { transform: `translate(${x}px,${y}px) scale(.9)`, opacity: 1 },
    ], { duration: 620, delay, fill: 'both' })
    return { el, x, y }
  }
  const size0 = old?.querySelector('circle')?.getBoundingClientRect().width ?? 4
  const grains: Grain[] = Array.from({ length: Math.max(24, old?.querySelectorAll('circle').length ?? 0) }, () => spill(size0, Math.random() * 380))
  const rain = (h: Element) => {
    const t = [...h.querySelectorAll('circle')].map((c) => c.getBoundingClientRect())
    const total = Math.max(grains.length, t.length)
    let last = 0
    for (let i = 0; i < total; i++) {
      const g = grains[i] ?? spill(size0, 0)
      const tr = t[i % Math.max(1, t.length)]
      const extra = !tr || i >= t.length
      const dur = 560 + Math.random() * 240, delay = Math.random() * 300
      last = Math.max(last, dur + delay)
      const to = extra
        ? { transform: `translate(${g.x}px,${g.y + 150}px) scale(.5)`, opacity: 0 }
        : { transform: `translate(${tr.left + tr.width / 2 - seam.x}px,${tr.top + tr.height / 2 - seam.y}px) scale(${tr.width / size0})`, opacity: 1 }
      g.el.animate([{ transform: `translate(${g.x}px,${g.y}px) scale(.9)`, opacity: 1, easing: 'cubic-bezier(.45,0,.85,.6)' }, to], { duration: dur, delay, fill: 'both' })
    }
    setTimeout(done, last + 140)
  }
  change()
  const t0 = performance.now()
  const poll = () => {
    const h = hero()
    if (h && h !== old && h.isConnected) setTimeout(() => { const n = hero(); if (n) rain(n); else done() }, 320)
    else if (performance.now() - t0 > 1600) { const n = hero(); if (n) rain(n); else done() }
    else setTimeout(poll, 50)
  }
  setTimeout(poll, 60)
}
