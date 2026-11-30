// ============================================================
// دفعة كبار السن: كلها على الجهاز ومجانية وبتشتغل على أي نص:
//  أذكار الصباح والمساء - القرآن بقارئ تختاره - الزر الكبير - قراءة الجداول والأرقام بالترتيب
//  - بياناتي (رقم البيت والعنوان) - ذكريات العيلة الصوتية - الجديد في الموقع
// ============================================================
(() => {
  'use strict';
  const HX = window.HX; if (!HX) return;
  const esc = HX.escapeHtml;
  const KEY = 'hikma-elder-v1';
  const prefs = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } })();
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {} };
  const speak = t => { try { HX.say(t, 'ar'); } catch {} };
  const religious = () => !!prefs.religious;
  HX.religiousOn = religious;
  const feat = (id, icon, name, sub, order, open, hidden) => HX.features.push({id, icon, name, sub, order, open, hidden});
  // القسم الديني (أذكار وقرآن) مقفول افتراضيًا، ويتفعّل من الإعدادات بس
  function mountToggle() {
    const body = document.querySelector('#settingsOverlay .dialog-body');
    if (!body || document.getElementById('hxReligiousOn')) return;
    const f = document.createElement('div'); f.className = 'field';
    f.innerHTML = `<label><input type="checkbox" id="hxReligiousOn" style="width:24px;height:24px;min-height:0;vertical-align:middle;margin-inline-end:8px"${religious() ? " checked" : ""}> إظهار القسم الديني (أذكار وقرآن)</label><p class="voice-note">مقفول من الأول. لما تفتحه بيظهر في قايمة حكمة+. الصوت تسجيلات بشرية حقيقية.</p>`;
    body.insertBefore(f, body.querySelector('#testVoice') || null);
  }
  document.addEventListener('change', e => { if (e.target.id === 'hxReligiousOn') { prefs.religious = e.target.checked; store(); HX.toast(prefs.religious ? 'اتفعّل القسم الديني' : 'اتقفل القسم الديني'); HX.emit('religious', {on: prefs.religious}); } });
  document.addEventListener('click', e => { if (e.target.closest('[data-open="settingsOverlay"], #settingsButton, [data-open=settings]')) setTimeout(mountToggle, 50); });
  new MutationObserver(mountToggle).observe(document.body, {childList: true, subtree: true});
  mountToggle();


  // ---------- تنبيه الأذكار (اختياري، إشعار نص بس بدون صوت، بيظهر بس لما القسم الديني يكون مفتوح) ----------
  const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function pushState() { try { const reg = await navigator.serviceWorker.ready; return await reg.pushManager.getSubscription(); } catch { return null; } }
  async function pushOn() {
    const k = await fetch('/api/push?op=subscribe').then(r => r.ok ? r.json() : null).catch(() => null);
    if (!k?.publicKey) { HX.toast('التنبيهات لسه مش متفعلة على السيرفر'); return false; }
    if (await Notification.requestPermission() !== 'granted') { HX.toast('لازم تسمح بالإشعارات من المتصفح'); return false; }
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64(k.publicKey)});
    const r = await fetch('/api/push?op=subscribe', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({endpoint: sub.endpoint, tzOffset: new Date().getTimezoneOffset()})}).catch(() => null);
    if (!r?.ok) { await sub.unsubscribe().catch(() => {}); HX.toast('مقدرناش نفعّل التنبيه، جرّب بعدين'); return false; }
    return true;
  }
  async function pushOff() {
    const sub = await pushState(); if (!sub) return;
    await fetch('/api/push?op=subscribe', {method: 'DELETE', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({endpoint: sub.endpoint})}).catch(() => {});
    await sub.unsubscribe().catch(() => {});
  }
  function mountPush() {
    const has = document.getElementById('hxPushOn');
    if (!religious() || !pushOk()) { has?.closest('.field')?.remove(); return; }
    const body = document.querySelector('#settingsOverlay .dialog-body');
    if (!body || has) return;
    const f = document.createElement('div'); f.className = 'field';
    f.innerHTML = '<label><input type="checkbox" id="hxPushOn" style="width:24px;height:24px;min-height:0;vertical-align:middle;margin-inline-end:8px"> تنبيه أذكار الصباح والمساء</label><p class="voice-note">إشعار نص بس من غير صوت، مرة الصبح ومرة بالليل. بتقدر تقفله في أي وقت.</p>';
    body.insertBefore(f, body.querySelector('#testVoice') || null);
    pushState().then(sub => { const c = document.getElementById('hxPushOn'); if (c) c.checked = Boolean(sub); });
  }
  document.addEventListener('change', async e => {
    if (e.target.id !== 'hxPushOn') return;
    const c = e.target; c.disabled = true;
    try { if (c.checked) { if (!(await pushOn())) c.checked = false; else HX.toast('اتفعّل تنبيه الأذكار'); } else { await pushOff(); HX.toast('اتقفل تنبيه الأذكار'); } } finally { c.disabled = false; }
  });
  new MutationObserver(mountPush).observe(document.body, {childList: true, subtree: true});
  HX.on && HX.on('religious', () => setTimeout(mountPush, 0));
  mountPush();

  // ---------- أذكار الصباح والمساء ----------
  const ADHKAR = {
    morning: ['أصبحنا وأصبح الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له.', 'اللهم بك أصبحنا، وبك أمسينا، وبك نحيا، وبك نموت، وإليك النشور.', 'سبحان الله وبحمده، مئة مرة.', 'أعوذ بكلمات الله التامات من شر ما خلق، ثلاث مرات.', 'بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم، ثلاث مرات.'],
    evening: ['أمسينا وأمسى الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له.', 'اللهم بك أمسينا، وبك أصبحنا، وبك نحيا، وبك نموت، وإليك المصير.', 'سبحان الله وبحمده، مئة مرة.', 'أعوذ بكلمات الله التامات من شر ما خلق، ثلاث مرات.', 'اللهم عافني في بدني، اللهم عافني في سمعي، اللهم عافني في بصري.']
  };
  // تسجيلات حقيقية بصوت بشري (الشيخ مشاري العفاسي) من archive.org/details/AZKAR_MICHARY. مفيش صوت مولّد أبدًا للأذكار.
  const ADH_AUDIO = {morning: 'https://archive.org/download/AZKAR_MICHARY/sabah_for_mobile_64kb.mp3', evening: 'https://archive.org/download/AZKAR_MICHARY/masaa_for_mobile_64kb.mp3'};
  HX.adhkarAudio = ADH_AUDIO;
  const part = () => (new Date().getHours() < 15 ? 'morning' : 'evening');
  function openAdhkar(which = part()) {
    if (!religious()) return;
    const list = ADHKAR[which];
    HX.dialog('hxAdhkar', which === 'morning' ? 'أذكار الصباح' : 'أذكار المساء', `<div class="hx-row"><button class="button${which === 'morning' ? ' primary' : ''}" data-hx-adh="morning" type="button">الصباح</button><button class="button${which === 'evening' ? ' primary' : ''}" data-hx-adh="evening" type="button">المساء</button></div><ol class="hx-list" style="font-size:1.25em;line-height:2">${list.map(t => `<li>${esc(t)}</li>`).join('')}</ol><p class="hx-muted">الصوت تسجيل حقيقي بصوت الشيخ مشاري العفاسي (مش صوت كمبيوتر)، من أرشيف الإنترنت، ومحتاج نت.</p><audio controls preload="none" id="hxAdhAudio" src="${ADH_AUDIO[which]}" style="width:100%"></audio>`);
    HX.open('hxAdhkar');
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button[data-hx-adh]'); if (b) openAdhkar(b.dataset.hxAdh);
  });
  HX.adhkar = ADHKAR;
  feat('adhkar', '🤲', 'أذكار الصباح والمساء', 'تسجيل حقيقي', 50, () => openAdhkar(), () => !religious());

  // ---------- القرآن بقارئ تختاره (صوت من everyayah، محتاج نت) ----------
  const REC = [['Alafasy_128kbps', 'مشاري العفاسي'], ['Husary_128kbps', 'محمود خليل الحصري'], ['Minshawy_Murattal_128kbps', 'محمد صديق المنشاوي'], ['Abdul_Basit_Murattal_192kbps', 'عبد الباسط عبد الصمد']];
  const SURAHS = [[1, 'الفاتحة', 7], [112, 'الإخلاص', 4], [113, 'الفلق', 5], [114, 'الناس', 6], [108, 'الكوثر', 3], [110, 'النصر', 3], [103, 'العصر', 3], [109, 'الكافرون', 6], [105, 'الفيل', 5], [106, 'قريش', 4], [107, 'الماعون', 7], [102, 'التكاثر', 8]];
  HX.quranUrl = (rec, s, a) => `https://everyayah.com/data/${rec}/${String(s).padStart(3, '0')}${String(a).padStart(3, '0')}.mp3`;
  let qAudio = null;
  function openQuran() {
    if (!religious()) return;
    const rec = prefs.reciter || REC[0][0];
    HX.dialog('hxQuran', 'القرآن الكريم', `<label class="hx-muted" for="hxQRec">القارئ</label><select id="hxQRec">${REC.map(r => `<option value="${r[0]}"${r[0] === rec ? ' selected' : ''}>${r[1]}</option>`).join('')}</select><div class="hx-row" style="flex-wrap:wrap;margin-top:10px">${SURAHS.map(s => `<button class="button" data-hx-sura="${s[0]}" type="button">${s[1]}</button>`).join('')}</div><p class="hx-muted" id="hxQMsg" role="status">الصوت تلاوة حقيقية بصوت القارئ نفسه (مش صوت كمبيوتر ولا ذكاء اصطناعي). محتاج نت.</p><div class="modal-actions"><button class="button" id="hxQStop" type="button">⏹ وقّف</button></div>`);
    HX.open('hxQuran');
  }
  function playSura(n) {
    const s = SURAHS.find(x => x[0] === n); if (!s) return;
    const rec = document.getElementById('hxQRec')?.value || REC[0][0]; prefs.reciter = rec; store();
    let a = 1; const msg = document.getElementById('hxQMsg');
    if (qAudio) qAudio.pause();
    qAudio = new Audio(); qAudio.volume = HX.volumeCap ? HX.volumeCap() : 1;
    const next = () => { if (a > s[2]) { if (msg) msg.textContent = 'خلصت سورة ' + s[1]; return; } qAudio.src = HX.quranUrl(rec, n, a); if (msg) msg.textContent = `سورة ${s[1]}، آية ${a} من ${s[2]}`; qAudio.play().catch(() => { if (msg) msg.textContent = 'مقدرتش أشغّل الصوت. اتأكد من النت.'; }); a++; };
    qAudio.onended = next; qAudio.onerror = () => { if (msg) msg.textContent = 'مقدرتش أشغّل الصوت. اتأكد من النت.'; };
    next();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button[data-hx-sura]'); if (b) playSura(+b.dataset.hxSura);
    if (e.target.closest('#hxQStop') && qAudio) qAudio.pause();
  });
  feat('quran', '📖', 'القرآن الكريم', 'اختار القارئ', 51, openQuran, () => !religious());

  // ---------- الزر الكبير ----------
  function openBig() {
    HX.dialog('hxBig', 'الزر الكبير', `<div style="display:grid;gap:14px"><button class="button primary" id="hxBigRead" type="button" style="font-size:1.6em;padding:28px">🔊 اقرأ لي</button><button class="button" id="hxBigTime" type="button" style="font-size:1.6em;padding:28px">🕒 الساعة كام؟</button>${religious() ? '<button class="button" id="hxBigAdh" type="button" style="font-size:1.6em;padding:28px">🤲 أذكار</button>' : ''}</div>`);
    HX.open('hxBig');
  }
  document.addEventListener('click', e => {
    if (e.target.closest('#hxBigRead')) { const l = HX.lines ? HX.lines() : []; speak(l.length ? l.join(' ') : 'افتح قصة الأول وأنا أقرأها لك.'); }
    if (e.target.closest('#hxBigTime')) speak(HX.timeText ? HX.timeText() : new Date().toLocaleTimeString('ar-EG'));
    if (e.target.closest('#hxBigAdh')) openAdhkar();
  });
  feat('big', '🔘', 'الزر الكبير', 'أزرار كبيرة وبسيطة', 52, openBig);

  // ---------- قراءة الجداول والأرقام بالترتيب ----------
  HX.tableToSpeech = text => {
    const rows = String(text || '').split(/\r?\n/).map(r => r.trim()).filter(Boolean).map(r => r.split(/\t|,|،|;|\|/).map(c => c.trim()));
    if (rows.length < 2) return rows.map(r => r.join('، ')).join('. ');
    const head = rows[0];
    return rows.slice(1).map((r, i) => `الصف ${i + 1}: ` + r.map((c, j) => `${head[j] || 'العمود ' + (j + 1)} ${c}`).join('، ')).join('. ');
  };
  function openTable() {
    HX.dialog('hxTable', 'اقرأ لي الجدول', `<p class="hx-muted">الصق الجدول (كل صف في سطر، والأعمدة بفاصلة أو مسافة تاب). السطر الأول هو العناوين.</p><textarea id="hxTblIn" rows="6" style="width:100%" placeholder="الاسم، السعر، الكمية"></textarea><p id="hxTblOut" class="hx-moral-text" role="status"></p><div class="modal-actions"><button class="button primary" id="hxTblGo" type="button">🔊 اقرأ</button></div>`);
    HX.open('hxTable');
  }
  document.addEventListener('click', e => { if (e.target.closest('#hxTblGo')) { const t = HX.tableToSpeech(document.getElementById('hxTblIn').value); document.getElementById('hxTblOut').textContent = t; if (t) speak(t); } });
  feat('table', '📊', 'قراءة الجداول والأرقام', 'بالترتيب وبصوت', 53, openTable);

  // ---------- بياناتي (رقم البيت والعنوان) ----------
  function openMine() {
    const m = prefs.mine || {};
    HX.dialog('hxMine', 'بياناتي', `<p class="hx-muted">بتتحفظ على جهازك بس. اضغط "قولها" وهي تتقال.</p><label for="hxMName">اسمي</label><input id="hxMName" value="${esc(m.name || '')}"><label for="hxMPhone">رقم البيت أو موبايلي</label><input id="hxMPhone" inputmode="tel" value="${esc(m.phone || '')}"><label for="hxMAddr">عنواني</label><input id="hxMAddr" value="${esc(m.addr || '')}"><div class="modal-actions"><button class="button" id="hxMSave" type="button">حفظ</button><button class="button primary" id="hxMSay" type="button">🔊 قولها</button></div>`);
    HX.open('hxMine');
  }
  const mineText = () => { const m = prefs.mine || {}; return [m.name && 'اسمي ' + m.name, m.phone && 'رقمي ' + String(m.phone).split('').join(' '), m.addr && 'عنواني ' + m.addr].filter(Boolean).join('. '); };
  HX.mineText = mineText;
  document.addEventListener('click', e => {
    if (e.target.closest('#hxMSave')) { prefs.mine = {name: hxMName.value.trim(), phone: hxMPhone.value.trim(), addr: hxMAddr.value.trim()}; store(); HX.toast('اتحفظت بياناتك'); }
    if (e.target.closest('#hxMSay')) { prefs.mine = {name: hxMName.value.trim(), phone: hxMPhone.value.trim(), addr: hxMAddr.value.trim()}; store(); speak(mineText() || 'لسه ما كتبتش بياناتك.'); }
  });
  feat('mine', '🏠', 'بياناتي', 'رقم البيت والعنوان', 54, openMine);

  // ---------- ذكريات العيلة الصوتية (IndexedDB، على الجهاز بس) ----------
  const idb = () => new Promise((res, rej) => { const r = indexedDB.open('hikma-memories', 1); r.onupgradeneeded = () => r.result.createObjectStore('m', {keyPath: 'id'}); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const tx = async (mode, fn) => { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction('m', mode); const out = fn(t.objectStore('m')); t.oncomplete = () => res(out.result); t.onerror = () => rej(t.error); }); };
  HX.memories = {all: () => tx('readonly', s => s.getAll()), put: m => tx('readwrite', s => s.put(m)), del: id => tx('readwrite', s => s.delete(id))};
  let mrec = null, mchunks = [];
  async function openMem() {
    const ok = !!(navigator.mediaDevices && window.MediaRecorder && window.indexedDB);
    let list = []; try { list = ok ? await HX.memories.all() : []; } catch {}
    HX.dialog('hxMem', 'ذكريات العيلة', ok ? `<p class="hx-muted">سجّل حكاية أو ذكرى بصوت حد من العيلة. بتفضل على الجهاز ومش بتتبعت لأي حد.</p><label for="hxMemName">اسم الذكرى (مثلًا: حدوتة جدو)</label><input id="hxMemName"><div class="modal-actions"><button class="button primary" id="hxMemGo" type="button">⏺ سجّل</button><button class="button" id="hxMemStop" type="button" disabled>⏹ وقّف واحفظ</button></div><p id="hxMemMsg" role="status" class="hx-muted"></p><ul class="hx-list">${list.map(m => `<li>${esc(m.name)} <button class="button" data-hx-mplay="${esc(m.id)}" type="button">▶</button> <button class="button" data-hx-mdel="${esc(m.id)}" type="button">🗑</button></li>`).join('') || '<li>لسه مفيش ذكريات.</li>'}</ul>` : '<p>الجهاز ده مش بيدعم التسجيل.</p>');
    HX.open('hxMem');
  }
  document.addEventListener('click', async e => {
    const msg = () => document.getElementById('hxMemMsg');
    if (e.target.closest('#hxMemGo')) {
      try {
        const st = await navigator.mediaDevices.getUserMedia({audio: true}); mchunks = []; mrec = new MediaRecorder(st);
        mrec.ondataavailable = ev => mchunks.push(ev.data);
        mrec.onstop = async () => { st.getTracks().forEach(t => t.stop()); const name = (document.getElementById('hxMemName')?.value || '').trim() || 'ذكرى ' + new Date().toLocaleDateString('ar-EG'); await HX.memories.put({id: 'm' + Date.now(), name, blob: new Blob(mchunks, {type: mrec.mimeType || 'audio/webm'})}); HX.toast('اتحفظت الذكرى'); openMem(); };
        mrec.start(); document.getElementById('hxMemGo').disabled = true; document.getElementById('hxMemStop').disabled = false; msg().textContent = 'بيسجّل...';
      } catch { if (msg()) msg().textContent = 'مقدرتش أفتح الميكروفون. اسمح للموقع باستخدامه.'; }
    }
    if (e.target.closest('#hxMemStop') && mrec && mrec.state !== 'inactive') mrec.stop();
    const p = e.target.closest('button[data-hx-mplay]'); if (p) { const m = (await HX.memories.all()).find(x => x.id === p.dataset.hxMplay); if (m) { const a = new Audio(URL.createObjectURL(m.blob)); a.volume = HX.volumeCap ? HX.volumeCap() : 1; a.play().catch(() => {}); } }
    const d = e.target.closest('button[data-hx-mdel]'); if (d) { await HX.memories.del(d.dataset.hxMdel); openMem(); }
  });
  feat('memories', '👵', 'ذكريات العيلة', 'حكايات بصوت العيلة', 55, openMem);

  // ---------- الجديد في الموقع ----------
  const NEWS = ['بومة حكمة الجديدة بتتحرك وبتغيّر تعبيرها', 'أذكار وقرآن وزر كبير لكبار السن', 'ملخص وعبرة لأي نص، وأصوات مؤثرات للقصة', 'قراءة بطيئة جدًا وتسجيل صوت الطفل', 'صوت مختلف لكل شخصية، وجو صوتي لكل مشهد'];
  HX.changelog = NEWS;
  feat('changelog', '🆕', 'الجديد في الموقع', 'آخر التحسينات', 58, () => { HX.dialog('hxNew', 'الجديد في الموقع', `<ul class="hx-list">${NEWS.map(n => `<li>${esc(n)}</li>`).join('')}</ul>`); HX.open('hxNew'); });

  // ---------- اقتراح الأذكار حسب الوقت (لما يفتح الموقع، والقسم متفعّل) ----------
  HX.dhikrWindow = (h = new Date().getHours()) => (h >= 4 && h < 11 ? 'morning' : h >= 16 && h < 22 ? 'evening' : null);
  setTimeout(() => {
    if (!religious()) return;
    const w = HX.dhikrWindow(); if (!w) return;
    const key = HX.today() + '-' + w;
    if (prefs.lastPrompt === key) return;
    prefs.lastPrompt = key; store();
    HX.dialog('hxAdhPrompt', w === 'morning' ? 'صباح الخير' : 'مساء الخير', `<p class="hx-moral-text" role="status">${w === 'morning' ? 'اسمع أذكار الصباح بصوت حقيقي؟' : 'اسمع أذكار المساء بصوت حقيقي؟'}</p><div class="modal-actions"><button class="button primary" id="hxAdhPromptGo" data-w="${w}" type="button">افتحها</button><button class="button" id="hxAdhPromptNo" type="button" data-close="hxAdhPrompt">مش دلوقتي</button></div>`);
    HX.open('hxAdhPrompt');
  }, 3500);
  document.addEventListener('click', e => { const g = e.target.closest('#hxAdhPromptGo'); if (g) { HX.close('hxAdhPrompt'); openAdhkar(g.dataset.w); } });

  // ---------- وصف الصور (Gemini، بعد موافقة المستخدم) ----------
  function openDescribe() {
    HX.dialog('hxDesc', 'وصف صورة', `<p class="hx-muted">صوّر أو اختار صورة وهقولك فيها إيه. الصورة بتتبعت لخدمة Gemini من جوجل عشان توصفها، ومبنخزنهاش. في الخطة المجانية ممكن جوجل تستخدم الصور لتحسين خدماتها، فمتبعتش صورة فيها بيانات خاصة.</p><label for="hxDescFile">الصورة</label><input id="hxDescFile" type="file" accept="image/*"><div class="hx-row"><button class="hx-btn" id="hxDescGo" type="button">قولي فيها إيه</button></div><p id="hxDescOut" class="hx-moral-text" role="status" aria-live="polite"></p>`);
    HX.open('hxDesc');
  }
  const descShrink = file => new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { const k = Math.min(1, 1024 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.8).split(',')[1]); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad')); };
    img.src = url;
  });
  HX.describeImage = async file => { const image = await descShrink(file); const r = await window.HikmaApi.request('/api/push?op=describe', {method: 'POST', body: JSON.stringify({image, mime: 'image/jpeg'}), timeoutMs: 30000}); return String(r.text || ''); };
  document.addEventListener('click', async e => {
    if (!e.target.closest('#hxDescGo')) return;
    const out = document.getElementById('hxDescOut'), f = document.getElementById('hxDescFile')?.files?.[0];
    if (!f) { out.textContent = 'اختار صورة الأول.'; return; }
    out.textContent = 'ثانية واحدة...';
    try { const t = await HX.describeImage(f); out.textContent = t; if (t) speak(t); }
    catch { out.textContent = 'مقدرتش أوصف الصورة دلوقتي. ممكن تكون محتاج تسجّل دخول أو النت ضعيف. جرّب تاني.'; }
  });
  feat('describe', '🖼️', 'وصف صورة', 'قولي في الصورة إيه', 55, openDescribe);

  // ---------- وضع النوم: شاشة معتمة + مؤقت، والقراءة بتقف لوحدها ----------
  let sleepT = null, sleepEnd = 0;
  function sleepOff(msg) {
    clearTimeout(sleepT); sleepT = null; sleepEnd = 0;
    document.getElementById('hxSleepDim')?.remove();
    if (msg) HX.toast(msg);
  }
  HX.sleepMode = {
    start(minutes) {
      sleepOff();
      const m = Math.max(1, Math.min(120, Number(minutes) || 15));
      sleepEnd = Date.now() + m * 60000;
      const d = document.createElement('div'); d.id = 'hxSleepDim'; d.setAttribute('role', 'button'); d.tabIndex = 0;
      d.setAttribute('aria-label', 'اضغط عشان تصحّي الشاشة');
      d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,10,.82);color:#9aa4c4;display:flex;align-items:center;justify-content:center;font-size:1.1rem;text-align:center;padding:2rem';
      d.textContent = 'وضع النوم شغال. اضغط في أي حتة عشان توقفه.';
      d.addEventListener('click', () => sleepOff('وضع النوم اتقفل'));
      d.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') sleepOff('وضع النوم اتقفل'); });
      document.body.appendChild(d);
      try { window.HikmaSkinExpr?.show('sleep', 4000); } catch {}
      sleepT = setTimeout(() => { try { window.hikmaReader?.stop?.(); } catch {} sleepOff(); HX.toast('تصبح على خير. القراءة وقفت وموضعك اتحفظ.'); }, m * 60000);
      return m;
    },
    stop: () => sleepOff(),
    get active() { return !!sleepT; }
  };
  function openSleep() {
    HX.dialog('hxSleep', 'وضع النوم', `<p class="hx-muted">افتح حكاية الأول، وبعدين اختار الوقت. الشاشة بتعتم والقراءة بتقف لوحدها. اضغط على الشاشة المعتمة في أي وقت عشان تصحّيها.</p><label for="hxSleepMin">بعد قد إيه؟</label><select id="hxSleepMin"><option value="5">5 دقايق</option><option value="15" selected>15 دقيقة</option><option value="30">30 دقيقة</option><option value="60">60 دقيقة</option></select><div class="hx-row"><button class="hx-btn" id="hxSleepGo" type="button">ابدأ وضع النوم</button></div>`);
    HX.open('hxSleep');
  }
  document.addEventListener('click', e => {
    if (!e.target.closest('#hxSleepGo')) return;
    HX.sleepMode.start(document.getElementById('hxSleepMin').value); HX.close('hxSleep');
  });
  feat('sleep', '🌙', 'وضع النوم', 'حكاية وتعتيم ومؤقت', 56, openSleep);

  // ---------- الفصل والعيلة: أرقام بس، من غير أسماء ----------
  const GNICKS = ['أسد', 'فهد', 'صقر', 'نمر', 'دبدوب', 'أرنب', 'نسر', 'دلفين', 'فيل', 'زرافة', 'باندا', 'بطريق'];
  const grpApi = body => window.HikmaApi.request('/api/push?op=group', {method: 'POST', body: JSON.stringify(body), timeoutMs: 15000});
  HX.myNumbers = () => {
    let st = {}; try { st = JSON.parse(localStorage.getItem('hikma-library-v2') || '{}'); } catch {}
    const stars = Number(st.settings?.stars || 0), pages = (st.stories || []).reduce((a, s) => a + (Number(s.progress) || 0), 0);
    return {pages, minutes: 0, level: Math.floor(stars / 10) + 1, score: stars};
  };
  function openGroup() {
    const g = prefs.group || {};
    HX.dialog('hxGrp', 'الفصل والعيلة', `<p class="hx-muted">بنبعت أرقام بس: النجوم والجمل اللي اتقرت والمستوى. من غير اسمك ولا إيميلك، وبلقب من القايمة. بتتمسح بعد 90 يوم من آخر استخدام. وقت القراءة لسه مش متسجّل.</p><div class="hx-row"><button class="hx-btn" id="hxGrpNewC" type="button">اعمل كود فصل</button><button class="hx-btn" id="hxGrpNewF" type="button">اعمل كود عيلة</button></div><label for="hxGrpCode">الكود</label><input id="hxGrpCode" value="${esc(g.code || '')}" maxlength="10" autocomplete="off"><label for="hxGrpNick">لقبي</label><select id="hxGrpNick">${GNICKS.map(n => `<option${n === g.nick ? ' selected' : ''}>${n}</option>`).join('')}</select><div class="hx-row"><button class="hx-btn" id="hxGrpSend" type="button">ابعت تقدّمي</button><button class="hx-btn" id="hxGrpView" type="button">شوف الترتيب</button></div><p id="hxGrpOut" class="hx-moral-text" role="status" aria-live="polite"></p>`);
    HX.open('hxGrp');
  }
  document.addEventListener('click', async e => {
    const out = document.getElementById('hxGrpOut'); if (!out || !e.target.closest('#hxGrp')) return;
    const code = () => document.getElementById('hxGrpCode').value.trim().toUpperCase();
    const fail = () => { out.textContent = 'مقدرتش أوصل دلوقتي. اتأكد من الكود والنت وجرّب تاني.'; };
    try {
      if (e.target.closest('#hxGrpNewC') || e.target.closest('#hxGrpNewF')) {
        const r = await grpApi({action: 'create', kind: e.target.closest('#hxGrpNewF') ? 'family' : 'class'});
        document.getElementById('hxGrpCode').value = r.code; prefs.group = {...(prefs.group || {}), code: r.code}; store();
        out.textContent = 'الكود: ' + r.code + '. اديه للفصل أو للعيلة.';
      } else if (e.target.closest('#hxGrpSend')) {
        const nick = document.getElementById('hxGrpNick').value; await grpApi({action: 'report', code: code(), nick, ...HX.myNumbers()});
        prefs.group = {code: code(), nick}; store(); out.textContent = 'اتبعت. تسلم!';
      } else if (e.target.closest('#hxGrpView')) {
        const r = await grpApi({action: 'view', code: code()});
        out.textContent = r.members.length ? r.members.map((m, i) => `${i + 1}. ${m.nick}: ${m.score} نجمة، ${m.pages} جملة، مستوى ${m.level}`).join('\n') : 'لسه محدش بعت تقدّمه.';
        out.style.whiteSpace = 'pre-line';
      }
    } catch { fail(); }
  });
  feat('group', '👨‍👩‍👧', 'الفصل والعيلة', 'ترتيب وتقدّم بالكود', 57, openGroup);

  // ---------- لوحة الصدارة العامة (اختيارية): لقب من قايمة + نجوم وأيام ومستوى بس، ومفيش إرسال قبل "أيوه" ----------
  const BNICKS = ['أسد', 'فهد', 'صقر', 'نمر', 'دبدوب', 'أرنب', 'نسر', 'دلفين', 'فيل', 'زرافة', 'باندا', 'بطريق'];
  const boardApi = body => window.HikmaApi.request('/api/push?op=board', {method: 'POST', body: JSON.stringify(body), timeoutMs: 15000});
  const bd = () => prefs.board || {};
  const bnum = () => { const n = HX.myNumbers(); let streak = 0; try { streak = Number(HX.streak?.() || 0); } catch {} return {score: n.score, streak, level: n.level}; };
  async function boardJoin(idx) {
    const player = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
    const r = await boardApi({action: 'join', player, nick: idx, ...bnum()});
    prefs.board = {joined: true, player, nick: r.nick, asked: true}; store(); return r.nick;
  }
  async function boardLeave() {
    const b = bd(); if (b.player) { try { await boardApi({action: 'leave', player: b.player}); } catch {} }
    prefs.board = {joined: false, asked: true}; store();
  }
  async function boardReport() { const b = bd(); if (b.joined && b.player) { try { await boardApi({action: 'report', player: b.player, ...bnum()}); } catch {} } }
  HX.board = {join: boardJoin, leave: boardLeave, report: boardReport, joined: () => !!bd().joined};
  addEventListener('hikma:finished', () => setTimeout(boardReport, 1500));
  setTimeout(boardReport, 6000);
  const nickOptions = () => BNICKS.map((n, i) => `<option value="${i}">${n}</option>`).join('');
  function boardAsk() {
    if (bd().asked || document.getElementById('hxBoardAsk')) return;
    const og = document.getElementById('onboarding');
    if (og && !og.hidden) { setTimeout(boardAsk, 4000); return; }
    const d = document.createElement('div'); d.id = 'hxBoardAsk'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'لوحة الصدارة');
    d.style.cssText = 'position:fixed;inset-inline:12px;bottom:84px;z-index:9000;background:var(--paper,#fff);color:var(--ink,#111);border:2px solid currentColor;border-radius:16px;padding:14px;box-shadow:0 8px 30px rgba(0,0,0,.3);max-width:440px;margin-inline:auto';
    d.innerHTML = `<strong>تحب تدخل لوحة الصدارة؟</strong><p class="hx-muted">هتتنافس مع كل اللي بيقرأوا في حكمة. بنعرض لقب من قايمة (زي أسد 1234) ونجومك وأيام القراءة ومستواك بس. من غير اسم ولا إيميل. ومفيش حاجة بتتبعت قبل ما تقول أيوه. تقدر تخرج أي وقت من الإعدادات.</p><label for="hxBoardNick">اختار لقبك</label><select id="hxBoardNick">${nickOptions()}</select><div class="hx-row"><button class="hx-btn" id="hxBoardYes" type="button">أيوه، ادخلني</button><button class="hx-btn" id="hxBoardNo" type="button">لا، شكرًا</button></div><p id="hxBoardMsg" role="status" aria-live="polite"></p>`;
    document.body.appendChild(d);
  }
  document.addEventListener('click', async e => {
    if (e.target.closest('#hxBoardNo')) { prefs.board = {joined: false, asked: true}; store(); document.getElementById('hxBoardAsk')?.remove(); return; }
    if (e.target.closest('#hxBoardYes')) {
      const msg = document.getElementById('hxBoardMsg');
      try { const nick = await boardJoin(Number(document.getElementById('hxBoardNick').value)); document.getElementById('hxBoardAsk')?.remove(); HX.toast('دخلت اللوحة بلقب ' + nick); }
      catch { if (msg) msg.textContent = 'مقدرتش أدخلك دلوقتي. جرّب تاني بعدين.'; }
    }
  });
  // السؤال بيظهر مرة واحدة بعد ما المستخدم يفعّل الموقع، ومش في وضع الاختبار الآلي
  setTimeout(() => { if ((!navigator.webdriver || localStorage.getItem('hikma-force-board-prompt')) && !document.body.classList.contains('hikma-reading') && JSON.parse(localStorage.getItem('hikma-library-v2') || '{}').settings?.activated) boardAsk(); }, 8000);
  function mountBoardToggle() {
    const body = document.querySelector('#settingsOverlay .dialog-body');
    if (!body) return; const ex = document.getElementById('hxBoardOn'); if (ex) { ex.checked = !!bd().joined; return; }
    const f = document.createElement('div'); f.className = 'field';
    f.innerHTML = `<label><input type="checkbox" id="hxBoardOn" style="width:24px;height:24px;min-height:0;vertical-align:middle;margin-inline-end:8px"${bd().joined ? ' checked' : ''}> الدخول في لوحة الصدارة العامة</label><p class="voice-note">بنعرض لقب من قايمة ونجومك وأيامك ومستواك بس. لو قفلتها بنمسح بياناتك من اللوحة.</p>`;
    body.insertBefore(f, body.querySelector('#testVoice') || null);
  }
  document.addEventListener('click', () => setTimeout(mountBoardToggle, 80)); setTimeout(mountBoardToggle, 1500);
  document.addEventListener('change', async e => {
    if (e.target.id !== 'hxBoardOn') return;
    if (!e.target.checked) { await boardLeave(); HX.toast('خرجت من لوحة الصدارة ومسحنا بياناتك منها'); return; }
    e.target.checked = false; prefs.board = {...bd(), asked: false}; boardAsk();
  });
  async function openBoard() {
    HX.dialog('hxGBoard', 'لوحة الصدارة العامة', '<p class="hx-muted">ثانية...</p>'); HX.open('hxGBoard');
    let rows = [], failed = false; try { await boardReport(); rows = (await boardApi({action: 'view'})).top || []; } catch { failed = true; }
    const me = bd().nick;
    const list = rows.map((m, i) => `<li${m.nick === me ? ' style="font-weight:900"' : ''}>${i + 1}. ${esc(m.nick)}: ${Number(m.score) || 0} نجمة، ${Number(m.streak) || 0} يوم متتالي، مستوى ${Number(m.level) || 1}</li>`).join('');
    const body = failed ? '<p>مقدرتش أجيب اللوحة دلوقتي. جرّب تاني.</p>' : (list ? `<ol class="hx-list">${list}</ol>` : '<p>لسه محدش دخل اللوحة.</p>');
    HX.dialog('hxGBoard', 'لوحة الصدارة العامة', body + (bd().joined ? '' : '<div class="hx-row"><button class="hx-btn" id="hxBoardJoinNow" type="button">ادخل اللوحة</button></div>'));
    HX.open('hxGBoard');
  }
  document.addEventListener('click', e => { if (e.target.closest('#hxBoardJoinNow')) { HX.close('hxGBoard'); prefs.board = {...bd(), asked: false}; boardAsk(); } });
  feat('gboard', '🏆', 'لوحة الصدارة العامة', 'نافس كل القرّاء', 59, openBoard);
})();
