// CELLAVIVA admin app: shows push notifications (e.g. new orders). It caches nothing,
// so the admin always shows live data.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { title: 'CELLAVIVA Admin', body: event.data ? event.data.text() : '' } }
  event.waitUntil(self.registration.showNotification(data.title || 'CELLAVIVA Admin', {
    body: data.body || '',
    tag: data.tag,
    icon: '/icons/admin-192.png',
    badge: '/icons/admin-192.png',
    data: { url: data.url || '/admin' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL((event.notification.data && event.notification.data.url) || '/admin', self.location.origin).href
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const open = all.find((c) => c.url.includes('/admin'))
    if (open) { await open.focus(); if ('navigate' in open) await open.navigate(url).catch(() => {}); return }
    await self.clients.openWindow(url)
  })())
})
