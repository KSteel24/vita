/** Rounds to the nearest multiple of `step` and keeps the result inside [min, max]. */
export const snapTo = (n: number, min: number, max: number, step: number) => Math.max(min, Math.min(max, Math.round(n / step) * step))

export type RulerMark = { at: number; kind: 'major' | 'mid' | 'minor' }

/** Tick marks of the ruler from 0 to max: one per `tick`, heavier at every `mid` and `major` multiple. */
export function rulerMarks(max: number, tick: number, mid: number, major: number): RulerMark[] {
  return Array.from({ length: Math.floor(max / tick) + 1 }, (_, i) => {
    const at = i * tick
    return { at, kind: at % major === 0 ? 'major' : at % mid === 0 ? 'mid' : 'minor' }
  })
}
