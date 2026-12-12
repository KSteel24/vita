import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Download, Droplet, Footprints, Moon, Pill, Settings as Cog, Sunrise, Utensils } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CountUp } from '../../components/ui/CountUp'
import { Btn, Card } from '../../components/ui/Glass'
import { DotText, MoreFold, useRingAlign } from '../../components/ui/Studio'
import { toast } from '../../components/ui/Toast'
import { dayLevel, type DayLevel } from '../../core/dayProgress'
import { heroAction, type HeroAction } from '../../core/heroAction'
import { haptic } from '../../core/haptics'
import { heroLine } from '../../core/heroLine'
import { useModeSwipe } from '../../core/modeSwipe'
import { pctDelta } from '../../core/calc'
import { WEEKDAYS, addDays, lastDays, parseDayKey, weekdayIndex } from '../../core/date'
import { db } from '../../core/db/db'
import { useDerived } from '../../core/derived'
import { int, litersText, sleepText } from '../../core/format'
import { useInstall } from '../../core/install'
import { dosesForDay } from '../../core/notifications/schedule'
import { useApp } from '../../core/store'
import { useDaySummary, useRange } from '../../core/summary'
import { useToday } from '../../core/today'
import { dayCompliance } from '../supplements/stats'

export const QUOTES = [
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

/** Local hour, refreshed every minute and when the app returns to the foreground, so the hero line follows the clock. */
function useHour() {
  const [hour, setHour] = useState(() => new Date().getHours())
  useEffect(() => {
    const tick = () => setHour(new Date().getHours())
    const t = setInterval(tick, 60_000)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick) }
  }, [])
  return hour
}

const greeting = () => {
  const h = new Date().getHours()
  return h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : 'Guten Abend'
}

function Delta({ pct, neutral }: { pct: number | null; neutral?: boolean }) {
  if (pct == null) return null
  return <span className="text-xs font-semibold" style={{ color: neutral ? 'rgba(255,255,255,.85)' : pct >= 0 ? '#9af0bd' : '#ffb3a8' }}>{pct >= 0 ? '▲' : '▼'} {Math.abs(pct)} % zum Vortag</span>
}

const LEVEL_TEXT: Record<DayLevel, string> = { full: 'alle Ziele erreicht', part: 'Ziele teilweise erreicht', none: 'Ziele noch offen' }

/** Shape carries the meaning (full, half, empty), so it reads without colour; the day button's label says it in words. */
function DayDot({ level }: { level?: DayLevel }) {
  const style: CSSProperties = { width: 8, height: 8, borderRadius: 999, boxSizing: 'border-box', border: '1.5px solid rgba(255,255,255,.9)', visibility: level ? 'visible' : 'hidden',
    background: level === 'full' ? '#fff' : level === 'part' ? 'linear-gradient(90deg, #fff 50%, transparent 50%)' : 'transparent' }
  return <span aria-hidden="true" data-level={level} style={style} />
}

const CHIP: CSSProperties = { background: '#f4f1ea', color: '#0b0b0d' }

const look = (): CSSProperties => ({ color: '#fff' })

function Tile({ to, label, icon, value, sub, delta, neutral, style, wide }: { to: string; label: string; icon: ReactNode; value: ReactNode; sub: string; delta?: number | null; neutral?: boolean; style: CSSProperties; wide?: boolean }) {
  return (
    <Link to={to} className={`tile flex min-h-[148px] min-w-0 flex-col items-center justify-between rounded-[28px] p-4 text-center no-underline ${wide ? 'col-span-2' : ''}`} style={style}>
      <span className="flex items-center gap-2 text-[13px] font-medium" style={{ color: 'rgba(255,255,255,.9)' }}><span aria-hidden="true">{icon}</span>{label}</span>
      <span className="block w-full">
        <span className="tabnum block whitespace-nowrap text-[28px] font-medium leading-none tracking-tight">{value}</span>
        <span className="mt-1 block truncate text-[13px]" style={{ color: 'rgba(255,255,255,.82)' }}>{sub}</span>
        {delta !== undefined && <span className="mt-1 block"><Delta pct={delta} neutral={neutral} /></span>}
      </span>
    </Link>
  )
}

function Routine({ to, icon, title, text, done }: { to: string; icon: ReactNode; title: string; text: string; done: boolean }) {
  return (
    <Link to={to} className="flex flex-col items-center gap-1.5 rounded-2xl p-3 text-center no-underline" style={{ background: 'var(--field)', color: 'inherit' }}>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: done ? 'color-mix(in srgb, var(--ok) 22%, transparent)' : 'var(--glass-strong)' }} aria-hidden="true">{done ? <Check size={20} color="var(--ok)" /> : icon}</span>
      <span className="min-w-0"><span className="block font-semibold">{title}</span><span className="block text-sm" style={{ color: 'var(--fg2)' }}>{text}</span></span>
    </Link>
  )
}

export default function Home() {
  const ring = useRingAlign()
  const swipe = useModeSwipe()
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
  const hour = useHour()
  const dataReady = s.ready && sups !== undefined && intakes !== undefined
  const sleepStart = useApp((x) => x.sleepStart)
  const setSleepStart = useApp((x) => x.setSleepStart)
  const busy = useRef(false)
  const action = heroAction({ ready: dataReady, isToday, hour, waterMl: s.waterMl, waterGoal: der.waterGoal, glassMl: settings.glassMl, sleepStart })
  const runAction = async (a: HeroAction) => {
    if (busy.current) return
    busy.current = true
    try {
      if (a.kind === 'water') {
        const id = await db.water.add({ day: today, ts: Date.now(), ml: a.ml })
        haptic([10, 40, 10])
        const reached = s.waterMl < der.waterGoal && s.waterMl + a.ml >= der.waterGoal
        toast(reached ? 'Tagesziel erreicht!' : `+${a.ml} ml Wasser`, { label: 'Rückgängig', run: () => void db.water.delete(id) })
      } else if (a.kind === 'sleep-start') {
        setSleepStart(Date.now())
        haptic(10)
        toast('Gute Nacht. Schlaf gut!', { label: 'Rückgängig', run: () => setSleepStart(null) })
      }
    } finally { setTimeout(() => { busy.current = false }, 400) }
  }
  const hero = heroLine({
    ready: dataReady, isToday, hour, fallback: quote(sel),
    steps: s.steps, stepGoal: settings.stepGoal, waterMl: s.waterMl, waterGoal: der.waterGoal,
    dosesDue: due, dosesTaken: taken, sleepGoalMin: settings.sleepGoalMin, sleeping: sleepStart != null,
  })
  const dateText = parseDayKey(sel).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="flex flex-col gap-4">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 pt-1">
        <span aria-hidden="true" />
        <div className="min-w-0 text-center">
          <h1 className="m-0 text-[24px] font-medium leading-tight tracking-tight">{isToday ? greeting() : 'Rückblick'}</h1>
          {!isToday && <p className="m-0 text-sm" style={{ color: 'var(--fg2)' }}>{dateText}</p>}
        </div>
        <Link to="/settings" aria-label="Einstellungen" className="press grid h-11 w-11 shrink-0 place-items-center justify-self-end no-underline" style={{ color: '#fff' }}><Cog size={22} strokeWidth={1.6} /></Link>
      </header>

      <div role="radiogroup" aria-label="Tag wählen" className="flex justify-between">
        {days.map((d) => {
          const on = d === sel
          const row = rows.find((x) => x.day === d)
          const comp = dayCompliance(sups ?? [], intakes ?? [], d)
          const level = row && sups !== undefined && intakes !== undefined
            ? dayLevel({ steps: row.steps, stepGoal: settings.stepGoal, waterMl: row.water, waterGoal: der.waterGoal, dosesDue: comp.due, dosesTaken: comp.taken })
            : undefined
          const dayName = parseDayKey(d).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })
          return (
            <div key={d} className="flex min-w-0 flex-col items-center gap-1">
              <button type="button" role="radio" aria-checked={on} aria-label={level ? `${dayName}, ${LEVEL_TEXT[level]}` : dayName} onClick={() => setPicked(d)}
                className="grid aspect-square w-11 max-w-full place-items-center rounded-full text-sm font-semibold transition-colors"
                style={on ? { background: '#f4f1ea', color: '#0b0b0d', border: '1px solid transparent' } : { background: 'transparent', color: 'rgba(255,255,255,.88)', border: '1px solid transparent' }}>
                {WEEKDAYS[weekdayIndex(d)].slice(0, 1)}
              </button>
              <DayDot level={level} />
            </div>
          )
        })}
      </div>

      <Link to="/steps" draggable={false} aria-label="Schritte öffnen" className="flex flex-col items-center gap-3 py-3 no-underline" style={{ color: 'inherit', touchAction: 'pan-y' }} {...swipe.handlers}>
        <div ref={ring.ref} className="aura-stage relative w-full" style={ring.style}>
          <div className="absolute inset-0 grid place-items-center">
            <DotText key={`${sel}|${hero}`} text={hero} color="#fff" />
          </div>
        </div>
      </Link>

      {/* Overlaps the empty lower part of the hero stage (text is at most 4 lines), so short screens keep "Mehr" above the nav. */}
      <div className="pointer-events-none relative z-10 -mt-[66px] flex min-h-[44px] items-center justify-center">
        {action?.kind === 'sleep-end'
          ? <Link to="/sleep" className="pointer-events-auto press inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-sm font-semibold no-underline" style={CHIP}><Sunrise size={18} aria-hidden="true" />Guten Morgen</Link>
          : action && (
            <button type="button" onClick={() => void runAction(action)} className="pointer-events-auto press inline-flex min-h-[44px] items-center gap-2 rounded-full border-0 px-5 text-sm font-semibold" style={CHIP}
              aria-label={action.kind === 'water' ? `${action.ml} ml Wasser eintragen` : 'Gute Nacht sagen und Schlaf starten'}>
              {action.kind === 'water' ? <><Droplet size={18} aria-hidden="true" />+{action.ml} ml</> : <><Moon size={18} aria-hidden="true" />Gute Nacht</>}
            </button>
          )}
      </div>

      <MoreFold>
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
          <h2 className="m-0 flex items-center justify-center gap-2 text-lg font-medium"><Download size={20} aria-hidden="true" /> Als App installieren</h2>
          {inst.ios ? <p className="m-0 text-sm" style={{ color: 'var(--fg2)' }}>Tippe in Safari auf <strong>Teilen</strong> und dann auf <strong>Zum Home-Bildschirm</strong>. Nur so funktionieren Benachrichtigungen auf dem iPhone.</p>
            : <><p className="m-0 text-sm" style={{ color: 'var(--fg2)' }}>Offline nutzbar, eigenes Icon, Vollbild.</p><Btn variant="primary" onClick={() => void inst.install()}>Installieren</Btn></>}
        </Card>
      )}
      </MoreFold>
    </div>
  )
}
