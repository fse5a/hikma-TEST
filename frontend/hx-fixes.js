// hx-fixes.js: audit fixes (Dec 1, 2026). Load last, after x-motion.js.
(() => {
  'use strict';
  // Category label per heritage group, same names the public /stories/ page uses
  const GROUP_LABEL = {classic: 'قصص عالمية', lore: 'حكايات', myth: 'أساطير', books: 'ملخصات كتب', kalila: 'كليلة ودمنة', juha: 'جحا'};

  function fixTags() {
    const heritage = (window.HXData && window.HXData.heritage) || [];
    document.querySelectorAll('#library .story-card').forEach(card => {
      const btn = card.querySelector('[data-open]');
      const tag = card.querySelector('.story-tag');
      if (!btn || !tag) return;
      const h = heritage.find(x => x.id === btn.getAttribute('data-open'));
      if (!h) return;
      const label = GROUP_LABEL[h.group] || 'اختيار حكمة';
      if (tag.textContent !== label) tag.textContent = label;
    });
  }

  // Arabic number agreement: 1 and 11+ take singular (قصة), 2-10 take plural (قصص)
  function fixCount() {
    const el = document.getElementById('libraryCount');
    if (!el) return;
    const m = el.textContent.match(/^(\d+)\s+(قصة|قصص)\s+في مكتبتك$/);
    if (!m) return;
    const n = +m[1], word = (n >= 3 && n <= 10) ? 'قصص' : 'قصة';
    const text = n === 2 ? '٢ قصتان في مكتبتك'.replace('٢', '2') : `${n} ${word} في مكتبتك`;
    if (el.textContent !== text) el.textContent = text;
  }

  function run() { fixTags(); fixCount(); }

  function start() {
    run();
    const lib = document.getElementById('library');
    if (lib) new MutationObserver(run).observe(lib, {childList: true});
    const cnt = document.getElementById('libraryCount');
    if (cnt) new MutationObserver(fixCount).observe(cnt, {childList: true, characterData: true, subtree: true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('load', run);
})();
