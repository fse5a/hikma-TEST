// كل شخصية ليها تعبيرات مختلفة فعلًا، والضغط المتكرر بيدّي تعبيرات مختلفة (مش صورة واحدة)
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
const stop = await startServer(); const browser = await launch();
const all = ['cat', 'bot', 'doraemon', 'mickey', 'anbu', 'uchiha', 'zelda', 'felix'];
for (const sk of all) {
  const {page, errs, ctx} = await newPage(browser, {w: 400, h: 800, seed: {activated: true, age: 'o16', a11y: false, skin: sk, theme: 'light', unlockedSkins: all}});
  await page.waitForTimeout(1200);
  const seen = new Set();
  for (let i = 0; i < 6; i++) {
    await page.evaluate(() => document.querySelector('#mascotBuddy .buddy-img, .welcome img.owl').click()); await page.waitForTimeout(350);
    const r = await page.evaluate(() => { const e = document.querySelector('#mascotBuddy .buddy-img, .welcome img.owl'); return {src: e.getAttribute('src'), ok: e.complete && e.naturalWidth > 0}; });
    ok(r.ok, `${sk} tap ${i}: image loads (${r.src})`); seen.add(r.src);
    await page.waitForTimeout(150);
  }
  ok(seen.size >= (['cat', 'bot'].includes(sk) ? 3 : 5), `${sk}: taps show different reactions (${seen.size} different)`);
  ok(errs.length === 0, 'no errors ' + errs.join('|'));
  await ctx.close();
}
await browser.close(); stop && stop(); process.exit(summary('reactions-all') ? 1 : 0);
