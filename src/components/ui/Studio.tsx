import { AnimatePresence, animate, m } from 'framer-motion'
import { Check, Plus, X } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { haptic } from '../../core/haptics'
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

/* ── Orbit: dots circle the core, lit clockwise up to the value, a glowing yellow head ── */
export function Orbit({ value, size = 360 }: { value: number; size?: number }) {
  const v = clamp(value)
  const reduced = useReduced()
  const N = 72, R = size / 2 - 3
  const lit = Math.round(v * N)
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="pointer-events-none absolute left-1/2 top-1/2 overflow-visible" style={{ transform: 'translate(-50%,-50%)' }}>
      {Array.from({ length: N }, (_, i) => {
        const a = (i / N) * Math.PI * 2 - Math.PI / 2
        const on = i < lit, head = on && i === lit - 1
        const major = i % 6 === 0
        return (
          <m.circle key={i} cx={size / 2 + R * Math.cos(a)} cy={size / 2 + R * Math.sin(a)} r={head ? 5 : on ? 3 : major ? 1.8 : 1.3}
            fill={head ? 'var(--yellow)' : '#fff'} fillOpacity={head ? 1 : on ? 0.95 : major ? 0.4 : 0.26}
            className={head ? 'orb-head' : undefined}
            style={head ? { filter: 'drop-shadow(0 0 7px var(--yellow))' } : on ? { filter: 'drop-shadow(0 0 3px rgba(255,255,255,.7))' } : undefined}
            initial={reduced ? false : { opacity: 0, scale: 0.2 }} animate={{ opacity: 1, scale: 1 }} transition={reduced ? { duration: 0 } : { delay: Math.min(i, lit) * 0.012, type: 'spring', stiffness: 160, damping: 14 }} />
        )
      })}
    </svg>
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
    <button type="button" className="pill-action" aria-label={aria} disabled={disabled} onClick={() => { haptic(10); onClick() }}>
      {label}<span className="plus" aria-hidden="true">{icon ?? <Plus size={20} />}</span>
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
export function AuraCard({ title, pill, value, label, valueText, caption, text, children, more, fill }: {
  title: string; pill?: ReactNode; value: number; label: string; valueText: string; caption: string; text: string;
  children?: ReactNode; more?: { caption: string; text: string }[]; fill?: (ml: number) => void
}) {
  const ring = useRingAlign()
  const reduced = useReduced()
  const views = [{ caption, text }, { caption: 'Prozent', text: String(Math.round(clamp(value) * 100)) }, ...(more ?? [])]
  const [idx, setIdx] = useState(0)
  const cur = views[idx % views.length]
  const step = (d: number) => { setIdx((i) => (i + d + views.length) % views.length); haptic(6) }
  const down = useRef(0)
  const h = fitDots(cur.text)
  // Kreisen am Ring: eine Umdrehung im Uhrzeigersinn = 1000 ml, ein Schritt = 50 ml (18 Grad)
  const g = useRef({ cx: 0, cy: 0, prev: 0, total: 0, on: false, circ: false, ml: 0, swallow: false })
  const [fillMl, setFillMl] = useState<number | null>(null)
  const STEP = (Math.PI * 2) / 20
  const gestureDown = (e: React.PointerEvent<HTMLElement>) => {
    down.current = e.clientX
    if (!fill) return
    const r = ring.ref.current?.getBoundingClientRect()
    if (!r) return
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2
    const dx = e.clientX - cx, dy = e.clientY - cy
    g.current = { cx, cy, prev: Math.atan2(dy, dx), total: 0, on: Math.hypot(dx, dy) >= 70, circ: false, ml: 0, swallow: false }
    if (g.current.on) e.currentTarget.setPointerCapture(e.pointerId)
  }
  const gestureMove = (e: React.PointerEvent<HTMLElement>) => {
    const k = g.current
    if (!fill || !k.on) return
    const a = Math.atan2(e.clientY - k.cy, e.clientX - k.cx)
    let d = a - k.prev
    if (d > Math.PI) d -= Math.PI * 2
    if (d < -Math.PI) d += Math.PI * 2
    k.prev = a
    k.total = Math.max(0, Math.min(Math.PI * 2, k.total + d))
    if (!k.circ && k.total > STEP * 0.35) { k.circ = true; k.swallow = true; haptic(10) }
    if (!k.circ) return
    const ml = Math.round(k.total / STEP) * 50
    if (ml !== k.ml) { k.ml = ml; haptic(ml > 0 && ml % 250 === 0 ? 24 : 8) }
    setFillMl(ml)
  }
  const gestureEnd = (commit: boolean) => {
    const k = g.current
    if (k.circ && commit && k.ml > 0 && fill) fill(k.ml)
    k.circ = false; k.on = false
    setFillMl(null)
  }
  const [burst, setBurst] = useState(0)
  const first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } setBurst((n) => n + 1) }, [value])
  return (
    <section className="aura-card flex flex-col gap-3">
      <div ref={ring.ref} className="aura-stage relative w-full" style={ring.style}>
        <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(clamp(value) * 100)} aria-valuetext={valueText} className="absolute inset-0" />
        {fillMl != null && (
          <div aria-hidden="true" className="hold-fill" style={{ width: 290, height: 290 }}>
            <div className="hold-water" style={{ height: `${fillMl / 10}%` }}>
              <svg viewBox="0 0 128 10" preserveAspectRatio="none" className="absolute left-0 w-[400%]" style={{ top: -9, height: 10 }}><g className="gl-wave"><path d="M0,10 L0,5 q8,-5 16,0 t16,0 t16,0 t16,0 t16,0 t16,0 t16,0 t16,0 L128,10z" fill="rgba(120,210,255,.6)" /></g></svg>
            </div>
          </div>
        )}
        {fillMl != null && (
          <svg aria-hidden="true" viewBox="0 0 320 320" width="320" height="320" className="pointer-events-none absolute left-1/2 top-1/2 overflow-visible" style={{ transform: 'translate(-50%,-50%)' }}>
            {Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2 - Math.PI / 2; const on = i < fillMl / 50, head = on && i === fillMl / 50 - 1
              return <circle key={i} cx={160 + 143 * Math.cos(a)} cy={160 + 143 * Math.sin(a)} r={head ? 6 : on ? 4 : 2} fill={on ? 'var(--yellow)' : '#fff'} fillOpacity={on ? 1 : 0.4} style={on ? { filter: 'drop-shadow(0 0 6px var(--yellow))' } : undefined} /> })}
          </svg>
        )}
        <Orbit value={value} />
        {burst > 0 && <span key={burst} aria-hidden="true" className="burst pointer-events-none absolute left-1/2 top-1/2 rounded-full" />}
        <span aria-hidden="true" className="halo-ring halo-spin pointer-events-none absolute left-1/2 top-1/2 rounded-full" style={{ width: 424, height: 424 }} />
        <button type="button" className="absolute inset-0 grid place-items-center border-0 bg-transparent p-0" style={{ color: '#fff', touchAction: fill ? 'none' : 'pan-y', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' } as CSSProperties}
          aria-label={`Ansicht wechseln, jetzt ${cur.caption}`}
          onPointerDown={gestureDown} onPointerMove={gestureMove} onPointerCancel={() => gestureEnd(false)} onContextMenu={(e) => e.preventDefault()}
          onPointerUp={(e) => { gestureEnd(true); const dx = e.clientX - down.current; if (!fill && Math.abs(dx) > 36) step(dx < 0 ? 1 : -1) }}
          onClick={(e) => { if (g.current.swallow) { g.current.swallow = false; return } if (Math.abs(e.clientX - down.current) <= 36) step(1) }}>
          {fillMl != null ? (
            <span className="relative block">
              <span className="eyebrow absolute left-1/2 -translate-x-1/2 whitespace-nowrap" style={{ bottom: 'calc(100% + 18px)', color: 'rgba(255,255,255,.75)' }}>Loslassen zum Eintragen</span>
              <DotNumber text={String(fillMl)} height={fitDots(String(fillMl))} label={`${fillMl} Milliliter`} />
              <span className="eyebrow absolute left-1/2 -translate-x-1/2 whitespace-nowrap" style={{ top: 'calc(100% + 18px)', color: 'rgba(255,255,255,.92)' }}>Milliliter</span>
            </span>
          ) : (
          <AnimatePresence mode="wait" initial={false}>
            <m.span key={`${idx}-${cur.text}`} className="relative block" initial={reduced ? false : { opacity: 0, y: 16, filter: 'blur(8px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={reduced ? undefined : { opacity: 0, y: -16, filter: 'blur(8px)' }} transition={{ duration: 0.26, ease: 'easeOut' }}>
              <span className="eyebrow absolute left-1/2 -translate-x-1/2 whitespace-nowrap" style={{ bottom: 'calc(100% + 18px)', color: 'rgba(255,255,255,.75)' }}>{title}</span>
              <DotNumber text={cur.text} height={h} label={`${cur.text} ${cur.caption}`} />
              <span className="eyebrow absolute left-1/2 -translate-x-1/2 whitespace-nowrap" style={{ top: 'calc(100% + 18px)', color: 'rgba(255,255,255,.92)' }}>{cur.caption}</span>
            </m.span>
          </AnimatePresence>
          )}
        </button>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 flex items-center justify-center gap-2" style={{ bottom: 22 }}>
          {views.map((_, i) => <span key={i} className="rounded-full transition-all duration-300" style={{ width: i === idx ? 8 : 5, height: i === idx ? 8 : 5, background: '#fff', opacity: i === idx ? 1 : 0.4 }} />)}
        </div>
      </div>
      <div aria-hidden="true" className="-mt-1 flex items-center justify-center text-[13px]" style={{ color: 'rgba(255,255,255,.82)' }}>{pill}</div>
      {children}
    </section>
  )
}

/* ── Week strip: seven days, filled by how much of the goal was reached ── */
export function WeekPills({ days, values, today }: { days: string[]; values: number[]; today: string }) {
  const letters = ['M', 'D', 'M', 'D', 'F', 'S', 'S']
  return (
    <div role="group" aria-label="Letzte sieben Tage" className="flex justify-between">
      {days.map((d, i) => {
        const [y, mo, da] = d.split('-').map(Number)
        const wd = (new Date(y, mo - 1, da).getDay() + 6) % 7
        const f = clamp(values[i] ?? 0)
        const on = d === today
        return (
          <div key={d} role="img" aria-label={`${['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'][wd]}: ${Math.round(f * 100)} Prozent`}
            className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-full text-sm font-semibold"
            style={on ? { background: '#f4f1ea', color: '#0b0b0d' } : { border: '.75px solid rgba(255,255,255,.34)', color: 'var(--fg)' }}>
            {!on && <span aria-hidden="true" className="absolute inset-x-0 bottom-0" style={{ height: `${f * 100}%`, background: 'rgba(255,255,255,.22)' }} />}
            <span className="relative">{letters[wd]}</span>
          </div>
        )
      })}
    </div>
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
          ? <span className="flex items-end gap-1.5"><DotNumber text={value} height={26} label={`${value}${unit ? ' ' + unit : ''}`} />{unit && <span className="pb-px text-[13px]" style={{ color: 'var(--fg2)' }}>{unit}</span>}</span>
          : <span className="tabnum block whitespace-nowrap text-[26px] font-medium leading-none tracking-tight">{value}{unit && <span className="ml-1 text-[13px] font-normal" style={{ color: 'var(--fg2)' }}>{unit}</span>}</span>}
        {sub && <span className="mt-1.5 block truncate text-[13px]" style={{ color: 'var(--fg2)' }}>{sub}</span>}
        {visual === 'bars' && (
          <span aria-hidden="true" className="mt-2.5 flex h-4 items-end gap-[3px]">{Array.from({ length: 14 }, (_, k) => { const on = k < Math.round(r * 14), head = on && k === Math.round(r * 14) - 1; return <span key={k} className="bar-grow flex-1 rounded-full" style={{ '--i': k, height: 4 + k * 0.85, background: head ? 'var(--yellow)' : 'var(--fg)', opacity: head ? 1 : on ? 0.9 : 0.22, boxShadow: head ? '0 0 8px var(--yellow)' : undefined } as CSSProperties} /> })}</span>
        )}
        {visual === 'dots' && (
          <span aria-hidden="true" className="mt-2.5 flex gap-1.5">{Array.from({ length: 7 }, (_, i) => <span key={i} className="dot-pop h-2 w-2 rounded-full" style={{ '--i': i, background: 'var(--fg)', opacity: i < Math.round(r * 7) ? 0.95 : 0.24 } as CSSProperties} />)}</span>
        )}
      </span>
    </>
  )
  const cls = `tile relative flex min-h-[132px] min-w-0 flex-col justify-between overflow-hidden rounded-[28px] p-4 no-underline ${wide ? 'col-span-2' : ''}`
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

/* ── Dial: a fan of ticks you drag along, with a marker holding the value ── */
export function Dial({ value, min, max, step, onChange, label, unit }: { value: number; min: number; max: number; step: number; onChange: (n: number) => void; label: string; unit: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const pressed = useRef(false)
  const t = (value - min) / (max - min)
  const set = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect(); if (!r) return
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width))
    const n = Math.round((min + f * (max - min)) / step) * step
    if (n !== value) { haptic(4); onChange(n) }
  }
  const N = 37, R = 118, cx = 160, cy = 132
  const ang = (i: number) => (-62 + (124 * i) / (N - 1)) * (Math.PI / 180)
  const mx = cx + R * Math.sin(ang(0) + (ang(N - 1) - ang(0)) * t), my = cy - R * Math.cos(ang(0) + (ang(N - 1) - ang(0)) * t)
  return (
    <div ref={ref} role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={`${value} ${unit}`}
      className="relative h-[80px] min-w-0 flex-1 select-none" style={{ touchAction: 'none' }}
      onPointerDown={(e) => { pressed.current = true; e.currentTarget.setPointerCapture(e.pointerId); set(e.clientX) }}
      onPointerMove={(e) => { if (pressed.current) set(e.clientX) }}
      onPointerUp={() => { pressed.current = false }}
      onKeyDown={(e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') onChange(Math.min(max, value + step)); if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') onChange(Math.max(min, value - step)) }}>
      <svg viewBox="40 0 240 96" className="absolute inset-0 h-full w-full overflow-visible" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        {Array.from({ length: N }, (_, i) => {
          const a = ang(i), major = i % 4 === 0, near = Math.max(0, 1 - Math.abs(i / (N - 1) - t) * 7)
          const r1 = R - (major ? 14 : 9) - near * 6, r2 = R
          return <line key={i} x1={cx + r1 * Math.sin(a)} y1={cy - r1 * Math.cos(a)} x2={cx + r2 * Math.sin(a)} y2={cy - r2 * Math.cos(a)} stroke="var(--fg)" strokeOpacity={0.28 + near * 0.7} strokeWidth="2" strokeLinecap="round" />
        })}
        <circle cx={mx} cy={my + 6} r="17" fill="var(--yellow)" />
        <text x={mx} y={my + 11} textAnchor="middle" fontSize="13" fontWeight="700" fill="#15130f">{value}</text>
      </svg>
    </div>
  )
}

/* ── Dock: round cancel, dial, round confirm ── */
export function Dock({ onCancel, cancelLabel, onConfirm, confirmLabel, cancelDisabled, children }: { onCancel: () => void; cancelLabel: string; onConfirm: () => void; confirmLabel: string; cancelDisabled?: boolean; children: ReactNode }) {
  return (
    <div className="relative z-20 flex items-center gap-3 px-1.5">
      <button type="button" aria-label={cancelLabel} disabled={cancelDisabled} onClick={() => { haptic(8); onCancel() }} className="press grid h-14 w-14 shrink-0 place-items-center rounded-full border-0 disabled:opacity-40" style={{ background: 'rgba(255,70,60,.18)', border: '.75px solid rgba(255,120,110,.7)', color: '#fff' }}><X size={22} /></button>
      {children}
      <button type="button" aria-label={confirmLabel} onClick={() => { haptic(12); onConfirm() }} className="press grid h-14 w-14 shrink-0 place-items-center rounded-full border-0" style={{ background: 'rgba(255,255,255,.16)', border: '.75px solid rgba(255,255,255,.7)', color: '#fff' }}><Check size={24} /></button>
    </div>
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


function UndoLink({ onUndo, disabled }: { onUndo: () => void; disabled?: boolean }) {
  return (
    <button type="button" aria-label="Letztes Glas rückgängig" disabled={disabled} onClick={() => { haptic(8); onUndo() }}
      className="press min-h-[44px] border-0 bg-transparent px-4 text-[13px] disabled:opacity-35" style={{ color: '#fff', textShadow: '0 1px 6px rgba(0,30,90,.55)' }}>Rückgängig</button>
  )
}

/* ── Ring gedrückt halten füllt ihn; unsichtbare Knöpfe bleiben für VoiceOver und Tests ── */
export function HoldHint({ amounts, onPick, onUndo, undoDisabled }: { amounts: number[]; onPick: (n: number) => void; onUndo: () => void; undoDisabled?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <p className="m-0 text-center text-[13px]" style={{ color: '#fff', textShadow: '0 1px 6px rgba(0,30,90,.55)' }}>Am Ring kreisen zum Füllen</p>
      <UndoLink onUndo={onUndo} disabled={undoDisabled} />
      <div className="sr-only">{amounts.map((n) => <button key={n} type="button" aria-label={`${n} Milliliter hinzufügen`} onClick={() => onPick(n)}>+{n} ml</button>)}</div>
    </div>
  )
}
