import { useLiveQuery } from 'dexie-react-hooks'
import { Check, ChevronRight, Download, Droplet, Footprints, Moon, Pill, Settings as Cog, Utensils } from 'lucide-react'
import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CountUp } from '../../components/ui/CountUp'
import { Btn, Card } from '../../components/ui/Glass'
import { Ruler, useRingAlign } from '../../components/ui/Studio'
import { pctDelta } from '../../core/calc'
import { WEEKDAYS, addDays, lastDays, parseDayKey, weekdayIndex } from '../../core/date'
import { db } from '../../core/db/db'
import { useDerived } from '../../core/derived'
import { distText, int, litersText, sleepText } from '../../core/format'
import { useInstall } from '../../core/install'
import { dosesForDay } from '../../core/notifications/schedule'
import { useApp } from '../../core/store'
import { useDaySummary, useRange } from '../../core/summary'
import { useToday } from '../../core/today'
import { dayCompliance } from '../supplements/stats'

const QUOTES = [
  'Heute zählt jeder Schritt.', 'Klein anfangen. Dranbleiben.', 'Du musst nicht perfekt sein, nur dabei.', 'Stärker als gestern.',
  'Disziplin schlägt Motivation.', 'Ein Tag nach dem anderen.', 'Dein Körper hört zu. Sprich freundlich.', 'Fortschritt, nicht Perfektion.',
  'Mach es für dein Ich von morgen.', 'Atme. Beweg dich. Wiederhole.', 'Heute ist ein guter Tag zum Starten.', 'Kleine Gewohnheiten, große Wirkung.',
  'Was du heute tust, trägt dich morgen.', 'Bleib in Bewegung.', 'Ruhe ist Teil des Trainings.', 'Du bist näher dran, als du denkst.',
  'Wasser, Schlaf, Bewegung. Der Rest folgt.', 'Nicht schneller. Nur stetig.', 'Mach den ersten Schritt.', 'Energie folgt der Tat.',
  'Gib dir selbst Rückenwind.', 'Jede Wiederholung zählt.', 'Heute für dich.', 'Sei stolz auf jeden Fortschritt.',
  'Wer anfängt, hat schon gewonnen.', 'Gesund ist ein Weg, kein Ziel.', 'Trau deinem Körper mehr zu.', 'Lieber ein bisschen als gar nichts.',
  'Du schaffst das, Schritt für Schritt.', 'Konstanz macht den Unterschied.', 'Heute wieder ein Prozent besser.',
]
const quote = (day: string) => QUOTES[Math.floor(parseDayKey(day).getTime() / 86400000) % QUOTES.length]

const greeting = () => {
  const h = new Date().getHours()
  return h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : 'Guten Abend'
}

function Delta({ pct, neutral }: { pct: number | null; neutral?: boolean }) {
  if (pct == null) return <span className="text-xs" style={{ color: 'rgba(255,255,255,.72)' }}>kein Vergleich</span>
  return <span className="text-xs font-semibold" style={{ color: neutral ? 'rgba(255,255,255,.85)' : pct >= 0 ? '#9af0bd' : '#ffb3a8' }}>{pct >= 0 ? '▲' : '▼'} {Math.abs(pct)} % zum Vortag</span>
}

const look = (): CSSProperties => ({ color: '#fff' })

function Tile({ to, label, icon, value, sub, delta, neutral, style, wide }: { to: string; label: string; icon: ReactNode; value: ReactNode; sub: string; delta?: number | null; neutral?: boolean; style: CSSProperties; wide?: boolean }) {
  return (
    <Link to={to} className={`tile flex min-h-[148px] min-w-0 flex-col justify-between rounded-[28px] p-4 no-underline ${wide ? 'col-span-2' : ''}`} style={style}>
      <span className="flex items-center gap-2 text-[13px] font-medium" style={{ color: 'rgba(255,255,255,.9)' }}><span aria-hidden="true">{icon}</span>{label}</span>
      <span>
        <span className="tabnum block whitespace-nowrap text-[28px] font-medium leading-none tracking-tight">{value}</span>
        <span className="mt-1 block truncate text-[13px]" style={{ color: 'rgba(255,255,255,.82)' }}>{sub}</span>
        {delta !== undefined && <span className="mt-1 block"><Delta pct={delta} neutral={neutral} /></span>}
      </span>
    </Link>
  )
}

function Routine({ to, icon, title, text, done }: { to: string; icon: ReactNode; title: string; text: string; done: boolean }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-2xl p-3 no-underline" style={{ background: 'var(--field)', color: 'inherit' }}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: done ? 'color-mix(in srgb, var(--ok) 22%, transparent)' : 'var(--glass-strong)' }} aria-hidden="true">{done ? <Check size={20} color="var(--ok)" /> : icon}</span>
      <span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span><span className="block truncate text-sm" style={{ color: 'var(--fg2)' }}>{text}</span></span>
      <ChevronRight size={18} aria-hidden="true" style={{ color: 'var(--fg3)' }} />
    </Link>
  )
}

export default function Home() {
  const ring = useRingAlign()
  const today = useToday((s) => s.day)
  const settings = useApp((x) => x.settings)
  const [picked, setPicked] = useState<string | null>(null)
  const sel = picked && picked <= today ? picked : today
  const isToday = sel === today
  const der = useDerived()
  const s = useDaySummary(sel)
  const r = useRange(7)
  const inst = useInstall()
  const days = lastDays(today, 7)
  const sups = useLiveQuery(() => db.supplements.toArray(), [])
  const intakes = useLiveQuery(() => db.intakes.where('day').between(addDays(today, -7), today, true, true).toArray(), [today])
  const { due, taken } = dayCompliance(sups ?? [], intakes ?? [], sel)
  const doseCount = (sups ?? []).reduce((a, x) => a + dosesForDay(x, sel).length, 0)
  const rows = r.rows ?? []
  const i = rows.findIndex((x) => x.day === sel)
  const cur = rows[i], prev = rows[i - 1]
  const sleepMin = cur?.sleep ?? 0
  const waterLeft = Math.max(0, der.waterGoal - s.waterMl)
  const dateText = parseDayKey(sel).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between gap-3 pt-1">
        <div className="min-w-0">
          <h1 className="m-0 text-[24px] font-medium leading-tight tracking-tight">{isToday ? greeting() : 'Rückblick'}</h1>
          <p className="m-0 text-sm" style={{ color: 'var(--fg2)' }}>{dateText}</p>
        </div>
        <Link to="/settings" aria-label="Einstellungen" className="btn iconbtn shrink-0 no-underline"><Cog size={22} /></Link>
      </header>

      <div role="radiogroup" aria-label="Tag wählen" className="flex justify-between">
        {days.map((d) => {
          const on = d === sel
          return (
            <button key={d} type="button" role="radio" aria-checked={on} aria-label={parseDayKey(d).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => setPicked(d)}
              className="grid h-11 w-11 place-items-center rounded-full text-sm font-semibold transition-colors"
              style={on ? { background: '#f4f1ea', color: '#0b0b0d', border: '1px solid transparent' } : { background: 'transparent', color: 'var(--fg)', border: '1px solid var(--glass-border)' }}>
              {WEEKDAYS[weekdayIndex(d)].slice(0, 1)}
            </button>
          )
        })}
      </div>

      <Link to="/steps" aria-label="Schritte öffnen" className="flex flex-col items-center gap-3 py-3 no-underline" style={{ color: 'inherit' }}>
        <div ref={ring.ref} className="aura-stage relative w-full" style={ring.style}>
          <span aria-hidden="true" className="halo-ring pointer-events-none absolute left-1/2 top-1/2 rounded-full" style={{ width: 360, height: 360 }} />
          <span aria-hidden="true" className="halo-ring halo-spin pointer-events-none absolute left-1/2 top-1/2 rounded-full" style={{ width: 424, height: 424 }} />
          <div className="absolute inset-0 grid place-items-center">
            <p className="m-0 max-w-[230px] text-center text-[26px] font-light leading-[1.2] tracking-tight" style={{ color: '#fff', textWrap: 'balance' }}>{quote(sel)}</p>
          </div>
          <span className="absolute left-0 right-0 text-center text-[13px]" style={{ bottom: 20, color: 'rgba(255,255,255,.82)' }}>{distText(s.km, settings.units)}, {int(s.active)} kcal aktiv, Ziel {int(settings.stepGoal)}</span>
        </div>
        <Ruler value={s.steps / settings.stepGoal} label="Schritte heute" valueText={`${int(s.steps)} von ${int(settings.stepGoal)}`} />
      </Link>

      <div className="grid grid-cols-2 gap-3">
        <Tile wide to="/steps" label="Schritte" icon={<Footprints size={16} />} style={look()}
          value={<><CountUp value={Math.round((s.steps / settings.stepGoal) * 100)} format={(n) => `${int(n)} %`} /></>} sub={`von ${int(settings.stepGoal)} Schritten`}
          delta={cur && prev ? pctDelta(cur.steps, prev.steps) : null} />
        <Tile to="/water" label="Wasser" icon={<Droplet size={16} />} style={look()}
          value={<CountUp value={s.waterMl} format={litersText} />} sub={`Ziel ${litersText(der.waterGoal)}`} delta={cur && prev ? pctDelta(cur.water, prev.water) : null} />
        <Tile to="/sleep" label="Schlaf" icon={<Moon size={16} />} style={look()}
          value={sleepText(sleepMin)} sub={`Ziel ${sleepText(settings.sleepGoalMin)}`} delta={cur && prev ? pctDelta(cur.sleep, prev.sleep) : null} />
        <Tile to="/food" label="Kalorien übrig" icon={<Utensils size={16} />} style={look()}
          value={<CountUp value={Math.max(0, s.budget.remaining)} format={int} />} sub={`${int(s.eaten)} kcal gegessen`} delta={cur && prev ? pctDelta(cur.eaten, prev.eaten) : null} neutral />
        <Tile to="/supplements" label="Supplements" icon={<Pill size={16} />} style={look()}
          value={doseCount === 0 ? '–' : `${taken} / ${due}`} sub={doseCount === 0 ? 'Noch keine angelegt' : taken === due ? 'Alles genommen' : `${due - taken} noch offen`} />
      </div>

      {isToday && (
        <Card className="flex flex-col gap-2.5">
          <h2 className="m-0 text-lg font-medium">Heute noch</h2>
          <Routine to="/water" icon={<Droplet size={20} color="#6fd0ff" />} title="Wasser" done={waterLeft === 0} text={waterLeft === 0 ? 'Tagesziel erreicht' : `Noch ${int(waterLeft)} ml bis zum Ziel`} />
          <Routine to="/supplements" icon={<Pill size={20} color="#ff7ac8" />} title="Supplements" done={doseCount > 0 && taken === due} text={doseCount === 0 ? 'Lege dein erstes Supplement an' : taken === due ? 'Alles genommen' : `${due - taken} Einnahme${due - taken === 1 ? '' : 'n'} offen`} />
          <Routine to="/food" icon={<Utensils size={20} color="#f4c76a" />} title="Essen" done={s.eaten > 0 && s.budget.remaining <= 0} text={s.meals.length ? `${s.meals.length} Mahlzeit${s.meals.length === 1 ? '' : 'en'} eingetragen` : 'Noch nichts eingetragen'} />
          <Routine to="/sleep" icon={<Moon size={20} color="#b6a2ff" />} title="Schlaf" done={sleepMin >= settings.sleepGoalMin} text={sleepMin ? `Letzte Nacht ${sleepText(sleepMin)}` : 'Schlaf noch nicht eingetragen'} />
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Link to="/stats" className="btn no-underline">Statistik</Link>
        <Link to="/activity" className="btn no-underline">Training</Link>
      </div>

      {!inst.installed && (inst.canPrompt || inst.ios) && (
        <Card className="flex flex-col gap-2">
          <h2 className="m-0 flex items-center gap-2 text-lg font-medium"><Download size={20} aria-hidden="true" /> Als App installieren</h2>
          {inst.ios ? <p className="m-0 text-sm" style={{ color: 'var(--fg2)' }}>Tippe in Safari auf <strong>Teilen</strong> und dann auf <strong>Zum Home-Bildschirm</strong>. Nur so funktionieren Benachrichtigungen auf dem iPhone.</p>
            : <><p className="m-0 text-sm" style={{ color: 'var(--fg2)' }}>Offline nutzbar, eigenes Icon, Vollbild.</p><Btn variant="primary" onClick={() => void inst.install()}>Installieren</Btn></>}
        </Card>
      )}
    </div>
  )
}
