// QA 30 نوفمبر: شارة القصة، نص Supabase، عدّاد الأوفلاين، عنوان فيه وسوم يظهر نص حرفي، لوحة الصدارة بعد سؤال الوصول.
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
import {readFileSync} from 'node:fs';
const stop = await startServer(); const browser = await launch();
const {page, errs, speech} = await newPage(browser, {w: 420, seed: {activated: true, age: 'o16', a11y: false, skin: 'hikma', theme: 'light'}});
await page.evaluate(() => { HX.addStory({title: '<img src=x onerror="window.__xss=1">قصة', text: 'جملة أولى. جملة تانية.', lang: 'ar'}); });
await page.waitForTimeout(600);
const r = await page.evaluate(() => {
  const cards = [...document.querySelectorAll('.story-card')].map(c => ({t: c.querySelector('h3')?.textContent, tag: c.querySelector('.story-tag')?.textContent, imgs: c.querySelectorAll('h3 img').length}));
  return {cards, xss: window.__xss || 0, heritageIds: HXData.heritage.map(h => h.id), ids: state.stories.map(s => s.id), curatedFn: typeof isCuratedStory};
});
const mine = r.cards.find(c => c.t.includes('<img'));
ok(mine && mine.tag === 'قصتي' && mine.imgs === 0, 'user story titled with tags shows literal text and My story badge');
ok(r.xss === 0, 'no script ran from title');
const cur = r.cards.filter(c => !c.t.includes('<img'));
// Dec 1 patch (hx-fixes.js): built-in cards carry their group label, matching the public /stories/ page
const mism = await page.evaluate(() => {
  const GL = {classic: 'قصص عالمية', lore: 'حكايات', myth: 'أساطير', books: 'ملخصات كتب', kalila: 'كليلة ودمنة', juha: 'جحا'};
  const bad = [];
  document.querySelectorAll('#library .story-card').forEach(card => {
    const id = card.querySelector('[data-open]')?.getAttribute('data-open');
    const tag = card.querySelector('.story-tag')?.textContent;
    const h = HXData.heritage.find(x => x.id === id);
    if (h && tag !== (GL[h.group] || 'اختيار حكمة')) bad.push(id + ':' + tag);
  });
  return bad;
});
ok(cur.length >= 10 && mism.length === 0, 'all built-in stories carry their group badge: ' + (mism.join(',') || cur.map(c => c.tag).join(',').slice(0, 80)));
const txt = await page.evaluate(async () => { document.querySelector('#settingsOpen, [data-open-settings], #openSettings')?.click(); await new Promise(r => setTimeout(r, 500)); return document.body.innerText; });
const acc = await page.evaluate(() => document.getElementById('accountSettings')?.textContent || '');
const off = await page.evaluate(() => document.getElementById('offlineInfo')?.textContent || '');
ok(acc.includes('حساب اختياري') && !/Supabase/.test(acc), 'account block present without developer text');
ok(off.includes('قصة') && !/و0 مقطع/.test(off), 'offline info has no 0-clips text: ' + off.slice(0, 60));
ok(!/Supabase/.test(txt), 'no developer Supabase text in settings');
ok(!/ و0 مقطع/.test(txt), 'no "0 clips" text');
const src = readFileSync('frontend/scanner.js', 'utf8');
ok(/escapeOption\(item\.title/.test(src) && /escapeOption\(item\.id/.test(src), 'append-to-story options escaped');
// لوحة الصدارة لا تظهر فوق بوابة الدخول
const p2 = (await newPage(browser, {w: 420, seed: {activated: true, age: 'o16', a11y: false, skin: 'hikma', theme: 'light'}}));
await p2.page.addInitScript(() => localStorage.setItem('hikma-force-board-prompt', '1'));
await p2.page.reload();
await p2.page.evaluate(() => { const g = document.getElementById('onboarding'); g.hidden = false; });
await p2.page.waitForTimeout(9000);
const shown = await p2.page.evaluate(() => !!document.getElementById('hxBoardAsk'));
ok(!shown, 'leaderboard prompt waits while the onboarding gate is open');
await p2.page.evaluate(() => { document.getElementById('onboarding').hidden = true; });
await p2.page.waitForTimeout(4600);
ok(await p2.page.evaluate(() => !!document.getElementById('hxBoardAsk')), 'leaderboard prompt appears after the gate closes');
ok(errs.length === 0, 'no errors ' + errs.join('|')); ok(speech.length === 0, 'speech api never called');
await browser.close(); stop(); process.exit(summary('qa-nov30') ? 1 : 0);
