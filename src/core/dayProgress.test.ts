import { describe, expect, it } from 'vitest'
import { dayLevel, type DayProgressInput } from './dayProgress'
import { heroLine } from './heroLine'

const base: DayProgressInput = { steps: 0, stepGoal: 10000, waterMl: 0, waterGoal: 2500, dosesDue: 0, dosesTaken: 0 }
const lv = (o: Partial<DayProgressInput> = {}) => dayLevel({ ...base, ...o })

describe('dayLevel', () => {
  it('nothing done is none', () => { expect(lv()).toBe('none') })
  it('all applicable goals reached is full', () => {
    expect(lv({ steps: 10000, waterMl: 2500, dosesDue: 2, dosesTaken: 2 })).toBe('full')
  })
  it('a day without supplements can still be full', () => { expect(lv({ steps: 12000, waterMl: 3000 })).toBe('full') })
  it('half of the work done is part', () => { expect(lv({ steps: 10000 })).toBe('part') })
  it('an average just under half is none, exactly half is part', () => {
    expect(lv({ steps: 4000, waterMl: 1250 })).toBe('none')
    expect(lv({ steps: 5000, waterMl: 1250 })).toBe('part')
  })
  it('one goal reached, the other empty is part (average 0.5)', () => {
    expect(lv({ steps: 10000, waterMl: 0 })).toBe('part')
  })
  it('three goals: one of three reached is none, two of three is part', () => {
    expect(lv({ steps: 10000, dosesDue: 2, dosesTaken: 0 })).toBe('none')
    expect(lv({ steps: 10000, waterMl: 2500, dosesDue: 2, dosesTaken: 0 })).toBe('part')
  })
  it('overshoot of one goal cannot cover a missing one', () => {
    expect(lv({ steps: 99999, waterMl: 0, dosesDue: 2, dosesTaken: 0 })).toBe('none')
  })
  it('overshoot of water cannot cover missing steps or doses either', () => {
    expect(lv({ steps: 0, waterMl: 99999, dosesDue: 2, dosesTaken: 0 })).toBe('none')
  })
  it('doses taken are capped at the doses due', () => {
    expect(lv({ steps: 0, waterMl: 0, dosesDue: 2, dosesTaken: 9 })).toBe('none')
    expect(lv({ steps: 10000, waterMl: 2500, dosesDue: 2, dosesTaken: 9 })).toBe('full')
  })
  it('a water remainder under 100 ml counts as reached', () => {
    expect(lv({ steps: 10000, waterMl: 2401 })).toBe('full')
    expect(lv({ steps: 10000, waterMl: 2400 })).toBe('part')
  })
  it('goals that are zero or missing are not applicable', () => {
    expect(lv({ stepGoal: 0, steps: 50, waterMl: 2500 })).toBe('full')
    expect(lv({ waterGoal: 0, steps: 10000 })).toBe('full')
    expect(lv({ stepGoal: 0, waterGoal: 0, dosesDue: 0 })).toBe('none')
  })
  it('negative or non-finite input never produces a full or part dot', () => {
    expect(lv({ steps: -50 })).toBe('none')
    expect(lv({ steps: NaN, waterMl: 2500 })).toBe('none')
    expect(lv({ waterMl: Infinity })).toBe('none')
  })
})

describe('dayLevel agrees with the hero line', () => {
  it('full exactly when the hero line says everything is done', () => {
    for (const steps of [0, 5000, 9999, 10000, 15000])
      for (const waterMl of [0, 1250, 2399, 2400, 2401, 3000])
        for (const [dosesDue, dosesTaken] of [[0, 0], [2, 0], [2, 1], [2, 2]])
          for (const [stepGoal, waterGoal] of [[10000, 2500], [0, 2500], [10000, 0]]) {
            const i = { steps, stepGoal, waterMl, waterGoal, dosesDue, dosesTaken }
            const hero = heroLine({ ...i, ready: true, isToday: true, hour: 15, fallback: 'FB', sleepGoalMin: 480 })
            const goalsApply = stepGoal > 0 || waterGoal > 0 || dosesDue > 0
            expect(dayLevel(i) === 'full', JSON.stringify(i)).toBe(goalsApply && hero === 'Heute alles geschafft.')
          }
  })
})
