import { useRef } from 'react'
import type { PointerEvent as RPointerEvent, MouseEvent as RMouseEvent } from 'react'
import { haptic } from './haptics'

/** Reihenfolge der Bereiche, wie in der Navigation. */
const MODES = ['/', '/food', '/water', '/supplements', '/sleep', '/profile']

let navigate: ((to: string) => void) | null = null
let busy = false
export const registerNav = (fn: (to: string) => void) => { navigate = fn }

const path = () => (window.location.hash.replace(/^#/, '') || '/').split('?')[0]
const modeIndex = () => MODES.findIndex((p) => (p === '/' ? path() === '/' : path() === p || path().startsWith(p + '/')))
const hero = () => document.querySelector('.aura-stage svg[data-dots]') as SVGElement | null
const reducedMotion = () => !!document.querySelector('[data-motion="reduced"]') || window.matchMedia('(prefers-reduced-motion: reduce)').matches

type Dot = { el: HTMLElement; r: DOMRect; x: number; y: number }

/**
 * Bereichswechsel per Wisch: Die Punkte der aktuellen Zahl lösen sich, schwärmen gegen die Wischrichtung,
 * während die Aura überblendet, und setzen sich zur Zahl des Nachbarbereichs zusammen.
 */
export function modeSwipe(dir: 1 | -1): boolean {
  const i = modeIndex(), n = i + dir
  if (i < 0 || n < 0 || n >= MODES.length || !navigate || busy) { if (i >= 0 && !busy) haptic(4); return false }
  const go = navigate
  haptic([8, 36, 12])
  if (reducedMotion()) { go(MODES[n]); return true }
  busy = true
  const old = hero()
  const root = document.documentElement
  const layer = document.createElement('div')
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:200'
  document.body.appendChild(layer)
  const mk = (left: number, top: number, w: number, h: number) => {
    const el = document.createElement('span')
    el.style.cssText = `position:absolute;left:${left}px;top:${top}px;width:${w}px;height:${h}px;border-radius:50%;background:#fff;box-shadow:0 0 6px rgba(255,255,255,.8)`
    layer.appendChild(el); return el
  }
  const dots: Dot[] = []
  old?.querySelectorAll('circle').forEach((c) => {
    const r = c.getBoundingClientRect()
    const el = mk(r.left, r.top, r.width, r.height)
    const x = -dir * (30 + Math.random() * 90), y = (Math.random() - 0.5) * 170
    el.animate([
      { transform: 'translate(0,0) scale(1)' },
      { transform: `translate(${x}px,${y}px) scale(.6)`, opacity: 0.85 },
    ], { duration: 520, delay: Math.random() * 90, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' })
    dots.push({ el, r, x, y })
  })
  root.dataset.swarm = '1'
  const finish = () => { layer.remove(); delete root.dataset.swarm; busy = false }
  const target = MODES[n]
  setTimeout(() => go(target), 140)
  const t0 = performance.now()
  const assemble = (h: Element) => {
    const t = [...h.querySelectorAll('circle')].map((c) => c.getBoundingClientRect())
    if (!t.length) { fade(); return }
    const cx = dots.length ? dots.reduce((a, d) => a + d.r.left + d.x, 0) / dots.length : window.innerWidth / 2 - dir * 120
    const cy = dots.length ? dots.reduce((a, d) => a + d.r.top + d.y, 0) / dots.length : t[0].top
    const total = Math.max(dots.length, t.length)
    for (let k = 0; k < total; k++) {
      const tr = t[k % t.length], extra = k >= t.length
      let d = dots[k]
      if (!d) {
        const sx = cx + (Math.random() - 0.5) * 120, sy = cy + (Math.random() - 0.5) * 120
        const el = mk(sx, sy, tr.width, tr.height)
        d = { el, r: new DOMRect(sx, sy, tr.width, tr.height), x: 0, y: 0 }
        el.animate([{ opacity: 0 }, { opacity: 0.9 }], { duration: 200, fill: 'both' })
      }
      d.el.animate([
        { transform: `translate(${d.x}px,${d.y}px) scale(.6)`, opacity: 0.85 },
        { transform: `translate(${tr.left - d.r.left}px,${tr.top - d.r.top}px) scale(${tr.width / d.r.width})`, opacity: extra ? 0 : 1 },
      ], { duration: 640, delay: Math.random() * 180, easing: 'cubic-bezier(.3,1.25,.5,1)', fill: 'both' })
    }
    setTimeout(finish, 640 + 180 + 160)
  }
  const fade = () => {
    dots.forEach((d) => d.el.animate([{ transform: `translate(${d.x}px,${d.y}px) scale(.6)`, opacity: 0.85 }, { transform: `translate(${d.x * 1.3}px,${d.y * 1.3}px) scale(.2)`, opacity: 0 }], { duration: 420, fill: 'both' }))
    setTimeout(finish, 460)
  }
  const poll = () => {
    const h = hero()
    if (h && h !== old && h.isConnected && path().startsWith(target === '/' ? '/' : target)) setTimeout(() => assemble(hero() ?? h), 220)
    else if (performance.now() - t0 > 1400) fade()
    else setTimeout(poll, 50)
  }
  setTimeout(poll, 300)
  return true
}

/** Zeiger-Handler für einen Bereich, in dem seitliches Wischen den Bereich wechselt. */
export function useModeSwipe() {
  const s = useRef({ x: 0, y: 0, on: false, swiped: false })
  const shift = (px: number, anim: boolean) => {
    const h = hero(); if (!h) return
    h.style.transition = anim ? 'transform .25s ease-out' : 'none'
    h.style.transform = px ? `translateX(${px}px)` : ''
  }
  return {
    swiped: s,
    handlers: {
      onPointerDown: (e: RPointerEvent<HTMLElement>) => {
        s.current = { x: e.clientX, y: e.clientY, on: modeIndex() >= 0, swiped: false }
        e.currentTarget.setPointerCapture?.(e.pointerId)
      },
      onPointerMove: (e: RPointerEvent<HTMLElement>) => {
        const c = s.current; if (!c.on) return
        const dx = e.clientX - c.x, dy = e.clientY - c.y
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) shift(dx * 0.35, false)
      },
      onPointerUp: (e: RPointerEvent<HTMLElement>) => {
        const c = s.current; if (!c.on) return
        c.on = false
        const dx = e.clientX - c.x, dy = e.clientY - c.y
        const edge = c.x < 24 || c.x > window.innerWidth - 24
        if (!edge && Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          c.swiped = true
          const ok = modeSwipe(dx < 0 ? 1 : -1)
          if (ok) shift(0, false); else shift(0, true)
        } else shift(0, true)
      },
      onPointerCancel: () => { s.current.on = false; shift(0, true) },
      onClickCapture: (e: RMouseEvent<HTMLElement>) => { if (s.current.swiped) { e.preventDefault(); e.stopPropagation(); s.current.swiped = false } },
    },
  }
}
