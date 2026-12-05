import { useLiveQuery } from 'dexie-react-hooks'
import { Flame, Star, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BarChart } from '../../components/ui/Charts'
import { NumberField, Segmented, TextField, Toggle } from '../../components/ui/Controls'
import { Btn, Card, PageHeader } from '../../components/ui/Glass'
import { ActionPill, AuraCard, MoreFold, Tile } from '../../components/ui/Studio'
import { Sheet } from '../../components/ui/Sheet'
import { toast } from '../../components/ui/Toast'
import { WEEKDAYS, weekdayIndex } from '../../core/date'
import { db, type Meal, type MealType } from '../../core/db/db'
import { useDerived } from '../../core/derived'
import { int, timeText } from '../../core/format'
import { haptic } from '../../core/haptics'
import { useApp } from '../../core/store'
import { registerTake } from '../../core/takeAction'
import { dissolve } from '../../core/takeFx'
import { useDaySummary, useRange } from '../../core/summary'
import { useToday } from '../../core/today'

const TYPES: { v: MealType; t: string }[] = [{ v: 'breakfast', t: 'Früh' }, { v: 'lunch', t: 'Mittag' }, { v: 'dinner', t: 'Abend' }, { v: 'snack', t: 'Snack' }]
const TYPE_NAME: Record<MealType, string> = { breakfast: 'Frühstück', lunch: 'Mittagessen', dinner: 'Abendessen', snack: 'Snacks' }
const guessType = (): MealType => { const h = new Date().getHours(); return h < 10 ? 'breakfast' : h < 15 ? 'lunch' : h < 21 ? 'dinner' : 'snack' }

export default function Food() {
  const der = useDerived()
  const s = useDaySummary()
  const settings = useApp((st) => st.settings)
  const r = useRange(7)
  const [params, setParams] = useSearchParams()
  const [open, setOpen] = useState(false)
  useEffect(() => { if (params.get('add')) { setOpen(true); setParams({}, { replace: true }) } }, [params, setParams])
  const b = s.budget
  const over = b.over
  const day = useToday((st) => st.day)
  const reduced = settings.reduceMotion
  const dayRef = useRef(day)
  dayRef.current = day
  useEffect(() => {
    // Tipp aufs Symbol: die typische Mahlzeit dieser Tageszeit (häufigste der letzten 14 Tage) noch einmal eintragen
    registerTake(async (icon) => {
      const t = guessType()
      const recent = (await db.meals.where('ts').above(Date.now() - 14 * 86400000).toArray()).filter((m) => m.type === t)
      const count = new Map<string, number>()
      for (const m of recent) count.set(m.name.toLowerCase(), (count.get(m.name.toLowerCase()) ?? 0) + 1)
      const best = [...recent].sort((a, c) => (count.get(c.name.toLowerCase()) ?? 0) - (count.get(a.name.toLowerCase()) ?? 0) || c.ts - a.ts)[0]
      if (!best) { haptic(4); toast('Noch keine typische Mahlzeit für diese Tageszeit'); return false }
      await dissolve(icon, async () => {
        await db.meals.add({ day: dayRef.current, ts: Date.now(), name: best.name, kcal: best.kcal, protein: best.protein, carbs: best.carbs, fat: best.fat, type: best.type })
        toast(`${best.name}: ${int(best.kcal)} kcal eingetragen`)
      }, reduced)
      return true
    })
    return () => registerTake(null)
  }, [reduced])

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Ernährung" />
      <AuraCard
        value={over ? 1 : b.ratioLeft} label="Kalorien übrig" valueText={over ? `${int(-b.remaining)} kcal über dem Ziel` : `${int(b.remaining)} kcal übrig`}
        caption={over ? 'Über dem Ziel' : 'Noch übrig'} text={int(Math.abs(b.remaining))}>
        <ActionPill label="Eintragen" onClick={() => setOpen(true)} />
      </AuraCard>

      {s.meals.length > 0 && (
        <ul className="m-0 flex list-none flex-col p-0" aria-label="Heute gegessen">
          {[...s.meals].sort((a, b) => b.ts - a.ts).map((m) => (
            <li key={m.id} className="flex flex-col items-center gap-0.5 py-2" style={{ borderBottom: '.75px solid rgba(255,255,255,.2)' }}>
              <span className="max-w-full truncate text-[15px]">{m.name}</span>
              <span className="tabnum text-[15px]">{int(m.kcal)}</span>
              <span className="text-[13px]" style={{ color: 'rgba(255,255,255,.72)' }}>{timeText(m.ts)}</span>
              <Btn icon aria-label={`${m.name} löschen`} onClick={() => void db.meals.delete(m.id!)}><Trash2 size={16} /></Btn>
            </li>
          ))}
        </ul>
      )}

      <MoreFold>
      <div className="grid grid-cols-2 gap-3" aria-label="Rechnung: Ziel minus gegessen plus Aktivität gleich übrig" role="group">
        <Tile tone="orange" label="Ziel" value={int(der.goalKcal)} unit="kcal" ratio={1} visual="bars" />
        <Tile tone="amber" label="Gegessen" value={int(s.eaten)} unit="kcal" ratio={s.eaten / (b.allowance || 1)} visual="bars" />
        <Tile tone="sage" label="Aktivität" value={`+${int(s.active)}`} unit="kcal" sub={settings.addActiveToBudget ? 'im Budget' : 'nicht im Budget'} ratio={Math.min(1, s.active / 600)} visual="dots" />
        <Tile tone={over ? 'pink' : 'teal'} label="Übrig" value={int(b.remaining)} unit="kcal" ratio={over ? 1 : b.ratioLeft} visual="dots" />
      </div>

      <Card className="flex flex-col items-center gap-3">
        <p className="muted m-0 w-full text-center text-xs">So kommt das Ziel zustande: Grundumsatz {int(der.bmr)} kcal × Aktivitätsfaktor {(der.tdee / der.bmr).toFixed(2).replace('.', ',')} = Tagesbedarf {int(der.tdee)} kcal{settings.kcalGoalManual != null ? `. Du nutzt ein eigenes Ziel von ${int(settings.kcalGoalManual)} kcal (Einstellungen).` : `, angepasst an dein Ziel auf ${int(der.goalKcal)} kcal.`}</p>
        <div className="w-full">
          <div className="mb-1 flex items-center gap-2"><Flame size={18} aria-hidden="true" style={{ color: over ? 'var(--danger)' : 'var(--accent)' }} /><span className="label flex-1">Gegessen von {int(b.allowance)} kcal</span></div>
          <div className="h-3 overflow-hidden rounded-full" style={{ background: 'var(--field)' }} role="img" aria-label={`${int(s.eaten)} von ${int(b.allowance)} Kilokalorien gegessen`}>
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, (s.eaten / (b.allowance || 1)) * 100)}%`, background: over ? '#ff5d52' : 'linear-gradient(90deg,var(--accent-2),var(--accent))' }} />
          </div>
        </div>
      </Card>

      <Card className="flex flex-col gap-2">
        <h2 className="m-0 text-lg font-extrabold">Letzte 7 Tage</h2>
        {r.rows && <BarChart title="Gegessene Kalorien" color="var(--accent)" color2="var(--accent-2)" goal={der.goalKcal} height={130} values={r.rows.map((x) => x.eaten)} labels={r.rows.map((x) => WEEKDAYS[weekdayIndex(x.day)])} format={(n) => `${int(n)} kcal`} />}
      </Card>

      </MoreFold>
      <MealSheet open={open} onClose={() => setOpen(false)} />
    </div>
  )
}

function MealSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const day = useToday((s) => s.day)
  const favs = useLiveQuery(() => db.favorites.toArray(), [])
  const recent = useLiveQuery(async () => {
    const all = await db.meals.orderBy('ts').reverse().limit(60).toArray()
    const seen = new Set<string>(); const out: Meal[] = []
    for (const m of all) { const k = m.name.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(m) } if (out.length >= 6) break }
    return out
  }, [open])
  const [name, setName] = useState(''); const [kcal, setKcal] = useState(300)
  const [type, setType] = useState<MealType>(guessType())
  const [macros, setMacros] = useState(false)
  const [p, setP] = useState(0); const [c, setC] = useState(0); const [f, setF] = useState(0)
  const [fav, setFav] = useState(false)
  const [more, setMore] = useState(false)
  useEffect(() => { if (open) setType(guessType()) }, [open])

  const add = async (m: { name: string; kcal: number; protein?: number; carbs?: number; fat?: number; type: MealType }) => {
    await db.meals.add({ day, ts: Date.now(), ...m })
    toast(`${m.name}: ${int(m.kcal)} kcal eingetragen`)
  }
  const save = async () => {
    const n = name.trim() || TYPE_NAME[type]
    if (kcal <= 0) return
    const m = { name: n, kcal, type, ...(macros ? { protein: p, carbs: c, fat: f } : {}) }
    await add(m)
    if (fav) await db.favorites.add(m)
    setName(''); setMacros(false); setFav(false); setMore(false); onClose()
  }
  const chip = (m: { name: string; kcal: number; protein?: number; carbs?: number; fat?: number; type: MealType }, key: string | number, star?: boolean) => (
    <button key={key} className="btn min-h-[44px] px-3 text-sm" onClick={() => { void add({ ...m, type }); onClose() }}>{star && <Star size={14} aria-hidden="true" />}{m.name} · {int(m.kcal)}</button>
  )
  return (
    <Sheet open={open} onClose={onClose} title="Mahlzeit eintragen">
      {!!favs?.length && <div><div className="label mb-1">Favoriten</div><div className="flex flex-wrap gap-2">{favs.map((m) => chip(m, 'f' + m.id, true))}</div></div>}
      {!!recent?.length && <div><div className="label mb-1">Zuletzt</div><div className="flex flex-wrap gap-2">{recent.map((m) => chip(m, 'r' + m.id))}</div></div>}
      <NumberField label="Kalorien" value={kcal} step={10} max={5000} suffix="kcal" onChange={setKcal} />
      <TextField label="Name (optional)" value={name} onChange={setName} placeholder={TYPE_NAME[type]} />
      <Segmented<MealType> label="Mahlzeit" value={type} onChange={setType} options={TYPES} />
      <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)} className="btn min-h-[44px] border-0 bg-transparent text-sm" style={{ color: 'var(--fg2)' }}>{more ? 'Weniger' : 'Mehr Optionen'}</button>
      {more && <>
      <div className="flex flex-col items-center gap-2 text-center"><span className="font-bold">Makros angeben</span><Toggle checked={macros} onChange={setMacros} label="Makros angeben" /></div>
      {macros && <div className="grid grid-cols-3 gap-2"><NumberField compact label="Eiweiß" value={p} max={500} suffix="g" onChange={setP} /><NumberField compact label="Kohlenh." value={c} max={800} suffix="g" onChange={setC} /><NumberField compact label="Fett" value={f} max={500} suffix="g" onChange={setF} /></div>}
      <div className="flex flex-col items-center gap-2 text-center"><span className="font-bold">Als Favorit speichern</span><Toggle checked={fav} onChange={setFav} label="Als Favorit speichern" /></div>
      </>}
      <Btn variant="primary" disabled={kcal <= 0} onClick={() => void save()}>Speichern</Btn>
    </Sheet>
  )
}
