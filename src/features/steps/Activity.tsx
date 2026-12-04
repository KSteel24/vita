import { Play, Square, Trash2 } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { BarChart } from '../../components/ui/Charts'
import { Btn, Card, Empty, PageHeader } from '../../components/ui/Glass'
import { ShoeIcon } from '../../components/ui/Icons'
import { AuraCard, Tile, WeekPills } from '../../components/ui/Studio'
import { TextField } from '../../components/ui/Controls'
import { toast } from '../../components/ui/Toast'
import { workoutKcal } from '../../core/calc'
import { WEEKDAYS, addDays, lastDays, weekdayIndex } from '../../core/date'
import { db } from '../../core/db/db'
import { durText, int, timeText } from '../../core/format'
import { useApp } from '../../core/store'
import { useDaySummary } from '../../core/summary'
import { useToday } from '../../core/today'

export const WORKOUT_TYPES = [
  { name: 'Gehen', met: 3.5 }, { name: 'Wandern', met: 6 }, { name: 'Laufen', met: 9.8 }, { name: 'Radfahren', met: 7.5 },
  { name: 'Schwimmen', met: 7 }, { name: 'Krafttraining', met: 5 }, { name: 'HIIT', met: 8 }, { name: 'Yoga', met: 2.5 },
  { name: 'Rudern', met: 7 }, { name: 'Pilates', met: 3 }, { name: 'Tanzen', met: 5 }, { name: 'Fußball', met: 7 }, { name: 'Seilspringen', met: 11 }, { name: 'Boxen', met: 9 },
] as const

const GOAL_MIN = 30

export default function Activity() {
  const day = useToday((s) => s.day)
  const kg = useApp((s) => s.profile.weightKg)
  const s = useDaySummary()
  const [type, setType] = useState(2)
  const [minutes, setMinutes] = useState(30)
  const [custom, setCustom] = useState('')
  const [t0, setT0] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())
  const hist = useLiveQuery(() => db.workouts.where('day').between(addDays(day, -29), day, true, true).toArray(), [day])
  useEffect(() => { if (t0 == null) return; const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [t0])

  const week = lastDays(day, 7)
  const weekMin = week.map((d) => (hist ?? []).filter((x) => x.day === d).reduce((a, x) => a + x.minutes, 0))
  const byDay = [...new Set((hist ?? []).map((x) => x.day))].sort().reverse().map((d) => {
    const items = (hist ?? []).filter((x) => x.day === d).sort((a, b) => b.ts - a.ts)
    return { d, items, min: items.reduce((a, x) => a + x.minutes, 0), kcal: items.reduce((a, x) => a + x.kcal, 0) }
  })
  const w = WORKOUT_TYPES[type]
  const todayMin = s.workouts.reduce((a, x) => a + x.minutes, 0)
  const save = async (mins: number) => {
    if (mins < 1) return
    const name = custom.trim() || w.name
    await db.workouts.add({ day, ts: Date.now(), name, minutes: mins, met: w.met, kcal: workoutKcal(w.met, kg, mins) })
    toast(`${name}: ${mins} min eingetragen`)
  }
  const elapsedMin = t0 ? Math.floor((now - t0) / 60000) : 0
  const elapsed = t0 ? Math.floor((now - t0) / 1000) : 0

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Aktivität" back="/" />
      <WeekPills days={week} values={weekMin.map((m) => m / GOAL_MIN)} today={day} />

      <AuraCard title="Aktiv heute" pill={<span className="aura-pill">Ziel {GOAL_MIN} min</span>}
        value={todayMin / GOAL_MIN} label="Aktive Minuten heute" valueText={`${todayMin} von ${GOAL_MIN} Minuten`}
        caption="Minuten" text={String(todayMin)} height={64}
        ruler={{ value: todayMin / GOAL_MIN, label: 'Fortschritt zum Minutenziel', valueText: `${Math.round((todayMin / GOAL_MIN) * 100)} Prozent vom Ziel` }} />

      <div className="grid grid-cols-2 gap-3">
        <Tile tone="sage" label="Training" value={int(s.workoutKcal)} unit="kcal" sub="heute" ratio={Math.min(1, s.workoutKcal / 400)} visual="ruler" />
        <Tile tone="amber" label="Diese Woche" value={int(weekMin.reduce((a, b) => a + b, 0))} unit="min" sub={`${weekMin.filter((m) => m >= GOAL_MIN).length} Tage am Ziel`} ratio={weekMin.filter((m) => m >= GOAL_MIN).length / 7} visual="dots" />
      </div>

      <Card className="flex flex-col gap-4">
        <h2 className="m-0 text-lg font-extrabold">Training eintragen</h2>
        <div role="radiogroup" aria-label="Sportart" className="grid grid-cols-2 gap-2">
          {WORKOUT_TYPES.map((x, i) => (
            <button key={x.name} role="radio" aria-checked={i === type} className="min-h-[48px] rounded-2xl border px-3 font-bold" onClick={() => setType(i)}
              style={{ background: i === type ? 'color-mix(in srgb, var(--accent) 28%, transparent)' : 'var(--field)', borderColor: i === type ? 'var(--accent)' : 'var(--glass-border)' }}>{x.name}</button>
          ))}
        </div>
        <TextField label="Eigener Name (optional)" value={custom} onChange={setCustom} placeholder={w.name} />
        <div>
          <label htmlFor="dur" className="label mb-1 flex justify-between"><span>Dauer</span><strong className="tabnum">{durText(minutes)}</strong></label>
          <input id="dur" type="range" min={5} max={180} step={5} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="h-11 w-full" style={{ accentColor: 'var(--accent)' }} />
          <p className="muted m-0 text-sm">ca. {int(workoutKcal(w.met, kg, minutes))} kcal (MET {w.met})</p>
        </div>
        <Btn variant="primary" onClick={() => void save(minutes)}>Eintragen</Btn>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-lg font-extrabold">Stoppuhr</h2>
        <div className="tabnum text-center text-5xl font-black" aria-live="off">{String(Math.floor(elapsed / 60)).padStart(2, '0')}:{String(elapsed % 60).padStart(2, '0')}</div>
        {t0 == null
          ? <Btn variant="primary" onClick={() => { setT0(Date.now()); setNow(Date.now()) }}><Play size={18} /> Start</Btn>
          : <Btn onClick={() => { void save(Math.max(1, elapsedMin)); setT0(null) }}><Square size={18} /> Stopp und speichern</Btn>}
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-lg font-extrabold">Diese Woche</h2>
        <BarChart title="Trainingsminuten" color="var(--chart)" color2="var(--chart2)" goal={GOAL_MIN} height={110} values={weekMin} labels={week.map((d) => WEEKDAYS[weekdayIndex(d)])} format={(n) => `${int(n)} min`} />
        <p className="muted m-0 text-sm">{int(weekMin.reduce((a, b) => a + b, 0))} Minuten in 7 Tagen, {weekMin.filter((m) => m >= GOAL_MIN).length} Tage am Ziel.</p>
      </Card>

      <Card>
        <h2 className="m-0 mb-2 text-lg font-extrabold">Verlauf, 30 Tage</h2>
        {!byDay.length ? <Empty icon={<ShoeIcon size={34} />} title="Noch kein Training" text="Dein erstes Training erscheint hier." /> : (
          <div className="flex flex-col gap-3">
            {byDay.map(({ d, items, min, kcal }) => (
              <section key={d} aria-label={d === day ? 'Heute' : d}>
                <div className="mb-1 flex items-baseline justify-between px-1"><h3 className="m-0 text-sm font-extrabold">{d === day ? 'Heute' : new Date(d + 'T12:00:00').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })}</h3><span className="muted text-xs">{durText(min)}, {int(kcal)} kcal</span></div>
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {items.map((x) => (
                    <li key={x.id} className="flex items-center gap-3 rounded-2xl px-3 py-2" style={{ background: 'var(--field)' }}>
                      <div className="min-w-0 flex-1"><div className="truncate font-bold">{x.name}</div><div className="muted text-xs">{timeText(x.ts)}, {durText(x.minutes)}, {int(x.kcal)} kcal</div></div>
                      <Btn icon aria-label={`${x.name} löschen`} onClick={() => void db.workouts.delete(x.id!)}><Trash2 size={18} /></Btn>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
