/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

declare const self: ServiceWorkerGlobalScope;

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html'), { denylist: [/^\/api\//] }));

self.skipWaiting();
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

interface PushPayload { title?: string; body?: string; url?: string }

self.addEventListener('push', (e) => {
  let d: PushPayload = {};
  try { d = e.data?.json() ?? {}; } catch { d = { body: e.data?.text() }; }
  // renotify: tanpa ini, notifikasi baru mengganti yang lama (tag sama) tanpa bunyi/getar.
  const opts: NotificationOptions & { renotify: boolean; vibrate: number[] } = {
    body: d.body ?? 'Ada tugas kebun hari ini.',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: 'sobat-cabe-harian',
    renotify: true,
    vibrate: [200, 100, 200],
    data: { url: d.url ?? '/' }
  };
  e.waitUntil(self.registration.showNotification(d.title ?? 'Sobat Cabe', opts));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data as { url?: string } | undefined)?.url ?? '/';
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = all.find((c) => new URL(c.url).origin === self.location.origin);
    if (open) { await open.focus(); if ('navigate' in open) await open.navigate(url).catch(() => undefined); }
    else await self.clients.openWindow(url);
  })());
});
