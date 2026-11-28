// تعبيرات الشخصيات: الصور بتتحمّل فعلاً، وبتتبدّل مع الأحداث وترجع، ودووم وأنبو بيفضلوا بصورتهم
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
const stop = await startServer(); const browser = await launch();
const unlocked = ['cat', 'bot', 'doraemon', 'mickey', 'anbu', 'uchiha', 'zelda', 'doom', 'felix'];
const src = p => p.evaluate(() => document.querySelector('#mascotBuddy .buddy-img')?.getAttribute('src') || '');
for (const skin of ['cat', 'bot', 'doraemon', 'mickey', 'anbu', 'uchiha', 'zelda', 'doom', 'felix']) {
  const {page, errs} = await newPage(browser, {w: 1100, h: 800, seed: {activated: true, age: 'o16', a11y: false, skin, theme: 'light', unlockedSkins: unlocked}});
  await page.waitForTimeout(1200);
  const has = ['cat', 'bot', 'doraemon', 'mickey', 'anbu', 'uchiha', 'zelda', 'felix'].includes(skin);
  const has8 = ['uchiha', 'zelda', 'felix', 'doraemon', 'mickey', 'anbu'].includes(skin);
  const before = await src(page);
  await page.evaluate(() => dispatchEvent(new Event('hikma:wrong')));
  await page.waitForTimeout(900);
  const during = await src(page);
  if (has) {
    ok(`${skin}: تعبير جرّب تاني ظهر`, (has8 ? /expr8p\/.*-wrong\.webp/ : /expr\/.*-tryagain\.webp/).test(during));
    const loaded = await page.evaluate(async u => { const i = new Image(); i.src = u; try { await i.decode(); } catch { return 0; } return i.naturalWidth; }, during);
    ok(`${skin}: الصورة اتحمّلت فعلاً (${loaded}px)`, loaded > 100);
    await page.evaluate(() => dispatchEvent(new Event('hikma:finished')));
    await page.waitForTimeout(900);
    ok(`${skin}: احتفال بعد إنهاء القصة (إيتاتشي بابتسامة هادية بس)`, (skin === 'uchiha' ? /-right\.webp/ : /-celebrate\.webp/).test(await src(page)));
    if (has8) {
      for (const dir of ['expr8p', 'expr8']) for (const st of ['greet', 'think', 'right', 'celebrate', 'wrong', 'listen', 'sleep', 'cheer']) {
        const w = await page.evaluate(async ([sk, e, d]) => { const i = new Image(); i.src = `assets/mascots/${d}/${sk}-${e}.webp`; try { await i.decode(); } catch { return 0; } return i.naturalWidth; }, [skin, st, dir]);
        ok(`${skin}: ${dir} تعبير ${st} اتحمّل (${w}px)`, w > 100);
      }
      await page.evaluate(() => HikmaSkinExpr.restore());
      await page.evaluate(() => { const el = document.querySelector('#mascotBuddy .buddy-img'); el.dataset.t = '1'; HikmaSkinExpr.show('greet', 5000); });
      await page.waitForTimeout(900);
      await page.evaluate(() => { const el = document.querySelector('#mascotBuddy .buddy-img'); el.dispatchEvent(new Event('error')); });
      await page.waitForTimeout(100);
      ok(`${skin}: لو صورة الشخصية فشلت يرجع للمجموعة العامة`, /expr8\//.test(await src(page)));
    }
    await page.evaluate(() => HikmaSkinExpr.restore());
    ok(`${skin}: بترجع للصورة العادية`, await src(page) === before);
  } else ok(`${skin}: من غير تعبيرات، صورته زي ما هي`, during === before && !/expr/.test(during));
  ok(`${skin}: من غير أخطاء`, errs.length === 0);
  await page.close();
}
await browser.close(); stop && stop(); summary();
