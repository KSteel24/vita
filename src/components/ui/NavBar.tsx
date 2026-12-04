import { Droplet, Home, LayoutGrid, Moon, Pill, User, Utensils, type LucideIcon } from 'lucide-react'
import { AnimatePresence, m } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { haptic } from '../../core/haptics'

const ITEMS: { to: string; label: string; Icon: LucideIcon; end?: boolean }[] = [
  { to: '/', label: 'Start', Icon: Home, end: true },
  { to: '/food', label: 'Essen', Icon: Utensils },
  { to: '/water', label: 'Wasser', Icon: Droplet },
  { to: '/supplements', label: 'Supps', Icon: Pill },
  { to: '/sleep', label: 'Schlaf', Icon: Moon },
  { to: '/profile', label: 'Profil', Icon: User },
]

/** Names for pages that are not a tab of their own. */
const SUB: Record<string, string> = { '/steps': 'Schritte', '/activity': 'Training', '/burn': 'Verbrannt', '/stats': 'Statistik', '/body': 'Körper', '/settings': 'Einstellungen', '/achievements': 'Erfolge', '/about': 'Info' }

const GLASS = { background: 'rgba(255,255,255,.12)', border: '.75px solid rgba(255,255,255,.55)', WebkitBackdropFilter: 'blur(12px)', backdropFilter: 'blur(12px)', color: '#fff' } as const

/** Navigation as an island: the current area plus six dots; a tap opens all areas, a swipe moves to the neighbour. */
export function NavBar() {
  const { pathname } = useLocation()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const down = useRef(0)
  const idx = ITEMS.findIndex((i) => (i.end ? pathname === i.to : pathname === i.to || pathname.startsWith(i.to + '/')))
  const here = idx >= 0 ? ITEMS[idx] : null
  const label = here?.label ?? SUB[pathname] ?? 'Menü'
  const Icon = here?.Icon ?? LayoutGrid

  useEffect(() => { setOpen(false) }, [pathname])
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open])

  const go = (d: number) => {
    const base = idx >= 0 ? idx : 0
    const n = Math.max(0, Math.min(ITEMS.length - 1, base + d))
    if (n !== idx) { haptic(12); nav(ITEMS[n].to) }
  }

  return (
    <>
      {open && <div className="absolute inset-0 z-20" aria-hidden="true" onClick={() => setOpen(false)} />}
      <nav aria-label="Hauptnavigation" className="dark-scope absolute z-30 flex justify-center" style={{ left: 12, right: 12, bottom: 'calc(10px + var(--sab))' }}>
        {/* Screenreader und Tastatur erreichen alle Bereiche immer */}
        {!open && <ul className="sr-only">{ITEMS.map(({ to, label: l, end }) => <li key={to}><NavLink to={to} end={end}>{l}</NavLink></li>)}</ul>}
        <AnimatePresence mode="popLayout" initial={false}>
          {open ? (
            <m.ul key="bar" layout className="m-0 flex w-full list-none items-center justify-between p-1.5" style={{ ...GLASS, borderRadius: 30 }}
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 420, damping: 32 }}>
              {ITEMS.map(({ to, label: l, Icon: I, end }) => (
                <li key={to} className="flex-1">
                  <NavLink to={to} end={end} onClick={() => haptic(8)} className="relative grid h-[56px] place-content-center justify-items-center gap-1 no-underline" style={{ color: '#fff' }}>
                    {({ isActive }) => (
                      <>
                        <I size={22} strokeWidth={1.7} aria-hidden="true" style={{ opacity: isActive ? 1 : 0.62 }} />
                        <span className="text-[10.5px] font-medium leading-none" style={{ opacity: isActive ? 1 : 0.62 }}>{l}</span>
                        {isActive && <span aria-hidden="true" className="absolute bottom-0.5 h-[2.5px] w-5 rounded-full" style={{ background: 'var(--yellow)', boxShadow: '0 0 10px var(--yellow)' }} />}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </m.ul>
          ) : (
            <m.button key="island" layout type="button" aria-label={`${label}, Navigation öffnen`} aria-expanded={false}
              className="flex h-[56px] items-center gap-4 border-0 px-5" style={{ ...GLASS, borderRadius: 30, touchAction: 'pan-y' }}
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              onPointerDown={(e) => { down.current = e.clientX }}
              onPointerUp={(e) => { const dx = e.clientX - down.current; if (dx < -40) go(1); else if (dx > 40) go(-1) }}
              onClick={(e) => { if (Math.abs(e.clientX - down.current) < 12) { haptic(8); setOpen(true) } }}>
              <span className="flex items-center gap-2.5"><Icon size={24} strokeWidth={1.7} aria-hidden="true" /><span className="text-[15px] font-semibold">{label}</span></span>
              <span aria-hidden="true" className="h-[22px] w-px" style={{ background: 'rgba(255,255,255,.4)' }} />
              <span aria-hidden="true" className="flex items-center gap-[7px]">
                {ITEMS.map((it, i) => i === idx
                  ? <m.span key={it.to} layoutId="nav-dot" className="h-[6px] w-[18px] rounded-full" style={{ background: 'var(--yellow)', boxShadow: '0 0 10px var(--yellow)' }} />
                  : <span key={it.to} className="h-[6px] w-[6px] rounded-full" style={{ background: '#fff', opacity: 0.55 }} />)}
              </span>
            </m.button>
          )}
        </AnimatePresence>
      </nav>
    </>
  )
}
