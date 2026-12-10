import { describe, expect, it } from 'vitest'
import { blend, chroma, cancelWhiteVeil, mixAura, mixOklch } from './color'
import { SCENES } from '../components/ui/scenes'

const GOLD = '#c98a14', VIOLET = '#5a34d6'

describe('mixOklch', () => {
  it('returns the endpoints exactly', () => {
    expect(mixOklch(GOLD, VIOLET, 0)).toBe(GOLD)
    expect(mixOklch(GOLD, VIOLET, 1)).toBe(VIOLET)
    expect(mixOklch(GOLD, VIOLET, -2)).toBe(GOLD)
    expect(mixOklch(GOLD, VIOLET, 9)).toBe(VIOLET)
  })
  it('keeps colours vivid in the middle (no grey dip)', () => {
    const mid = mixOklch(GOLD, VIOLET, 0.5)
    expect(chroma(mid)).toBeGreaterThan(Math.min(chroma(GOLD), chroma(VIOLET)) * 0.85)
  })
  it('a plain sRGB average would be much greyer than the OKLCH mix', () => {
    const avg = '#' + [1, 3, 5].map((i) => Math.round((parseInt(GOLD.slice(i, i + 2), 16) + parseInt(VIOLET.slice(i, i + 2), 16)) / 2).toString(16).padStart(2, '0')).join('')
    expect(chroma(mixOklch(GOLD, VIOLET, 0.5))).toBeGreaterThan(chroma(avg) * 1.4)
  })
  it('handles near-neutral colours without NaN', () => {
    expect(mixOklch('#000000', VIOLET, 0.4)).toMatch(/^#[0-9a-f]{6}$/)
    expect(mixOklch('#808080', '#808080', 0.5)).toBe('#808080')
  })
})

describe('mixAura', () => {
  it('mixes all six stops and matches the endpoints', () => {
    const a = SCENES.profile.aura, b = SCENES.sleep.aura
    expect(mixAura(a, b, 0)).toEqual(a)
    expect(mixAura(a, b, 1)).toEqual(b)
    expect(Object.keys(mixAura(a, b, 0.5)).sort()).toEqual(['c1', 'c2', 'c3', 'c4', 'core', 'edge'])
  })
})

describe('scenes', () => {
  it('content pages (profile world) have no near-black core, so glass cards stay clean', () => {
    const lum = (h: string) => [1, 3, 5].reduce((s, i) => s + parseInt(h.slice(i, i + 2), 16), 0) / 3
    expect(lum(SCENES.profile.aura.core)).toBeGreaterThan(60)
  })
})

describe('cancelWhiteVeil', () => {
  it('is the colour that a 10% white veil turns back into the input', () => {
    expect(cancelWhiteVeil(VIOLET, 0.1)).toBe('#481dd1')
    for (const c of [VIOLET, '#1f6bff', '#e8463a', '#7a4a3a']) {
      const back = blend('rgba(255,255,255,0.1)', cancelWhiteVeil(c, 0.1))
      const d = [1, 3, 5].map((i) => Math.abs(parseInt(back.slice(i, i + 2), 16) - parseInt(c.slice(i, i + 2), 16)))
      expect(Math.max(...d)).toBeLessThanOrEqual(1)
    }
  })
  it('clamps at black', () => { expect(cancelWhiteVeil('#000000', 0.1)).toBe('#000000') })
})
