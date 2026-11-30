// صورة المعاينة: الوسوم في الصفحة بتشاور على البانر 1200x630 والملف بيتقدم صح
import {ok, summary, startServer} from './helpers.mjs';
import fs from 'node:fs';
const stop = await startServer();
const base = process.env.BASE || 'http://127.0.0.1:4173';
const html = await (await fetch(base + '/')).text();
ok(html.includes('property="og:image" content="https://hekma-pearl.vercel.app/og-hekma-1200x630.jpg"'), 'og:image points at the banner');
ok(html.includes('property="og:image:width" content="1200"') && html.includes('property="og:image:height" content="630"'), 'og image size 1200x630');
ok(html.includes('property="og:image:type" content="image/jpeg"'), 'og image type jpeg');
ok(html.includes('name="twitter:card" content="summary_large_image"'), 'twitter card large');
ok(html.includes('name="twitter:image" content="https://hekma-pearl.vercel.app/og-hekma-1200x630.jpg"'), 'twitter image points at the banner');
const img = await fetch(base + '/og-hekma-1200x630.jpg');
ok(img.status === 200, 'banner served: ' + img.status);
ok((img.headers.get('content-type') || '').includes('image/jpeg'), 'banner content type: ' + img.headers.get('content-type'));
const disk = fs.statSync(new URL('../../og-hekma-1200x630.jpg', import.meta.url)).size;
const buf = Buffer.from(await img.arrayBuffer());
ok(buf.length === disk && disk > 50000, 'banner bytes match: ' + buf.length + '/' + disk);
await (stop && stop()); process.exit(summary('og-image') ? 1 : 0);
