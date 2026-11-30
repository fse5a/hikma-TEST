// ============================================================
// صفحات القصص الثابتة: صفحة HTML لكل قصة في مكتبة حكمة، عشان محركات البحث
// تقدر تقرا النص من غير جافاسكربت. البناء (scripts/build.js) بينده الدوال دي.
// ============================================================
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

export const SITE_ORIGIN = 'https://hekma-pearl.vercel.app';

// اسم البراند بييجي من frontend/settings.js (مكان واحد للاسم الإنجليزي)
let cachedBrand = null;
export function brand() {
  if (cachedBrand) return cachedBrand;
  try {
    const sandbox = {};
    vm.runInNewContext(readFileSync('frontend/settings.js', 'utf8'), sandbox);
    cachedBrand = sandbox.HikmaSettings?.brand || null;
  } catch {}
  cachedBrand ||= {ar: 'حكمة', en: 'Hekma'};
  return cachedBrand;
}
export const siteName = () => `${brand().ar} | ${brand().en}`;

const GROUP_NAMES = {
  kalila: 'كليلة ودمنة',
  juha: 'جحا',
  classic: 'قصص عالمية',
  lore: 'حكايات',
  books: 'ملخصات كتب',
  myth: 'أساطير'
};

// بيهرب أي نص قبل ما يدخل في HTML
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// بيقرا قصص المكتبة من ملف البيانات نفسه اللي الموقع بيستخدمه
export function loadStories(dataPath = 'frontend/x-data.js') {
  const code = readFileSync(dataPath, 'utf8');
  const sandbox = {window: {}};
  vm.runInNewContext(code, sandbox);
  const heritage = sandbox.window?.HXData?.heritage;
  if (!Array.isArray(heritage)) throw new Error('x-data.js did not expose HXData.heritage');
  return heritage
    .filter((story) => story && story.id && story.title && story.text)
    .map((story) => ({
      id: String(story.id),
      title: String(story.title),
      text: String(story.text),
      moral: String(story.moral || ''),
      group: String(story.group || ''),
      groupName: GROUP_NAMES[story.group] || 'قصص'
    }));
}

// وصف قصير للبحث: أول 150 حرف من غير قطع كلمة
export function descriptionFor(story, limit = 150) {
  const clean = story.text.replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit);
  const space = cut.lastIndexOf(' ');
  return `${(space > limit * 0.6 ? cut.slice(0, space) : cut).trim()}…`;
}

// بيقسم النص لفقرات قصيرة مقروءة
export function paragraphsFor(story) {
  const blocks = story.text.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const paragraphs = [];
  for (const block of blocks) {
    const sentences = block.match(/[^.!؟…]+[.!؟…]*/g) || [block];
    let current = '';
    for (const sentence of sentences) {
      current += sentence;
      if (current.trim().length > 220) { paragraphs.push(current.trim()); current = ''; }
    }
    if (current.trim()) paragraphs.push(current.trim());
  }
  return paragraphs.length ? paragraphs : [story.text.trim()];
}

const PAGE_STYLE = `:root{color-scheme:light dark}
*{box-sizing:border-box}
body{margin:0;background:#f5f3eb;color:#1f2a28;font-family:"Cairo","Tajawal",system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.95}
main{max-width:720px;margin:0 auto;padding:28px 20px 56px}
a{color:#176b5c}
h1{font-size:1.7rem;line-height:1.5;margin:.2em 0 .4em}
.meta{color:#5d6b67;font-size:.85rem;margin:0 0 1.2em}
p{margin:0 0 1em;font-size:1.08rem}
.moral{background:#e9f1ee;border-inline-start:4px solid #176b5c;padding:12px 14px;border-radius:8px}
.cta{margin-top:28px;padding-top:16px;border-top:1px solid #dcd8ca;font-size:.95rem}
@media (prefers-color-scheme:dark){body{background:#101614;color:#eef2ef}.meta{color:#a9b6b1}.moral{background:#18251f;border-color:#3fa98f}.cta{border-color:#26332e}a{color:#7fd3bd}}`;

// صفحة قصة واحدة
export function renderStoryPage(story, {origin = SITE_ORIGIN} = {}) {
  const url = `${origin}/stories/${story.id}.html`;
  const description = descriptionFor(story);
  const body = paragraphsFor(story).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('\n');
  const moral = story.moral ? `<p class="moral"><strong>العبرة:</strong> ${escapeHtml(story.moral)}</p>` : '';
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: story.title,
    description,
    inLanguage: 'ar',
    isPartOf: {'@type': 'WebSite', name: siteName(), url: `${origin}/`},
    mainEntityOfPage: {'@type': 'WebPage', '@id': url},
    publisher: {'@type': 'Organization', name: siteName(), url: `${origin}/`}
  }).replace(/</g, '\\u003c'); // عشان نص فيه </script> ما يقفلش الوسم
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(story.title)} — قصة للقراءة والاستماع | حكمة</title>
<meta name="description" content="${escapeHtml(description)}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${siteName()}">
<meta property="og:title" content="${escapeHtml(story.title)} | حكمة">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${origin}/icon-512.png">
<meta property="og:locale" content="ar_EG">
<meta name="twitter:card" content="summary">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/icon-192.png">
<script type="application/ld+json">${jsonLd}</script>
<style>${PAGE_STYLE}</style>
</head>
<body>
<main>
<p class="meta"><a href="/">حكمة</a> · ${escapeHtml(story.groupName)}</p>
<h1>${escapeHtml(story.title)}</h1>
${body}
${moral}
<p class="cta">اقرأ القصة أو اسمعها بصوت طبيعي في تطبيق حكمة: <a href="/?story=${encodeURIComponent(story.id)}">افتح القصة في حكمة</a>.</p>
<p class="meta"><a href="/stories/">كل القصص</a> · <a href="/privacy.html">سياسة الخصوصية</a> · <a href="/terms.html">الشروط</a></p>
</main>
</body>
</html>
`;
}

// صفحة فهرس القصص
export function renderStoriesIndex(stories, {origin = SITE_ORIGIN} = {}) {
  const items = stories.map((story) => `<li><a href="/stories/${story.id}.html">${escapeHtml(story.title)}</a> <span class="meta">— ${escapeHtml(story.groupName)}</span></li>`).join('\n');
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>كل القصص — مكتبة حكمة</title>
<meta name="description" content="قصص حكمة: كليلة ودمنة وجحا وأساطير وقصص عالمية وملخصات كتب، كل قصة بنص كامل للقراءة والاستماع.">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${origin}/stories/">
<meta property="og:type" content="website">
<meta property="og:title" content="كل القصص — مكتبة حكمة">
<meta property="og:url" content="${origin}/stories/">
<link rel="icon" href="/favicon.png" type="image/png">
<style>${PAGE_STYLE}</style>
</head>
<body>
<main>
<p class="meta"><a href="/">حكمة</a></p>
<h1>كل القصص</h1>
<p>${stories.length} قصة من مكتبة حكمة، كل واحدة بنص كامل. 11 منها في مكتبتك مباشرة عند فتح التطبيق، وحكايات كليلة ودمنة وجحا تلاقيها في «مكتبة التراث» داخل التطبيق.</p>
<ul>
${items}
</ul>
</main>
</body>
</html>
`;
}

// عناوين الصفحات اللي بتتحط في sitemap.xml
export function storyUrls(stories, {origin = SITE_ORIGIN} = {}) {
  return [`${origin}/stories/`, ...stories.map((story) => `${origin}/stories/${story.id}.html`)];
}

// بيركب sitemap من القايمة الأساسية + صفحات القصص
export function buildSitemap(stories, {origin = SITE_ORIGIN, today = new Date().toISOString().slice(0, 10)} = {}) {
  const base = [
    {loc: `${origin}/`, priority: '1.0', changefreq: 'weekly'},
    {loc: `${origin}/stories/`, priority: '0.8', changefreq: 'weekly'},
    ...stories.map((story) => ({loc: `${origin}/stories/${story.id}.html`, priority: '0.6', changefreq: 'monthly'})),
    {loc: `${origin}/privacy.html`, priority: '0.3', changefreq: 'yearly'},
    {loc: `${origin}/terms.html`, priority: '0.3', changefreq: 'yearly'}
  ];
  const entries = base.map((entry) => `  <url>\n    <loc>${entry.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}
