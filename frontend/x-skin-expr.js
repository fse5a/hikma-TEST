// تعبيرات الشخصيات: لما حاجة بتحصل (خلّصت قصة، إجابة صح أو غلط، تفكير)، صورة الشخصية بتتبدّل لتعبير مرسوم لحظات وبعدين ترجع.
// البومة ليها تعبيراتها في x-owl.js. دووم من غير تعبيرات (قرار صاحب المشروع) فبيفضل بصورته العادية.
// الترتيب: تعبيرات شخصية الشخصية الأول (expr8p)، وبعدها المجموعة العامة القديمة (expr8) كاحتياطي أو لو الشخصية مش بتظهر الحالة دي.
(() => {
  const SKINS4 = ['cat', 'bot'];
  // 6 شخصيات: مجموعة بشخصيتها (ترحيب، تفكير، إجابة صح، احتفال، غلط، استماع، نعاس، تشجيع) ومجموعة عامة احتياطية
  const SKINS8 = ['uchiha', 'zelda', 'felix', 'doraemon', 'mickey', 'anbu'];
  const SKINS = [...SKINS4, ...SKINS8];
  // تعبيرات المشاعر (حزين، خايف، زعلان، بيضحك، متفاجئ): بتتعرض من x-mood.js لما السطر الحالي فيه حدث قوي. ليها صور expr8p.
  const MOODS = ['sad', 'scared', 'angry', 'laughing', 'surprised'];
  const MOOD_SKINS = ['doraemon', 'felix', 'mickey', 'anbu', 'uchiha', 'zelda'];
  const OLD = {greet: 'happy', think: 'thinking', right: 'happy', celebrate: 'celebrate', wrong: 'tryagain', listen: 'thinking', sleep: 'thinking', cheer: 'happy'};
  // لكل شخصية: الحالة اللي بتتعرض لكل موقف ('p' = تعبير شخصيتها، 'o' = المجموعة القديمة)، ومدة الظهور وتأخير الرد
  const PERS = {
    uchiha: {delay: 450, hold: 1.4, pick: {celebrate: 'p:right', cheer: 'p:cheer', wrong: 'p:wrong'}, rare: 'celebrate'},
    anbu: {delay: 120, hold: 0.9, pick: {}},
    zelda: {delay: 250, hold: 1.2, pick: {}},
    felix: {delay: 0, hold: 1.1, pick: {}},
    mickey: {delay: 0, hold: 1.1, pick: {}},
    doraemon: {delay: 0, hold: 1, pick: {}}
  };
  const root = document.documentElement;
  const skin = () => root.dataset.skin || 'hikma';
  const dir = (s, set) => set === 'p' ? 'expr8p' : 'expr8';
  const url = (s, e, set = 'p') => (SKINS8.includes(s) || MOODS.includes(e)) ? `assets/mascots/${dir(s, set)}/${s}-${e}.webp` : `assets/mascots/expr/${s}-${OLD[e] || e}.webp`;
  const base = s => `assets/mascots/${s}.webp`;
  const targets = () => [...document.querySelectorAll('#mascotBuddy .buddy-img, .welcome img.owl, .reader-owl img')];
  let timer = 0, wait = 0, current = '', last = '';
  function restore() {
    const s = skin();
    targets().forEach(el => { if (/\/expr(8p?)?\//.test(el.getAttribute('src') || '')) el.src = base(s); });
    current = '';
  }
  // اختيار الحالة والمجموعة حسب شخصية الشخصية
  function choose(s, expr) {
    const p = PERS[s]; const rule = p && p.pick[expr];
    if (rule) { const [set, e] = rule.split(':'); return {set, e}; }
    return {set: 'p', e: expr};
  }
  function show(expr, ms, opts = {}) {
    const s = skin();
    if (!SKINS.includes(s)) return;
    const p = PERS[s] || {delay: 0, hold: 1};
    const c = opts.old ? {set: 'o', e: expr} : choose(s, expr);
    const run = () => {
      if (skin() !== s) return; // السكن اتغيّر وإحنا مستنيين: منعرضش تعبير الشخصية القديمة
      const u = url(s, c.e, c.set), u2 = url(s, c.e, 'o');
      targets().forEach(el => { el.onerror = () => { el.onerror = () => { el.onerror = null; el.src = base(s); }; el.src = MOODS.includes(c.e) ? base(s) : u2; }; el.src = u; });
      current = c.e; last = c.set + ':' + c.e; clearTimeout(timer); timer = setTimeout(restore, (ms || 2500) * p.hold);
    };
    clearTimeout(wait);
    if (p.delay) wait = setTimeout(run, p.delay); else run();
  }
  // x-mood.js بيسأل هنا الأول: لو الشخصية الحالية عندها صور مشاعر بتتعرض، وإلا بنرجع false عشان البومة ترد لو هي الظاهرة
  function mood(name, ms) {
    const s = skin();
    if (!MOOD_SKINS.includes(s) || !MOODS.includes(name)) return false;
    show(name, ms || 2500);
    return true;
  }
  const kept = [];
  const preload = (all = false) => { const s = skin(); if (!SKINS.includes(s)) return; (all === true ? ['greet', 'cheer', 'think', 'right', 'celebrate', 'wrong', 'listen', 'sleep', ...(MOOD_SKINS.includes(s) ? MOODS : [])] : ['greet', 'cheer', 'think']).forEach(e => { const i = new Image(); i.decoding = 'async'; i.src = url(s, e); kept.push(i); i.decode?.().catch(() => {}); }); if (kept.length > 40) kept.splice(0, kept.length - 40); };
  setTimeout(preload, 300); setTimeout(() => preload(true), 5000);
  // الشخصية بتتحرك لوحدها كل شوية (مش بس لما تتضغط): تعبير خفيف لو المستخدم مش في قراءة ولا في نافذة مفتوحة
  const idleOk = () => !document.hidden && !document.body.classList.contains('hikma-reading') && !document.querySelector('.overlay.open, dialog[open]') && !window.hikmaReader?.story;
  const IDLE = ['greet', 'cheer', 'think', 'listen'];
  let idleN = 0;
  function idleLoop() { setTimeout(() => { if (idleOk() && SKINS.includes(skin())) show(IDLE[idleN++ % IDLE.length], 2200); idleLoop(); }, 22000 + Math.random() * 14000); }
  if (!navigator.webdriver || localStorage.getItem('hikma-force-idle')) idleLoop();
  new MutationObserver(() => { clearTimeout(timer); clearTimeout(wait); current = ''; preload(); setTimeout(() => preload(true), 3000); }).observe(root, {attributes: true, attributeFilter: ['data-skin']});
  addEventListener('hikma:finished', () => show('celebrate', 4500));
  addEventListener('hikma:wrong', () => show('wrong', 2800));
  addEventListener('hikma:thinking', () => show('think', 2500));
  if (window.HX?.on) {
    HX.on('quiz', e => show(e.detail?.ok ? 'right' : 'wrong', 2800));
    HX.on('quizdone', e => { const perfect = e.detail?.score === e.detail?.total; const s = skin(); if (PERS[s]?.rare && perfect) show(PERS[s].rare, 4500); else show(perfect ? 'celebrate' : 'cheer', 3500); });
    HX.on('stars', () => show('cheer', 2500));
    HX.on('barmounted', () => show('listen', 2500));
    HX.on('timerdone', () => show('celebrate', 3500));
  }
  const TAP = ['greet', 'cheer', 'think', 'right', 'celebrate', 'listen']; let tapN = 0; // كل ضغطة تعبير مختلف (كان دايمًا نفس الصورة)
  document.addEventListener('click', e => { if (e.target.closest?.('#mascotBuddy .buddy-img, .welcome img.owl, .reader-owl')) show(TAP[tapN++ % TAP.length], 2200); });
  window.HikmaSkinExpr = {show, restore, mood, skins: SKINS, skins8: SKINS8, pers: PERS, get current() { return current; }, get last() { return last; }};
})();
