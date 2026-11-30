// رابط /?story=<id> بيفتح القصة حتى لو من مكتبة التراث (جحا وكليلة)، ومعرّف غلط مايفتحش حاجة.
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
const stop = await startServer(); const browser = await launch();
const {page, errs} = await newPage(browser, {w: 420, seed: {activated: true, age: 'o16', a11y: false, skin: 'hikma', theme: 'light'}});
await page.goto((process.env.BASE||'http://127.0.0.1:4173')+'/?story=her-juha-key'); await page.waitForTimeout(2500);
const r = await page.evaluate(()=>({open:!!document.querySelector('#readerOverlay.open'), title:document.querySelector('#readerTitle')?.textContent, title2: document.title}));
ok(r.open && /مفتاح/.test(r.title||''), 'deep link opens reader: '+JSON.stringify(r));
await page.goto((process.env.BASE||'http://127.0.0.1:4173')+'/?story=nope'); await page.waitForTimeout(2500);
ok(!(await page.evaluate(()=>!!document.querySelector('#readerOverlay.open'))), 'unknown id opens nothing');
ok(errs.length===0,'no errors '+errs.join('|'));
await browser.close(); stop(); process.exit(summary('deep')?1:0);
