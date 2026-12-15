import { describe, expect, it } from 'vitest'
import { rulerMarks, snapTo } from './ruler'

describe('snapTo', () => {
  it('rounds to the step and stays inside the range', () => {
    expect(snapTo(1234, 100, 5000, 100)).toBe(1200)
    expect(snapTo(30, 100, 5000, 100)).toBe(100)
    expect(snapTo(9999, 100, 5000, 100)).toBe(5000)
    expect(snapTo(260, 50, 1000, 50)).toBe(250)
  })
})

describe('rulerMarks', () => {
  it('marks every tick with its weight', () => {
    const m = rulerMarks(1000, 10, 50, 250)
    expect(m).toHaveLength(101)
    expect(m[0]).toEqual({ at: 0, kind: 'major' })
    expect(m[5]).toEqual({ at: 50, kind: 'mid' })
    expect(m[1].kind).toBe('minor')
    expect(m[25]).toEqual({ at: 250, kind: 'major' })
  })
  it('works for steps: ticks of 100, mid 500, major 1000', () => {
    const m = rulerMarks(5000, 100, 500, 1000)
    expect(m).toHaveLength(51)
    expect(m[10].kind).toBe('major')
    expect(m[5].kind).toBe('mid')
  })
})
