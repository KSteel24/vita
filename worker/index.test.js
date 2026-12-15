import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./push.js', () => ({ newVapidKeys: async () => ({ pub: 'p', priv: 'q' }), sendPush: vi.fn(async () => 201) }))
const { default: worker } = await import('./index.js')
const { sendPush } = await import('./push.js')

const ORIGIN = 'https://ksteel24.github.io'
const fakeKV = () => {
  const m = new Map()
  return {
    m,
    get: async (k, t) => (m.has(k) ? (t === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null),
    put: async (k, v) => { m.set(k, v) },
    delete: async (k) => { m.delete(k) },
    list: async ({ prefix }) => ({ keys: [...m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })) }),
  }
}
const sub = (n) => ({ endpoint: `https://web.push.apple.com/${n}`, keys: { p256dh: 'a', auth: 'b' } })
const post = (path, body, origin = ORIGIN) =>
  new Request(`https://w.test${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(origin ? { Origin: origin } : {}) }, body: JSON.stringify(body) })
let env
beforeEach(() => { env = { KV: fakeKV() }; sendPush.mockClear() })
const devKeys = () => [...env.KV.m.keys()].filter((k) => k.startsWith('dev:'))

describe('POST guards', () => {
  it('rejects writes without the app origin', async () => {
    expect((await worker.fetch(post('/sync', { sub: sub(1), items: [] }, null), env)).status).toBe(403)
    expect((await worker.fetch(post('/sync', { sub: sub(1), items: [] }, 'https://evil.example'), env)).status).toBe(403)
    expect(devKeys()).toHaveLength(0)
  })
  it('stores one entry per device and removes it on unsubscribe', async () => {
    expect((await worker.fetch(post('/sync', { sub: sub(1), items: [] }), env)).status).toBe(200)
    await worker.fetch(post('/sync', { sub: sub(2), items: [] }), env)
    expect(devKeys()).toHaveLength(2)
    await worker.fetch(post('/unsubscribe', { sub: sub(1) }), env)
    expect(devKeys()).toHaveLength(1)
  })
})

describe('device limit', () => {
  it('evicts the device seen longest ago instead of locking everyone out', async () => {
    for (let n = 0; n < 20; n++) await worker.fetch(post('/sync', { sub: sub(n), items: [] }), env)
    const oldKey = devKeys().sort()[0], oldId = oldKey.slice(4)
    const ix = JSON.parse(env.KV.m.get('idx')); ix[oldId].seen = 1; env.KV.m.set('idx', JSON.stringify(ix))
    const r = await worker.fetch(post('/sync', { sub: sub(99), items: [] }), env)
    expect(r.status).toBe(200)
    expect(devKeys()).toHaveLength(20)
    expect(env.KV.m.has(oldKey)).toBe(false)
    expect(JSON.parse(env.KV.m.get('idx'))[oldId]).toBeUndefined()
  })
})

const atMinute = (m) => ({ scheduledTime: Date.UTC(2026, 11, 12, 10, m, 5) })

describe('scheduled', () => {
  it('sends due items and drops them afterwards', async () => {
    await worker.fetch(post('/sync', { sub: sub(1), items: [{ at: Date.now() - 1000, title: 't', tag: 'x' }, { at: Date.now() + 99999, title: 'later', tag: 'y' }] }), env)
    await worker.scheduled(atMinute(5), env)
    expect(sendPush).toHaveBeenCalledTimes(1)
    expect(JSON.parse(env.KV.m.get(devKeys()[0])).items).toHaveLength(1)
    expect(Object.values(JSON.parse(env.KV.m.get('idx')))[0].due).toBeGreaterThan(Date.now())
  })
  it('costs one KV read per minute when nothing is due (free tier: 1000 lists a day)', async () => {
    await worker.fetch(post('/sync', { sub: sub(1), items: [{ at: Date.now() + 3600000, title: 'later', tag: 'y' }] }), env)
    const spy = { get: vi.spyOn(env.KV, 'get'), list: vi.spyOn(env.KV, 'list'), put: vi.spyOn(env.KV, 'put') }
    await worker.scheduled(atMinute(5), env)
    expect(spy.get).toHaveBeenCalledTimes(1)
    expect(spy.list).not.toHaveBeenCalled()
    expect(spy.put).not.toHaveBeenCalled()
  })
  it('lists at most once an hour', async () => {
    await worker.fetch(post('/sync', { sub: sub(1), items: [] }), env)
    const list = vi.spyOn(env.KV, 'list')
    for (let m = 1; m < 60; m++) await worker.scheduled(atMinute(m), env)
    expect(list).not.toHaveBeenCalled()
    await worker.scheduled(atMinute(0), env)
    expect(list).toHaveBeenCalledTimes(1)
  })
  it('purges devices not seen for 30 days (hourly rebuild)', async () => {
    await worker.fetch(post('/sync', { sub: sub(1), items: [] }), env)
    const k = devKeys()[0], d = JSON.parse(env.KV.m.get(k)); d.seen = Date.now() - 31 * 86400000; env.KV.m.set(k, JSON.stringify(d))
    await worker.scheduled(atMinute(0), env)
    expect(devKeys()).toHaveLength(0)
  })
  it('migrates the old single-state entry once and builds the index', async () => {
    env.KV.m.set('state', JSON.stringify({ devices: { abc: { sub: sub(1), items: [] } } }))
    await worker.scheduled(atMinute(5), env)
    expect(env.KV.m.has('state')).toBe(false)
    expect(devKeys()).toEqual(['dev:abc'])
    expect(Object.keys(JSON.parse(env.KV.m.get('idx')))).toEqual(['abc'])
  })
  it('heals an index that lost a device in a race (hourly rebuild)', async () => {
    await worker.fetch(post('/sync', { sub: sub(1), items: [] }), env)
    await worker.fetch(post('/sync', { sub: sub(2), items: [] }), env)
    env.KV.m.set('idx', JSON.stringify({}))
    await worker.scheduled(atMinute(0), env)
    expect(Object.keys(JSON.parse(env.KV.m.get('idx')))).toHaveLength(2)
  })
  it('removes a device the push service reports as gone', async () => {
    await worker.fetch(post('/sync', { sub: sub(1), items: [{ at: Date.now() - 1000, title: 't', tag: 'x' }] }), env)
    sendPush.mockResolvedValueOnce(410)
    await worker.scheduled(atMinute(5), env)
    expect(devKeys()).toHaveLength(0)
    expect(JSON.parse(env.KV.m.get('idx'))).toEqual({})
  })
})
