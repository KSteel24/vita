import { permission } from './index'

/** Eigener Push-Server (Cloudflare Worker). Er speichert nur Push-Adresse und neutrale Erinnerungs-Termine. */
export const PUSH_SERVER = 'https://vita-push.vita-b81403.workers.dev'
const ON = 'vita-push-on', SIG = 'vita-push-sig'

export interface PushItem { at: number; title: string; body: string; tag: string; url: string }

export const pushSupported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window
export const pushWanted = () => typeof localStorage !== 'undefined' && localStorage.getItem(ON) === '1'
export const pushActive = () => pushSupported() && pushWanted() && permission() === 'granted'

const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const post = (path: string, body: unknown) => fetch(PUSH_SERVER + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
const current = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription()

/** Legt das Push-Abo an (Erlaubnis muss bereits erteilt sein). */
export async function enablePush(): Promise<boolean> {
  if (!pushSupported() || permission() !== 'granted') return false
  try {
    const reg = await navigator.serviceWorker.ready
    let s = await reg.pushManager.getSubscription()
    if (!s) {
      const { key } = (await (await fetch(PUSH_SERVER + '/vapid')).json()) as { key: string }
      s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb64u(key) as BufferSource })
    }
    localStorage.setItem(ON, '1')
    localStorage.removeItem(SIG)
    return true
  } catch { return false }
}

export async function disablePush(): Promise<void> {
  try {
    const s = await current()
    if (s) { await post('/unsubscribe', { sub: s.toJSON() }).catch(() => {}); await s.unsubscribe() }
  } catch { /* ignorieren */ }
  localStorage.removeItem(ON)
  localStorage.removeItem(SIG)
}

/** Überträgt die kommenden Erinnerungs-Termine. Gibt true zurück, wenn der Server sie hat. */
export async function syncPush(items: PushItem[]): Promise<boolean> {
  if (!pushActive()) return false
  try {
    const s = await current()
    if (!s) return false
    const sig = JSON.stringify(items.map((i) => [i.at, i.tag]))
    if (localStorage.getItem(SIG) === sig) return true
    const r = await post('/sync', { sub: s.toJSON(), items })
    if (r.ok) localStorage.setItem(SIG, sig)
    return r.ok
  } catch { return false }
}
