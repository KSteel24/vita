/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { clientsClaim } from 'workbox-core'

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<string | { url: string; revision: string | null }> }

self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
// Offline fallback: every navigation is answered with the precached app shell.
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html'), { denylist: [/diagnose\.html$/] }))

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL((event.notification.data as { url?: string } | undefined)?.url ?? './', self.registration.scope).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const c = list[0]
      if (c) { c.focus(); if ('navigate' in c) return (c as WindowClient).navigate(url) }
      return self.clients.openWindow(url)
    }),
  )
})

// Server-Push: Nachricht anzeigen, auch wenn die App geschlossen ist (iOS verlangt bei jedem Push eine sichtbare Mitteilung).
self.addEventListener('push', (event) => {
  let d: { title?: string; body?: string; tag?: string; url?: string } = {}
  try { d = (event.data?.json() as typeof d) ?? {} } catch { /* leere Nachricht */ }
  event.waitUntil(
    self.registration.showNotification(d.title ?? 'Vita', { body: d.body, tag: d.tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: d.url ?? './' } }),
  )
})
