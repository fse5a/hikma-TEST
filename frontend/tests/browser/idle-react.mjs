// الشخصية بتتفاعل لوحدها كل شوية، والصور بتتحمّل مسبقًا فرد الفعل بعد الضغطة فوري
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
const stop = await startServer(); const browser = await launch();
const {page, errs} = await newPage(browser, {w: 400, h: 800, seed: {activated: true, age: 'o16', a11y: false, skin: 'felix', theme: 'light', unlockedSkins: ['felix']}});
await page.evaluate(() => localStorage.setItem('hikma-force-idle', '1')); await page.reload(); await page.waitForTimeout(1500);
const t0 = Date.now(); let seen = false;
while (Date.now() - t0 < 42000 && !seen) { seen = await page.evaluate(() => !!document.querySelector('#mascotBuddy .buddy-img, .welcome img.owl')?.src.match(/expr8p?\//)); await page.waitForTimeout(400); }
ok(seen, 'character reacted by itself without a tap');
await page.waitForTimeout(6000);
const ms = await page.evaluate(async () => { const el = document.querySelector('#mascotBuddy .buddy-img, .welcome img.owl'); const t = performance.now(); HikmaSkinExpr.show('celebrate', 2000); await new Promise(r => { const i = setInterval(() => { if (/celebrate/.test(el.src) && el.complete) { clearInterval(i); r(); } }, 10); setTimeout(r, 3000); }); return Math.round(performance.now() - t); });
ok(ms < 800, 'reaction image shows fast after preload: ' + ms + 'ms');
ok(errs.length === 0, 'no errors ' + errs.join('|'));
await browser.close(); stop && stop(); process.exit(summary('idle-react') ? 1 : 0);
