import { useEffect } from 'react'
import { useApp } from './store'

const DURATION_MS = 800 // same as the Backdrop cross-fade between scenes

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const hex = (c: number[]) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')

/** Linear blend of two #rrggbb colours, t clamped to 0..1. */
export function mixHex(a: string, b: string, t: number): string {
  const k = Math.min(1, Math.max(0, t)), x = rgb(a), y = rgb(b)
  return hex(x.map((v, i) => v + (y[i] - v) * k))
}

let shown: string | null = null // colour currently applied, so an interrupted fade restarts from where it is

function apply(color: string) {
  shown = color
  document.documentElement.style.backgroundColor = color
  document.body.style.backgroundColor = color
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color)
}

/**
 * Keeps the strip iOS paints behind the status bar in the exact top colour of the active scene.
 * html, body and <meta name="theme-color"> are tweened together (a meta tag cannot use a CSS transition).
 */
export function useStatusBarColor(target: string) {
  const reduce = useApp((s) => s.settings.reduceMotion)
  useEffect(() => {
    const from = shown
    if (!from || from === target || reduce || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { apply(target); return }
    const t0 = performance.now()
    let raf = 0
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / DURATION_MS)
      apply(mixHex(from, target, 1 - (1 - p) ** 3))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, reduce])
}
