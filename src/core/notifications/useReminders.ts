import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useEffect, useState } from 'react'
import { atTime, dayKey } from '../date'
import { db } from '../db/db'
import { useApp, type Settings } from '../store'
import { useToday } from '../today'
import { notify, scheduleTriggers, setBadge } from './index'
import { pushActive, syncPush } from './push'
import { dosesForDay, dueSlots, expectedGlasses, overdueDoses, shouldRemindWater, waterSlots, type SupDef } from './schedule'

export interface Banner { id: string; text: string; to: string }

interface Planned { title: string; body: string; tag: string; at: number; url: string }
interface PlanOpts { days: number[]; horizonH: number; generic: boolean; taken?: Set<string>; waterDone?: boolean }

function plan(now: Date, s: Settings, sups: SupDef[], o: PlanOpts): Planned[] {
  const out: Planned[] = []
  for (const dayOffset of o.days) {
    const base = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset)
    const key = dayKey(base)
    if (s.reminders.water.enabled && !(dayOffset === 0 && o.waterDone))
      for (const t of waterSlots(s.reminders.water.from, s.reminders.water.to, s.reminders.water.intervalMin))
        out.push({ title: 'Zeit für ein Glas Wasser', body: o.generic ? 'Ein Glas Wasser wartet.' : `${s.glassMl} ml bringen dich deinem Ziel näher.`, tag: `w-${key}-${t}`, at: atTime(key, t).getTime(), url: '#/water' })
    if (s.reminders.supplements.enabled)
      for (const sup of sups) for (const d of dosesForDay(sup, key)) {
        if (dayOffset === 0 && o.taken?.has(`${sup.id}-${d.time}`)) continue
        out.push({ title: o.generic ? 'Supplement einnehmen' : `${sup.name} einnehmen`, body: `Geplant für ${d.time} Uhr.`, tag: `s-${sup.id}-${key}-${d.time}`, at: atTime(key, d.time).getTime(), url: '#/supplements' })
      }
    if (s.reminders.sleep.enabled)
      out.push({ title: 'Zeit für die Nachtruhe', body: 'Leg das Handy weg, dein Schlafziel wartet.', tag: `z-${key}`, at: atTime(key, s.reminders.sleep.time).getTime(), url: '#/sleep' })
  }
  return out.filter((p) => p.at > now.getTime() && p.at < now.getTime() + o.horizonH * 3600000)
}

/**
 * In-app reminder engine. Runs while the app is open: fires notifications for slots that became due,
 * produces banners for what is open right now, and updates the app badge.
 * Exact background delivery runs through the optional push server (see push.ts); without it only while the app is open.
 */
export function useReminders(): Banner[] {
  const [banners, setBanners] = useState<Banner[]>([])
  const reminders = useApp((s) => s.settings.reminders)
  const glassMl = useApp((s) => s.settings.glassMl)
  const today = useToday((s) => s.day)
  const sig = useLiveQuery(() => Promise.all([db.water.where('day').equals(today).count(), db.intakes.where('day').equals(today).count(), db.supplements.count()]), [today])

  const check = useCallback(async () => {
    const st = useApp.getState()
    const s = st.settings
    const now = new Date()
    const last = new Date(st.lastReminderCheck)
    const day = dayKey(now)
    const [water, sups, intakes] = await Promise.all([
      db.water.where('day').equals(day).toArray(), db.supplements.toArray(), db.intakes.where('day').equals(day).toArray(),
    ])
    const drunk = water.reduce((a, w) => a + w.ml, 0)
    const goal = s.waterGoalMl ?? Math.round((35 * st.profile.weightKg) / 50) * 50
    const next: Banner[] = []
    const r = s.reminders
    // Server-Push übernimmt, sobald er die Termine hat; sonst bleiben die lokalen Mitteilungen aktiv
    const viaPush = pushActive() && (await syncPush(plan(now, s, sups, { days: [0, 1, 2, 3], horizonH: 72, generic: true, taken: new Set(intakes.map((i) => `${i.supplementId}-${i.time}`)), waterDone: drunk >= goal }).map(({ at, title, body, tag, url }) => ({ at, title, body, tag, url }))))

    if (r.water.enabled && shouldRemindWater({ now, from: r.water.from, to: r.water.to, drunkMl: drunk, goalMl: goal })) {
      const behind = expectedGlasses(now, r.water.from, r.water.to, r.water.intervalMin) - Math.floor(drunk / s.glassMl)
      if (behind >= 1) next.push({ id: 'water', text: `Wasser: ${behind} ${behind === 1 ? 'Glas' : 'Gläser'} hinter dem Plan`, to: '/water' })
      if (!viaPush && dueSlots(waterSlots(r.water.from, r.water.to, r.water.intervalMin), last, now).length > 0)
        void notify('Zeit für ein Glas Wasser', `${s.glassMl} ml bringen dich deinem Ziel näher.`, `w-${day}`, '#/water')
    }
    if (r.supplements.enabled) {
      for (const o of overdueDoses(now, sups, intakes, 30)) next.push({ id: `s-${o.supplementId}-${o.time}`, text: `${o.name} (${o.time}) noch offen`, to: '/supplements' })
      for (const sup of sups) for (const d of dosesForDay(sup, day)) {
        const taken = intakes.some((i) => i.supplementId === sup.id && i.time === d.time)
        if (!viaPush && !taken && dueSlots([d.time], last, now).length) void notify(`${sup.name} einnehmen`, `Geplant für ${d.time} Uhr.`, `s-${sup.id}-${day}-${d.time}`, '#/supplements')
      }
    }
    if (r.sleep.enabled) {
      const t = atTime(day, r.sleep.time).getTime()
      if (now.getTime() >= t && now.getTime() < t + 90 * 60000) next.push({ id: 'sleep', text: 'Zeit für die Nachtruhe', to: '/sleep' })
      if (!viaPush && dueSlots([r.sleep.time], last, now).length) void notify('Zeit für die Nachtruhe', 'Leg das Handy weg, dein Schlafziel wartet.', `z-${day}`, '#/sleep')
    }
    setBanners(next)
    setBadge(next.length)
    st.touchReminderCheck(now.getTime())
    if (!viaPush) void scheduleTriggers(plan(now, s, sups, { days: [0, 1], horizonH: 24, generic: false }))
  }, [])

  useEffect(() => {
    void check()
    const t = setInterval(check, 30000)
    const vis = () => document.visibilityState === 'visible' && void check()
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis) }
  }, [check, sig, reminders, glassMl])

  return banners
}
