import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('voice catalog is public metadata only and contains no enabled sample voices', async () => {
  const voices = JSON.parse(await readFile(new URL('../voices.json', import.meta.url), 'utf8'));
  assert.ok(Array.isArray(voices));
  for (const voice of voices) {
    assert.ok(['ar', 'en'].includes(voice.language));
    assert.equal(typeof voice.consent, 'boolean');
    assert.equal(voice.consent, false);
    assert.equal('apiKey' in voice, false);
  }
});

test('package has no always-running server and lists only URL extraction runtime dependencies', async () => {
  const packageData = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8'));
  assert.equal(packageData.scripts.start, undefined);
  assert.deepEqual(Object.keys(packageData.dependencies).sort(), ['@mozilla/readability', 'jsdom']);
});

test('PWA app shell includes the local locale dictionaries', async () => {
  const worker = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(worker, /'\.\/i18n\.js'/);
  assert.match(worker, /'\.\/style\.css'/);
  assert.match(worker, /'\.\/pdf-import\.js'/);
});

test('PDF libraries load on demand, not in the first-install shell', async () => {
  const worker = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
  const shell = worker.match(/const APP_SHELL = \[([\s\S]*?)\];/)?.[1] || '';
  assert.ok(shell.length > 0, 'APP_SHELL list found');
  assert.equal(shell.includes('pdf.min.mjs'), false);
  assert.equal(shell.includes('pdf.worker.min.mjs'), false);
  const importer = await readFile(new URL('../pdf-import.js', import.meta.url), 'utf8');
  assert.match(importer, /import\(new URL\('vendor\/pdf\.min\.mjs'/);
});

test('service worker keeps media between deploys and caps its size', async () => {
  const worker = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(worker, /const MEDIA_CACHE = 'hikma-media-v3'/);
  assert.match(worker, /hikma-\(shell\|code\)-/);
  assert.equal(/caches\.keys\(\).*map\(k => caches\.delete\(k\)\)/.test(worker), false);
  assert.match(worker, /MAX_MEDIA_ENTRIES/);
});

test('homepage loads the responsive redesign stylesheet from the project root', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const stylesheet = await readFile(new URL('../../design/style.css', import.meta.url), 'utf8');
  assert.match(html, /href="\/style\.css"/);
  assert.match(stylesheet, /\.onboarding \.gate-panel/);
  assert.match(stylesheet, /\.story-card:hover/);
  assert.match(stylesheet, /#audioPreview/);
});

test('Vercel builds frontend/ and design/ into dist/ and has no catch-all rewrite overriding statics', async () => {
  const config = JSON.parse(await readFile(new URL('../../vercel.json', import.meta.url), 'utf8'));
  await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal(config.framework, null);
  assert.equal(config.buildCommand, 'node scripts/build.js');
  assert.equal(config.outputDirectory, 'dist');
  assert.equal(config.rewrites, undefined);
});

test('homepage carries Arabic and English search metadata', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<title>[^<]*حكمة[^<]*<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]{60,}"/);
  assert.match(html, /<meta name="description" lang="en" content="[^"]{60,}"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/hekma-pearl\.vercel\.app\/">/);
  assert.match(html, /<meta property="og:title" content="[^"]+"/);
  assert.match(html, /<meta property="og:image" content="https:\/\/hekma-pearl\.vercel\.app\/og-hekma-1200x630\.jpg">/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image"/);
  assert.match(html, /<script type="application\/ld\+json">/);
  assert.match(html, /<noscript>/);
});

test('robots.txt and sitemap.xml are published with absolute URLs', async () => {
  const robots = await readFile(new URL('../robots.txt', import.meta.url), 'utf8');
  const sitemap = await readFile(new URL('../sitemap.xml', import.meta.url), 'utf8');
  assert.match(robots, /^User-agent: \*$/m);
  assert.match(robots, /Sitemap: https:\/\/hekma-pearl\.vercel\.app\/sitemap\.xml/);
  assert.match(robots, /Disallow: \/api\//);
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length >= 1);
  for (const loc of locs) assert.match(loc, /^https:\/\/hekma-pearl\.vercel\.app\//);
  assert.ok(locs.includes('https://hekma-pearl.vercel.app/'));
});
