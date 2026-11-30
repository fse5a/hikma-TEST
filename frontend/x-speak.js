// ============================================================
// نقطة الكلام الوحيدة: كل صوت في الموقع بيعدّي من هنا.
// الترتيب: صوت سحابي طبيعي (مخزّن على الجهاز) ثم صوت الجهاز كآخر حل.
// كل شخصية ليها صوتها (اسم صوت Gemini + سرعة).
// ============================================================
(() => {
  const SKIN_VOICES = {
    hikma: {voice: 'Aoede', rate: 0.95},
    cat: {voice: 'Fenrir', rate: 1.05},
    felix: {voice: 'Gacrux', rate: 1},
    bot: {voice: 'Zephyr', rate: 0.95},
    doraemon: {voice: 'Puck', rate: 1.05},
    mickey: {voice: 'Algenib', rate: 0.95},
    anbu: {voice: 'Orus', rate: 0.92},
    uchiha: {voice: 'Schedar', rate: 0.88},
    zelda: {voice: 'Leda', rate: 1},
    doom: {voice: 'Charon', rate: 0.9}
  };
  const SHOWCASE_IDS = ['bk-rich-dad', 'bk-kotler', 'cart-naruto', 'cart-doraemon', 'lol-swain', 'myth-icarus', 'myth-isis', 'myth-thor'];
  let creditShown = false;
  const settings = () => (typeof state !== 'undefined' && state.settings) || {};
  const profile = () => SKIN_VOICES[document.documentElement.dataset.skin || settings().skin] || SKIN_VOICES.hikma;
  let token = 0, audio = null, audioUrl = null, capFn = () => 1;
  let cloudDownUntil = Number(localStorage.getItem('hikma-cloud-down') || 0); // الحد المجاني للصوت السحابي صغير (10 طلبات في اليوم)، فلما يخلص بنوقف الطلبات ساعات
  const cloudAllowed = () => navigator.onLine && Date.now() > cloudDownUntil && window.hikmaBackendHealth?.integrations?.speech === 'configured' && (settings().voiceSource || 'cloud') !== 'device' && typeof window.hikmaCloudBlob === 'function';

  function stop() {
    token++;
    if (audio) { try { audio.pause(); } catch {} audio = null; }
    if (audioUrl) { URL.revokeObjectURL(audioUrl); audioUrl = null; }
    try { window.speechSynthesis?.cancel(); } catch {}
  }

  // ------- آخر حل: صوت الجهاز (المكان الوحيد اللي بيبني SpeechSynthesisUtterance) -------
  function speakDevice(text, {lang = 'ar', rate = 1, pitch = 1, voiceIndex = -1, queue = false, onend, onSilent, onNoTts} = {}) {
    return new Promise(resolve => {
      if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance !== 'function') { onNoTts?.(); resolve(false); return; }
      if (!queue) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text).replace(/\s+/g, ' ').trim());
      u.lang = lang === 'en' ? 'en-US' : 'ar-EG';
      u.rate = rate; u.pitch = pitch;
      u.volume = Math.min(1, capFn());
      if (voiceIndex >= 0) {
        const vs = speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().startsWith(u.lang.slice(0, 2)));
        if (vs.length > 1) u.voice = vs[voiceIndex % vs.length];
      }
      let started = false;
      u.onstart = () => { started = true; };
      u.onend = () => { onend?.(); resolve(true); };
      u.onerror = () => resolve(false);
      speechSynthesis.speak(u);
      setTimeout(() => { if (!started && speechSynthesis.speaking === false && !speechSynthesis.pending) onSilent?.(); }, 3500);
    });
  }

  // Piper: صوت احتياطي من جوه المتصفح (لو المستخدم نزّله). بيرجع true لو اشتغل.
  const piperAllowed = () => (settings().voiceSource || 'cloud') !== 'device' && Boolean(window.HikmaPiper?.ready?.());
  async function speakPiper(text, {rate = 1, onend, queue = false} = {}) {
    try {
      if (!queue) { /* الإيقاف بيتم من stop() قبل كده */ }
      const my = queue ? token : token;
      const blob = await window.HikmaPiper.synth(text);
      if (my !== token) return true;
      audioUrl = URL.createObjectURL(blob);
      const a = new Audio(audioUrl);
      audio = a;
      // الصوت المسجّل بيتغير بالسرعة بس، والنغمة بتفضل طبيعية (preservesPitch) عشان مفيش تشويه
      a.preservesPitch = true;
      a.playbackRate = Math.min(2, Math.max(0.5, rate || 1));
      a.volume = Math.min(1, capFn());
      await new Promise((resolve, reject) => { a.onended = () => { onend?.(); resolve(); }; a.onerror = () => reject(new Error('audio-error')); a.play().catch(reject); });
      return true;
    } catch { return false; }
  }

  async function playBlob(blob, my, rate, onend) {
    audioUrl = URL.createObjectURL(blob);
    const a = new Audio(audioUrl);
    audio = a;
    a.playbackRate = Math.min(1.5, Math.max(0.6, rate || 1));
    a.preservesPitch = true;
    a.volume = Math.min(1, capFn());
    await new Promise((resolve, reject) => {
      a.onended = () => { onend?.(); resolve(); };
      a.onerror = () => reject(new Error('audio-error'));
      a.play().catch(reject);
    });
  }

  // ------- الدالة الرئيسية -------
  // مقاطع صوت جاهزة (اتسجّلت مرة واحدة بأصوات الشخصيات): لو النص مطابق لسطر معروف بنشغّل الملف من غير أي طلب للسيرفر
  let clips = null;
  fetch('assets/voice/manifest.json').then(r => r.ok ? r.json() : null).then(j => { clips = j; }).catch(() => {});
  const clipFor = clean => { if (!clips) return null; const id = clips[document.documentElement.dataset.skin || settings().skin || 'hikma']?.[clean]; return id ? 'assets/voice/' + id + '.mp3' : null; };
  function speak(text, opts = {}) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return false;
    const lang = opts.lang === 'en' ? 'en' : 'ar';
    if (!opts.queue) stop();
    const my = token;
    const startedAt = Date.now();
    const p = profile();
    const rate = (opts.rate || 1) * (p.rate || 1);
    const fallback = () => {
      if (my !== token && !opts.queue) return;
      if (lang === 'ar' && piperAllowed()) { speakPiper(clean, {rate, onend: opts.onend}).then(ok => { if (!ok && (my === token || opts.queue)) speakDevice(clean, {...opts, lang, rate}); }); return; }
      speakDevice(clean, {...opts, lang, rate});
    };
    const clipUrl = opts.lang === 'en' ? null : clipFor(clean);
    if (clipUrl) {
      fetch(clipUrl).then(r => { if (!r.ok) throw new Error('clip'); return r.blob(); }).then(async blob => {
        if (my !== token && !opts.queue) return;
        if (opts.maxAgeMs && Date.now() - startedAt > opts.maxAgeMs) return;
        await playBlob(blob, my, 1, opts.onend);
      }).catch(() => { if (my === token || opts.queue) { if (cloudAllowed()) speakCloud(); else fallback(); } });
      return true;
    }
    if (!cloudAllowed()) { fallback(); return true; }
    return speakCloud();
    function speakCloud() {
    const timer = setTimeout(() => { if (my === token && !audio) { token++; fallback(); } }, opts.maxWaitMs || 7000);
    window.hikmaCloudBlob(clean, lang, p.voice).then(async blob => {
      clearTimeout(timer);
      if (my !== token && !opts.queue) return;
      if (opts.maxAgeMs && Date.now() - startedAt > opts.maxAgeMs) return; // رد متأخر: المستخدم غالبًا مشي لحتة تانية
      await playBlob(blob, my, rate, opts.onend);
    }).catch(err => {
      clearTimeout(timer);
      if (/demo|quota|429|503|502/.test(String(err?.message || err?.code || ''))) { cloudDownUntil = Date.now() + (/quota|429|speech_provider_failed|unavailable/i.test(String(err?.message || err?.code || '')) ? 3 * 3600000 : 60000); try { localStorage.setItem('hikma-cloud-down', String(cloudDownUntil)); } catch {} }
      if (my === token || opts.queue) fallback();
    });
    return true;
    }
  }

  // تجهيز السطور الثابتة لكل شخصية (بتتخزّن مرة واحدة)
  function prefetch(lines, lang = 'ar') {
    if (!cloudAllowed()) return;
    const p = profile();
    lines.slice(0, 4).forEach((t, i) => setTimeout(() => window.hikmaCloudBlob(t, lang, p.voice).catch(() => {}), 1500 + i * 1500));
  }

  window.HikmaSpeak = {
    speak, speakDevice, speakPiper, piperAllowed, stop, prefetch,
    // قصص العرض بس: صوت ElevenLabs المجاني (حد شهري على السيرفر). غير كده صوت الشخصية.
    skinVoice: () => {
      const st = window.hikmaReader?.story;
      if (st && (st.showcase === true || SHOWCASE_IDS.includes(st.id)) && window.hikmaBackendHealth?.integrations?.showcaseVoice === 'configured') {
        if (!creditShown) { creditShown = true; try { window.HX?.toast('صوت القصة دي من ElevenLabs'); } catch {} }
        return 'Eleven';
      }
      return profile().voice;
    },
    isSpeaking: () => Boolean(audio && !audio.paused) || Boolean(window.speechSynthesis?.speaking),
    setVolumeCap: fn => { capFn = fn; },
    voices: SKIN_VOICES
  };
  if (window.HX) window.HX.speak = (t, o) => speak(t, o);
})();
