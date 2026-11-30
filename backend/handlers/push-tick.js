// ============================================================
// بيتنادى كل 15 دقيقة من pg_cron. بيبعت إشعار صباح أو مساء لكل جهاز جه ميعاده ولسه ما اتبعتلوش النهاردة.
// ============================================================
import {timingSafeEqual} from 'node:crypto';
import {sendError, sendJson, getRequestId} from '../lib/response.js';
import {pushConfigured, sendEmptyPush, dueSlot, isAllowedPushEndpoint} from '../lib/push.js';

const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

export default async function handler(request, response, deps = {}) {
  const requestId = getRequestId(request), env = deps.env || process.env, doFetch = deps.fetch || fetch, now = deps.now || new Date();
  if (!env.PUSH_TICK_SECRET || !pushConfigured(env)) return sendError(response, 'push_not_configured', 'Push is not configured.', requestId, 503);
  const auth = String(request.headers?.authorization || request.headers?.Authorization || '');
  if (!same(auth, `Bearer ${env.PUSH_TICK_SECRET}`)) return sendError(response, 'unauthorized', 'Unauthorized.', requestId, 401);
  const base = `${String(env.SUPABASE_URL).replace(/\/$/, '')}/rest/v1/push_subscriptions`;
  const h = {apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json'};
  const list = await doFetch(`${base}?select=*&limit=500`, {headers: h});
  if (!list.ok) return sendError(response, 'store_failed', 'Could not read subscriptions.', requestId, 502);
  let sent = 0, removed = 0, failed = 0;
  for (const sub of await list.json()) {
    // عنوان مش من خدمات الإشعارات المعروفة: بنمسحه من غير ما نبعتله حاجة
    if (!isAllowedPushEndpoint(sub.endpoint)) { await doFetch(`${base}?id=eq.${sub.id}`, {method: 'DELETE', headers: h}); removed++; continue; }
    const due = dueSlot(sub, now); if (!due) continue;
    let status = 0;
    try { status = await sendEmptyPush(sub.endpoint, env, doFetch); } catch { status = 0; }
    if (status === 404 || status === 410) { await doFetch(`${base}?id=eq.${sub.id}`, {method: 'DELETE', headers: h}); removed++; continue; }
    if (status < 200 || status >= 300) { failed++; continue; }
    await doFetch(`${base}?id=eq.${sub.id}`, {method: 'PATCH', headers: h, body: JSON.stringify(due.slot === 'morning' ? {last_morning: due.day} : {last_evening: due.day})});
    sent++;
  }
  return sendJson(response, 200, {ok: true, requestId, sent, removed, failed});
}
