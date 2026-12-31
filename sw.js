const CACHE = 'state3044-v101';

const CORE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  ...['strongholds', 'crazyjoe', 'warteam', 'rallytimer', 'beartrap', 'svslog', 'roster', 'transfer', 'rules', 'library', 'calculators'].map(k => '/icons/m/' + k + '.webp'),
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
  'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Marcellus+SC&display=swap'
];

// Install — precache the shell + the third-party assets the app needs to boot
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(c =>
      // don't let one flaky CDN request fail the whole install
      Promise.allSettled(CORE.map(u => c.add(u)))
    )
  );
});

// Activate — clean old caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch — network first, fall back to cache; keep the cache fresh on every hit.
// Supabase REST/Realtime calls are skipped so stale API data never gets served.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.hostname.endsWith('supabase.co')) return;
  e.respondWith(
    fetch(e.request).then(res => {
      if (res && res.ok && (url.origin === location.origin || url.hostname.includes('jsdelivr') || url.hostname.includes('gstatic') || url.hostname.includes('googleapis'))) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(e.request))
  );
});

// Admin notifications (step04): a new signup or a name / Player ID request
self.addEventListener('push', e => {
  if (!e.data) return;
  let d;
  try { d = e.data.json(); } catch { d = { title: 'State 3044', body: e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'State 3044', {
    body: d.body || '',
    icon: self.registration.scope + 'icons/icon-192.png',
    badge: self.registration.scope + 'icons/icon-192.png',
    tag: d.tag || 'admin',
    data: { url: new URL(d.url || '/', self.registration.scope).href }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => c.url.startsWith(self.registration.scope));
    if (open) { open.navigate(url); return open.focus(); }
    return clients.openWindow(url);
  }));
});
