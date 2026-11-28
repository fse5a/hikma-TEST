// وضع النوم: بيعتّم الشاشة، بيوقف القراءة بعد المؤقت، والضغط بيصحّي الشاشة (الوقت متسرّع في الاختبار)
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
const stop = await startServer(); const browser = await launch();
const {page, errs} = await newPage(browser, {w: 1100, seed: {activated: true, age: 'o16', a11y: false, skin: 'hikma', theme: 'light'}});
await page.evaluate(() => { window.__stops = 0; window.hikmaReader = window.hikmaReader || {}; window.hikmaReader.stop = () => { window.__stops++; }; HX.say = () => {}; });
ok(await page.evaluate(() => !!HX.features.find(f => f.id === 'sleep')), 'sleep feature registered');
await page.evaluate(() => HX.features.find(f => f.id === 'sleep').open()); await page.waitForTimeout(200);
await page.click('#hxSleepGo'); await page.waitForTimeout(200);
ok(!!(await page.$('#hxSleepDim')) && await page.evaluate(() => HX.sleepMode.active), 'screen dimmed and timer active');
await page.click('#hxSleepDim'); await page.waitForTimeout(150);
ok(!(await page.$('#hxSleepDim')) && await page.evaluate(() => !HX.sleepMode.active && window.__stops === 0), 'tap wakes the screen, timer cancelled, reading not stopped');
await page.evaluate(() => { const real = setTimeout; window.setTimeout = (f, ms, ...a) => real(f, ms >= 60000 ? 300 : ms, ...a); HX.sleepMode.start(5); });
await page.waitForTimeout(900);
ok(await page.evaluate(() => window.__stops === 1 && !HX.sleepMode.active), 'timer stops reading once and removes the dim screen');
ok(!(await page.$('#hxSleepDim')), 'dim screen gone after timer');
ok(errs.length === 0, 'no errors ' + errs.join('|'));
await browser.close(); stop && stop(); process.exit(summary('sleep-mode') ? 1 : 0);
