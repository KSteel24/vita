import { ChevronLeft } from 'lucide-react'
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { haptic } from '../../core/haptics'

export function Card({ className = '', ...p }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`glass p-5 ${className}`} {...p} />
}

export function PageHeader({ title, back, right }: { title: string; back?: boolean | string; right?: ReactNode }) {
  const nav = useNavigate()
  return (
    <header className="mb-1 grid min-h-[44px] grid-cols-[1fr_auto_1fr] items-center gap-3 pt-1">
      <div className="flex justify-start">
        {back && (
          <button className="btn iconbtn shrink-0" aria-label="Zurück" onClick={() => (typeof back === 'string' ? nav(back) : nav(-1))}>
            <ChevronLeft size={22} />
          </button>
        )}
      </div>
      <h1 className="m-0 min-w-0 truncate text-center text-[26px] font-light leading-tight tracking-tight">{title}</h1>
      <div className="flex justify-end">{right}</div>
    </header>
  )
}

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: 'primary' | 'glass' | 'danger'; icon?: boolean }
export function Btn({ variant = 'glass', icon, className = '', onClick, ...p }: BtnProps) {
  const v = variant === 'primary' ? 'btn-primary' : variant === 'danger' ? 'btn-danger' : ''
  return <button type="button" className={`btn ${v} ${icon ? 'iconbtn' : ''} ${className}`} onClick={(e) => { haptic(8); onClick?.(e) }} {...p} />
}

export function Empty({ icon, title, text }: { icon: ReactNode; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-6 text-center">
      <div className="opacity-80" aria-hidden="true">{icon}</div>
      <p className="m-0 font-bold">{title}</p>
      {text && <p className="muted m-0 max-w-[260px] text-sm">{text}</p>}
    </div>
  )
}

export function Stat({ icon, label, value, sub }: { icon: ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl" style={{ background: 'var(--field)' }} aria-hidden="true">{icon}</div>
      <div className="min-w-0">
        <div className="label">{label}</div>
        <div className="tabnum truncate text-lg font-extrabold leading-tight">{value}</div>
        {sub && <div className="muted text-xs">{sub}</div>}
      </div>
    </div>
  )
}
