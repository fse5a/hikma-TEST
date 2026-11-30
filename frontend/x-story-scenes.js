// رسومات مرسومة لكل قصة جاهزة: صورة صغيرة على الكارت وصورة أكبر فوق القراءة. بتتحمّل بالكسل ومفيش رسم بالكود.
(() => {
  'use strict';
  const IDS = new Set(['cart-naruto', 'cart-doraemon', 'lol-swain', 'myth-icarus', 'myth-thor', 'myth-isis', 'her-dove', 'her-hare', 'her-turtle', 'her-monkey', 'her-juha-nail', 'her-juha-donkey', 'her-juha-key', 'bk-twain-fence', 'bk-babylon', 'bk-rich-dad', 'bk-kotler', 'bk-idris']);
  const url = id => `assets/scenes-story/scene-${id}.webp?v=2`;
  const mk = (cls, id, eager) => { const i = new Image(); i.className = cls; i.alt = ''; i.decoding = 'async'; i.loading = eager ? 'eager' : 'lazy'; i.src = url(id); i.onerror = () => i.remove(); return i; };
  function apply() {
    document.querySelectorAll('.story-card').forEach(c => {
      if (c.querySelector('.story-scene-thumb')) return;
      const id = c.querySelector('[data-open]')?.dataset.open; if (!IDS.has(id)) return;
      c.insertBefore(mk('story-scene-thumb', id), c.firstChild);
    });
    const t = document.querySelector('.reader-title'); let id = null;
    try { id = typeof story !== 'undefined' && story ? story.id : null; } catch {}
    if (t && IDS.has(id) && !t.parentNode.querySelector('.story-scene-hero')) t.parentNode.insertBefore(mk('story-scene-hero', id, true), t);
  }
  let queued = false;
  new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; apply(); }); }).observe(document.body, {childList: true, subtree: true});
  apply();
})();
