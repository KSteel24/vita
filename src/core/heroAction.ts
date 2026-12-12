import { WATER_TOLERANCE_ML } from './heroLine'

/** The one-tap action under the hero line. Pure rules; writing the data is the caller's job. */
export type HeroAction =
  | { kind: 'water'; ml: number }
  | { kind: 'sleep-start' }
  | { kind: 'sleep-end' }

export interface ActionInput {
  ready: boolean
  isToday: boolean
  /** Local hour 0..23. */
  hour: number
  waterMl: number
  waterGoal: number
  glassMl: number
  /** Timestamp of "Gute Nacht" while a night is running, else null. */
  sleepStart: number | null
}

const CARE_FROM = 10
const BEDTIME_FROM = 21
const MORNING_UNTIL = 12

/**
 * Priority: a running night ("Guten Morgen" until noon) > bedtime ("Gute Nacht" from 21 h) > one glass of water.
 * Water offers a glass, or only what is left (rounded up to 50 ml) when less than a glass remains.
 */
export function heroAction(i: ActionInput): HeroAction | null {
  if (!i.ready || !i.isToday) return null
  if (![i.hour, i.waterMl, i.waterGoal, i.glassMl].every(Number.isFinite)) return null

  if (i.sleepStart != null) return i.hour < MORNING_UNTIL ? { kind: 'sleep-end' } : null
  if (i.hour >= BEDTIME_FROM) return { kind: 'sleep-start' }

  const left = i.waterGoal > 0 ? Math.max(0, i.waterGoal - i.waterMl) : 0
  if (i.hour >= CARE_FROM && left >= WATER_TOLERANCE_ML && i.glassMl > 0) {
    return { kind: 'water', ml: Math.min(i.glassMl, Math.ceil(left / 50) * 50) }
  }
  return null
}
