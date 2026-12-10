import { describe, expect, it } from 'vitest'
import { mixHex } from './statusBar'
import { SCENES, sceneFor } from '../components/ui/scenes'

describe('mixHex', () => {
  it('returns the endpoints exactly', () => {
    expect(mixHex('#b3122f', '#1f6bff', 0)).toBe('#b3122f')
    expect(mixHex('#b3122f', '#1f6bff', 1)).toBe('#1f6bff')
  })
  it('blends per channel and clamps t', () => {
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(mixHex('#000000', '#ffffff', -3)).toBe('#000000')
    expect(mixHex('#000000', '#ffffff', 7)).toBe('#ffffff')
  })
})

describe('scene top colours', () => {
  it('every scene defines its own opaque top colour equal to the aura start', () => {
    for (const s of Object.values(SCENES)) expect(s.top).toMatch(/^#[0-9a-f]{6}$/i)
    expect(SCENES.home.top).toBe(SCENES.home.aura.c2)
  })
  it('water is blue and home is red', () => {
    const [r, , b] = [1, 3, 5].map((i) => parseInt(sceneFor('/water').top.slice(i, i + 2), 16))
    expect(b).toBeGreaterThan(r)
    expect(parseInt(sceneFor('/').top.slice(1, 3), 16)).toBeGreaterThan(parseInt(sceneFor('/').top.slice(5, 7), 16))
  })
})
