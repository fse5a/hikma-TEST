// ============================================================
// العمل دون إنترنت (Service Worker): تخزين ملفات التطبيق. غيّر رقم النسخة عند أي تعديل في الملفات.
// ============================================================
const CACHE_NAME = 'hikma-shell-__BUILD_ID__';
const APP_SHELL = ['./index.html', './style.css', './settings.js', './public-data.js', './api-client.js', './i18n.js', './pdf-import.js', './vendor/pdf.min.mjs', './vendor/pdf.worker.min.mjs', './app.js', './auto-update.js', './skins.js', './features-styles.js', './restored-features.js', './x-speak.js', './x-piper.js', './scanner.js', './x-extras.css', './x-data.js', './x-core.js', './x-reading.js', './x-access.js', './x-audio.js', './vendor/qrcode.js', './x-content.js', './x-progress.js', './x-polish.js', './x-web.js', './x-web2.js', './x-free.js', './x-smart.js', './x-care.js', './x-scene.js', './x-story-scenes.js', './x-icons.js', './x-mascot.js', './x-owl.js', './x-skin-expr.js', './x-elder.js', './x-games.js', 'x-ai.js', 'x-safe.js', 'x-voice.js', 'x-teacher.js', 'x-pen.js', './x-i18n-extra.js', 'x-i18n-ui.js', 'x-i18n-more.js', './x-auto.js', './x-motion.js', './mascot-buddy.js', './privacy.html', './terms.html', './manifest.webmanifest', './icon.svg', './favicon.png', './icon-192.png', './icon-512.png', './assets/owl/logo.webp', './voices.json', './test-sentences.json'];

// بيخزّن ملفات التطبيق أول مرة
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then(async (cache) => {
    await Promise.all(APP_SHELL.map(async (asset) => {
      try {
        const response = await fetch(asset, {cache: 'reload'});
        if (response.ok) await cache.put(asset, response);
      } catch {}
    }));
    await self.skipWaiting();
  }));
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

// بيمسح التخزين القديم
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim())
  );
});

// بيرد على الطلبات: الشبكة أولًا للصفحات والسكربتات، ثم التخزين عند انقطاع الإنترنت
self.addEventListener('fetch', (event) => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.includes('/api/')) return;
  const isStaticAsset = url.pathname.startsWith('/vendor/') || url.pathname.startsWith('/fonts/');
  const networkFirst = !isStaticAsset;
  if (networkFirst) {
    event.respondWith(fetch(request).then((response) => {
      if (response.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
      return response;
    }).catch(async () => (await caches.match(request)) || (request.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
    return;
  }
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok && request.url.startsWith(self.location.origin)) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() => cached);
    })
  );
});

// تنبيه الأذكار: الإشعار بيوصل فاضي والنص بيتكتب هنا حسب وقت جهاز المستخدم. نص بس، من غير صوت.
self.addEventListener('push', (event) => {
  const morning = new Date().getHours() < 12;
  event.waitUntil(self.registration.showNotification(morning ? 'أذكار الصباح' : 'أذكار المساء', {
    body: morning ? 'وقت أذكار الصباح. افتح حكمة لو حابب.' : 'وقت أذكار المساء. افتح حكمة لو حابب.',
    icon: './icon-192.png', badge: './icon-192.png', tag: 'hikma-adhkar', silent: true, lang: 'ar', dir: 'rtl'
  }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(list => {
    const open = list.find(c => 'focus' in c);
    return open ? open.focus() : self.clients.openWindow('./');
  }));
});
