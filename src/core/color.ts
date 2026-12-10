import type { Aura } from '../components/ui/scenes'

/* sRGB <-> OKLab (Björn Ottosson). OKLCH keeps lightness and chroma steady while the hue sweeps,
   so gold -> violet passes through rich colours instead of dipping into grey like a plain RGB mix. */
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const gam = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

function toLch(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI]
}

function fromLch(L: number, C: number, H: number): string {
  const A = C * Math.cos((H * Math.PI) / 180), B = C * Math.sin((H * Math.PI) / 180)
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
  return '#' + rgb.map((v) => Math.round(clamp01(gam(clamp01(v))) * 255).toString(16).padStart(2, '0')).join('')
}

/** OKLCH chroma of a #rrggbb colour (0 = grey). */
export const chroma = (hex: string) => toLch(hex)[1]

/** Mixes two #rrggbb colours in OKLCH along the shorter hue arc. t is clamped; t<=0 and t>=1 return the inputs untouched. */
export function mixOklch(a: string, b: string, t: number): string {
  if (t <= 0 || a === b) return a
  if (t >= 1) return b
  const [L1, C1, H1] = toLch(a), [L2, C2, H2] = toLch(b)
  // a near-neutral colour has no meaningful hue: borrow the other one
  const h1 = C1 < 0.02 ? H2 : H1, h2 = C2 < 0.02 ? H1 : H2
  let d = h2 - h1
  if (d > 180) d -= 360
  else if (d < -180) d += 360
  return fromLch(L1 + (L2 - L1) * t, C1 + (C2 - C1) * t, h1 + d * t)
}

export function mixAura(a: Aura, b: Aura, t: number): Aura {
  return { core: mixOklch(a.core, b.core, t), c1: mixOklch(a.c1, b.c1, t), c2: mixOklch(a.c2, b.c2, t), c3: mixOklch(a.c3, b.c3, t), c4: mixOklch(a.c4, b.c4, t), edge: mixOklch(a.edge, b.edge, t) }
}

/** '#rrggbb' + alpha -> 'rgba(r,g,b,a)' */
export function rgba(hex: string, a: number): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return `rgba(${r},${g},${b},${a})`
}

/** Composites an 'rgba(r,g,b,a)' (or #rrggbb) colour over an opaque #rrggbb background. */
export function blend(fg: string, bg: string): string {
  const m = fg.match(/rgba?\(([^)]+)\)/)
  const [r, g, b, a = 1] = m ? m[1].split(',').map(Number) : [...[1, 3, 5].map((i) => parseInt(fg.slice(i, i + 2), 16)), 1]
  const base = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16))
  return '#' + [r, g, b].map((v, i) => Math.round(v * a + base[i] * (1 - a)).toString(16).padStart(2, '0')).join('')
}

/** WCAG 2.x contrast ratio between two opaque #rrggbb colours. */
export function contrast(a: string, b: string): number {
  const L = (h: string) => { const [r, g, bl] = [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255)); return 0.2126 * r + 0.7152 * g + 0.0722 * bl }
  const [x, y] = [L(a), L(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** The colour that turns into `hex` after a white veil of the given alpha is drawn over it (clamped at 0). Cancels the hairline iOS draws at the status strip's edge. */
export function cancelWhiteVeil(hex: string, alpha: number): string {
  const ch = [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round((parseInt(hex.slice(i, i + 2), 16) - 255 * alpha) / (1 - alpha)))))
  return '#' + ch.map((v) => v.toString(16).padStart(2, '0')).join('')
}
