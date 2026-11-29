// إصلاحات 29 نوفمبر: أيقونة الغراب، أصوات مختلفة لكل شخصية، قصص فيها حوار، والرد المتأخر للصوت بيتتجاهل
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
const stop = await startServer(); const browser = await launch();
const {page, errs} = await newPage(browser, {w: 400, h: 800, seed: {activated: true, age: 'o16', a11y: false, skin: 'hikma', theme: 'light'}});
await page.waitForTimeout(800);
const raven = await page.evaluate(() => { const c = [...document.querySelectorAll('.story-card')].find(x => /سواين/.test(x.textContent)); const i = c?.querySelector('.story-icon'); return c ? {img: i?.querySelector('img')?.getAttribute('src') || '', txt: i?.textContent || ''} : null; });
ok(raven && /raven\.webp$/.test(raven.img), 'Swain card shows the raven icon, not the sparrow ' + JSON.stringify(raven));
const voices = await page.evaluate(async () => { const t = await (await fetch('x-speak.js')).text(); const m = [...t.matchAll(/(\w+): \{voice: '(\w+)'/g)]; return Object.fromEntries(m.map(x => [x[1], x[2]])); });
ok(Object.keys(voices).length >= 10 && new Set(Object.values(voices)).size === Object.keys(voices).length, 'every character has its own voice ' + JSON.stringify(voices));
const st = await page.evaluate(() => ['lol-swain', 'cart-naruto', 'myth-icarus', 'her-hare'].map(id => { const h = HXData.heritage.find(x => x.id === id); return h ? [(h.text.match(/«/g) || []).length, /خيالنا/.test(h.text)] : null; }));
ok(st.every(x => x && x[0] >= 4 && x[1]), 'improved stories have dialogue and are marked as imagined ' + JSON.stringify(st));
ok(await page.evaluate(() => { const l = JSON.parse(localStorage.getItem('hikma-library-v2') || '{}').stories || []; const s = l.find(x => x.id === 'lol-swain'); return !s || /«/.test(s.text); }), 'stored story text is the improved one');
ok(errs.length === 0, 'no errors ' + errs.join('|'));
await browser.close(); stop && stop(); process.exit(summary('fixes-nov29') ? 1 : 0);
