import { describe, expect, it } from 'vitest'
import { blend, contrast } from './color'
import { themeVars } from './tokens'
import { SCENES } from '../components/ui/scenes'

const NAMES = ['--bg-base', '--bg-highlight', '--bg-shadow', '--surface-primary', '--surface-secondary', '--text-primary', '--text-secondary', '--accent', '--border', '--glow']

describe('theme tokens', () => {
  it('every scene yields the full named token set', () => {
    for (const s of Object.values(SCENES)) {
      const v = themeVars(s.aura, s.accent)
      for (const n of NAMES) expect(v[n], `${s.id} ${n}`).toBeTruthy()
    }
  })
  it('background tokens come straight from the aura', () => {
    const s = SCENES.water, v = themeVars(s.aura, s.accent)
    expect(v['--bg-base']).toBe(s.aura.edge)
    expect(v['--bg-highlight']).toBe(s.aura.c4)
    expect(v['--bg-shadow']).toBe(s.aura.core)
  })
  it('primary text on a card meets WCAG AA (4.5:1) over the aura mid tones, in every scene', () => {
    for (const s of Object.values(SCENES)) {
      const v = themeVars(s.aura, s.accent)
      for (const under of [s.aura.c2, s.aura.c3]) {
        const card = blend(v['--surface-primary'], under)
        expect(contrast(v['--text-primary'], card), `${s.id} über ${under}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})

describe('blend and contrast helpers', () => {
  it('blend composites rgba over a hex colour', () => {
    expect(blend('rgba(0,0,0,0.5)', '#ffffff')).toBe('#808080')
    expect(blend('rgba(255,0,0,1)', '#00ff00')).toBe('#ff0000')
  })
  it('contrast follows WCAG: black on white is 21', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 0)
    expect(contrast('#777777', '#777777')).toBeCloseTo(1, 5)
  })
})
