import { useState } from 'react'
import { BarChart, LineChart } from '../../components/ui/Charts'
import { Segmented } from '../../components/ui/Controls'
import { Card, PageHeader } from '../../components/ui/Glass'
import { distanceKm } from '../../core/calc'
import { WEEKDAYS, parseDayKey, weekdayIndex } from '../../core/date'
import { useDerived } from '../../core/derived'
import { dec1, distText, int, litersText, sleepText } from '../../core/format'
import { useApp } from '../../core/store'
import { useRange } from '../../core/summary'

export default function Stats() {
  const [range, setRange] = useState<7 | 30>(7)
  const r = useRange(range)
  const der = useDerived()
  const settings = useApp((s) => s.settings)
  const rows = r.rows
  const labels = rows?.map((x) => (range === 7 ? WEEKDAYS[weekdayIndex(x.day)] : String(parseDayKey(x.day).getDate()))) ?? []
  const avg = (f: (x: NonNullable<typeof rows>[number]) => number) => (rows && rows.length ? rows.reduce((a, x) => a + f(x), 0) / rows.length : 0)
  const km = rows ? rows.reduce((a, x) => a + distanceKm(x.steps, der.stepLen), 0) : 0
  const sleepRows = rows?.filter((x) => x.sleep > 0) ?? []
  const sleepAvg = sleepRows.length ? sleepRows.reduce((a, x) => a + x.sleep, 0) / sleepRows.length : 0

  const Tile = ({ k, v }: { k: string; v: string }) => <div className="rounded-2xl p-3 text-center" style={{ background: 'var(--field)' }}><div className="tabnum text-lg font-black">{v}</div><div className="muted text-xs">{k}</div></div>

  return (
    <div className="stack flex flex-col gap-4">
      <PageHeader title="Statistik" back="/" />
      <Segmented<7 | 30> label="Zeitraum" value={range} onChange={setRange} options={[{ v: 7, t: 'Woche' }, { v: 30, t: 'Monat' }]} />
      {!rows ? <div className="glass h-64 animate-pulse" /> : (
        <>
          <Card className="flex flex-col gap-3">
            <h2 className="m-0 text-lg font-extrabold">Schritte</h2>
            <BarChart title="Schritte" color="var(--chart)" color2="var(--chart2)" goal={settings.stepGoal} height={130} values={rows.map((x) => x.steps)} labels={labels} format={int} />
            <div className="grid grid-cols-2 gap-2"><Tile k="Ø pro Tag" v={int(avg((x) => x.steps))} /><Tile k="Distanz gesamt" v={distText(km, settings.units)} /></div>
          </Card>
          <Card className="flex flex-col gap-3">
            <h2 className="m-0 text-lg font-extrabold">Kalorien</h2>
            <BarChart title="Gegessene Kalorien" color="var(--chart)" color2="var(--chart2)" goal={der.goalKcal} height={130} values={rows.map((x) => x.eaten)} labels={labels} format={(n) => `${int(n)} kcal`} />
            <div className="grid grid-cols-2 gap-2"><Tile k="Ø gegessen" v={`${int(avg((x) => x.eaten))} kcal`} /><Tile k="Ø aktiv" v={`${int(avg((x) => x.active))} kcal`} /></div>
          </Card>
          <Card className="flex flex-col gap-3">
            <h2 className="m-0 text-lg font-extrabold">Wasser</h2>
            <BarChart title="Wasser" color="var(--chart)" color2="var(--chart2)" goal={der.waterGoal} height={130} values={rows.map((x) => x.water)} labels={labels} format={litersText} />
            <div className="grid grid-cols-2 gap-2"><Tile k="Ø pro Tag" v={litersText(avg((x) => x.water))} /><Tile k="Tage am Ziel" v={`${rows.filter((x) => x.water >= der.waterGoal).length} / ${rows.length}`} /></div>
          </Card>
          <Card className="flex flex-col gap-3">
            <h2 className="m-0 text-lg font-extrabold">Schlaf</h2>
            <LineChart title="Schlaf in Stunden" color="var(--chart)" height={140} values={rows.map((x) => Number((x.sleep / 60).toFixed(1)))} labels={labels} format={(n) => `${dec1(n)} h`} />
            <div className="grid grid-cols-2 gap-2"><Tile k="Ø pro Nacht" v={sleepText(sleepAvg)} /><Tile k="Ziel" v={sleepText(settings.sleepGoalMin)} /></div>
          </Card>
        </>
      )}
    </div>
  )
}
