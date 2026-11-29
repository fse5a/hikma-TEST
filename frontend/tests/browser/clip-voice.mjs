// الأسطر الجاهزة (ترحيب ولمس الشخصية) بتتشغّل من ملفات صوت مسجّلة: مفيش طلب للسيرفر ولا صوت جهاز
import {launch, newPage, ok, summary, startServer} from './helpers.mjs';
import fs from 'node:fs';
const stop = await startServer(); const browser = await launch();
const all = ['cat', 'bot', 'doraemon', 'mickey', 'anbu', 'uchiha', 'zelda', 'doom', 'felix', 'hikma'];
const man = JSON.parse(fs.readFileSync(new URL('../../assets/voice/manifest.json', import.meta.url)));
ok(Object.keys(man).length === 10, 'manifest covers 10 characters');
for (const [sk, m] of Object.entries(man)) for (const id of Object.values(m)) ok(fs.existsSync(new URL(`../../assets/voice/${id}.mp3`, import.meta.url)) && fs.statSync(new URL(`../../assets/voice/${id}.mp3`, import.meta.url)).size > 3000, `${id}.mp3 exists`);
const {page, errs} = await newPage(browser, {w: 400, h: 800, seed: {activated: true, age: 'o16', a11y: false, skin: 'felix', theme: 'light', unlockedSkins: all}});
const reqs = []; page.on('request', r => reqs.push(r.url()));
await page.waitForTimeout(1500);
await page.evaluate(() => { window.__synth = 0; if (window.speechSynthesis) { const o = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = u => { window.__synth++; }; } });
const lines = Object.entries(man.felix).slice(0, 3);
for (const [text] of lines) { await page.evaluate(t => HikmaSpeak.speak(t, {lang: 'ar'}), text); await page.waitForTimeout(500); }
const clipReqs = reqs.filter(u => /assets\/voice\/felix-.*\.mp3/.test(u));
ok(clipReqs.length === 3, 'each known line fetched its clip: ' + clipReqs.length);
ok(!reqs.some(u => /api\/speech|api\/push/.test(u)) && (await page.evaluate(() => window.__synth)) === 0, 'no server voice call and no device voice');
await page.evaluate(() => HikmaSpeak.speak('جملة مش معروفة خالص ٢٣٤', {lang: 'ar'})); await page.waitForTimeout(300);
ok(reqs.filter(u => /assets\/voice\/felix-/.test(u)).length === 3, 'unknown text does not use a clip');
ok(errs.length === 0, 'no errors ' + errs.join('|'));
await browser.close(); stop && stop(); process.exit(summary('clip-voice') ? 1 : 0);
