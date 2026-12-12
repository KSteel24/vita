/**
 * The line on the home screen: one short sentence built from today's numbers, or the daily quote.
 * Pure and locale-independent (no Intl), so it can be tested exactly and never depends on the device.
 * Wording is neutral on purpose: it says what is left, never what was missed.
 */
export interface HeroInput {
  /** False until IndexedDB answered: the quote stays, so no wrong "10.000 steps left" flashes up. */
  ready: boolean
  /** Only today gets a hint; a past day (Rückblick) keeps the quote. */
  isToday: boolean
  /** Local hour 0..23. */
  hour: number
  fallback: string
  steps: number
  stepGoal: number
  waterMl: number
  waterGoal: number
  dosesDue: number
  dosesTaken: number
  sleepGoalMin: number
  /** True while "Gute Nacht" was tapped and the night has not been saved yet. */
  sleeping?: boolean
}

const STEP_HINT_FROM = 12
const CARE_HINT_FROM = 10
const BEDTIME_FROM = 21
/** Under this remainder a goal counts as reached: "Noch 40 ml" is noise, not a task. */
export const WATER_TOLERANCE_ML = 100

const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

function sleepGoalText(min: number): string {
  const h = Math.floor(min / 60)
  const m = Math.round(min % 60)
  return m === 0 ? String(h) : `${h}:${String(m).padStart(2, '0')}`
}

function waterText(ml: number): string {
  const rounded = Math.ceil(ml / 50) * 50
  if (rounded < 1000) return `${rounded} ml`
  const l = String(rounded / 1000).replace('.', ',')
  return `${l} l`
}

export function heroLine(i: HeroInput): string {
  const nums = [i.hour, i.steps, i.stepGoal, i.waterMl, i.waterGoal, i.dosesDue, i.dosesTaken, i.sleepGoalMin]
  if (!i.ready || !i.isToday || nums.some((n) => !Number.isFinite(n))) return i.fallback

  const stepsLeft = i.stepGoal > 0 ? Math.max(0, Math.ceil(i.stepGoal - i.steps)) : 0
  const waterLeft = i.waterGoal > 0 ? Math.max(0, i.waterGoal - i.waterMl) : 0
  const waterOpen = waterLeft >= WATER_TOLERANCE_ML
  const dosesOpen = Math.max(0, i.dosesDue - i.dosesTaken)

  if (stepsLeft === 0 && !waterOpen && dosesOpen === 0) return 'Heute alles geschafft.'
  if (i.hour >= BEDTIME_FROM && i.sleeping) return 'Gute Nacht. Schlaf gut.'
  if (i.hour >= BEDTIME_FROM && i.sleepGoalMin > 0) return `Bald ins Bett. Ziel: ${sleepGoalText(i.sleepGoalMin)} Std.`
  if (i.hour >= STEP_HINT_FROM && stepsLeft > 0) return `Noch ${thousands(stepsLeft)} ${stepsLeft === 1 ? 'Schritt' : 'Schritte'} bis zum Ziel.`
  if (i.hour >= CARE_HINT_FROM && dosesOpen > 0) return `Noch ${dosesOpen} ${dosesOpen === 1 ? 'Einnahme' : 'Einnahmen'} offen.`
  if (i.hour >= CARE_HINT_FROM && waterOpen) return `Noch ${waterText(waterLeft)} Wasser.`
  return i.fallback
}
