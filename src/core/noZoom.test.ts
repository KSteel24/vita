import { describe, expect, it } from 'vitest'
import { lockZoom } from './noZoom'

type Handler = (e: { type: string; touches?: unknown[]; preventDefault: () => void }) => void
function fakeDoc() {
  const h: Record<string, Handler[]> = {}
  return { h, addEventListener: (t: string, fn: Handler) => { (h[t] ??= []).push(fn) } }
}
const fire = (d: ReturnType<typeof fakeDoc>, type: string, touches?: unknown[]) => {
  let prevented = false
  d.h[type]?.forEach((fn) => fn({ type, touches, preventDefault: () => { prevented = true } }))
  return prevented
}

describe('lockZoom', () => {
  it('blocks the iOS pinch gesture events', () => {
    const d = fakeDoc(); lockZoom(d)
    for (const t of ['gesturestart', 'gesturechange', 'gestureend']) expect(fire(d, t)).toBe(true)
  })
  it('blocks multi-touch moves but lets one-finger scrolling through', () => {
    const d = fakeDoc(); lockZoom(d)
    expect(fire(d, 'touchmove', [{}, {}])).toBe(true)
    expect(fire(d, 'touchmove', [{}])).toBe(false)
  })
})
