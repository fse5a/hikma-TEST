// قراءة بعدة أصوات: الحوار بصوت تاني عن الراوي في قصص ناروتو وسواين بس (من غير ما نكلّم خدمة الصوت)
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
const stop = await startServer(); const browser = await launch();
const {page, errs} = await newPage(browser, {w: 400, h: 800, seed: {activated: true, age: 'o16', a11y: false, skin: 'hikma', theme: 'light'}});
await page.waitForTimeout(800);
const r = await page.evaluate(() => { const f = window.__hikmaVoiceChunks; return {a: f('قال ناروتو «هقدر أعملها» ومشى بعيد.', 'Orus', 'cart-naruto'), b: f('قال «هقدر» ومشى', 'Orus', 'lol-swain'), c: f('قال «هقدر» ومشى', 'Orus', 'other-story'), d: f('قال «هقدر» ومشى', 'Puck', 'cart-naruto')}; });
ok(r.a.length === 3 && r.a[0].voice === 'Orus' && r.a[1].voice === 'Puck' && /هقدر/.test(r.a[1].chunk) && r.a[2].voice === 'Orus', 'naruto: narrator, dialogue, narrator ' + JSON.stringify(r.a.map(x => x.voice)));
ok(r.b.length === 3 && r.b[1].voice === 'Charon', 'swain dialogue voice');
ok(r.c.length === 1 && r.c[0].voice === 'Orus', 'other stories stay single voice');
ok(r.d.length === 1, 'no split when narrator already has the dialogue voice');
ok(errs.length === 0, 'no errors ' + errs.join('|'));
await browser.close(); stop && stop(); process.exit(summary('multi-voice') ? 1 : 0);
