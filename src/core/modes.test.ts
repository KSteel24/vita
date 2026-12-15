import { describe, expect, it } from 'vitest'
import { ITEMS, SUB } from '../components/ui/NavBar'
import { MODES } from './modes'

describe('modes', () => {
  it('the navigation and the swipe order list the same areas in the same order', () => {
    expect(ITEMS.map((i) => i.to)).toEqual([...MODES])
  })
  it('steps is a mode of its own, the fourth item', () => {
    expect(MODES[0]).toBe('/')
    expect(MODES[3]).toBe('/steps')
    expect(SUB['/steps']).toBeUndefined()
  })
  it('sub pages point at an existing tab', () => {
    for (const [p, s] of Object.entries(SUB)) expect(s.tab, p).toBeLessThan(MODES.length)
    expect(SUB['/settings'].tab).toBe(MODES.indexOf('/profile'))
    expect(SUB['/activity'].tab).toBe(MODES.indexOf('/steps'))
  })
})
