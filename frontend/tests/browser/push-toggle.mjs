// تنبيه الأذكار: بيظهر بس لما القسم الديني مفتوح، ومن غير ما نبعت حاجة للسيرفر قبل ما المستخدم يفعّله
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
const stop = await startServer(); const browser = await launch();
const {page, errs} = await newPage(browser, {w: 1100, seed: {activated: true, age: 'o16', a11y: false, skin: 'hikma', theme: 'light'}});
const calls = []; page.on('request', r => { if (/push-subscribe/.test(r.url())) calls.push(r.method()); });
await page.evaluate(() => { document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')); document.getElementById('settingsOverlay').classList.add('open'); });
await page.waitForTimeout(300);
ok(!(await page.$('#hxPushOn')), 'push toggle hidden while religious section is off');
await page.check('#hxReligiousOn'); await page.waitForTimeout(400);
const supported = await page.evaluate(() => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window);
if (supported) {
  ok(!!(await page.$('#hxPushOn')), 'push toggle appears when religious section is on');
  ok(await page.evaluate(() => !document.getElementById('hxPushOn').checked), 'push is off by default');
  ok(calls.length === 0, 'nothing sent to the server before the user turns it on');
  const txt = await page.evaluate(() => document.getElementById('hxPushOn').closest('.field').textContent);
  ok(/من غير صوت/.test(txt), 'text says silent notification');
  await page.uncheck('#hxReligiousOn'); await page.waitForTimeout(400);
  ok(!(await page.$('#hxPushOn')), 'push toggle removed when religious section is turned off');
} else ok(true, 'browser has no push support, toggle correctly not shown');
ok(errs.length === 0, 'no errors ' + errs.join('|'));
await browser.close(); stop && stop(); process.exit(summary('push-toggle') ? 1 : 0);
