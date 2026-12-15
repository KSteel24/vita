import { Droplet, Footprints, Home, Moon, Pill, User, Utensils, type LucideIcon } from 'lucide-react'
import { AnimatePresence, m } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { haptic } from '../../core/haptics'
import { MODES } from '../../core/modes'
import { modeSwipe, registerNav } from '../../core/modeSwipe'
import { triggerTake } from '../../core/takeAction'

export const ITEMS: { to: string; label: string; Icon: LucideIcon; end?: boolean }[] = [
  { to: '/', label: 'Start', Icon: Home, end: true },
  { to: '/food', label: 'Essen', Icon: Utensils },
  { to: '/water', label: 'Wasser', Icon: Droplet },
  { to: '/steps', label: 'Schritte', Icon: Footprints },
  { to: '/supplements', label: 'Supps', Icon: Pill },
  { to: '/sleep', label: 'Schlaf', Icon: Moon },
  { to: '/profile', label: 'Profil', Icon: User },
]

/** Names and home tab for pages that are not a tab of their own. */
const PROFILE = MODES.indexOf('/profile'), STEPS = MODES.indexOf('/steps')
export const SUB: Record<string, { name: string; tab: number }> = {
  '/activity': { name: 'Training', tab: STEPS }, '/burn': { name: 'Verbrannt', tab: STEPS }, '/stats': { name: 'Statistik', tab: 0 },
  '/body': { name: 'Körper', tab: PROFILE }, '/settings': { name: 'Einstellungen', tab: PROFILE }, '/achievements': { name: 'Erfolge', tab: PROFILE }, '/about': { name: 'Info', tab: PROFILE },
}

const GAP = 26 // Grad je Bereich
const R = 340 // Radius des Bogens in px
const APEX = 56 // Abstand Bogenscheitel zur Oberkante
const PER = 70 // Zieh-Pixel je Bereich
const clampPos = (v: number) => Math.max(-0.35, Math.min(ITEMS.length - 1 + 0.35, v))

/** Bogen-Rad: nur der aktuelle Bereich ragt aus dem Bogen; seitliches Ziehen dreht das Rad, Loslassen wechselt. */
export function NavBar() {
  const { pathname } = useLocation()
  const nav = useNavigate()
  const idx = ITEMS.findIndex((i) => (i.end ? pathname === i.to : pathname === i.to || pathname.startsWith(i.to + '/')))
  const sub = SUB[pathname]
  const home = idx >= 0 ? idx : sub?.tab ?? 0
  const label = idx >= 0 ? ITEMS[idx].label : sub?.name ?? 'Menü'
  const [pos, setPos] = useState(home)
  const [drag, setDrag] = useState(false)
  const [gone, setGone] = useState(false)
  const g = useRef({ x: 0, p: 0, moved: false, last: home })

  useEffect(() => { registerNav((to) => nav(to)) }, [nav])
  useEffect(() => { if (!g.current.moved) setPos(home) }, [home])

  const choose = (target: number) => {
    const t = Math.max(0, Math.min(ITEMS.length - 1, target))
    if (idx >= 0 && t === idx) { setPos(idx); return }
    if (idx < 0 && t === home && !sub) { setPos(home); return }
    setPos(t)
    if (idx >= 0 && Math.abs(t - idx) === 1) { if (!modeSwipe(t > idx ? 1 : -1)) setPos(home) }
    else { haptic([8, 30, 10]); nav(ITEMS[t].to) }
  }

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    g.current = { x: e.clientX, p: pos, moved: false, last: Math.round(pos) }
    setDrag(true)
  }
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag) return
    const dx = e.clientX - g.current.x
    if (Math.abs(dx) > 14 && !g.current.moved) {
      g.current.moved = true
      try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* ältere Browser */ }
    }
    if (!g.current.moved) return
    const p = clampPos(g.current.p - dx / PER)
    setPos(p)
    const r = Math.round(Math.max(0, Math.min(ITEMS.length - 1, p)))
    if (r !== g.current.last) { g.current.last = r; haptic(10) }
  }
  const up = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag) return
    setDrag(false)
    if (g.current.moved) {
      choose(Math.round(pos))
      setTimeout(() => { g.current.moved = false }, 60)
    } else {
      // Tippen: nächstgelegenes Icon wählen
      const box = e.currentTarget.getBoundingClientRect()
      const x = e.clientX - (box.left + box.width / 2)
      let best = home, bd = 1e9
      ITEMS.forEach((_, i) => {
        const a = ((i - pos) * GAP * Math.PI) / 180
        const d = Math.abs(x - (R + 18) * Math.sin(a))
        if (Math.abs(i - pos) <= 2.2 && d < bd) { bd = d; best = i }
      })
      if (bd < 48) {
        // Tipp aufs aktive Symbol übernimmt der eigene Button (onClick)
        if (best === home && idx >= 0) return
        choose(best)
      }
    }
  }

  const take = () => {
    if (g.current.moved || idx < 0 || gone) return
    const icon = document.querySelector(`[data-nav-icon="${ITEMS[idx].to}"] svg`)
    if (!icon) return
    void Promise.resolve(triggerTake(icon)).then((ok) => { if (ok) { setGone(true); setTimeout(() => setGone(false), 1900) } }).catch(() => { /* nie blockieren */ })
  }

  const shown = Math.max(0, Math.min(ITEMS.length - 1, Math.round(pos)))
  const shownLabel = shown === home ? label : ITEMS[shown].label

  return (
    <nav aria-label="Hauptnavigation" className="dark-scope absolute inset-x-0 z-30 mx-auto" style={{ bottom: 'var(--sab)', height: 100, maxWidth: 560, color: '#fff' }}>
      {/* Screenreader und Tastatur erreichen alle Bereiche immer */}
      <ul className="sr-only">{ITEMS.map(({ to, label: l, end }) => <li key={to}><NavLink to={to} end={end}>{l}</NavLink></li>)}</ul>
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden" style={{ touchAction: 'none', cursor: 'grab' }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { setDrag(false); g.current.moved = false; setPos(home) }}>
        <div className="pointer-events-none absolute left-1/2 rounded-full" style={{ width: 2 * R, height: 2 * R, top: APEX, transform: 'translateX(-50%)', border: '.75px solid var(--border-strong)' }} />
        {ITEMS.map(({ to, Icon }, i) => {
          const d = i - pos, a = d * GAP, rad = (a * Math.PI) / 180
          const near = Math.max(0, 1 - Math.abs(d))
          const vis = Math.abs(d) <= 2.3 ? Math.max(0.28, 0.5 - Math.abs(d) * 0.12) + near * 0.5 : 0
          const x = (R + 18) * Math.sin(rad), y = APEX + R - (R + 18) * Math.cos(rad)
          return (
            <span key={to} data-nav-icon={to} className="pointer-events-none absolute left-1/2 top-0 grid place-items-center" style={{
              width: 44, height: 44, opacity: gone && i === idx ? 0 : Math.min(1, vis), filter: 'drop-shadow(0 1px 8px rgba(0,0,0,.3))',
              transform: `translate(${x - 22}px, ${y - 22 - near * 6}px) rotate(${a}deg) scale(${0.72 + near * 0.5})`,
              transition: drag ? 'none' : `transform .32s cubic-bezier(.3,1.2,.5,1), opacity ${gone ? '.05s' : '.5s'}`,
            }}>
              <Icon size={30} strokeWidth={1.6} />
            </span>
          )
        })}
        {idx >= 0 && (
          <button type="button" tabIndex={-1} aria-label={ITEMS[idx].label} onClick={take}
            className="absolute rounded-full bg-transparent" style={{ width: 60, height: 60, left: 'calc(50% - 30px)', top: 2, WebkitTapHighlightColor: 'transparent', touchAction: 'none' }} />
        )}
        <div className="pointer-events-none absolute inset-x-0 flex flex-col items-center gap-1.5" style={{ top: 74 }}>
          <AnimatePresence mode="wait" initial={false}>
            <m.span key={shownLabel} className="text-[13px] font-semibold leading-none" style={{ textShadow: '0 1px 10px rgba(0,0,0,.35)' }}
              initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.12 }}>{shownLabel}</m.span>
          </AnimatePresence>
          <span className="block h-[2.5px] w-5 rounded-full" style={{ background: 'var(--yellow)', boxShadow: '0 0 10px var(--yellow)' }} />
        </div>
      </div>
    </nav>
  )
}
