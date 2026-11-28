// الفصل والعيلة: مفيش إرسال قبل الضغط، اللقب من قايمة، والأرقام بس بتتبعت (API متحاكي)
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
const stop = await startServer(); const browser = await launch();
const {page, errs} = await newPage(browser, {w: 1100, seed: {activated: true, age: 'o16', a11y: false, skin: 'hikma', theme: 'light'}});
const calls = [];
await page.route('**/api/push?op=group', r => { const b = r.request().postDataJSON(); calls.push(b); const res = b.action === 'create' ? {ok: true, code: 'ABCDEFGHJK'} : b.action === 'view' ? {ok: true, members: [{nick: 'أسد', score: 15, pages: 3, level: 2}]} : {ok: true}; r.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify(res)}); });
ok(await page.evaluate(() => !!HX.features.find(f => f.id === 'group')), 'group feature registered');
await page.evaluate(() => HX.features.find(f => f.id === 'group').open()); await page.waitForTimeout(200);
ok(calls.length === 0, 'nothing sent before pressing');
ok(/من غير اسمك ولا إيميلك/.test(await page.textContent('#hxGrp')), 'privacy note shown');
await page.click('#hxGrpNewC'); await page.waitForTimeout(400);
ok(calls[0]?.action === 'create' && (await page.inputValue('#hxGrpCode')) === 'ABCDEFGHJK', 'code created and filled');
await page.selectOption('#hxGrpNick', 'فهد'); await page.click('#hxGrpSend'); await page.waitForTimeout(400);
const rep = calls.find(c => c.action === 'report');
ok(rep && rep.nick === 'فهد' && Object.keys(rep).sort().join() === 'action,code,level,minutes,nick,pages,score', 'only code, nickname and numbers are sent');
await page.click('#hxGrpView'); await page.waitForTimeout(400);
ok(/أسد: 15 نجمة/.test(await page.textContent('#hxGrpOut')), 'ranking shown');
ok(errs.length === 0, 'no errors ' + errs.join('|'));
await browser.close(); stop && stop(); process.exit(summary('group-ui') ? 1 : 0);
