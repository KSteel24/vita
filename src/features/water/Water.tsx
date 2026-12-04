import { useState } from 'react'
import { Minus, Trash2 } from 'lucide-react'
import { NumberField, Toggle } from '../../components/ui/Controls'
import { Btn, Card, Empty, PageHeader } from '../../components/ui/Glass'
import { ActionPill, AuraCard, Tile, WeekPills } from '../../components/ui/Studio'
import { toast } from '../../components/ui/Toast'
import { glassCount } from '../../core/calc'
import { db } from '../../core/db/db'
import { useDerived } from '../../core/derived'
import { haptic } from '../../core/haptics'
import { int, litersText, timeText } from '../../core/format'
import { useApp } from '../../core/store'
import { useDaySummary, useRange } from '../../core/summary'
import { useToday } from '../../core/today'
import { PermissionBlock } from '../profile/Reminders'
import { Droplet } from 'lucide-react'
import { TimeField } from '../../components/ui/TimeField'

export default function Water() {
  const day = useToday((s) => s.day)
  const { settings, setSettings, setReminders } = useApp()
  const der = useDerived()
  const s = useDaySummary()
  const week = useRange(7)
  const [custom, setCustom] = useState(150)
  const goal = der.waterGoal
  const glasses = glassCount(goal, settings.glassMl)
  const filled = Math.floor(s.waterMl / settings.glassMl)
  const add = async (ml: number) => {
    await db.water.add({ day, ts: Date.now(), ml })
    haptic([10, 40, 10])
    if (s.waterMl < goal && s.waterMl + ml >= goal) toast('Tagesziel erreicht!')
  }
  const undo = async () => { const last = s.water[s.water.length - 1]; if (last) await db.water.delete(last.id!) }
  const w = settings.reminders.water

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Wasser" />
      <WeekPills days={week.days} values={week.days.map((_, i) => (week.rows?.[i]?.water ?? 0) / goal)} today={day} />

      <AuraCard title="Heute getrunken" pill={<span className="aura-pill">{filled} von {glasses} Gläsern</span>}
        value={s.waterMl / goal} label="Wasser heute" valueText={`${int(s.waterMl)} von ${int(goal)} Milliliter`}
        caption="Liter" text={(s.waterMl / 1000).toFixed(1).replace('.', ',')} height={64}
        ruler={{ value: s.waterMl / goal, label: 'Fortschritt zum Tagesziel', valueText: `${Math.round((s.waterMl / goal) * 100)} Prozent vom Ziel` }}>
        <p className="m-0 text-center text-[13px]" style={{ opacity: 0.75 }}>Ziel {litersText(goal)}</p>
        <div className="grid grid-cols-3 gap-2">
          {[150, 250, 500].map((n) => <Btn key={n} aria-label={`${n} Milliliter hinzufügen`} onClick={() => void add(n)}>+{n} ml</Btn>)}
        </div>
        <ActionPill label={`${settings.glassMl} ml trinken`} aria={`${settings.glassMl} Milliliter trinken`} onClick={() => void add(settings.glassMl)} />
        <Btn aria-label="Letztes Glas rückgängig" onClick={() => void undo()} disabled={!s.water.length}><Minus size={18} /> Letztes rückgängig</Btn>
      </AuraCard>

      <div className="grid grid-cols-2 gap-3">
        <Tile tone="blue" label="Gläser" value={`${filled}`} unit={`/ ${glasses}`} ratio={filled / glasses} visual="dots" />
        <Tile tone="teal" label="Noch offen" value={int(Math.max(0, goal - s.waterMl))} unit="ml" ratio={s.waterMl / goal} visual="ruler" />
      </div>

      <Card className="flex flex-col gap-3">
        <h2 className="m-0 mt-1 text-lg font-extrabold">Eigene Menge</h2>
        <NumberField label="Menge" value={custom} step={50} min={10} max={2000} suffix="ml" onChange={setCustom} />
        <Btn onClick={() => void add(custom)}>{custom} ml eintragen</Btn>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-lg font-extrabold">Heute getrunken</h2>
        {s.water.length === 0 ? <Empty icon={<Droplet size={34} />} title="Noch nichts getrunken" text="Tippe auf Plus, sobald du ein Glas getrunken hast." /> : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {[...s.water].reverse().map((e) => (
              <li key={e.id} className="flex items-center gap-3 rounded-2xl py-1.5 pl-4 pr-1.5" style={{ background: 'var(--field)' }}>
                <span className="flex-1 font-bold">{e.ml} ml</span><span className="muted text-sm">{timeText(e.ts)}</span>
                <Btn icon aria-label={`${e.ml} ml um ${timeText(e.ts)} löschen`} onClick={() => void db.water.delete(e.id!)}><Trash2 size={18} /></Btn>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-lg font-extrabold">Ziel und Erinnerung</h2>
        <NumberField label="Tagesziel" value={goal} step={100} min={500} max={8000} suffix="ml" hint={`Vorschlag: 35 ml pro kg = ${int(der.autoWater)} ml`} onChange={(n) => setSettings({ waterGoalMl: n })} />
        {settings.waterGoalMl != null && <Btn onClick={() => setSettings({ waterGoalMl: null })}>Vorschlag nutzen</Btn>}
        <NumberField label="Glasgröße" value={settings.glassMl} step={50} min={100} max={1000} suffix="ml" onChange={(n) => setSettings({ glassMl: n })} />
        <div className="flex items-center justify-between"><span className="font-bold">Wasser-Erinnerung</span><Toggle checked={w.enabled} onChange={(v) => setReminders('water', { enabled: v })} label="Wasser-Erinnerung" /></div>
        {w.enabled && (
          <>
            <NumberField label="Intervall" value={w.intervalMin} step={15} min={15} max={480} suffix="min" onChange={(n) => setReminders('water', { intervalMin: n })} />
            <div className="grid grid-cols-2 gap-3"><TimeField label="Von" value={w.from} onChange={(v) => setReminders('water', { from: v })} /><TimeField label="Bis" value={w.to} onChange={(v) => setReminders('water', { to: v })} /></div>
            <p className="muted m-0 text-sm">Pausiert automatisch, sobald das Tagesziel erreicht ist.</p>
          </>
        )}
        {w.enabled && <PermissionBlock />}
      </Card>
    </div>
  )
}
