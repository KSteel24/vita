import { WATER_TOLERANCE_ML } from './heroLine'

/** Level of one day for the dot under the weekday: shape, not colour, carries the meaning. */
export type DayLevel = 'full' | 'part' | 'none'

export interface DayProgressInput {
  steps: number
  stepGoal: number
  waterMl: number
  waterGoal: number
  dosesDue: number
  dosesTaken: number
}

/**
 * full = every goal that applies to the day is reached (the same rule as the hero line "Heute alles geschafft.").
 * part = the goals reached on average at least half. Goals with no target (0) or no doses due do not apply.
 * Sleep and calories are left out: sleep belongs to the night before, calories are a budget, not a target to reach.
 */
export function dayLevel(i: DayProgressInput): DayLevel {
  const all = [i.steps, i.stepGoal, i.waterMl, i.waterGoal, i.dosesDue, i.dosesTaken]
  if (all.some((n) => !Number.isFinite(n) || n < 0)) return 'none'

  const parts: { frac: number; reached: boolean }[] = []
  if (i.stepGoal > 0) {
    const frac = Math.min(1, i.steps / i.stepGoal)
    parts.push({ frac, reached: i.steps >= i.stepGoal })
  }
  if (i.waterGoal > 0) {
    const frac = Math.min(1, i.waterMl / i.waterGoal)
    parts.push({ frac, reached: i.waterGoal - i.waterMl < WATER_TOLERANCE_ML })
  }
  if (i.dosesDue > 0) {
    const frac = Math.min(1, i.dosesTaken / i.dosesDue)
    parts.push({ frac, reached: i.dosesTaken >= i.dosesDue })
  }
  if (parts.length === 0) return 'none'
  if (parts.every((p) => p.reached)) return 'full'
  const mean = parts.reduce((a, p) => a + p.frac, 0) / parts.length
  return mean >= 0.5 ? 'part' : 'none'
}
