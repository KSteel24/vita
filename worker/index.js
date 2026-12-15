import { newVapidKeys, sendPush } from './push.js'

// Vita-Push: speichert je Gerät nur die Push-Adresse und anonyme Erinnerungs-Termine (Zeitstempel, neutraler Text).
const ORIGINS = ['https://ksteel24.github.io', 'http://localhost:4173', 'http://localhost:5173']
const HOSTS = [/(^|\.)push\.apple\.com$/, /^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/]
const SUBJECT = 'https://ksteel24.github.io/vita/'
const MAX_ITEMS = 300, MAX_DEVICES = 20, LATE_MS = 15 * 60000, STALE_MS = 30 * 86400000

const cors = (req) => {
  const o = req.headers.get('Origin')
  return { 'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0], 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' }
}
const json = (req, data, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors(req), 'Content-Type': 'application/json' } })

// One KV entry per device (dev:<id>): two devices syncing at the same time can no longer overwrite each other.
const PREFIX = 'dev:'
const listIds = async (env) => (await env.KV.list({ prefix: PREFIX })).keys.map((k) => k.name.slice(PREFIX.length))
const getDev = (env, id) => env.KV.get(PREFIX + id, 'json')
const putDev = (env, id, d) => env.KV.put(PREFIX + id, JSON.stringify(d))
const delDev = (env, id) => env.KV.delete(PREFIX + id)
// Index {id: {due, seen}}: the minute cron reads only this one key and opens a device entry only when something is due.
// (KV's free tier allows 1000 list operations a day, a list per minute would use them up.) Rebuilt hourly from a full list, which also heals
// a lost update when two syncs race on the index.
const IDX = 'idx'
const loadIdx = async (env) => (await env.KV.get(IDX, 'json')) ?? null
const saveIdx = (env, ix) => env.KV.put(IDX, JSON.stringify(ix))
const dueOf = (items) => (items.length ? Math.min(...items.map((i) => i.at)) : null)
// Old format: one 'state' entry holding all devices. Moved over once, then removed.
async function migrate(env) {
  const old = await env.KV.get('state', 'json')
  if (!old) return
  for (const [id, d] of Object.entries(old.devices ?? {})) if (!(await getDev(env, id))) await putDev(env, id, { ...d, seen: Date.now() })
  await env.KV.delete('state')
}
async function keys(env) {
  let k = await env.KV.get('vapid', 'json')
  if (!k) { k = await newVapidKeys(); await env.KV.put('vapid', JSON.stringify(k)) }
  return k
}
const idOf = async (endpoint) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint)))].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('')
const validSub = (s) => {
  try { return s && typeof s.endpoint === 'string' && s.endpoint.length < 600 && new URL(s.endpoint).protocol === 'https:' && HOSTS.some((h) => h.test(new URL(s.endpoint).hostname)) && s.keys?.p256dh && s.keys?.auth } catch { return false }
}
const cleanItems = (items) => (Array.isArray(items) ? items : []).slice(0, MAX_ITEMS)
  .filter((i) => i && Number.isFinite(i.at) && typeof i.title === 'string' && typeof i.tag === 'string')
  .map((i) => ({ at: Math.floor(i.at), title: i.title.slice(0, 80), body: String(i.body ?? '').slice(0, 160), tag: i.tag.slice(0, 80), url: String(i.url ?? './').slice(0, 60) }))

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) })
    const url = new URL(req.url)
    if (url.pathname === '/vapid' && req.method === 'GET') return json(req, { key: (await keys(env)).pub })
    if (req.method !== 'POST' || !['/sync', '/unsubscribe'].includes(url.pathname)) return json(req, { error: 'not found' }, 404)
    // CORS only restrains browsers; this rejects writes that do not come from the app's own origin.
    if (!ORIGINS.includes(req.headers.get('Origin'))) return json(req, { error: 'forbidden' }, 403)
    let body
    try { body = await req.json() } catch { return json(req, { error: 'bad json' }, 400) }
    if (!validSub(body.sub)) return json(req, { error: 'bad subscription' }, 400)
    const id = await idOf(body.sub.endpoint)
    const ix = (await loadIdx(env)) ?? {}
    if (url.pathname === '/unsubscribe') { await delDev(env, id); delete ix[id] }
    else {
      const ids = Object.keys(ix)
      if (!ix[id] && ids.length >= MAX_DEVICES) {
        // Full: free the slot of the device that was seen longest ago, so junk entries can never lock real devices out for good.
        const oldest = ids.sort((a, b) => (ix[a].seen ?? 0) - (ix[b].seen ?? 0))[0]
        await delDev(env, oldest); delete ix[oldest]
      }
      const items = cleanItems(body.items), now = Date.now()
      await putDev(env, id, { sub: { endpoint: body.sub.endpoint, keys: { p256dh: body.sub.keys.p256dh, auth: body.sub.keys.auth } }, items, seen: now })
      ix[id] = { due: dueOf(items), seen: now }
    }
    await saveIdx(env, ix)
    return json(req, { ok: true })
  },

  async scheduled(e, env) {
    const now = Date.now()
    let ix = await loadIdx(env)
    if (!ix || new Date(e?.scheduledTime ?? now).getUTCMinutes() === 0) ix = await rebuild(env, now)
    let dirty = false, k = null
    for (const [id, meta] of Object.entries(ix)) {
      if (meta.due == null || meta.due > now) continue
      const d = await getDev(env, id)
      if (!d) { delete ix[id]; dirty = true; continue }
      const retry = []
      const due = d.items.filter((i) => i.at <= now && i.at > now - LATE_MS)
      let gone = false
      for (const i of due) {
        try {
          k ??= await keys(env)
          const status = await sendPush(d.sub, { title: i.title, body: i.body, tag: i.tag, url: i.url }, k, SUBJECT)
          if (status === 404 || status === 410) { gone = true; break }
          if (status >= 400) retry.push(i)
        } catch { retry.push(i) }
      }
      if (gone) { await delDev(env, id); delete ix[id]; dirty = true; continue }
      const keep = [...d.items.filter((i) => i.at > now), ...retry]
      if (keep.length !== d.items.length) await putDev(env, id, { ...d, items: keep })
      ix[id] = { due: dueOf(keep), seen: meta.seen }
      dirty = true
    }
    if (dirty) await saveIdx(env, ix)
  },
}

// Hourly (and on first run): move old data over, drop devices silent for 30 days, rebuild the index from the real entries.
async function rebuild(env, now) {
  await migrate(env)
  const ix = {}
  for (const id of await listIds(env)) {
    const d = await getDev(env, id)
    if (!d) continue
    if (now - (d.seen ?? now) > STALE_MS) { await delDev(env, id); continue }
    ix[id] = { due: dueOf(d.items), seen: d.seen ?? now }
  }
  await saveIdx(env, ix)
  return ix
}
