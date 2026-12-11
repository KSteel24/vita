import { AnimatePresence, animate, m } from 'framer-motion'
import { ChevronDown, Plus, Undo2 } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { haptic } from '../../core/haptics'
import { useModeSwipe } from '../../core/modeSwipe'
import { rulerMarks, snapTo } from '../../core/ruler'
import { useApp } from '../../core/store'

/* VITA Studio: the parts of the visual language. Black stage on top, light surface below.
   Data is shown as instruments: orbit dots, living blob and dot-matrix numerals. */

const EASE = [0.22, 1, 0.36, 1] as const
const clamp = (v: number) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0))

export function useReduced() {
  const s = useApp((x) => x.settings.reduceMotion)
  return s || (typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

/** Animates 0..1 towards `target`, returns the live value. Jumps with reduced motion. */
export function useTween(target: number, duration = 1.2) {
  const reduced = useReduced()
  const t = clamp(target)
  const [v, setV] = useState(reduced ? t : 0)
  const from = useRef(reduced ? t : 0)
  useEffect(() => {
    if (reduced) { from.current = t; setV(t); return }
    const c = animate(from.current, t, { duration, ease: EASE, onUpdate: (x) => { from.current = x; setV(x) } })
    return () => c.stop()
  }, [t, reduced, duration])
  return v
}

/* ── Dot-matrix numerals ─────────────────────────────────────── */
const G: Record<string, string[]> = {
  '0': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ':': ['0', '0', '1', '0', '1', '0', '0'],
  '.': ['0', '0', '0', '0', '0', '0', '1'],
  ',': ['0', '0', '0', '0', '0', '1', '1'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '-': ['0000', '0000', '0000', '1111', '0000', '0000', '0000'],
  ' ': ['00', '00', '00', '00', '00', '00', '00'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  'Ä': ['01010', '00000', '01110', '10001', '11111', '10001', '10001'],
  'Ö': ['01010', '00000', '01110', '10001', '10001', '10001', '01110'],
  'Ü': ['01010', '00000', '10001', '10001', '10001', '10001', '01110'],
  '!': ['1', '1', '1', '1', '1', '0', '1'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
}

export function DotNumber({ text, height = 64, color = 'currentColor', label }: { text: string; height?: number; color?: string; label?: string }) {
  const p = height / 7
  const cells = useMemo(() => {
    const out: { x: number; y: number }[] = []
    let col = 0
    for (const ch of text) {
      const g = G[ch] ?? G[' ']
      g.forEach((row, y) => [...row].forEach((c, x) => { if (c === '1') out.push({ x: col + x, y }) }))
      col += g[0].length + 1
    }
    return { dots: out, cols: Math.max(1, col - 1) }
  }, [text])
  return (
    <span role="img" aria-label={label ?? text} className="inline-block leading-none">
      <svg width={cells.cols * p} height={height} viewBox={`0 0 ${cells.cols * p} ${height}`} aria-hidden="true" data-dots="" style={{ display: 'block', overflow: 'visible' }}>
        {cells.dots.map((d, i) => <circle key={i} cx={d.x * p + p / 2} cy={d.y * p + p / 2} r={p * 0.36} fill={color} />)}
      </svg>
    </span>
  )
}

/** Characters of `text` (upper-cased) that have no dot-matrix glyph. */
export const missingGlyphs = (text: string) => [...new Set([...text.toUpperCase()].filter((ch) => !G[ch]))]

/** Dot-matrix text on several lines (upper case, word-wrapped), one SVG so the pixel swarm treats it like any other hero number. */
export function DotText({ text, maxWidth = 318, maxCols = 70, maxDot = 5.4, color = 'currentColor' }: { text: string; maxWidth?: number; maxCols?: number; maxDot?: number; color?: string }) {
  const reduced = useReduced()
  const lay = useMemo(() => {
    const width = (s: string) => { let c = -1; for (const ch of s) c += (G[ch] ?? G[' '])[0].length + 1; return Math.max(c, 0) }
    const lines: string[] = []
    let cur = ''
    for (const w of text.toUpperCase().split(/\s+/).filter(Boolean)) {
      const next = cur ? `${cur} ${w}` : w
      if (cur && width(next) > maxCols) { lines.push(cur); cur = w } else cur = next
    }
    if (cur) lines.push(cur)
    const cols = Math.max(1, ...lines.map(width))
    const dots: { x: number; y: number }[] = []
    lines.forEach((ln, li) => {
      let col = Math.floor((cols - width(ln)) / 2)
      for (const ch of ln) {
        const g = G[ch] ?? G[' ']
        g.forEach((row, y) => [...row].forEach((c, x) => { if (c === '1') dots.push({ x: col + x, y: li * 10 + y }) }))
        col += g[0].length + 1
      }
    })
    return { dots, cols, rows: lines.length * 10 - 3 }
  }, [text, maxCols])
  const p = Math.min(maxDot, maxWidth / lay.cols)
  return (
    <span role="img" aria-label={text} className="inline-block leading-none">
      <svg width={lay.cols * p} height={lay.rows * p} viewBox={`0 0 ${lay.cols * p} ${lay.rows * p}`} aria-hidden="true" data-dots="" style={{ display: 'block', overflow: 'visible' }}>
        {lay.dots.map((d, i) => (
          <circle key={i} cx={d.x * p + p / 2} cy={d.y * p + p / 2} r={p * 0.36} fill={color}
            className={reduced ? undefined : 'dot-in'} style={reduced ? undefined : { animationDelay: `${Math.round(d.x * 9 + d.y * 14)}ms` }} />
        ))}
      </svg>
    </span>
  )
}

/* ── Tick dial ───────────────────────────────────────────────── */
export function TickDial({ value, label, valueText, size = 276, ticks = 72, children }: { value: number; label: string; valueText: string; size?: number; ticks?: number; children?: ReactNode }) {
  const v = useTween(value)
  const lit = Math.round(v * ticks)
  const c = size / 2
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(clamp(value) * 100)} aria-valuetext={valueText} className="relative mx-auto" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0" aria-hidden="true">
        {Array.from({ length: ticks }, (_, i) => {
          const a = (i / ticks) * Math.PI * 2 - Math.PI / 2
          const on = i < lit
          const tip = on && i === lit - 1
          const len = on ? 8 + (i / ticks) * 16 : 7
          const r1 = c - 6, r0 = r1 - len
          return <line key={i} x1={c + r0 * Math.cos(a)} y1={c + r0 * Math.sin(a)} x2={c + r1 * Math.cos(a)} y2={c + r1 * Math.sin(a)}
            stroke={tip ? '#fff' : on ? 'var(--accent)' : 'var(--fg)'} strokeOpacity={on ? 1 : 0.28} strokeWidth={on ? 3 : 2} strokeLinecap="round" />
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">{children}</div>
    </div>
  )
}

/* ── Living blob ─────────────────────────────────────────────── */
function blobPath(r: number[], cx: number, cy: number): string {
  const n = r.length
  const pts = r.map((rr, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)] as const })
  const f = (i: number) => pts[(i + n) % n]
  let d = `M${f(0)[0].toFixed(1)},${f(0)[1].toFixed(1)}`
  for (let i = 0; i < n; i++) {
    const p0 = f(i - 1), p1 = f(i), p2 = f(i + 1), p3 = f(i + 2)
    d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
  }
  return d + 'Z'
}
const SHAPES = [
  [98, 92, 100, 94, 97, 91, 100, 93],
  [93, 99, 91, 98, 92, 100, 90, 97],
  [100, 95, 93, 100, 91, 96, 98, 92],
]

/** Organic blob. `level` fills it (water); without `fill` it shows a soft colour body whose size follows `scale`. */
export function Blob({ size = 276, level, scale = 1, label, valueText, value, children }: { size?: number; level?: number; scale?: number; label: string; valueText: string; value: number; children?: ReactNode }) {
  const id = useId()
  const reduced = useReduced()
  const paths = useMemo(() => SHAPES.map((s) => blobPath(s, 110, 110)), [])
  const lv = useTween(level ?? 0, 1.4)
  const morph = { d: [paths[0], paths[1], paths[2], paths[0]] }
  const t = reduced ? { duration: 0 } : { duration: 16, repeat: Infinity, ease: 'easeInOut' as const }
  const top = 214 - lv * 196
  const wave = 'M0,0 q25,-9 50,0 t50,0 t50,0 t50,0 t50,0 t50,0 t50,0 t50,0 t50,0 t50,0 V300 H0Z'
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(clamp(value) * 100)} aria-valuetext={valueText} className="relative mx-auto" style={{ width: size, height: size }}>
      <svg viewBox="0 0 220 220" width={size} height={size} className="absolute inset-0 overflow-visible" aria-hidden="true">
        <defs>
          <clipPath id={id}><m.path d={paths[0]} animate={morph} transition={t} /></clipPath>
          <radialGradient id={id + 'g'} cx=".42" cy=".38" r=".75"><stop offset="0" stopColor="var(--accent)" stopOpacity=".95" /><stop offset=".55" stopColor="var(--accent-2)" stopOpacity=".55" /><stop offset="1" stopColor="#0b0b0d" stopOpacity=".9" /></radialGradient>
          <linearGradient id={id + 'w'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bfeaff" stopOpacity=".95" /><stop offset="1" stopColor="#2a8fe0" stopOpacity=".95" /></linearGradient>
        </defs>
        {level === undefined ? (
          <m.g style={{ transformBox: 'fill-box', transformOrigin: 'center' }} animate={{ scale: [scale, scale * 1.035, scale] }} transition={reduced ? { duration: 0 } : { duration: 6, repeat: Infinity, ease: 'easeInOut' }}>
            <m.path d={paths[0]} animate={morph} transition={t} fill={`url(#${id}g)`} />
            <m.path d={paths[0]} animate={morph} transition={t} fill="none" stroke="var(--fg)" strokeOpacity=".5" strokeWidth="1.5" />
          </m.g>
        ) : (
          <>
            <m.path d={paths[0]} animate={morph} transition={t} fill="var(--fg)" fillOpacity=".07" />
            <g clipPath={`url(#${id})`}>
              <g transform={`translate(10 ${top})`}>
                <path className="wave" style={{ transformBox: 'fill-box', animationDuration: '7s', opacity: 0.5 }} d={wave} fill="#d6f1ff" transform="translate(0 -5)" />
                <path className="wave" style={{ transformBox: 'fill-box' }} d={wave} fill={`url(#${id}w)`} />
              </g>
            </g>
            <m.path d={paths[0]} animate={morph} transition={t} fill="none" stroke="var(--fg)" strokeOpacity=".55" strokeWidth="1.5" />
          </>
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">{children}</div>
    </div>
  )
}

/* ── Surface and action ──────────────────────────────────────── */
export function Surface({ children }: { children: ReactNode }) {
  return <section className="surface flex flex-col gap-4">{children}</section>
}

export function ActionPill({ label, onClick, icon, disabled, aria }: { label: string; onClick: () => void; icon?: ReactNode; disabled?: boolean; aria?: string }) {
  return (
    <TextAction label={label} aria={aria} disabled={disabled} icon={icon ?? <Plus size={18} />} onClick={onClick} />
  )
}

/** Aktion ohne Rahmen und ohne Kapsel: nur Schrift, ein kleines Symbol, Druck-Effekt. */
export function TextAction({ label, onClick, icon, disabled, aria, strong }: { label: string; onClick: () => void; icon?: ReactNode; disabled?: boolean; aria?: string; strong?: boolean }) {
  return (
    <button type="button" className="press flex min-h-[44px] items-center justify-center gap-2 border-0 bg-transparent px-3" aria-label={aria} disabled={disabled} onClick={() => { haptic(10); onClick() }}
      style={{ color: '#fff', fontSize: 16, fontWeight: strong ? 600 : 500, opacity: disabled ? 0.4 : 1, textShadow: '0 1px 10px rgba(0,0,0,.25)' }}>
      {icon && <span aria-hidden="true" className="grid place-items-center">{icon}</span>}{label}
    </button>
  )
}

/* Width of a dot-matrix text in dot units, and the height that makes it fit inside the ring. */
export function fitDots(text: string, maxH = 50, maxW = 270): number {
  let units = -1
  for (const ch of text) units += (G[ch] ?? G[' '])[0].length + 1
  return Math.min(maxH, (maxW / Math.max(units, 5)) * 7)
}

/* ── Aura card: the ring with the living number, hairline rings, orbit dots, pager ─── */
export function AuraCard({ value, label, valueText, caption = '', text, children, more }: {
  value: number; label: string; valueText: string; caption?: string; text: string;
  children?: ReactNode; more?: { caption: string; text: string }[]
}) {
  const ring = useRingAlign()
  const reduced = useReduced()
  const views = [{ caption, text }, { caption: '%', text: String(Math.round(clamp(value) * 100)) }, ...(more ?? [])]
  const [idx, setIdx] = useState(0)
  const cur = views[idx % views.length]
  const step = (d: number) => { setIdx((i) => (i + d + views.length) % views.length); haptic(6) }
  const down = useRef(0)
  const swipe = useModeSwipe()
  const h = fitDots(cur.text)
  const [burst, setBurst] = useState(0)
  const first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } setBurst((n) => n + 1) }, [value])
  return (
    <section className="aura-card flex flex-col gap-3">
      <div ref={ring.ref} className="aura-stage relative w-full" style={ring.style}>
        <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(clamp(value) * 100)} aria-valuetext={valueText} className="absolute inset-0" />
        {burst > 0 && <span key={burst} aria-hidden="true" className="burst pointer-events-none absolute left-1/2 top-1/2 rounded-full" />}
        <button type="button" className="absolute inset-0 grid place-items-center border-0 bg-transparent p-0" style={{ color: '#fff', touchAction: 'pan-y' }}
          aria-label={`Ansicht wechseln, jetzt ${cur.caption || 'Wert'}`}
          {...swipe.handlers}
          onPointerDown={(e) => { down.current = e.clientX; swipe.handlers.onPointerDown(e) }}
          onClick={(e) => { if (Math.abs(e.clientX - down.current) <= 36) step(1) }}>
          <AnimatePresence mode="wait" initial={false}>
            <m.span key={`${idx}-${cur.text}`} className="relative block" initial={reduced ? false : { opacity: 0, y: 16, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={reduced ? undefined : { opacity: 0, y: -16, filter: 'blur(8px)' }} transition={{ duration: 0.26, ease: 'easeOut' }}>
              <DotNumber text={cur.text} height={h} label={`${cur.text} ${cur.caption}`} />
              {cur.caption && <span className="eyebrow absolute left-1/2 -translate-x-1/2 whitespace-nowrap" style={{ top: 'calc(100% + 18px)', color: 'rgba(255,255,255,.92)' }}>{cur.caption}</span>}
            </m.span>
          </AnimatePresence>
        </button>
      </div>
      {children}
    </section>
  )
}

/* ── Mehr: alles Zweitrangige hinter einem Griff, die Seite bleibt ruhig ── */
export function MoreFold({ children, label = 'Mehr' }: { children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" aria-expanded={open} onClick={() => { haptic(6); setOpen((v) => !v) }} className="press flex min-h-[44px] items-center justify-center gap-1 border-0 bg-transparent text-[13px]" style={{ color: 'rgba(255,255,255,.88)' }}>
        {label} <ChevronDown size={16} aria-hidden="true" style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform .25s' }} />
      </button>
      {open && <div className="flex flex-col gap-4">{children}</div>}
    </>
  )
}

/* ── Glass tile: outlined, translucent, with a tiny instrument inside ── */
const TONES = {
  sage: 'rgba(200,242,107,.55)', pink: 'rgba(255,122,200,.55)', blue: 'rgba(111,208,255,.6)', orange: 'rgba(255,179,71,.6)',
  violet: 'rgba(200,140,255,.55)', teal: 'rgba(111,224,208,.55)', amber: 'rgba(244,199,106,.6)',
} as const
export type Tone = keyof typeof TONES

function Gauge({ r }: { r: number }) {
  const R = 28, C = 2 * Math.PI * R
  return (
    <svg width="64" height="64" viewBox="0 0 72 72" aria-hidden="true" className="absolute right-3.5 top-3.5">
      <circle cx="36" cy="36" r={R} fill="none" stroke="currentColor" strokeOpacity=".22" strokeWidth="3" />
      <circle cx="36" cy="36" r={R} fill="none" stroke="var(--accent-2)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - r)} transform="rotate(-90 36 36)" style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(.2,.8,.2,1)' }} />
      <text x="36" y="42" textAnchor="middle" fontSize="19" fontWeight="500" fill="currentColor">{Math.round(r * 100)}</text>
    </svg>
  )
}

export function Tile({ tone, label, value, unit, sub, wide, ratio, visual, to }: { tone: Tone; label: string; value: string; unit?: string; sub?: string; wide?: boolean; ratio?: number; visual?: 'bars' | 'dots'; to?: string }) {
  const r = clamp(ratio ?? 0)
  const dot = /^[0-9.,:/ -]+$/.test(value)
  const body = (
    <>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[28px]" style={{ background: `radial-gradient(130px 110px at 90% 6%, ${TONES[tone]}, transparent 72%)`, opacity: 'var(--tile-glow)' }} />
      <span className="relative text-[13px] font-semibold leading-tight">{label}</span>
      {wide && ratio !== undefined && <Gauge r={r} />}
      <span className="relative">
        {dot
          ? <span className="flex items-end justify-center gap-1.5"><DotNumber text={value} height={26} label={`${value}${unit ? ' ' + unit : ''}`} />{unit && <span className="pb-px text-[13px]" style={{ color: 'var(--fg2)' }}>{unit}</span>}</span>
          : <span className="tabnum block whitespace-nowrap text-[26px] font-medium leading-none tracking-tight">{value}{unit && <span className="ml-1 text-[13px] font-normal" style={{ color: 'var(--fg2)' }}>{unit}</span>}</span>}
        {sub && <span className="mt-1.5 block truncate text-[13px]" style={{ color: 'var(--fg2)' }}>{sub}</span>}
        {visual === 'bars' && (
          <span aria-hidden="true" className="mt-2.5 flex h-4 items-end justify-center gap-[3px]">{Array.from({ length: 14 }, (_, k) => { const on = k < Math.round(r * 14), head = on && k === Math.round(r * 14) - 1; return <span key={k} className="bar-grow flex-1 rounded-full" style={{ '--i': k, height: 4 + k * 0.85, background: head ? 'var(--yellow)' : 'var(--fg)', opacity: head ? 1 : on ? 0.9 : 0.22, boxShadow: head ? '0 0 8px var(--yellow)' : undefined } as CSSProperties} /> })}</span>
        )}
        {visual === 'dots' && (
          <span aria-hidden="true" className="mt-2.5 flex justify-center gap-1.5">{Array.from({ length: 7 }, (_, i) => <span key={i} className="dot-pop h-2 w-2 rounded-full" style={{ '--i': i, background: 'var(--fg)', opacity: i < Math.round(r * 7) ? 0.95 : 0.24 } as CSSProperties} />)}</span>
        )}
      </span>
    </>
  )
  const cls = `tile relative flex min-h-[132px] min-w-0 flex-col justify-between overflow-hidden items-center rounded-[28px] p-4 text-center no-underline ${wide ? 'col-span-2' : ''}`
  return to ? <a href={`#${to}`} className={cls} style={{ color: 'var(--fg)' }}>{body}</a> : <div className={cls} style={{ color: 'var(--fg)' }}>{body}</div>
}

/* Shifts an element down or up so its centre sits on the ring of the page picture. */
export function useRingAlign() {
  const ref = useRef<HTMLDivElement>(null)
  const [dy, setDy] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    const shell = el?.closest('.shell') as HTMLElement | null
    if (!el || !shell) return
    const run = () => {
      const f = parseFloat(getComputedStyle(shell).getPropertyValue('--ring-y'))
      if (!f) { setDy(0); return }
      let top = 0
      for (let n: HTMLElement | null = el; n && n !== shell; n = n.offsetParent as HTMLElement | null) top += n.offsetTop
      setDy((cur) => Math.round(f * shell.clientHeight - (top - cur + el.offsetHeight / 2)))
    }
    run()
    window.addEventListener('resize', run)
    return () => window.removeEventListener('resize', run)
  }, [])
  return { ref, style: { marginTop: dy } as const }
}

/* ── Reminder pill: "An" with a white knob, lives in the page header ── */
export function ReminderPill({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => { haptic(8); onChange(!checked) }}
      className="relative flex h-11 w-[88px] shrink-0 items-center rounded-full border text-sm font-medium"
      style={{ background: checked ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.08)', borderColor: 'var(--tile-line)', color: 'var(--fg)', WebkitBackdropFilter: 'blur(14px)', backdropFilter: 'blur(14px)' }}>
      <span aria-hidden="true" className="absolute transition-all duration-300" style={{ left: checked ? 16 : 52, opacity: 0.9 }}>{checked ? 'An' : 'Aus'}</span>
      <m.span aria-hidden="true" className="absolute top-1 h-8 w-8 rounded-full" style={{ background: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,.25)' }} initial={false} animate={{ left: checked ? 48 : 6 }} transition={{ type: 'spring', stiffness: 420, damping: 30 }} />
    </button>
  )
}

/* ── Horizon: an arc with a marker between two times, dotted below the line ── */
export function Horizon({ progress, left, right, centre, label }: { progress: number; left: [string, string]; right: [string, string]; centre: string; label: string }) {
  const p = clamp(progress)
  const a = Math.PI * (1 - p)
  const mx = 160 + 78 * Math.cos(a), my = 78 - 62 * Math.sin(a)
  return (
    <div role="img" aria-label={label} className="w-full">
      <svg viewBox="0 0 320 110" className="block w-full overflow-visible" aria-hidden="true">
        <line x1="0" x2="320" y1="78" y2="78" stroke="var(--fg)" strokeOpacity=".25" />
        <path d="M82,78 A78,62 0 0 1 238,78" fill="none" stroke="var(--fg)" strokeWidth="1.6" strokeOpacity=".85" />
        <path d="M20,78 A140,40 0 0 0 82,78 M238,78 A140,40 0 0 0 300,78" fill="none" stroke="var(--fg)" strokeOpacity=".4" strokeDasharray="1 7" strokeLinecap="round" strokeWidth="2" />
        <circle cx="82" cy="78" r="3.2" fill="var(--fg)" /><circle cx="238" cy="78" r="3.2" fill="var(--fg)" /><circle cx="160" cy="78" r="3.2" fill="var(--fg)" />
        <line x1={mx} x2={mx} y1={my} y2="78" stroke="var(--fg)" strokeOpacity=".5" />
        <circle className="glow-breathe" cx={mx} cy={my} r="13" fill="var(--yellow)" fillOpacity=".95" style={{ filter: "drop-shadow(0 0 8px var(--yellow))" }} /><path d={`M${mx - 3},${my - 7} a7,7 0 1 0 6,10 a5.5,5.5 0 0 1 -6,-10z`} fill="#15130f" />
      </svg>
      <div className="mt-1 grid grid-cols-3 items-start text-center">
        <div><div className="tabnum text-[20px] font-medium">{left[0]}</div><div className="text-[13px]" style={{ color: 'var(--fg2)' }}>{left[1]}</div></div>
        <div className="eyebrow pt-1.5">{centre}</div>
        <div><div className="tabnum text-[20px] font-medium">{right[0]}</div><div className="text-[13px]" style={{ color: 'var(--fg2)' }}>{right[1]}</div></div>
      </div>
    </div>
  )
}


/* ── Lineal-Regler: die Skala gleitet unter einer festen gelben Linie, die Zahl steht darüber ── */

/* Die Punkte der gewählten Menge fliegen in die große Zahl, dort wird eingetragen; danach setzen sie sich zur neuen Zahl zusammen. */
const heroSvg = () => document.querySelector('.aura-stage svg[data-dots]')
function flyDots(from: Element, to: Element, onArrive: () => void): number {
  const tb = to.getBoundingClientRect()
  const heroBtn = to.closest('button') as HTMLElement | null
  const layer = document.createElement('div')
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:200'
  document.body.appendChild(layer)
  const dots: { el: HTMLElement; dx: number; dy: number; r: DOMRect }[] = []
  let last = 0
  from.querySelectorAll('circle').forEach((c, i) => {
    const r = c.getBoundingClientRect()
    const el = document.createElement('span')
    el.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:50%;background:#fff;box-shadow:0 0 6px rgba(255,255,255,.8)`
    layer.appendChild(el)
    const dx = tb.left + Math.random() * tb.width - r.left, dy = tb.top + Math.random() * tb.height - r.top
    const delay = i * 9 + Math.random() * 90, dur = 640 + Math.random() * 160
    last = Math.max(last, delay + dur)
    dots.push({ el, dx, dy, r })
    el.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.18}px,${dy * 0.18 + 14}px) scale(1.25)`, opacity: 1, offset: 0.22 },
      { transform: `translate(${dx}px,${dy}px) scale(.55)`, opacity: 0.95 },
    ], { duration: dur, delay, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'both' })
  })
  // die alte Zahl löst sich auf, solange die Punkte einfliegen
  if (heroBtn) { heroBtn.style.transition = 'opacity .35s'; heroBtn.style.opacity = '0' }
  setTimeout(onArrive, Math.max(0, last - 140))
  const settle = last + 760 // neue Zahl ist gerendert und eingeblendet
  const asm = 640
  setTimeout(() => {
    const nb = heroSvg()?.closest('button') as HTMLElement | null ?? heroBtn
    const targets = [...(heroSvg()?.querySelectorAll('circle') ?? [])].map((c) => c.getBoundingClientRect())
    dots.forEach((d, i) => {
      const t = targets[i % Math.max(1, targets.length)]
      if (!t) { d.el.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: 300, fill: 'both' }); return }
      const extra = i >= targets.length
      d.el.animate([
        { transform: `translate(${d.dx}px,${d.dy}px) scale(.55)`, opacity: 0.95 },
        { transform: `translate(${t.left - d.r.left}px,${t.top - d.r.top}px) scale(${t.width / d.r.width})`, opacity: extra ? 0 : 1 },
      ], { duration: asm, delay: Math.random() * 160, easing: 'cubic-bezier(.3,1.25,.5,1)', fill: 'both' })
    })
    setTimeout(() => {
      if (nb) { nb.style.transition = 'none'; nb.style.opacity = '1' }
      layer.remove()
    }, asm + 200)
  }, settle)
  return settle + asm + 220
}
const PX = 0.5 // Pixel je ml
export function RulerPicker({ value, onChange, onConfirm, onUndo, undoDisabled, hint, min = 50, max = 1000, step = 50, unit = 'ml', unitWord = 'Milliliter', undoLabel = 'Letztes Glas rückgängig', tick = 10, mid = 50, major = 250, px = PX, format = String }: {
  value: number; onChange: (n: number) => void; onConfirm: () => void; onUndo: () => void; undoDisabled?: boolean; hint?: string; min?: number; max?: number; step?: number
  /** Short unit shown next to the number, its spoken name, the undo label, tick spacing and weights, pixels per unit, number formatting. */
  unit?: string; unitWord?: string; undoLabel?: string; tick?: number; mid?: number; major?: number; px?: number; format?: (n: number) => string
}) {
  const reduced = useReduced()
  const drag = useRef({ x: 0, v: 0, on: false })
  const numRef = useRef<HTMLButtonElement>(null)
  const [flying, setFlying] = useState(false)
  const sw = useRef({ y: 0, swiped: false })
  const send = () => {
    if (flying) return
    const from = numRef.current?.querySelector('svg'), to = document.querySelector('.aura-stage svg[data-dots]')
    if (reduced || !from || !to) { onConfirm(); return }
    setFlying(true)
    const t = flyDots(from, to, onConfirm)
    setTimeout(() => setFlying(false), t + 100)
  }
  const [live, setLive] = useState<number | null>(null)
  const shown = live ?? value
  const snap = (n: number) => snapTo(n, min, max, step)
  const set = (n: number) => { if (n !== value) { haptic(n % major === 0 ? 22 : 8); onChange(n) } }
  const marks = useMemo(() => rulerMarks(max, tick, mid, major), [max, tick, mid, major])
  const W = max * px
  return (
    <div className="flex flex-col items-center gap-2">
      <button ref={numRef} type="button" aria-label={`${format(value)} ${unitWord} hinzufügen`} className="press flex items-end gap-2 border-0 bg-transparent p-0"
        style={{ color: '#fff', opacity: flying ? 0.12 : 1, transition: 'opacity .25s', touchAction: 'pan-y' }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); sw.current = { y: e.clientY, swiped: false } }}
        onPointerUp={(e) => { if (sw.current.y - e.clientY > 28) { sw.current.swiped = true; send() } }}
        onClick={() => { if (sw.current.swiped) { sw.current.swiped = false; return } send() }}>
        <DotNumber text={format(value)} height={28} label={`${format(value)} ${unitWord}`} />
        <span aria-hidden="true" className="eyebrow pb-px" style={{ color: 'rgba(255,255,255,.92)' }}>{unit}</span>
      </button>
      <div role="slider" tabIndex={0} aria-label="Menge wählen" aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={`${format(value)} ${unitWord}`}
        className="relative h-[62px] w-full select-none overflow-hidden" style={{ touchAction: 'pan-y', cursor: 'grab', WebkitMaskImage: 'linear-gradient(90deg,transparent,#000 22%,#000 78%,transparent)', maskImage: 'linear-gradient(90deg,transparent,#000 22%,#000 78%,transparent)' }}
        onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); set(snap(value + step)) } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); set(snap(value - step)) } }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, v: value, on: true } }}
        onPointerMove={(e) => { const d = drag.current; if (!d.on) return; const raw = d.v + (e.clientX - d.x) / px * -1; setLive(Math.max(min, Math.min(max, raw))); set(snap(raw)) }}
        onPointerUp={() => { drag.current.on = false; setLive(null) }} onPointerCancel={() => { drag.current.on = false; setLive(null) }}>
        <svg aria-hidden="true" width={W + 2} height="64" className="pointer-events-none absolute top-0 overflow-visible"
          style={{ left: '50%', transform: `translateX(${-shown * px}px)`, transition: live != null || reduced ? 'none' : 'transform .18s cubic-bezier(.3,1.4,.5,1)' }}>
          {marks.map(({ at, kind }) => {
            const near = Math.max(0, 1 - Math.abs(at - shown) / (tick * 12))
            return <line key={at} x1={at * px} x2={at * px} y1={kind === 'major' ? 10 : kind === 'mid' ? 18 : 26} y2="44" stroke="#fff" strokeOpacity={0.22 + near * 0.6} strokeWidth="1" />
          })}
        </svg>
        <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[4px] -translate-x-1/2 rounded-full" style={{ width: 2.5, height: 44, background: 'var(--yellow)', boxShadow: '0 0 12px var(--yellow)' }} />
      </div>
      <div className="flex w-full items-center justify-center gap-3">
        <button type="button" aria-label={undoLabel} disabled={undoDisabled} onClick={() => { haptic(8); onUndo() }}
          className="press grid h-11 w-11 shrink-0 place-items-center rounded-full bg-transparent disabled:opacity-35" style={{ border: 0, color: '#fff', opacity: undoDisabled ? 0.35 : 0.9 }}><Undo2 size={17} /></button>
        {hint && <span className="text-[13px]" style={{ color: 'rgba(255,255,255,.85)' }}>{hint}</span>}
      </div>
    </div>
  )
}
