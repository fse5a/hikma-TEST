// قصص بصوت جاهز: كل فقرة مطابقة لملف مسجّل بتتشغّل من غير سيرفر، وفقرة مش معروفة ما بتستخدمش ملف
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
import fs from 'node:fs';
const stop = await startServer(); const browser = await launch();
const {page, errs} = await newPage(browser, {w: 400, h: 800, seed: {activated: true, age: 'o16', a11y: false, skin: 'hikma', theme: 'light'}});
await page.waitForTimeout(1500);
const r = await page.evaluate(() => {
  const lib = JSON.parse(localStorage.getItem('hikma-library-v2') || '[]'); const arr = Array.isArray(lib) ? lib : (lib.stories || Object.values(lib));
  const res = {stories: 0, paras: 0, hit: 0, miss: []};
  for (const st of arr) { if (!st?.text) continue; res.stories++; const lines = sentences(st.text); for (const l of lines) { res.paras++; if (window.__hikmaStoryClipSegs(st.id, l)) res.hit++; else res.miss.push(st.id); } }
  return res;
});
const h = await page.evaluate(() => { const H = window.HXData.heritage; const arr = Array.isArray(H) ? H : Object.values(H || {}); let t = 0, hit = 0; const miss = []; for (const st of arr) { if (!st?.text) continue; for (const l of sentences(st.text)) { t++; if (window.__hikmaStoryClipSegs(st.id, l)) hit++; else miss.push(st.id); } } return {n: arr.length, t, hit, miss: miss.slice(0, 5)}; });
console.log(JSON.stringify(h));
const man = JSON.parse(fs.readFileSync(new URL('../../assets/voice/stories.json', import.meta.url)));
for (const segs of Object.values(man)) for (const e of segs) for (const [id] of e.s) ok(fs.existsSync(new URL(`../../assets/voice/${id}.mp3`, import.meta.url)), 'file ' + id);
console.log(JSON.stringify(r).slice(0, 600));
ok(r.stories >= 11, 'stories found ' + r.stories);
ok(r.hit > 0, 'some paragraphs matched');
const reqs = []; page.on('request', q => reqs.push(q.url()));
await page.route('**/api/**', route => route.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({ok: true, mode: 'production', integrations: {speech: 'configured'}})}));
await page.evaluate(() => { window.hikmaBackendHealth = {integrations: {speech: 'configured'}}; state.settings.voiceSource = 'cloud'; chooseStory('cart-naruto'); });
await page.waitForTimeout(1200);
await page.evaluate(() => { window.hikmaBackendHealth = {integrations: {speech: 'configured'}}; });
await page.locator('#neuralSpeech').click({force: true}).catch(() => {});
await page.waitForTimeout(4000);
ok(reqs.some(u => /assets\/voice\/story-cart-naruto-\d/.test(u)), 'story clip requested: ' + reqs.filter(u => /voice/.test(u)).length);
ok(!reqs.some(u => /api\/speech/.test(u)), 'no cloud voice call for a recorded story');
ok(!(await page.evaluate(() => window.__hikmaStoryClipSegs('cart-naruto', 'فقرة مش معروفة خالص'))), 'unknown paragraph has no clip');
ok(errs.length === 0, 'no errors ' + errs.join('|'));
await browser.close(); stop && stop(); process.exit(summary('story-clips') ? 1 : 0);
