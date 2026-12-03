import { useLiveQuery } from 'dexie-react-hooks'
import { Check, ChevronRight, Download, Droplet, Flame, Moon, Pill, Settings as Cog, Utensils } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CountUp } from '../../components/ui/CountUp'
import { Btn, Card } from '../../components/ui/Glass'
import { ShoeIcon } from '../../components/ui/Icons'
import { Ring } from '../../components/ui/Ring'
import { Spark } from '../../components/ui/Spark'
import { pctDelta } from '../../core/calc'
import { addDays } from '../../core/date'
import { db } from '../../core/db/db'
import { useDerived } from '../../core/derived'
import { distText, int, litersText, sleepText } from '../../core/format'
import { useInstall } from '../../core/install'
import { dosesForDay } from '../../core/notifications/schedule'
import { useApp } from '../../core/store'
import { useDaySummary, useRange } from '../../core/summary'
import { useToday } from '../../core/today'
import { dayCompliance } from '../supplements/stats'

const greeting = () => {
  const h = new Date().getHours()
  return h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : 'Guten Abend'
}

function Delta({ pct, neutral }: { pct: number | null; neutral?: boolean }) {
  if (pct == null) return <span className="muted text-xs">kein Vergleich</span>
  return <span className="text-xs font-bold" style={{ color: neutral ? 'var(--fg2)' : pct >= 0 ? 'var(--ok)' : 'var(--danger)' }}>{pct >= 0 ? '▲' : '▼'} {Math.abs(pct)} % zu gestern</span>
}

function Metric({ to, icon, label, value, sub, delta, spark, color, neutral }: { to: string; icon: ReactNode; label: string; value: ReactNode; sub: string; delta: number | null; spark: number[]; color: string; neutral?: boolean }) {
  return (
    <Link to={to} className="glass flex min-w-0 flex-col gap-1.5 p-4 no-underline" style={{ color: 'inherit', borderRadius: 24 }}>
      <div className="flex items-center gap-2"><span aria-hidden="true" style={{ color }}>{icon}</span><span className="label">{label}</span></div>
      <div className="tabnum text-[26px] font-black leading-none">{value}</div>
      <div className="muted truncate text-xs">{sub}</div>
      <Spark values={spark} color={color} />
      <Delta pct={delta} neutral={neutral} />
    </Link>
  )
}

function Routine({ to, icon, title, text, done }: { to: string; icon: ReactNode; title: string; text: string; done: boolean }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-2xl p-3 no-underline" style={{ background: 'var(--field)', color: 'inherit' }}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: done ? 'color-mix(in srgb, var(--ok) 22%, transparent)' : 'var(--glass-strong)' }} aria-hidden="true">{done ? <Check size={20} color="var(--ok)" /> : icon}</span>
      <span className="min-w-0 flex-1"><span className="block font-bold">{title}</span><span className="muted block truncate text-sm">{text}</span></span>
      <ChevronRight size={18} aria-hidden="true" className="muted" />
    </Link>
  )
}

export default function Home() {
  const today = useToday((s) => s.day)
  const settings = useApp((x) => x.settings)
  const der = useDerived()
  const s = useDaySummary()
  const r = useRange(7)
  const inst = useInstall()
  const sups = useLiveQuery(() => db.supplements.toArray(), [])
  const intakes = useLiveQuery(() => db.intakes.where('day').between(addDays(today, -1), today, true, true).toArray(), [today])
  const { due, taken } = dayCompliance(sups ?? [], intakes ?? [], today)
  const doseCount = (sups ?? []).reduce((a, x) => a + dosesForDay(x, today).length, 0)
  const rows = r.rows ?? []
  const last = rows[rows.length - 1], prev = rows[rows.length - 2]
  const spark = (k: 'steps' | 'water' | 'eaten' | 'sleep') => (rows.length ? rows.map((x) => x[k]) : [0, 0, 0, 0, 0, 0, 0])
  const sleepToday = last?.sleep ?? 0
  const waterLeft = Math.max(0, der.waterGoal - s.waterMl)
  const name = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="stack flex flex-col gap-4">
      <header className="flex items-center justify-between px-1 pt-1">
        <div>
          <h1 className="m-0 text-[28px] font-black leading-tight tracking-tight">{greeting()}</h1>
          <p className="muted m-0 text-sm">{name}</p>
        </div>
        <Link to="/settings" aria-label="Einstellungen" className="btn iconbtn no-underline"><Cog size={22} /></Link>
      </header>

      <Link to="/steps" className="hero glass flex items-center gap-4 p-5 no-underline" aria-label="Schritte öffnen" style={{ color: '#fff' }}>
        <div className="shrink-0">
          <Ring size={168} stroke={13} value={s.steps / settings.stepGoal} label="Schritte heute" valueText={`${int(s.steps)} von ${int(settings.stepGoal)}`} color="#a8f27f" color2="#7fe3ff">
            <ShoeIcon size={26} />
            <div className="tabnum text-[30px] font-black leading-none"><CountUp value={s.steps} format={int} /></div>
            <div className="text-xs" style={{ color: 'var(--fg2)' }}>von {int(settings.stepGoal)}</div>
          </Ring>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="text-sm font-bold" style={{ color: 'var(--fg2)' }}>Schritte heute</span>
          <div className="rounded-2xl px-3 py-2" style={{ background: 'var(--field)' }}><div className="text-xs" style={{ color: 'var(--fg2)' }}>Distanz</div><div className="tabnum font-extrabold">{distText(s.km, settings.units)}</div></div>
          <div className="rounded-2xl px-3 py-2" style={{ background: 'var(--field)' }}><div className="flex items-center gap-1 text-xs" style={{ color: 'var(--fg2)' }}><Flame size={13} aria-hidden="true" /> Aktiv</div><div className="tabnum font-extrabold"><CountUp value={s.active} format={(n) => `${int(n)} kcal`} /></div></div>
        </div>
      </Link>

      <div className="grid grid-cols-2 gap-3">
        <Metric to="/water" icon={<Droplet size={18} />} label="Wasser" color="#1f86d6" value={<CountUp value={s.waterMl} format={litersText} />} sub={`Ziel ${litersText(der.waterGoal)}`} delta={last && prev ? pctDelta(last.water, prev.water) : null} spark={spark('water')} />
        <Metric to="/food" icon={<Utensils size={18} />} label="Kalorien übrig" color="#d9622b" value={<CountUp value={Math.max(0, s.budget.remaining)} format={int} />} sub={`${int(s.eaten)} kcal gegessen`} neutral delta={last && prev ? pctDelta(last.eaten, prev.eaten) : null} spark={spark('eaten')} />
        <Metric to="/sleep" icon={<Moon size={18} />} label="Schlaf" color="#6d52d6" value={sleepText(sleepToday)} sub={`Ziel ${sleepText(settings.sleepGoalMin)}`} delta={last && prev ? pctDelta(last.sleep, prev.sleep) : null} spark={spark('sleep')} />
        <Link to="/supplements" className="glass flex min-w-0 flex-col gap-1.5 p-4 no-underline" style={{ color: 'inherit', borderRadius: 24 }}>
          <div className="flex items-center gap-2"><Pill size={18} color="#8a45c9" aria-hidden="true" /><span className="label">Supplements</span></div>
          <div className="tabnum text-[26px] font-black leading-none">{due === 0 && doseCount === 0 ? '–' : `${taken}/${due}`}</div>
          <div className="muted truncate text-xs">{doseCount === 0 ? 'Noch keine angelegt' : taken === due ? 'Alles genommen' : `${due - taken} noch offen`}</div>
          <div className="h-2 overflow-hidden rounded-full" style={{ background: 'var(--field)' }} aria-hidden="true"><div className="h-full rounded-full" style={{ width: `${due ? (taken / due) * 100 : 0}%`, background: '#8a45c9', transition: 'width .8s cubic-bezier(.2,.8,.2,1)' }} /></div>
          <span className="muted text-xs">heute</span>
        </Link>
      </div>

      <Card className="flex flex-col gap-2.5">
        <h2 className="m-0 text-lg font-extrabold">Heute noch</h2>
        <Routine to="/water" icon={<Droplet size={20} color="#1f86d6" />} title="Wasser" done={waterLeft === 0} text={waterLeft === 0 ? 'Tagesziel erreicht' : `Noch ${int(waterLeft)} ml bis zum Ziel`} />
        <Routine to="/supplements" icon={<Pill size={20} color="#8a45c9" />} title="Supplements" done={doseCount > 0 && taken === due} text={doseCount === 0 ? 'Lege dein erstes Supplement an' : taken === due ? 'Alles genommen' : `${due - taken} Einnahme${due - taken === 1 ? '' : 'n'} offen`} />
        <Routine to="/food" icon={<Utensils size={20} color="#d9622b" />} title="Essen" done={s.eaten > 0 && s.budget.remaining <= 0} text={s.meals.length ? `${s.meals.length} Mahlzeit${s.meals.length === 1 ? '' : 'en'} eingetragen` : 'Noch nichts eingetragen'} />
        <Routine to="/sleep" icon={<Moon size={20} color="#6d52d6" />} title="Schlaf" done={sleepToday >= settings.sleepGoalMin} text={sleepToday ? `Letzte Nacht ${sleepText(sleepToday)}` : 'Schlaf noch nicht eingetragen'} />
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Link to="/stats" className="btn no-underline">Statistik</Link>
        <Link to="/activity" className="btn no-underline">Training</Link>
      </div>
      <p className="muted m-0 px-1 text-center text-xs">Alle Daten bleiben lokal auf deinem Gerät.</p>

      {!inst.installed && (inst.canPrompt || inst.ios) && (
        <Card className="flex flex-col gap-2">
          <h2 className="m-0 flex items-center gap-2 text-lg font-extrabold"><Download size={20} aria-hidden="true" /> Als App installieren</h2>
          {inst.ios ? <p className="muted m-0 text-sm">Tippe in Safari auf <strong>Teilen</strong> und dann auf <strong>Zum Home-Bildschirm</strong>. Nur so funktionieren Benachrichtigungen auf dem iPhone.</p>
            : <><p className="muted m-0 text-sm">Offline nutzbar, eigenes Icon, Vollbild.</p><Btn variant="primary" onClick={() => void inst.install()}>Installieren</Btn></>}
        </Card>
      )}
    </div>
  )
}
