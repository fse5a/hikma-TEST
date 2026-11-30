import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSitemap, descriptionFor, escapeHtml, loadStories, renderStoriesIndex, renderStoryPage, storyUrls} from '../../scripts/story-pages.js';

const stories = loadStories('frontend/x-data.js');

test('every library story becomes one static page', () => {
  assert.equal(stories.length, 18);
  assert.equal(new Set(stories.map((story) => story.id)).size, 18);
  for (const story of stories) {
    assert.ok(story.title.length > 2, story.id);
    assert.ok(story.text.length > 100, story.id);
  }
});

test('a story page carries its own title, description and canonical URL', () => {
  const story = stories.find((item) => item.id === 'myth-icarus');
  const html = renderStoryPage(story);
  assert.match(html, /<html lang="ar" dir="rtl">/);
  assert.ok(html.includes(`<title>${story.title} —`), 'title has the story name');
  assert.match(html, /<link rel="canonical" href="https:\/\/hekma-pearl\.vercel\.app\/stories\/myth-icarus\.html">/);
  assert.match(html, /<meta name="description" content="[^"]{80,}"/);
  assert.match(html, /<meta property="og:type" content="article">/);
  assert.match(html, /<script type="application\/ld\+json">/);
  assert.match(html, /<h1>/);
  assert.ok(html.includes(escapeHtml(story.text.slice(0, 40))), 'story text is on the page');
  assert.ok(!html.includes('<script src='), 'no app scripts on story pages');
});

test('story text is escaped, never injected as markup', () => {
  const html = renderStoryPage({id: 'x', title: '<b>خطر</b>', text: 'نص <script>alert(1)</script> طويل '.repeat(4), moral: '', group: 'myth', groupName: 'أساطير'});
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(!html.includes('<b>خطر</b>'));
});

test('descriptions stay short and end on a word boundary', () => {
  const description = descriptionFor(stories[0]);
  assert.ok(description.length <= 151, String(description.length));
  assert.ok(!/\s…$/.test(description));
});

test('the story index lists every story', () => {
  const html = renderStoriesIndex(stories);
  for (const story of stories) assert.ok(html.includes(`href="/stories/${story.id}.html"`), story.id);
});

test('sitemap includes the home page and every story page', () => {
  const sitemap = buildSitemap(stories, {today: '2026-11-30'});
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  const urls = storyUrls(stories);
  assert.equal(urls.length, 19);
  for (const url of urls) assert.ok(sitemap.includes(`<loc>${url}</loc>`), url);
  assert.ok(sitemap.includes('<loc>https://hekma-pearl.vercel.app/</loc>'));
  assert.ok(sitemap.includes('<loc>https://hekma-pearl.vercel.app/privacy.html</loc>'));
  assert.equal((sitemap.match(/<url>/g) || []).length, 22);
});
