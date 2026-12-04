import { animate, m } from 'framer-motion'
import { Plus } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { haptic } from '../../core/haptics'
import { useApp } from '../../core/store'

/* VITA Studio: the parts of the visual language. Black stage on top, light surface below.
   Data is shown as instruments: tick dial, ruler, living blob and dot-matrix numerals. */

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

/* ── Ruler with marker ───────────────────────────────────────── */
export function Ruler({ value, ticks = 41, label, valueText }: { value: number; ticks?: number; label: string; valueText: string }) {
  const v = clamp(value)
  const reduced = useReduced()
  const W = 320
  const x = v * W
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} aria-valuetext={valueText} className="w-full">
      <svg viewBox={`0 0 ${W} 44`} className="block h-11 w-full" preserveAspectRatio="none" aria-hidden="true">
        {Array.from({ length: ticks }, (_, i) => {
          const tx = (i / (ticks - 1)) * W
          const near = Math.max(0, 1 - Math.abs(tx - x) / 46)
          const major = i % 5 === 0
          return <line key={i} x1={tx} x2={tx} y1={major ? 14 : 20} y2={34} stroke="var(--fg)" strokeOpacity={0.22 + near * 0.7} strokeWidth="1.6" strokeLinecap="round" />
        })}
        <m.g initial={{ x: reduced ? x : 0 }} animate={{ x }} transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 70, damping: 16 }}>
          <rect x="-1.75" y="6" width="3.5" height="32" rx="1.75" fill="var(--accent-2)" />
        </m.g>
      </svg>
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
    <button type="button" className="pill-action" aria-label={aria} disabled={disabled} onClick={() => { haptic(10); onClick() }}>
      {label}<span className="plus" aria-hidden="true">{icon ?? <Plus size={20} />}</span>
    </button>
  )
}

/* ── Aura card: the coloured main card of every area ─────────── */
export function AuraCard({ title, pill, value, label, valueText, caption, text, height = 46, children, ruler, danger }: {
  title: string; pill?: ReactNode; value: number; label: string; valueText: string; caption: string; text: string; height?: number
  ruler?: { value: number; label: string; valueText: string }; danger?: boolean; children?: ReactNode
}) {
  const id = useId()
  const ring = useRingAlign()
  const reduced = useReduced()
  const v = useTween(value, 1.3)
  const paths = useMemo(() => SHAPES.map((sh) => blobPath(sh.map((r) => r * 1.32), 160, 130)), [])
  const morph = { d: [paths[0], paths[1], paths[2], paths[0]] }
  const scale = 0.8 + 0.2 * v
  return (
    <section className="aura-card flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="m-0 text-[17px] font-medium">{title}</h2>
        {pill}
      </div>
      <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(clamp(value) * 100)} aria-valuetext={valueText} ref={ring.ref} className="aura-stage relative w-full" style={{ aspectRatio: '320 / 250', ...ring.style }}>
        <svg viewBox="0 0 320 260" className="aura-svg absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
          <defs>
            <radialGradient id={id}>
              <stop offset="0" stopColor={danger ? '#3a0a08' : 'var(--core)'} /><stop offset=".42" stopColor={danger ? '#3a0a08' : 'var(--core)'} />
              <stop offset=".72" stopColor={danger ? '#ff4a3a' : 'var(--hot)'} /><stop offset="1" stopColor={danger ? '#ff4a3a' : 'var(--hot)'} stopOpacity="0" />
            </radialGradient>
            <filter id={id + 'b'} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7" /></filter>
          </defs>
          <m.g style={{ transformBox: 'fill-box', transformOrigin: 'center' }} initial={false} animate={{ scale: reduced ? scale : [scale, scale * 1.03, scale] }} transition={reduced ? { duration: 0 } : { duration: 6, repeat: Infinity, ease: 'easeInOut' }}>
            <m.path d={paths[0]} animate={morph} transition={reduced ? { duration: 0 } : { duration: 18, repeat: Infinity, ease: 'easeInOut' }} fill={`url(#${id})`} filter={`url(#${id}b)`} />
          </m.g>
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-center" style={{ color: '#fff' }}>
          <span className="eyebrow absolute left-0 right-0" style={{ color: 'rgba(255,255,255,.85)', bottom: `calc(50% + ${height / 2 + 12}px)` }}>{caption}</span>
          <DotNumber text={text} height={height} label={valueText} />
        </div>
      </div>
      {ruler && <Ruler {...ruler} />}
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
            style={on ? { background: '#f4f1ea', color: '#0b0b0d' } : { border: '1px solid var(--glass-border)', color: 'var(--fg)' }}>
            {!on && <span aria-hidden="true" className="absolute inset-x-0 bottom-0" style={{ height: `${f * 100}%`, background: 'var(--accent)', opacity: 0.4 }} />}
            <span className="relative">{letters[wd]}</span>
          </div>
        )
      })}
    </div>
  )
}

/* ── Bento tile ──────────────────────────────────────────────── */
const TONES = {
  sage: ['#2f5d3d', '#14301f', 'rgba(200,242,107,.5)'], pink: ['#a3216f', '#3a1040', 'rgba(255,122,200,.5)'], blue: ['#1b3f8f', '#0b1d4a', 'rgba(111,208,255,.55)'],
  orange: ['#b8431c', '#4e1a14', 'rgba(255,179,71,.55)'], violet: ['#4a2f9c', '#1a1140', 'rgba(224,128,224,.5)'], teal: ['#14636f', '#0a2a33', 'rgba(111,224,208,.5)'], amber: ['#8f5a14', '#3a2208', 'rgba(244,199,106,.5)'],
} as const
export type Tone = keyof typeof TONES

export function Tile({ tone, label, value, unit, sub, wide, ratio, visual, to }: { tone: Tone; label: string; value: string; unit?: string; sub?: string; wide?: boolean; ratio?: number; visual?: 'ruler' | 'dots'; to?: string }) {
  const [a, b, g] = TONES[tone]
  const r = clamp(ratio ?? 0)
  const body = (
    <>
      <span className="text-[13px] font-medium" style={{ color: 'rgba(255,255,255,.9)' }}>{label}</span>
      {wide && ratio !== undefined && (
        <span aria-hidden="true" className="absolute right-4 top-4 grid h-[72px] w-[72px] place-items-center rounded-full text-[20px] font-medium" style={{ border: '1.5px solid rgba(255,255,255,.55)' }}>{Math.round(r * 100)}</span>
      )}
      <span>
        <span className="tabnum block whitespace-nowrap text-[30px] font-medium leading-none tracking-tight">{value}{unit && <span className="ml-1 text-[14px] font-normal" style={{ color: 'rgba(255,255,255,.85)' }}>{unit}</span>}</span>
        {sub && <span className="mt-1 block truncate text-[13px]" style={{ color: 'rgba(255,255,255,.82)' }}>{sub}</span>}
        {visual === 'ruler' && (
          <svg viewBox="0 0 100 14" className="mt-2 block h-3.5 w-full" preserveAspectRatio="none" aria-hidden="true">
            {Array.from({ length: 26 }, (_, i) => <line key={i} x1={i * 4} x2={i * 4} y1="5" y2="14" stroke="#fff" strokeOpacity={Math.abs(i * 4 - r * 100) < 8 ? 0.95 : 0.3} strokeWidth="1" />)}
            <path d={`M${r * 100 - 3},0 L${r * 100 + 3},0 L${r * 100},5Z`} fill="#f2d94a" />
          </svg>
        )}
        {visual === 'dots' && (
          <span aria-hidden="true" className="mt-2 flex gap-1.5">{Array.from({ length: 7 }, (_, i) => <span key={i} className="h-2 w-2 rounded-full" style={{ background: '#fff', opacity: i < Math.round(r * 7) ? 0.95 : 0.28 }} />)}</span>
        )}
      </span>
    </>
  )
  const cls = `relative flex min-h-[132px] min-w-0 flex-col justify-between rounded-[28px] p-4 no-underline ${wide ? 'col-span-2' : ''}`
  const st = { background: `radial-gradient(130px 110px at 88% 12%, ${g}, transparent 70%), linear-gradient(145deg, ${a}, ${b})`, color: '#fff' }
  return to ? <a href={`#${to}`} className={cls} style={st}>{body}</a> : <div className={cls} style={st}>{body}</div>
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
