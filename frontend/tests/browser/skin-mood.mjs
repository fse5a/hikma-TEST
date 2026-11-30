// مشاعر الشخصيات: سطر فيه حدث قوي بيغيّر صورة الشخصية لصورة المشاعر ثواني وترجع، والشخصيات من غير صور بترفض (البومة بترد مكانها)
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
const stop = await startServer(); const browser = await launch();
const SAD = 'كان الولد حزين وبكى طوال الليل بسبب الفراق.';
const PLAIN = 'مشى الولد في الطريق إلى السوق في الصباح.';
const ALL = ['cat', 'bot', 'doraemon', 'mickey', 'anbu', 'uchiha', 'zelda', 'doom', 'felix'];
const open = async (skin) => {
  const {page, errs} = await newPage(browser, {w: 400, h: 800, seed: {activated: true, age: 'o16', a11y: false, skin, theme: 'light', unlockedSkins: ALL}});
  await page.waitForTimeout(1500);
  await page.evaluate(([a, b]) => { state.stories.unshift({id: 'sm-t', title: 'مشاعر', text: [a, b].join(' '), lang: 'ar', progress: 0, icon: '📖'}); save(); renderLibrary(); chooseStory('sm-t'); }, [PLAIN, SAD]);
  await page.waitForTimeout(1200);
  return {page, errs};
};
const exprSrc = () => [...document.querySelectorAll('#mascotBuddy .buddy-img, .welcome img.owl, .reader-owl img')].map(i => i.getAttribute('src') || '').join(' ');
// دورايمون: عنده صور مشاعر
const d = await open('doraemon');
ok(await d.page.evaluate(() => window.HikmaSkinExpr.mood('sad', 2500)) === true, 'doraemon accepts a mood');
await d.page.waitForTimeout(400);
const shown = await d.page.evaluate(exprSrc);
ok(/expr8p\/doraemon-sad\.webp/.test(shown), 'doraemon shows the sad picture: ' + shown.slice(0, 120));
await d.page.waitForTimeout(3200);
const back = await d.page.evaluate(exprSrc);
ok(!/expr8p\/doraemon-sad\.webp/.test(back), 'doraemon back to normal after the reaction');
const missing = await d.page.evaluate(() => window.HikmaSkinExpr.mood('bored', 2000));
ok(missing === false, 'unknown mood refused');
// خطأ في الصورة (اسم مش موجود) بيرجع الصورة الأساسية مش صورة مكسورة
const broken = await d.page.evaluate(() => { window.HikmaSkinExpr.show('sad-typo', 1500); return true; });
await d.page.waitForTimeout(600);
const brokenSrc = await d.page.evaluate(exprSrc);
ok(!/sad-typo/.test(brokenSrc), 'missing expression file falls back to the base picture');
ok(d.errs.length === 0, 'no errors doraemon ' + d.errs.join('|'));
await d.page.context().close();
// البومة: بترفض عشان البومة نفسها بترد
const h = await open('hikma');
ok(await h.page.evaluate(() => window.HikmaSkinExpr.mood('sad', 2000)) === false, 'hikma skin passes the mood to the owl');
ok(h.errs.length === 0, 'no errors hikma ' + h.errs.join('|'));
await h.page.context().close();
// دووم: من غير تعبيرات نهائي
const m = await open('doom');
ok(await m.page.evaluate(() => window.HikmaSkinExpr.mood('sad', 2000)) === false, 'doom refuses moods');
ok(m.errs.length === 0, 'no errors doom ' + m.errs.join('|'));
await m.page.context().close();
await browser.close(); stop && stop(); process.exit(summary('skin-mood') ? 1 : 0);
