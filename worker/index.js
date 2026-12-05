import { newVapidKeys, sendPush } from './push.js'

// Vita-Push: speichert je Gerät nur die Push-Adresse und anonyme Erinnerungs-Termine (Zeitstempel, neutraler Text).
const ORIGINS = ['https://ksteel24.github.io', 'http://localhost:4173', 'http://localhost:5173']
const HOSTS = [/(^|\.)push\.apple\.com$/, /^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/]
const SUBJECT = 'https://ksteel24.github.io/vita/'
const MAX_ITEMS = 300, MAX_DEVICES = 20, LATE_MS = 15 * 60000

const cors = (req) => {
  const o = req.headers.get('Origin')
  return { 'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0], 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' }
}
const json = (req, data, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...cors(req), 'Content-Type': 'application/json' } })

const load = async (env) => (await env.KV.get('state', 'json')) ?? { devices: {} }
const save = (env, st) => env.KV.put('state', JSON.stringify(st))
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
    let body
    try { body = await req.json() } catch { return json(req, { error: 'bad json' }, 400) }
    if (!validSub(body.sub)) return json(req, { error: 'bad subscription' }, 400)
    const st = await load(env), id = await idOf(body.sub.endpoint)
    if (url.pathname === '/unsubscribe') delete st.devices[id]
    else {
      if (!st.devices[id] && Object.keys(st.devices).length >= MAX_DEVICES) return json(req, { error: 'limit' }, 429)
      st.devices[id] = { sub: { endpoint: body.sub.endpoint, keys: { p256dh: body.sub.keys.p256dh, auth: body.sub.keys.auth } }, items: cleanItems(body.items) }
    }
    await save(env, st)
    return json(req, { ok: true })
  },

  async scheduled(_e, env) {
    const st = await load(env), now = Date.now()
    let dirty = false, k = null
    for (const [id, d] of Object.entries(st.devices)) {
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
      if (gone) { delete st.devices[id]; dirty = true; continue }
      const keep = [...d.items.filter((i) => i.at > now), ...retry]
      if (keep.length !== d.items.length) { d.items = keep; dirty = true }
    }
    if (dirty) await save(env, st)
  },
}
