import { useLiveQuery } from 'dexie-react-hooks'
import { AlertTriangle, Droplet, Heart, Leaf, Pencil, Pill, Plus, Sun, Trash2, X, Zap } from 'lucide-react'
import { useEffect, useRef, useState, type ComponentType } from 'react'
import { iconPixels, pixelRain } from '../../core/pixelRain'
import { registerTake } from '../../core/takeAction'
import { haptic } from '../../core/haptics'
import { BarChart } from '../../components/ui/Charts'
import { NumberField, TextField, Toggle } from '../../components/ui/Controls'
import { Btn, Card, Empty, PageHeader } from '../../components/ui/Glass'
import { ActionPill, AuraCard, MoreFold, ReminderPill, Tile } from '../../components/ui/Studio'
import { Sheet } from '../../components/ui/Sheet'
import { TimeField } from '../../components/ui/TimeField'
import { toast } from '../../components/ui/Toast'
import { WEEKDAYS, addDays, atTime, lastDays, weekdayIndex } from '../../core/date'
import { db, type Supplement } from '../../core/db/db'
import { int, timeText } from '../../core/format'
import { dosesForDay } from '../../core/notifications/schedule'
import { useApp } from '../../core/store'
import { useToday } from '../../core/today'
import { PermissionBlock } from '../profile/Reminders'
import { complianceRate, dayCompliance, supplementStreak } from './stats'

const ICONS: Record<string, ComponentType<{ size?: number; color?: string }>> = { pill: Pill, sun: Sun, leaf: Leaf, heart: Heart, zap: Zap, drop: Droplet }
const COLORS = ['#a58bff', '#ffd24a', '#5fe3a1', '#ff8a7a', '#5cc8ff', '#ff9bd0']
const UNITS = ['mg', 'µg', 'g', 'IE', 'ml', 'Stück']

export default function Supplements() {
  const today = useToday((s) => s.day)
  const rem = useApp((s) => s.settings.reminders.supplements)
  const setReminders = useApp((s) => s.setReminders)
  const sups = useLiveQuery(() => db.supplements.toArray(), [])
  const intakes = useLiveQuery(() => db.intakes.where('day').between(addDays(today, -60), today, true, true).toArray(), [today])
  const [edit, setEdit] = useState<Supplement | 'new' | null>(null)
  const ready = sups !== undefined && intakes !== undefined
  const S = sups ?? [], I = intakes ?? []

  const doses = S.flatMap((s) => dosesForDay(s, today).map((d) => ({ s, time: d.time })))
    .sort((a, b) => a.time.localeCompare(b.time))
  const takenOf = (id: number, time: string) => I.find((i) => i.supplementId === id && i.day === today && i.time === time)
  const { due, taken } = dayCompliance(S, I, today)
  const streak = supplementStreak(S, I, today)
  const rate7 = complianceRate(S, I, today, 7), rate30 = complianceRate(S, I, today, 30)
  const hist = lastDays(today, 14).map((d) => { const c = dayCompliance(S, I, d); return c.due ? Math.round((c.taken / c.due) * 100) : 0 })
  const now = Date.now()
  const next = doses.find((d) => !takenOf(d.s.id!, d.time))

  const toggle = async (supId: number, time: string, on: boolean) => {
    if (on) await db.intakes.add({ supplementId: supId, day: today, time, takenAt: Date.now() }).catch(() => {})
    else { const t = takenOf(supId, time); if (t) await db.intakes.delete(t.id!) }
  }

  const nextRef = useRef(next)
  nextRef.current = next
  const reduced = useApp((x) => x.settings.reduceMotion)
  useEffect(() => {
    registerTake(async (icon) => {
      const n = nextRef.current
      if (!n) { haptic(4); return false }
      let fired = false
      const take = () => { if (fired) return; fired = true; void toggle(n.s.id!, n.time, true) }
      if (reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { take(); return true }
      // Der Eintrag passiert in jedem Fall, auch wenn die Animation scheitert
      const safety = setTimeout(take, 1500)
      try {
        const px = await iconPixels(icon)
        haptic([8, 30, 8, 30, 8, 30, 8])
        if (px.length) pixelRain(px, take); else take()
      } catch { take() }
      void safety
      return true
    })
    return () => registerTake(null)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, today])

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Supplements" right={<ReminderPill checked={rem.enabled} onChange={(v) => setReminders('supplements', { enabled: v })} label="Einnahme-Erinnerung" />} />
      <AuraCard
        value={due ? taken / due : 0} label="Einnahmen heute" valueText={`${taken} von ${due} genommen`}
        caption={next?.s.name ?? ''} text={`${taken}/${due}`}>
        {ready && S.length === 0 && <ActionPill label="Neues Supplement" aria="Supplement hinzufügen" onClick={() => setEdit('new')} />}
      </AuraCard>

      <MoreFold>
      {S.length > 0 && <ActionPill label="Neues Supplement" aria="Supplement hinzufügen" onClick={() => setEdit('new')} />}

      <div className="grid grid-cols-2 gap-3">
        <Tile tone="orange" label="Serie" value={`${streak}`} unit={streak === 1 ? 'Tag' : 'Tage'} ratio={Math.min(1, streak / 7)} visual="dots" />
        <Tile tone="pink" label="7 Tage" value={rate7 == null ? '–' : `${Math.round(rate7 * 100)} %`} ratio={rate7 ?? 0} visual="bars" />
        <Tile tone="violet" wide label="30 Tage" value={rate30 == null ? '–' : `${Math.round(rate30 * 100)} %`} sub="Einnahmequote" ratio={rate30 ?? 0} />
      </div>

      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-lg font-extrabold">Einnahmen heute</h2>
        {ready && S.length === 0 && <Empty icon={<Pill size={34} />} title="Noch keine Supplements" />}
        {ready && S.length > 0 && doses.length === 0 && <Empty icon={<Pill size={34} />} title="Heute nichts geplant" />}
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {doses.map(({ s, time }) => {
            const t = takenOf(s.id!, time)
            const missed = !t && atTime(today, time).getTime() + 30 * 60000 < now
            const Icon = ICONS[s.icon] ?? Pill
            return (
              <li key={`${s.id}-${time}`} className="flex flex-col items-center gap-1.5 rounded-2xl px-3 py-2.5 text-center" style={{ background: 'var(--field)', borderBottom: `3px solid ${s.color}` }}>
                <span aria-hidden="true"><Icon size={22} color={s.color} /></span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">{s.name} <span className="muted font-normal">{s.dose} {s.unit}</span></div>
                  <div className="muted text-xs">
                    {time} Uhr{t ? ` · genommen ${timeText(t.takenAt)}` : ''}
                    {missed && <span className="ml-1 inline-flex items-center gap-1 font-bold" style={{ color: 'var(--danger)' }}>· <AlertTriangle size={13} aria-hidden="true" /> verpasst</span>}
                  </div>
                </div>
                <Toggle checked={!!t} onChange={(v) => void toggle(s.id!, time, v)} label={`${s.name} ${time} Uhr als genommen markieren`} />
              </li>
            )
          })}
        </ul>
      </Card>

      <Card className="flex flex-col gap-2">
        <h2 className="m-0 text-lg font-extrabold">Verlauf, 14 Tage</h2>
        <BarChart title="Einnahmequote in Prozent" values={hist} labels={lastDays(today, 14).map((d) => WEEKDAYS[weekdayIndex(d)][0])} goal={100} color="var(--accent)" color2="var(--accent-2)" format={(n) => `${int(n)} %`} />
      </Card>

      {S.length > 0 && (
        <Card className="flex flex-col gap-2">
          <h2 className="m-0 text-lg font-extrabold">Meine Supplements</h2>
          {S.map((s) => (
            <div key={s.id} className="flex flex-col items-center gap-1.5 rounded-2xl px-3 py-2.5 text-center" style={{ background: 'var(--field)', opacity: s.active ? 1 : 0.6 }}>
              <div className="min-w-0 flex-1"><div className="truncate font-bold">{s.name}</div><div className="muted truncate text-xs">{s.dose} {s.unit}, {s.times.join(', ')}{s.active ? '' : ', pausiert'}</div></div>
              <Btn icon aria-label={`${s.name} bearbeiten`} onClick={() => setEdit(s)}><Pencil size={18} /></Btn>
            </div>
          ))}
        </Card>
      )}

      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-lg font-extrabold">Erinnerung</h2>
        {rem.enabled && <PermissionBlock />}
        <p className="muted m-0 flex gap-2 text-xs"><AlertTriangle size={16} className="shrink-0" aria-hidden="true" /> Vita ist ein Erinnerungswerkzeug und gibt keine medizinische Beratung. Dosierungen sprichst du mit deiner Ärztin oder deinem Arzt ab.</p>
      </Card>
      </MoreFold>
      <SupSheet item={edit} onClose={() => setEdit(null)} />
    </div>
  )
}

const blank = (): Supplement => ({ name: '', dose: 1, unit: 'mg', times: ['08:00'], days: [0, 1, 2, 3, 4, 5, 6], note: '', color: COLORS[0], icon: 'pill', active: true, createdAt: Date.now() })

function SupSheet({ item, onClose }: { item: Supplement | 'new' | null; onClose: () => void }) {
  const [form, setForm] = useState<Supplement>(blank())
  const [key, setKey] = useState<unknown>(null)
  if (item !== key) { setKey(item); if (item) setForm(item === 'new' ? blank() : { ...item }) }
  const set = (v: Partial<Supplement>) => setForm((f) => ({ ...f, ...v }))
  const valid = form.name.trim().length > 0 && form.times.length > 0 && form.days.length > 0
  const save = async () => {
    const f = { ...form, name: form.name.trim(), times: [...new Set(form.times)].sort() }
    if (item === 'new') await db.supplements.add(f)
    else await db.supplements.put(f)
    toast('Gespeichert'); onClose()
  }
  const remove = async () => {
    if (item === 'new' || !item) return
    await db.transaction('rw', db.supplements, db.intakes, async () => { await db.intakes.where('supplementId').equals(item.id!).delete(); await db.supplements.delete(item.id!) })
    toast('Gelöscht'); onClose()
  }
  return (
    <Sheet open={item != null} onClose={onClose} title={item === 'new' ? 'Neues Supplement' : 'Supplement bearbeiten'}>
      <TextField label="Name" value={form.name} onChange={(name) => set({ name })} placeholder="z. B. Vitamin D3" />
      <div className="grid grid-cols-2 gap-3">
        <NumberField label="Dosis" value={form.dose} min={0} max={100000} step={1} decimals={1} onChange={(dose) => set({ dose })} compact />
        <div><label htmlFor="unit" className="label mb-1 block">Einheit</label><select id="unit" className="field" value={form.unit} onChange={(e) => set({ unit: e.target.value })}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select></div>
      </div>
      <fieldset className="m-0 border-0 p-0"><legend className="label mb-1">Uhrzeiten</legend>
        <div className="flex flex-col gap-2">
          {form.times.map((t, i) => (
            <div key={i} className="flex items-end gap-2"><div className="flex-1"><TimeField label={`Uhrzeit ${i + 1}`} value={t} onChange={(v) => set({ times: form.times.map((x, j) => (j === i ? v : x)) })} /></div>
              {form.times.length > 1 && <Btn icon aria-label={`Uhrzeit ${i + 1} entfernen`} onClick={() => set({ times: form.times.filter((_, j) => j !== i) })}><X size={18} /></Btn>}</div>
          ))}
          {form.times.length < 6 && <Btn onClick={() => set({ times: [...form.times, '12:00'] })}><Plus size={16} /> Uhrzeit hinzufügen</Btn>}
        </div>
      </fieldset>
      <fieldset className="m-0 border-0 p-0"><legend className="label mb-1">Wochentage</legend>
        <div className="flex gap-1">{WEEKDAYS.map((d, i) => { const on = form.days.includes(i); return <button key={d} type="button" aria-pressed={on} className="min-h-[44px] flex-1 rounded-xl text-sm font-bold" style={on ? { background: 'var(--accent)', color: 'var(--on-accent)' } : { background: 'var(--field)' }} onClick={() => set({ days: on ? form.days.filter((x) => x !== i) : [...form.days, i].sort() })}>{d}</button> })}</div>
      </fieldset>
      <div><div className="label mb-1">Farbe und Symbol</div>
        <div className="flex flex-wrap gap-2">{COLORS.map((c) => <button key={c} type="button" aria-label={`Farbe ${c}`} aria-pressed={form.color === c} className="h-11 w-11 rounded-full border-2" style={{ background: c, borderColor: form.color === c ? 'var(--fg)' : 'transparent' }} onClick={() => set({ color: c })} />)}</div>
        <div className="mt-2 flex flex-wrap gap-2">{Object.entries(ICONS).map(([k, I]) => <button key={k} type="button" aria-label={`Symbol ${k}`} aria-pressed={form.icon === k} className="grid h-11 w-11 place-items-center rounded-xl border" style={{ background: form.icon === k ? 'var(--field)' : 'transparent', borderColor: form.icon === k ? 'var(--fg)' : 'var(--glass-border)' }} onClick={() => set({ icon: k })}><I size={22} color={form.color} /></button>)}</div>
      </div>
      <TextField label="Notiz (optional)" value={form.note} onChange={(note) => set({ note })} maxLength={120} placeholder="z. B. zum Essen" />
      <div className="flex flex-col items-center gap-2 text-center"><span className="font-bold">Aktiv</span><Toggle checked={form.active} onChange={(active) => set({ active })} label="Aktiv" /></div>
      <Btn variant="primary" disabled={!valid} onClick={() => void save()}>Speichern</Btn>
      {item !== 'new' && item && <Btn variant="danger" onClick={() => void remove()}><Trash2 size={18} /> Löschen samt Verlauf</Btn>}
    </Sheet>
  )
}
