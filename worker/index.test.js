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
    const oldKey = devKeys().sort()[0]
    const d = JSON.parse(env.KV.m.get(oldKey)); d.seen = 1; env.KV.m.set(oldKey, JSON.stringify(d))
    const r = await worker.fetch(post('/sync', { sub: sub(99), items: [] }), env)
    expect(r.status).toBe(200)
    expect(devKeys()).toHaveLength(20)
    expect(env.KV.m.has(oldKey)).toBe(false)
  })
})

describe('scheduled', () => {
  it('sends due items and drops them afterwards', async () => {
    const at = Date.now() - 1000
    await worker.fetch(post('/sync', { sub: sub(1), items: [{ at, title: 't', tag: 'x' }, { at: Date.now() + 99999, title: 'later', tag: 'y' }] }), env)
    await worker.scheduled({}, env)
    expect(sendPush).toHaveBeenCalledTimes(1)
    const d = JSON.parse(env.KV.m.get(devKeys()[0]))
    expect(d.items).toHaveLength(1)
  })
  it('purges devices not seen for 30 days', async () => {
    await worker.fetch(post('/sync', { sub: sub(1), items: [] }), env)
    const k = devKeys()[0], d = JSON.parse(env.KV.m.get(k)); d.seen = Date.now() - 31 * 86400000; env.KV.m.set(k, JSON.stringify(d))
    await worker.scheduled({}, env)
    expect(devKeys()).toHaveLength(0)
  })
  it('migrates the old single-state entry once', async () => {
    env.KV.m.set('state', JSON.stringify({ devices: { abc: { sub: sub(1), items: [] } } }))
    await worker.scheduled({}, env)
    expect(env.KV.m.has('state')).toBe(false)
    expect(devKeys()).toEqual(['dev:abc'])
  })
  it('removes a device the push service reports as gone', async () => {
    await worker.fetch(post('/sync', { sub: sub(1), items: [{ at: Date.now() - 1000, title: 't', tag: 'x' }] }), env)
    sendPush.mockResolvedValueOnce(410)
    await worker.scheduled({}, env)
    expect(devKeys()).toHaveLength(0)
  })
})
