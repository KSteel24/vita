import { blend, contrast, mixOklch, rgba } from './color'
import type { Aura } from '../components/ui/scenes'

const TEXT = '#f7f3ec'

/** Lightest card tint (0.5..0.85) that still lets the text pass AA (4.6, with a little margin) over the aura's mid tones, so bright scenes like lime get a deeper card and dark ones stay airy. */
/** The card's own colour: the scene's deep tone, a notch darker for depth. */
const deep = (a: Aura) => mixOklch(a.c1, '#000000', 0.35)

function cardAlpha(a: Aura): number {
  for (let al = 0.5; al < 0.85; al += 0.02) {
    const card = rgba(deep(a), al)
    if ([a.c2, a.c3].every((under) => contrast(TEXT, blend(card, under)) >= 4.6)) return Math.round(al * 100) / 100
  }
  return 0.85
}

/**
 * The one colour system. Every surface, border, text and glow in the app derives from the scene's aura through these variables,
 * set once on the shell (App.tsx). Components read the variables and never carry colours of their own.
 */
export function themeVars(a: Aura, accent: string): Record<string, string> {
  return {
    '--bg-base': a.edge, '--bg-mid': a.c2, '--bg-highlight': a.c4, '--bg-shadow': a.core,
    '--surface-primary': rgba(deep(a), cardAlpha(a)), '--surface-secondary': rgba(deep(a), Math.round(cardAlpha(a) * 40) / 100), '--surface-strong': 'rgba(255,255,255,.14)', '--surface-field': 'rgba(255,255,255,.1)',
    '--text-primary': TEXT, '--text-secondary': 'rgba(247,243,236,.76)', '--text-tertiary': 'rgba(247,243,236,.58)',
    '--accent': accent, '--border': 'rgba(255,255,255,.2)', '--border-strong': 'rgba(255,255,255,.4)', '--glow': rgba(a.c4, 0.55),
    '--tint': deep(a),
  }
}
