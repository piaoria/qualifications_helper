// 일정과 화면 코드를 모두 캐시하는 정적 PWA.
const CACHE = 'qh-v28';
const SHELL = [
  './', './index.html', './manifest.json',
  './src/app.js',
  './src/styles/main.css',
  './src/data/schedules-2027.mjs',
  './src/components/CertTimeline.js',
  './src/components/DdayBadge.js',
  './src/components/EmptyState.js',
  './src/components/Icon.js',
  './src/components/NotifyInbox.js',
  './src/pages/CalendarPage.js',
  './src/pages/DashboardPage.js',
  './src/pages/SchedulePage.js',
  './src/services/alarmService.js',
  './src/services/notifyService.js',
  './src/services/pinService.js',
  './src/services/progressService.js',
  './src/utils/calendar.js',
  './src/utils/date.js',
  './src/utils/dom.js',
  './src/utils/exam.js',
  './src/utils/notifyStore.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(SHELL.map(url => new Request(new URL(url, self.registration.scope), { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('qh-') && name !== CACHE)
      .map(name => caches.delete(name)));
    // 서버 푸시를 쓰던 기존 설치는 브라우저 구독만 해제한다.
    try {
      const subscription = await self.registration.pushManager?.getSubscription();
      if (subscription) await subscription.unsubscribe();
    } catch (error) {
      console.warn('이전 푸시 구독 해제 실패', error);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(req))
      ?? (req.mode === 'navigate' ? await cache.match('./index.html') : null)
      ?? fetch(req);
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const url = new URL('./', self.registration.scope).href;
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const current = windows.find(client => client.url.startsWith(url));
    return current ? current.focus() : self.clients.openWindow(url);
  })());
});
