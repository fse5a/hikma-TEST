// ============================================================
// تفاعل المشاعر: البومة بتتفاعل مع أحداث السطر الحالي أثناء القراءة (حزن/خوف/غضب/ضحك/دهشة)،
// رد فعل قصير ٢-٣ ثواني وترجع لطبيعتها. بنخمّن من كلمات السطر بس، فممكن يغلط أو تفوته حاجة.
// وحده تمامًا: أي غلطة فيه معناها إن مفيش تفاعل، القارئ نفسه مش بيتأثر.
// ============================================================
(() => {
  'use strict';
  const HX = window.HX;
  const enabled = () => HX.prefs.mood !== 'off';
  // أحداث قوية بس. الترتيب مهم: أول مطابقة بتكسب
  const STRONG = [
    {mood: 'sad', owl: 'sad', re: /(بكى|يبكي|تبكي|بكاء|دموع|دمعت|حزين|حزينة|حزن|وفاة|فراق|ودّع|وداع|وحيد|مات |ماتت|ماتَ)/},
    {mood: 'scared', owl: 'anxious', re: /(خاف|يخاف|خائف|خائفة|خوف|فزع|مرعوب|مرعوبة|رعب|ارتجف|ارتعش|مخيف|مخيفة)/},
    {mood: 'angry', owl: 'stern', re: /(غضب|غاضب|غاضبة|غضبان)/},
    {mood: 'laughing', owl: 'laughing', re: /(ضحك|يضحك|تضحك|ضحكت|قهقه)/},
    {mood: 'surprised', owl: 'surprised', re: /(فوجئ|فوجئت|مفاجأة|دهش|دهشت|ذهل|صدم|صدمت|لا يصدق|لم يصدق|بذهول)/},
  ];
  const clean = s => String(s || '').replace(/[ً-ٰٟـ]/g, '');
  function detect(line) {
    const t = clean(line);
    if (!t) return null;
    for (const s of STRONG) if (s.re.test(t)) return s;
    return null;
  }
  let lastStory = null, lastIdx = -1, lastReact = 0;
  function poll() {
    try {
      if (!enabled()) return;
      const r = window.hikmaReader;
      if (!r || !document.getElementById('readerOverlay')?.classList.contains('open')) { lastStory = null; return; }
      if (r.story !== lastStory) { lastStory = r.story; lastIdx = -1; }
      if (r.index === lastIdx) return;
      lastIdx = r.index;
      const now = Date.now();
      if (now - lastReact < 2500) return; // وقت كافي بين تفاعل واللي بعده
      const hit = detect(r.lines?.[r.index]);
      if (!hit) return;
      lastReact = now;
      const ms = 2000 + (Math.random() * 1000 | 0);
      // الشخصيات اللي عندها صور مشاعر بتتمد لاحقًا من x-skin-expr؛ البومة جاهزة دلوقتي
      if (window.HikmaSkinExpr?.mood && window.HikmaSkinExpr.mood(hit.mood, ms)) return;
      window.HikmaOwl?.set(hit.owl, ms);
    } catch {}
  }
  setInterval(poll, 800);

  // ---------- مفتاح التشغيل في حكمة+ ----------
  function openMood() {
    HX.dialog('hxMood', 'تفاعل المشاعر', `<p class="voice-note" style="margin-top:0">أثناء القراءة، البومة بتتفاعل مع السطر اللي بيتقري: حزن أو خوف أو غضب أو ضحك أو مفاجأة، بتعبّر ثانيتين وترجع لطبيعتها. بنخمّن المشاعر من كلمات السطر بس، مش فهم حقيقي، فممكن يغلط أو تفوته حاجة.</p><div class="hx-field"><label for="hxMoodSel">تفاعل المشاعر</label><select id="hxMoodSel"><option value="on">شغال</option><option value="off">مقفول</option></select></div>`);
    document.getElementById('hxMoodSel').value = enabled() ? 'on' : 'off';
    HX.open('hxMood');
  }
  document.addEventListener('change', e => {
    if (e.target.id !== 'hxMoodSel') return;
    HX.prefs.mood = e.target.value === 'off' ? 'off' : 'on';
    HX.save();
    HX.toast(enabled() ? 'تفاعل المشاعر شغال' : 'تفاعل المشاعر اتقفل');
  });
  HX.features.push({id: 'mood', icon: '🎭', name: 'تفاعل المشاعر', sub: 'رد فعل للأحداث أثناء القراءة', order: 33, open: openMood});
  window.HikmaMood = {detect};
})();
