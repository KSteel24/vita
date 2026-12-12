import { describe, expect, it } from 'vitest'
import { missingGlyphs } from '../components/ui/Studio'
import { heroLine, type HeroInput } from './heroLine'

const base: HeroInput = {
  ready: true, isToday: true, hour: 15, fallback: 'FALLBACK',
  steps: 0, stepGoal: 10000, waterMl: 0, waterGoal: 2500,
  dosesDue: 0, dosesTaken: 0, sleepGoalMin: 480,
}
const line = (o: Partial<HeroInput> = {}) => heroLine({ ...base, ...o })
const done: Partial<HeroInput> = { steps: 10000, waterMl: 2500, dosesDue: 2, dosesTaken: 2 }

describe('heroLine: fallback', () => {
  it('keeps the quote while data is loading', () => { expect(line({ ready: false })).toBe('FALLBACK') })
  it('keeps the quote when looking at a past day', () => { expect(line({ isToday: false })).toBe('FALLBACK') })
  it('keeps the quote in the morning', () => { expect(line({ hour: 8 })).toBe('FALLBACK') })
  it('keeps the quote before the first hint hour even when nothing is done', () => { expect(line({ hour: 9 })).toBe('FALLBACK') })
})

describe('heroLine: priorities', () => {
  it('all goals reached wins over everything', () => { expect(line({ ...done, hour: 22 })).toBe('Heute alles geschafft.') })
  it('all goals reached without supplements still counts', () => {
    expect(line({ steps: 10000, waterMl: 2500, dosesDue: 0 })).toBe('Heute alles geschafft.')
  })
  it('evening: bedtime hint with the sleep goal', () => { expect(line({ hour: 21 })).toBe('Bald ins Bett. Ziel: 8 Std.') })
  it('evening: sleep goal with minutes', () => { expect(line({ hour: 22, sleepGoalMin: 450 })).toBe('Bald ins Bett. Ziel: 7:30 Std.') })
  it('afternoon: remaining steps come first', () => { expect(line({ steps: 7660, dosesDue: 1 })).toBe('Noch 2.340 Schritte bis zum Ziel.') })
  it('steps are formatted without locale support', () => { expect(line({ steps: 0 })).toBe('Noch 10.000 Schritte bis zum Ziel.') })
  it('one step left uses the singular', () => { expect(line({ steps: 9999 })).toBe('Noch 1 Schritt bis zum Ziel.') })
  it('supplements before water once steps are done', () => {
    expect(line({ steps: 10000, dosesDue: 3, dosesTaken: 1 })).toBe('Noch 2 Einnahmen offen.')
  })
  it('one supplement dose left uses the singular', () => {
    expect(line({ steps: 10000, dosesDue: 3, dosesTaken: 2 })).toBe('Noch 1 Einnahme offen.')
  })
  it('water when only water is open', () => {
    expect(line({ steps: 10000, waterMl: 1750 })).toBe('Noch 750 ml Wasser.')
  })
  it('water is shown in liters from one liter on', () => {
    expect(line({ steps: 10000, waterMl: 500 })).toBe('Noch 2 l Wasser.')
    expect(line({ steps: 10000, waterMl: 1000 })).toBe('Noch 1,5 l Wasser.')
  })
  it('water is rounded up to 50 ml', () => { expect(line({ steps: 10000, waterMl: 2201 })).toBe('Noch 300 ml Wasser.') })
  it('a trivial water remainder (under 100 ml) counts as done', () => {
    expect(line({ steps: 10000, waterMl: 2460, dosesDue: 1, dosesTaken: 1 })).toBe('Heute alles geschafft.')
  })
  it('a tiny water remainder alone does not trigger a hint', () => {
    expect(line({ steps: 10000, waterMl: 2460, dosesDue: 0, hour: 15 })).not.toMatch(/Wasser/)
  })
})

describe('heroLine: boundaries', () => {
  const water = (waterMl: number) => line({ steps: 10000, waterMl })
  it('a water remainder of 99 ml counts as done, exactly 100 ml is still open', () => {
    expect(water(2401)).toBe('Heute alles geschafft.')
    expect(water(2400)).toBe('Noch 100 ml Wasser.')
  })
  it('a remainder of 60 ml is within tolerance', () => { expect(water(2440)).toBe('Heute alles geschafft.') })
  it('water is always rounded up to the next 50 ml', () => {
    expect(water(2240)).toBe('Noch 300 ml Wasser.')
    expect(water(2260)).toBe('Noch 250 ml Wasser.')
  })
  it('sleep goal minutes keep their leading zero', () => {
    expect(line({ hour: 22, sleepGoalMin: 425 })).toBe('Bald ins Bett. Ziel: 7:05 Std.')
  })
  it('no sleep goal set: no bedtime hint, the other hints stay', () => {
    expect(line({ hour: 22, sleepGoalMin: 0 })).toBe('Noch 10.000 Schritte bis zum Ziel.')
  })
})

describe('heroLine: a night that is already running', () => {
  it('says good night instead of "bald ins Bett" from 21 h', () => {
    expect(line({ hour: 22, sleeping: true })).toBe('Gute Nacht. Schlaf gut.')
    expect(line({ hour: 21, sleeping: true })).toBe('Gute Nacht. Schlaf gut.')
  })
  it('does not change anything before 21 h or when not sleeping', () => {
    expect(line({ hour: 20, sleeping: true })).toBe('Noch 10.000 Schritte bis zum Ziel.')
    expect(line({ hour: 22, sleeping: false })).toBe('Bald ins Bett. Ziel: 8 Std.')
    expect(line({ hour: 22 })).toBe('Bald ins Bett. Ziel: 8 Std.')
  })
  it('all goals reached still wins', () => { expect(line({ ...done, hour: 22, sleeping: true })).toBe('Heute alles geschafft.') })
  it('a missing sleep goal does not matter while sleeping', () => {
    expect(line({ hour: 22, sleeping: true, sleepGoalMin: 0 })).toBe('Gute Nacht. Schlaf gut.')
  })
})

describe('heroLine: time gates', () => {
  it('steps hint starts at noon', () => {
    expect(line({ hour: 11, waterMl: 2500 })).toBe('FALLBACK')
    expect(line({ hour: 12, waterMl: 2500 })).toBe('Noch 10.000 Schritte bis zum Ziel.')
  })
  it('water and supplement hints start at 10 when steps are done', () => {
    const o = { steps: 10000, waterMl: 1000, dosesDue: 2, dosesTaken: 0 }
    expect(line({ ...o, hour: 9 })).toBe('FALLBACK')
    expect(line({ ...o, hour: 10 })).toBe('Noch 2 Einnahmen offen.')
  })
  it('bedtime hint wins from 21 h even with open goals', () => {
    expect(line({ hour: 20 })).toBe('Noch 10.000 Schritte bis zum Ziel.')
    expect(line({ hour: 21 })).toBe('Bald ins Bett. Ziel: 8 Std.')
  })
  it('all done in the morning is celebrated', () => { expect(line({ ...done, hour: 9 })).toBe('Heute alles geschafft.') })
})

describe('heroLine: robustness', () => {
  it('a zero or negative step goal is not applicable', () => {
    expect(line({ stepGoal: 0, steps: 5, waterMl: 2500 })).toBe('Heute alles geschafft.')
    expect(line({ stepGoal: -5, steps: 5, waterMl: 0 })).toBe('Noch 2,5 l Wasser.')
  })
  it('a zero water goal is not applicable', () => {
    expect(line({ waterGoal: 0, steps: 10000 })).toBe('Heute alles geschafft.')
  })
  it('handles overshoot and NaN input without producing garbage', () => {
    expect(line({ steps: 99999, waterMl: 99999, dosesDue: 0 })).toBe('Heute alles geschafft.')
    expect(line({ steps: NaN })).toBe('FALLBACK')
  })
  it('more doses taken than due is fine', () => { expect(line({ ...done, dosesTaken: 5 })).toBe('Heute alles geschafft.') })
  it('wording is neutral: never blames', () => {
    const all = [line({ hour: 21 }), line(), line({ steps: 10000, dosesDue: 2 }), line({ steps: 10000, waterMl: 100 })]
    for (const l of all) expect(l).not.toMatch(/nicht|versäumt|verpasst|zu wenig|faul|schlecht/i)
  })
})

describe('heroLine: dot-matrix safe', () => {
  it('every possible output has a glyph for every character and fits three lines', () => {
    const samples = new Set<string>()
    for (const hour of [8, 10, 12, 15, 21, 23]) {
      for (const steps of [0, 1, 9999, 2340, 10000]) {
        for (const waterMl of [0, 500, 1000, 2201, 2500]) {
          for (const dosesTaken of [0, 1, 2]) {
            for (const sleepGoalMin of [360, 450, 480, 540]) {
              samples.add(line({ hour, steps, waterMl, dosesDue: 2, dosesTaken, sleepGoalMin }))
            }
          }
        }
      }
    }
    expect(samples.size).toBeGreaterThan(8)
    for (const s of samples) {
      expect(missingGlyphs(s), s).toEqual([])
      expect(s.length, s).toBeLessThanOrEqual(40)
    }
  })
})
