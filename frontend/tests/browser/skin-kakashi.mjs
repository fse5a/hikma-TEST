// السكن اللي اسمه KAKASHI: الاسم الجديد ظاهر، والـid القديم (anbu) والمقاطع والإعدادات المحفوظة شغالين
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
const stop = await startServer(); const browser = await launch();
const all = ['cat', 'bot', 'doraemon', 'mickey', 'anbu', 'uchiha', 'zelda', 'doom', 'felix'];
const {page, errs} = await newPage(browser, {w: 400, h: 800, seed: {activated: true, age: 'o16', a11y: false, skin: 'anbu', theme: 'light', unlockedSkins: all}});
await page.waitForTimeout(1200);
ok(await page.evaluate(() => document.documentElement.dataset.skin) === 'anbu', 'saved skin id anbu still loads');
await page.evaluate(() => document.querySelector('#settingsOpen').click()); await page.waitForTimeout(800);
const txt = await page.evaluate(() => document.querySelector('#settingsSkins')?.textContent || '');
ok(txt.includes('KAKASHI'), 'picker shows KAKASHI');
ok(!txt.includes('أنبو'), 'picker no longer shows the old name');
const imgOk = await page.evaluate(async () => { const i = document.querySelector('#mascotBuddy .buddy-img'); return i ? (i.complete ? i.naturalWidth > 0 : true) : true; });
ok(imgOk, 'mascot image loads');
for (const f of ['anbu-cheer-0', 'anbu-cheer-1']) {
  const r = await page.evaluate(async u => { const x = await fetch(u); return {s: x.status, t: x.headers.get('content-type'), n: (await x.arrayBuffer()).byteLength}; }, `assets/voice/${f}.mp3`);
  ok(r.s === 200 && r.n > 2000, `clip ${f} served ` + JSON.stringify(r));
}
ok(errs.length === 0, 'no errors ' + errs.join('|'));
await browser.close(); stop && stop(); process.exit(summary('skin-kakashi') ? 1 : 0);
