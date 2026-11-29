// لوحة الصدارة العامة: مفيش إرسال قبل أيوه، "لا" بتقفل من غير إرسال، "أيوه" بتبعت رقم لاعب ولقب وأرقام بس، والخروج بيمسح (API متحاكي)
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
const stop = await startServer(); const browser = await launch();
const calls = [];
async function fresh(seedExtra = {}) {
  const r = await newPage(browser, {w: 400, h: 800, seed: {activated: true, age: 'o16', a11y: false, skin: 'hikma', theme: 'light', ...seedExtra}});
  await r.page.route('**/api/push?op=board', route => { const b = route.request().postDataJSON(); calls.push(b); const res = b.action === 'join' ? {ok: true, nick: 'فهد 4321'} : b.action === 'view' ? {ok: true, top: [{nick: 'فهد 4321', score: 12, streak: 3, level: 2}, {nick: 'أسد 1111', score: 5, streak: 1, level: 1}]} : {ok: true}; route.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify(res)}); });
  await r.page.evaluate(() => localStorage.setItem('hikma-force-board-prompt', '1'));
  return r;
}
let r = await fresh(); let page = r.page;
await page.reload(); await page.waitForTimeout(9500);
ok(!!(await page.$('#hxBoardAsk')), 'first-visit prompt appears');
ok(calls.length === 0, 'nothing sent before answering');
const txt = await page.textContent('#hxBoardAsk');
ok(/من غير اسم ولا إيميل/.test(txt) && /قبل ما تقول أيوه/.test(txt), 'prompt states privacy');
await page.click('#hxBoardNo'); await page.waitForTimeout(300);
ok(!(await page.$('#hxBoardAsk')) && calls.length === 0, 'No closes the prompt and sends nothing');
await page.reload(); await page.waitForTimeout(9500);
ok(!(await page.$('#hxBoardAsk')), 'prompt does not come back after an answer');
await r.ctx.close();
r = await fresh(); page = r.page;
await page.reload(); await page.waitForTimeout(9500);
await page.selectOption('#hxBoardNick', '1'); await page.click('#hxBoardYes'); await page.waitForTimeout(600);
const j = calls.find(c => c.action === 'join');
ok(j && /^[a-f0-9]{24}$/.test(j.player) && j.nick === 1 && Object.keys(j).sort().join() === 'action,level,nick,player,score,streak', 'join sends only random id, nickname index and numbers');
await page.evaluate(() => HX.features.find(f => f.id === 'gboard').open()); await page.waitForTimeout(800);
ok(/فهد 4321: 12 نجمة، 3 يوم متتالي/.test(await page.textContent('#hxGBoard')), 'ranking shown');
ok(calls.some(c => c.action === 'report'), 'opening the board refreshes my numbers');
await page.evaluate(() => { document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')); document.getElementById('settingsOverlay').classList.add('open'); }); await page.waitForTimeout(2000);
ok(await page.evaluate(() => document.getElementById('hxBoardOn')?.checked === true), 'settings toggle is on after joining');
await page.evaluate(() => { const c = document.getElementById('hxBoardOn'); c.checked = false; c.dispatchEvent(new Event('change', {bubbles: true})); }); await page.waitForTimeout(500);
ok(calls.some(c => c.action === 'leave' && c.player === j.player), 'turning it off deletes the player from the board');
ok(await page.evaluate(() => !HX.board.joined()), 'no longer joined locally');
ok(r.errs.length === 0, 'no errors ' + r.errs.join('|'));
await browser.close(); stop && stop(); process.exit(summary('board') ? 1 : 0);
