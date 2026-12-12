import { describe, expect, it } from 'vitest'
import { heroAction, type ActionInput } from './heroAction'
import { heroLine } from './heroLine'

const base: ActionInput = { ready: true, isToday: true, hour: 15, waterMl: 0, waterGoal: 2800, glassMl: 250, sleepStart: null }
const act = (o: Partial<ActionInput> = {}) => heroAction({ ...base, ...o })

describe('heroAction: water', () => {
  it('offers one glass when water is open from 10 h on', () => { expect(act()).toEqual({ kind: 'water', ml: 250 }) })
  it('not before 10 h', () => { expect(act({ hour: 9 })).toBeNull(); expect(act({ hour: 10 })).toEqual({ kind: 'water', ml: 250 }) })
  it('uses the configured glass size', () => { expect(act({ glassMl: 330 })).toEqual({ kind: 'water', ml: 330 }) })
  it('offers only what is left when less than a glass remains, rounded up to 50 ml', () => {
    expect(act({ waterMl: 2601 })).toEqual({ kind: 'water', ml: 200 })
    expect(act({ waterMl: 2700 })).toEqual({ kind: 'water', ml: 100 })
  })
  it('the remainder is rounded up, never down, to the next 50 ml', () => {
    expect(act({ waterMl: 2680 })).toEqual({ kind: 'water', ml: 150 })
    expect(act({ waterMl: 2650 })).toEqual({ kind: 'water', ml: 150 })
  })
  it('no chip once the goal is reached or less than 100 ml is left', () => {
    expect(act({ waterMl: 2800 })).toBeNull()
    expect(act({ waterMl: 2701 })).toBeNull()
    expect(act({ waterMl: 9999 })).toBeNull()
  })
  it('no chip without a water goal', () => { expect(act({ waterGoal: 0 })).toBeNull() })
  it('a glass of zero or less is not offered', () => { expect(act({ glassMl: 0 })).toBeNull(); expect(act({ glassMl: -5 })).toBeNull() })
})

describe('heroAction: sleep', () => {
  it('evening without a started night offers "Gute Nacht"', () => { expect(act({ hour: 21 })).toEqual({ kind: 'sleep-start' }) })
  it('evening bedtime wins over open water', () => {
    expect(act({ hour: 22, waterMl: 0 })).toEqual({ kind: 'sleep-start' })
    expect(act({ hour: 20, waterMl: 0 })).toEqual({ kind: 'water', ml: 250 })
  })
  it('evening with all water done still offers "Gute Nacht"', () => { expect(act({ hour: 22, waterMl: 2800 })).toEqual({ kind: 'sleep-start' }) })
  it('a started night offers "Guten Morgen" until noon', () => {
    expect(act({ hour: 7, sleepStart: 1 })).toEqual({ kind: 'sleep-end' })
    expect(act({ hour: 11, sleepStart: 1 })).toEqual({ kind: 'sleep-end' })
  })
  it('a started night never offers a second "Gute Nacht" and a stale one gives no chip after noon', () => {
    expect(act({ hour: 22, sleepStart: 1 })).toBeNull()
    expect(act({ hour: 12, sleepStart: 1 })).toBeNull()
  })
  it('a started night in the morning wins over water', () => { expect(act({ hour: 10, sleepStart: 1, waterMl: 0 })).toEqual({ kind: 'sleep-end' }) })
})

describe('heroAction: gates and robustness', () => {
  it('nothing while loading or on a past day', () => {
    expect(act({ ready: false })).toBeNull()
    expect(act({ isToday: false })).toBeNull()
  })
  it('non-finite input gives no chip', () => {
    expect(act({ hour: NaN })).toBeNull()
    expect(act({ waterMl: NaN })).toBeNull()
    expect(act({ glassMl: Infinity })).toBeNull()
  })
  it('the water chip appears exactly when the hero line would talk about water or steps are done', () => {
    for (const waterMl of [0, 1250, 2699, 2700, 2701, 2800, 3000]) {
      const open = 2800 - waterMl >= 100
      const a = act({ waterMl, hour: 15 })
      expect(a?.kind === 'water', String(waterMl)).toBe(open)
      const hero = heroLine({ ready: true, isToday: true, hour: 15, fallback: 'FB', steps: 10000, stepGoal: 10000, waterMl, waterGoal: 2800, dosesDue: 0, dosesTaken: 0, sleepGoalMin: 480 })
      expect(hero.includes('Wasser'), String(waterMl)).toBe(open)
    }
  })
})
