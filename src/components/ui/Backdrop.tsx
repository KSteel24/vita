import { AnimatePresence, m } from 'framer-motion'
import { memo, useMemo } from 'react'
import type { Scene } from './scenes'

const W = 400, H = 800

function ridge(seed: number, y: number, amp: number): string {
  const n = 12
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const v = 0.5 * Math.sin(seed + i * 0.95) + 0.3 * Math.sin(seed * 1.7 + i * 2.3) + 0.2 * Math.sin(seed * 0.3 + i * 4.1)
    return [(i * W) / n, y - amp * Math.pow(0.5 + 0.5 * v, 1.5) * 1.5] as const
  })
  let d = `M0,${H} L0,${pts[0][1]}`
  for (let i = 0; i < n; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]
    d += ` Q${x0},${y0} ${(x0 + x1) / 2},${(y0 + y1) / 2}`
  }
  return d + ` L${W},${pts[n][1]} L${W},${H} Z`
}

const STARS = Array.from({ length: 34 }, (_, i) => ({
  x: (Math.sin(i * 91.7) * 0.5 + 0.5) * W, y: (Math.sin(i * 33.1 + 1) * 0.5 + 0.5) * H * 0.55,
  r: 0.8 + (i % 3) * 0.55, d: (i % 9) * 0.35,
}))

const PARTICLES = Array.from({ length: 14 }, (_, i) => ({
  x: (Math.sin(i * 12.9) * 0.5 + 0.5) * W, y: 380 + (Math.sin(i * 7.3) * 0.5 + 0.5) * 300, r: 1.2 + (i % 3) * 0.6, d: (i % 7) * 0.6,
}))

function Pine({ x, y, s, c }: { x: number; y: number; s: number; c: string }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0,-70 L16,-34 L8,-34 L22,-4 L-22,-4 L-8,-34 L-16,-34 Z" fill={c} />
}

function Cloud({ x, y, s, o, delay }: { x: number; y: number; s: number; o: number; delay: number }) {
  return (
    <g className="cloud" style={{ animationDelay: `${-delay}s` }} opacity={o}>
      <g transform={`translate(${x} ${y}) scale(${s})`} fill="#fff">
        <ellipse cx="0" cy="0" rx="46" ry="15" /><ellipse cx="-18" cy="-10" rx="22" ry="16" /><ellipse cx="14" cy="-14" rx="26" ry="20" />
      </g>
    </g>
  )
}

function Motif({ scene }: { scene: Scene }) {
  const dark = scene.ridges[2]
  switch (scene.motif) {
    case 'pines':
      return <g opacity=".95">{[30, 70, 345, 380, 310].map((x, i) => <Pine key={x} x={x} y={730 - (i % 2) * 14} s={1.3 - (i % 3) * 0.2} c={dark} />)}<Cloud x={90} y={170} s={1} o={0.55} delay={4} /><Cloud x={320} y={230} s={0.7} o={0.4} delay={12} /></g>
    case 'path':
      return (
        <g>
          <path d="M150,800 C190,720 120,680 200,630 C270,585 230,540 255,505" stroke="#fff" strokeOpacity=".5" strokeWidth="14" strokeLinecap="round" fill="none" strokeDasharray="2 22" />
          <Cloud x={110} y={150} s={1.1} o={0.5} delay={2} /><Cloud x={310} y={210} s={0.8} o={0.4} delay={9} />
        </g>
      )
    case 'sun':
      return <g><circle cx={200} cy={270} r={44} fill="#fff6dc" opacity=".92" /><Cloud x={80} y={220} s={0.9} o={0.5} delay={6} /><Cloud x={330} y={300} s={1} o={0.45} delay={1} /></g>
    case 'lake':
      return (
        <g>
          <ellipse cx={200} cy={690} rx={170} ry={22} fill="#fff" opacity=".18" />
          {[0, 1, 2].map((i) => <ellipse key={i} className="ripple" style={{ animationDelay: `${i * 1.3}s` }} cx={200} cy={690} rx={60} ry={9} fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="1.5" />)}
          <path d="M335,470 L335,600" stroke="#fff" strokeOpacity=".5" strokeWidth="6" strokeLinecap="round" strokeDasharray="14 10" className="floaty" />
          <Cloud x={100} y={190} s={1} o={0.5} delay={3} />
        </g>
      )
    case 'lavender':
      return <g>{Array.from({ length: 22 }, (_, i) => <ellipse key={i} cx={10 + i * 18} cy={720 - (i % 4) * 8} rx="3" ry="14" fill="#7c5fc8" opacity={0.55 + (i % 3) * 0.15} className="star" style={{ animationDelay: `${(i % 6) * 0.4}s`, animationDuration: '5s' }} />)}<Cloud x={300} y={200} s={0.9} o={0.45} delay={5} /></g>
    case 'moon':
      return <g><circle cx={300} cy={150} r={34} fill="#f3efff" /><circle cx={314} cy={142} r={30} fill={scene.sky[0]} opacity=".92" /><Cloud x={90} y={260} s={1} o={0.16} delay={7} /><Cloud x={280} y={340} s={0.8} o={0.14} delay={2} /></g>
    case 'forest':
      return <g>{[20, 60, 100, 300, 340, 380].map((x, i) => <Pine key={x} x={x} y={745 - (i % 3) * 10} s={1.4 - (i % 3) * 0.2} c={dark} />)}{PARTICLES.map((p, i) => <circle key={i} className="star" cx={p.x} cy={p.y} r={p.r} fill="#fff" opacity=".6" style={{ animationDelay: `${p.d}s` }} />)}</g>
    case 'mist':
      return <g><Cloud x={120} y={200} s={1.2} o={0.5} delay={3} /><Cloud x={300} y={260} s={0.9} o={0.4} delay={11} /></g>
    default:
      return <g><Cloud x={110} y={170} s={1.2} o={0.6} delay={1} /><Cloud x={300} y={250} s={0.9} o={0.5} delay={8} /></g>
  }
}

function SceneArt({ scene, mode }: { scene: Scene; mode: 'light' | 'dark' }) {
  const seed = scene.id.length * 3.7 + scene.id.charCodeAt(0)
  const paths = useMemo(() => [ridge(seed, 560, 120), ridge(seed + 2, 640, 110), ridge(seed + 5, 720, 90)], [seed])
  const [s1, s2, s3] = scene.sky
  const gid = `sky-${scene.id}`
  return (
    <svg className="absolute inset-0 h-full w-full" style={{ transform: 'translateY(calc(var(--par, 0) * -0.04px))' }} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={s1} /><stop offset=".55" stopColor={s2} /><stop offset="1" stopColor={s3} />
        </linearGradient>
        <radialGradient id={`glow-${scene.id}`}>
          <stop offset="0" stopColor={scene.glow?.color ?? '#fff'} stopOpacity=".9" />
          <stop offset="1" stopColor={scene.glow?.color ?? '#fff'} stopOpacity="0" />
        </radialGradient>
        <filter id="blur-mist"><feGaussianBlur stdDeviation="14" /></filter>
      </defs>
      <rect width={W} height={H} fill={`url(#${gid})`} />
      {scene.glow && <circle cx={scene.glow.x * W} cy={scene.glow.y * H} r="190" fill={`url(#glow-${scene.id})`} opacity={mode === 'dark' ? 0.55 : 0.75} />}
      {scene.stars && STARS.map((s, i) => (
        <circle key={i} className="star" cx={s.x} cy={s.y} r={s.r} fill="#fff" style={{ animationDelay: `${s.d}s` }} />
      ))}
      <path d={paths[0]} fill={scene.ridges[0]} />
      <g className="mist" filter="url(#blur-mist)" opacity=".55"><ellipse cx="120" cy="590" rx="200" ry="26" fill={scene.mist} /><ellipse cx="320" cy="640" rx="180" ry="20" fill={scene.mist} /></g>
      <path d={paths[1]} fill={scene.ridges[1]} />
      <g className="mist" filter="url(#blur-mist)" opacity=".4" style={{ animationDirection: 'alternate-reverse' }}><ellipse cx="260" cy="690" rx="220" ry="24" fill={scene.mist} /></g>
      <path d={paths[2]} fill={scene.ridges[2]} />
      <Motif scene={scene} />
    </svg>
  )
}

export const Backdrop = memo(function Backdrop({ scene, mode }: { scene: Scene; mode: 'light' | 'dark' }) {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <AnimatePresence initial={false}>
        <m.div key={scene.id} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }}>
          <SceneArt scene={scene} mode={mode} />
        </m.div>
      </AnimatePresence>
      <div className="absolute inset-0" style={{ background: 'var(--veil)' }} />
    </div>
  )
})
