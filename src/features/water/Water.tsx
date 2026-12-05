import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Trash2 } from 'lucide-react'
import { NumberField } from '../../components/ui/Controls'
import { Btn, Card, PageHeader } from '../../components/ui/Glass'
import { AuraCard, ReminderPill, RulerPicker } from '../../components/ui/Studio'
import { toast } from '../../components/ui/Toast'
import { glassCount } from '../../core/calc'
import { db } from '../../core/db/db'
import { useDerived } from '../../core/derived'
import { haptic } from '../../core/haptics'
import { registerTake } from '../../core/takeAction'
import { dissolve } from '../../core/takeFx'
import { int, timeText } from '../../core/format'
import { useApp } from '../../core/store'
import { useDaySummary } from '../../core/summary'
import { useToday } from '../../core/today'
import { PermissionBlock } from '../profile/Reminders'
import { TimeField } from '../../components/ui/TimeField'

export default function Water() {
  const day = useToday((s) => s.day)
  const { settings, setSettings, setReminders } = useApp()
  const der = useDerived()
  const s = useDaySummary()
  const [amount, setAmount] = useState(settings.glassMl)
  const [more, setMore] = useState(false)
  const goal = der.waterGoal
  const glasses = glassCount(goal, settings.glassMl)
  const filled = Math.floor(s.waterMl / settings.glassMl)
  const add = async (ml: number) => {
    await db.water.add({ day, ts: Date.now(), ml })
    haptic([10, 40, 10])
    if (s.waterMl < goal && s.waterMl + ml >= goal) toast('Tagesziel erreicht!')
  }
  const addRef = useRef(add)
  addRef.current = add
  const amountRef = useRef(amount)
  amountRef.current = amount
  const reduced = settings.reduceMotion
  useEffect(() => {
    registerTake(async (icon) => { await dissolve(icon, () => addRef.current(amountRef.current), reduced); return true })
    return () => registerTake(null)
  }, [reduced])
  const undo = async () => { const last = s.water[s.water.length - 1]; if (last) await db.water.delete(last.id!) }
  const w = settings.reminders.water

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Wasser" right={<ReminderPill checked={w.enabled} onChange={(v) => setReminders('water', { enabled: v })} label="Wasser-Erinnerung" />} />
      <AuraCard
        value={s.waterMl / goal} label="Wasser heute" valueText={`${int(s.waterMl)} von ${int(goal)} Milliliter`}
        text={(s.waterMl / 1000).toFixed(1).replace('.', ',')}>
      </AuraCard>

      <RulerPicker value={amount} onChange={setAmount} onConfirm={() => void add(amount)} onUndo={() => void undo()} undoDisabled={!s.water.length} />

      <p className="m-0 text-center text-[13px]" style={{ color: 'rgba(255,255,255,.88)' }}>
        {filled} von {glasses} Gläsern · noch {int(Math.max(0, goal - s.waterMl))} ml
      </p>

      {s.water.length > 0 && (
        <ul className="m-0 flex list-none flex-col p-0" aria-label="Heute getrunken">
          {[...s.water].reverse().map((e) => (
            <li key={e.id} className="flex flex-col items-center gap-0.5 py-2" style={{ borderBottom: '.75px solid rgba(255,255,255,.2)' }}>
              <span className="tabnum text-[15px]">{e.ml} ml</span>
              <span className="text-[13px]" style={{ color: 'rgba(255,255,255,.72)' }}>{timeText(e.ts)}</span>
              <Btn icon aria-label={`${e.ml} ml um ${timeText(e.ts)} löschen`} onClick={() => void db.water.delete(e.id!)}><Trash2 size={16} /></Btn>
            </li>
          ))}
        </ul>
      )}

      <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)} className="press flex min-h-[44px] items-center justify-center gap-1 border-0 bg-transparent text-[13px]" style={{ color: 'rgba(255,255,255,.88)' }}>
        Ziel und Erinnerung <ChevronDown size={16} aria-hidden="true" style={{ transform: more ? 'rotate(180deg)' : undefined, transition: 'transform .25s' }} />
      </button>

      {more && (
      <Card className="flex flex-col gap-3">
        <NumberField label="Tagesziel" value={goal} step={100} min={500} max={8000} suffix="ml" onChange={(n) => setSettings({ waterGoalMl: n })} />
        {settings.waterGoalMl != null && <Btn onClick={() => setSettings({ waterGoalMl: null })}>Vorschlag nutzen</Btn>}
        <NumberField label="Glasgröße" value={settings.glassMl} step={50} min={100} max={1000} suffix="ml" onChange={(n) => setSettings({ glassMl: n })} />
        {w.enabled && (
          <>
            <NumberField label="Intervall" value={w.intervalMin} step={15} min={15} max={480} suffix="min" onChange={(n) => setReminders('water', { intervalMin: n })} />
            <div className="grid grid-cols-2 gap-3"><TimeField label="Von" value={w.from} onChange={(v) => setReminders('water', { from: v })} /><TimeField label="Bis" value={w.to} onChange={(v) => setReminders('water', { to: v })} /></div>
          </>
        )}
        {w.enabled && <PermissionBlock />}
      </Card>
      )}
    </div>
  )
}
