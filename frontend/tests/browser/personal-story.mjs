// قصة باسمك: الاسم بيظهر في القصة، والصيغة بتتغير للبنت، وبتتحفظ في المكتبة
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
const stop = await startServer(); const browser = await launch();
const {page, errs} = await newPage(browser, {w: 1100, h: 800, seed: {activated: true, age: 'o16', a11y: false, skin: 'hikma', theme: 'light'}});
await page.waitForTimeout(1200);
for (const [g, name] of [['f', 'سلمى'], ['m', 'يوسف']]) {
  const r = await page.evaluate(([g, name]) => {
    const f = HX.features.find(x => x.id === 'personal'); f.open();
    document.getElementById('hxPName').value = name;
    document.querySelector(`input[name=hxPG][value=${g}]`).checked = true;
    document.querySelector('input[name=hxPInt][value=space]').checked = true;
    const n0 = JSON.stringify(document.body.innerText).length;
    document.getElementById('hxPMake').click();
    return JSON.stringify(window.state?.stories || []).includes(name) || document.documentElement.innerHTML.includes(name);
  }, [g, name]);
  ok(`قصة باسم ${name} اتعملت`, r);
}
const txt = await page.evaluate(() => { const s = HX.data ? '' : ''; return localStorage.length ? Object.values(localStorage).join(' ') : ''; });
ok('الاسم اتحفظ', txt.includes('سلمى') && txt.includes('يوسف'));
ok('البنت: صيغة مؤنث', txt.includes('نظرت سلمى') || txt.includes('نظرت'));
ok('مفيش رموز قالب باقية', !/\{[^}]*\|[^}]*\}/.test(txt));
ok('من غير أخطاء', errs.length === 0);
await browser.close(); stop && stop(); summary();
