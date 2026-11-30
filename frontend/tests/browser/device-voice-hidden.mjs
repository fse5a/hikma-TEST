// «صوت الجهاز» مخفي من القايمة لما الصوت الطبيعي متاح، وأي إعداد قديم عليه يتحوّل للطبيعي. لو الخدمة مش متاحة بيفضل ظاهر.
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
const stop = await startServer(); const browser = await launch();
const health = status => route => route.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({ok: true, mode: 'production', integrations: {speech: status}})});
const run = async (status, saved) => {
  const {page, errs} = await newPage(browser, {w: 400, h: 800, seed: {activated: true, age: 'o16', a11y: false, skin: 'hikma', theme: 'light', voiceSource: saved, voiceSourcePinned: true}, api: {'/api/health': health(status)}});
  await page.waitForTimeout(2500);
  const r = await page.evaluate(() => ({opts: [...document.querySelectorAll('#voiceSource option')].map(o => o.value), cur: state.settings.voiceSource}));
  return {...r, errs};
};
const a = await run('configured', 'device');
ok(!a.opts.includes('device') && a.opts.includes('cloud'), 'natural available: device option hidden ' + JSON.stringify(a.opts));
ok(a.cur === 'cloud', 'saved device voice becomes natural: ' + a.cur);
const b = await run('configured', 'cloud');
ok(!b.opts.includes('device') && b.cur === 'cloud', 'natural stays natural');
const c = await run('down', 'device');
ok(c.opts.includes('device') && c.cur === 'device', 'service not available: device stays as the only choice ' + JSON.stringify(c.opts));
ok([a, b, c].every(x => x.errs.length === 0), 'no errors');
await browser.close(); stop && stop(); process.exit(summary('device-voice-hidden') ? 1 : 0);
