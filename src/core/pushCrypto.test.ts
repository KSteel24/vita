import { describe, expect, it } from 'vitest'
// @ts-expect-error reines JS-Modul des Workers
import { b64u, concat, newVapidKeys, sendPush, unb64u } from '../../worker/push.js'

/** Gegenseite: entschlüsselt wie ein Browser (RFC 8291). */
async function decrypt(body: Uint8Array, uaPriv: CryptoKey, uaPub: Uint8Array, auth: Uint8Array) {
  const salt = body.slice(0, 16), idlen = body[20], asPub = body.slice(21, 21 + idlen), ct = body.slice(21 + idlen)
  const enc = new TextEncoder()
  const hk = async (s: Uint8Array, ikm: Uint8Array, info: Uint8Array, n: number) => {
    const k = await crypto.subtle.importKey('raw', ikm as BufferSource, 'HKDF', false, ['deriveBits'])
    return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: s as BufferSource, info: info as BufferSource }, k, n * 8))
  }
  const asKey = await crypto.subtle.importKey('raw', asPub as BufferSource, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: asKey }, uaPriv, 256))
  const ikm = await hk(auth, ecdh, concat(enc.encode('WebPush: info\0'), uaPub, asPub), 32)
  const cek = await hk(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16)
  const nonce = await hk(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12)
  const aes = await crypto.subtle.importKey('raw', cek as BufferSource, 'AES-GCM', false, ['decrypt'])
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce as BufferSource }, aes, ct as BufferSource))
  return new TextDecoder().decode(plain.slice(0, plain.lastIndexOf(2)))
}

describe('Web-Push-Verschlüsselung des Workers', () => {
  it('liefert eine Nachricht, die ein Empfänger entschlüsseln kann, mit gültigem VAPID-Header', async () => {
    const ua = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
    const uaPub = new Uint8Array(await crypto.subtle.exportKey('raw', ua.publicKey))
    const auth = crypto.getRandomValues(new Uint8Array(16))
    const sub = { endpoint: 'https://web.push.apple.com/x', keys: { p256dh: b64u(uaPub), auth: b64u(auth) } }
    const keys = await newVapidKeys()
    let seen: { headers: Record<string, string>; body: Uint8Array } | null = null
    const status = await sendPush(sub, { title: 'Zeit', body: 'Umlaute äöü', tag: 't' }, keys, 'https://example.org/', async (_u: string, init: { headers: Record<string, string>; body: Uint8Array }) => { seen = init; return { status: 201 } })
    expect(status).toBe(201)
    expect(seen!.headers['Content-Encoding']).toBe('aes128gcm')
    expect(JSON.parse(await decrypt(seen!.body, ua.privateKey, uaPub, auth))).toEqual({ title: 'Zeit', body: 'Umlaute äöü', tag: 't' })
    // JWT-Signatur prüfen
    const m = /t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(seen!.headers.Authorization)!
    const pub = await crypto.subtle.importKey('raw', unb64u(m[4]) as BufferSource, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
    expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, unb64u(m[3]) as BufferSource, new TextEncoder().encode(`${m[1]}.${m[2]}`))).toBe(true)
    expect(JSON.parse(atob(m[2].replace(/-/g, '+').replace(/_/g, '/'))).aud).toBe('https://web.push.apple.com')
  })
})
