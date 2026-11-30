// ============================================================
// العمل دون إنترنت (Service Worker): تخزين ملفات التطبيق.
// تلات خزانات: قشرة التطبيق وكود النسخة الحالية (بيتجددوا مع كل نشر)،
// وملفات الميديا (صور وأصوات) اللي بتفضل بين النشرات عشان ما تتحملش تاني.
// مكتبات PDF مش في القشرة عن قصد: بتتحمل أول مرة حد يفتح PDF بس (حوالي 1.7 ميجا).
// ============================================================
const BUILD_ID = '__BUILD_ID__';
const SHELL_CACHE = `hikma-shell-${BUILD_ID}`;
const CODE_CACHE = `hikma-code-${BUILD_ID}`;
const MEDIA_CACHE = 'hikma-media-v3';
const MAX_MEDIA_ENTRIES = 1200;
const TRIM_MEDIA_TO = 1000;

const APP_SHELL = ['./index.html', './style.css', './settings.js', './public-data.js', './api-client.js', './i18n.js', './pdf-import.js', './app.js', './auto-update.js', './skins.js', './features-styles.js', './restored-features.js', './x-speak.js', './x-piper.js', './scanner.js', './x-extras.css', './x-data.js', './x-core.js', './x-reading.js', './x-access.js', './x-audio.js', './vendor/qrcode.js', './x-content.js', './x-progress.js', './x-polish.js', './x-web.js', './x-web2.js', './x-free.js', './x-smart.js', './x-care.js', './x-scene.js', './x-story-scenes.js', './x-icons.js', './x-mascot.js', './x-owl.js', './x-skin-expr.js', './x-mood.js', './x-elder.js', './x-games.js', 'x-ai.js', 'x-safe.js', 'x-voice.js', 'x-teacher.js', 'x-pen.js', './x-i18n-extra.js', 'x-i18n-ui.js', 'x-i18n-more.js', './x-auto.js', './x-motion.js', './mascot-buddy.js', './hx-fixes.css', './hx-fixes.js', './privacy.html', './terms.html', './manifest.webmanifest', './icon.svg', './favicon.png', './icon-192.png', './icon-512.png', './assets/owl/logo.webp', './voices.json', './test-sentences.json'];

// بيخزّن ملفات التطبيق أول مرة
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL_CACHE).then(async (cache) => {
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

// بيمسح نسخ القشرة والكود القديمة ونسخة الميديا القديمة (v1) علشان الصور والأصوات الجديدة تنزل صح
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const current = [SHELL_CACHE, CODE_CACHE];
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => (/^hikma-(shell|code)-/.test(key) && !current.includes(key)) || /^hikma-media-v[12]$/.test(key)).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

// بيخزّن الرد بهدوء؛ لو التخزين اتملى أو رفض الطلب مش بنكسر الصفحة
function putSafely(cache, request, response) {
  return cache.put(request, response).catch(() => {});
}

// بيحافظ على حجم تخزين الميديا: أول ما يزيد عن الحد بيمسح الأقدم
async function trimMedia(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_MEDIA_ENTRIES) return;
  await Promise.all(keys.slice(0, keys.length - TRIM_MEDIA_TO).map((key) => cache.delete(key)));
}

// بيرد من التخزين على طول (سرعة) وبيحدّث النسخة في الخلفية
function staleWhileRevalidate(event, cacheName) {
  const {request} = event;
  const cacheReady = caches.open(cacheName);
  const network = fetch(request).then(async (response) => {
    if (response.ok && response.status === 200) {
      try {
        const cache = await cacheReady;
        await putSafely(cache, request, response.clone());
        if (cacheName === MEDIA_CACHE) await trimMedia(cache);
      } catch {} // لو التخزين رفض، الرد نفسه يكمل عادي
    }
    return response;
  });
  event.waitUntil(network.catch(() => {}));
  event.respondWith((async () => (await (await cacheReady).match(request)) || (await caches.match(request)) || (await network.catch(() => null)) || Response.error())());
}

// الصفحات: الشبكة الأول (عشان النسخة الجديدة) والتخزين وقت انقطاع الإنترنت
function networkFirstPage(event) {
  const {request} = event;
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok) {
        try { putSafely(await caches.open(SHELL_CACHE), request, response.clone()); } catch {}
      }
      return response;
    } catch {
      return (await caches.match(request)) || (await caches.match('./index.html')) || Response.error();
    }
  })());
}

// بيرد على الطلبات: الصفحات من الشبكة الأول، والباقي من التخزين فورًا مع تحديث في الخلفية
self.addEventListener('fetch', (event) => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.includes('/api/')) return;
  if (request.headers.has('range')) return; // أجزاء الصوت والفيديو (range) مش بتتخزن
  if (request.mode === 'navigate') return networkFirstPage(event);
  if (url.pathname.startsWith('/assets/')) return staleWhileRevalidate(event, MEDIA_CACHE);
  return staleWhileRevalidate(event, CODE_CACHE);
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
