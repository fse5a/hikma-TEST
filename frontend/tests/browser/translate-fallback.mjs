// المتصفح من غير ترجمة على الجهاز (زي Brave): في زرار ترجمة بالإنترنت مع تنبيه خصوصية، والنص ما بيتبعتش قبل الضغط
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
const stop = await startServer(); const browser = await launch();
const {page, errs} = await newPage(browser, {w: 400, h: 800, seed: {activated: true, age: 'o16', a11y: false, skin: 'hikma', theme: 'light'}});
let hits = 0;
await page.route('https://api.mymemory.translated.net/**', r => { hits++; r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({responseStatus: 200, responseData: {translatedText: 'Hello there.'}})}); });
await page.addInitScript(() => { delete window.Translator; });
await page.reload(); await page.waitForTimeout(800);
await page.click('.story-card [data-open]'); await page.waitForTimeout(800);
await page.click('[data-hx-tool=tr]'); await page.waitForTimeout(500);
ok(!!(await page.$('#hxTrOnline')), 'online fallback button exists');
ok(/هيتبعت لخدمة ترجمة/.test(await page.textContent('#hxTrOnlineBox')), 'privacy notice shown');
ok(hits === 0, 'nothing sent before pressing');
await page.evaluate(() => document.getElementById('hxTrOnline').click()); await page.waitForTimeout(1500);
ok(hits >= 1 && /Hello there/.test(await page.inputValue('#hxTrText')), 'online translation result shown');
ok(errs.length === 0, 'no errors ' + errs.join('|'));
await browser.close(); stop && stop(); process.exit(summary('translate-fallback') ? 1 : 0);
