// تغيير السكن وإحنا في وسط تعبير أو مستنيين تعبير: مفيش صورة من الشخصية القديمة تظهر بعد التغيير
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
const stop = await startServer(); const browser = await launch();
const all = ['cat', 'bot', 'doraemon', 'mickey', 'anbu', 'uchiha', 'zelda', 'doom', 'felix'];
const {page, errs} = await newPage(browser, {w: 400, h: 800, seed: {activated: true, age: 'o16', a11y: false, skin: 'anbu', theme: 'light', unlockedSkins: all}});
await page.waitForTimeout(1200);
const srcs = () => page.evaluate(() => [...document.querySelectorAll('#mascotBuddy .buddy-img, .welcome img.owl')].map(e => e.getAttribute('src')));
for (const [from, to] of [['anbu', 'felix'], ['felix', 'zelda'], ['zelda', 'cat']]) {
  await page.evaluate(f => { document.documentElement.dataset.skin = f; HikmaSkinExpr.show('celebrate', 4000); }, from);
  await page.evaluate(t => { document.documentElement.dataset.skin = t; document.querySelectorAll('#mascotBuddy .buddy-img, .welcome img.owl').forEach(e => { e.src = `assets/mascots/${t}.webp`; }); }, to);
  await page.waitForTimeout(900);
  const s = await srcs();
  ok(s.length > 0 && s.every(x => x.includes('/' + to + '.webp') || x.includes('/' + to + '-')), `${from} to ${to}: no old-character image ` + JSON.stringify(s));
}
ok(errs.length === 0, 'no errors ' + errs.join('|'));
await browser.close(); stop && stop(); process.exit(summary('skin-switch') ? 1 : 0);
