import { Droplet, Home, Moon, Pill, User, Utensils } from 'lucide-react'
import { m } from 'framer-motion'
import { NavLink } from 'react-router-dom'
import { haptic } from '../../core/haptics'

const ITEMS = [
  { to: '/', label: 'Start', Icon: Home, end: true },
  { to: '/food', label: 'Essen', Icon: Utensils },
  { to: '/water', label: 'Wasser', Icon: Droplet },
  { to: '/supplements', label: 'Supps', Icon: Pill },
  { to: '/sleep', label: 'Schlaf', Icon: Moon },
  { to: '/profile', label: 'Profil', Icon: User },
]

export function NavBar() {
  return (
    <nav aria-label="Hauptnavigation" className="dark-scope absolute inset-x-3 z-30" style={{ bottom: 'calc(10px + var(--sab))' }}>
      <ul className="nav-pill m-0 flex list-none items-center justify-between p-1.5" style={{ borderRadius: 30 }}>
        {ITEMS.map(({ to, label, Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink to={to} end={end} onClick={() => haptic(6)} className="relative grid h-[58px] place-content-center justify-items-center gap-0.5 rounded-3xl no-underline">
              {({ isActive }) => (
                <>
                  {isActive && <m.span layoutId="nav-active" transition={{ type: 'spring', stiffness: 420, damping: 34 }} className="absolute inset-0.5 rounded-3xl" style={{ background: '#f4f1ea' }} />}
                  <Icon size={22} strokeWidth={isActive ? 2.6 : 2} style={{ color: isActive ? '#0b0b0d' : 'rgba(244,241,234,.78)', position: 'relative' }} />
                  <span className="relative text-[10.5px] font-bold leading-none" style={{ color: isActive ? '#0b0b0d' : 'rgba(244,241,234,.78)' }}>{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
