// ============================================================
// اشتراك تنبيهات الأذكار: GET بيرجّع المفتاح العام، POST بيسجّل الجهاز، DELETE بيلغي.
// ============================================================
import {sendError, sendJson, parseJsonBody, getRequestId} from '../lib/response.js';
import {pushConfigured, isAllowedPushEndpoint} from '../lib/push.js';
import {enforceApiQuota} from '../lib/quota.js';

const MAX_SUBSCRIPTIONS = 2000;

const rest = (env, path, init, doFetch = fetch) => doFetch(`${String(env.SUPABASE_URL).replace(/\/$/, '')}/rest/v1/${path}`, {...init, headers: {apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json', ...(init.headers || {})}});

export default async function handler(request, response, deps = {}) {
  const doFetch = deps.fetch || fetch, quota = deps.quota || enforceApiQuota;
  const requestId = getRequestId(request);
  const env = process.env, method = String(request.method || 'GET').toUpperCase();
  if (!pushConfigured(env)) return sendError(response, 'push_not_configured', 'التنبيهات لسه مش متفعلة على السيرفر.', requestId, 503);
  if (method === 'GET') return sendJson(response, 200, {ok: true, requestId, publicKey: env.VAPID_PUBLIC_KEY});
  if (method !== 'POST' && method !== 'DELETE') return sendError(response, 'method_not_allowed', 'GET, POST or DELETE only.', requestId, 405);
  const body = parseJsonBody(request);
  const endpoint = String(body.endpoint || '');
  let url;
  try { url = new URL(endpoint); } catch { url = null; }
  if (!url || endpoint.length > 1000 || !isAllowedPushEndpoint(endpoint)) return sendError(response, 'bad_endpoint', 'عنوان الاشتراك مش صالح.', requestId, 400);
  // حد للطلبات (نفس نظام باقي الخدمات)
  if (!(await quota(request, response, requestId, null, 'push'))) return;
  if (method === 'DELETE') {
    await rest(env, `push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`, {method: 'DELETE'}, doFetch);
    return sendJson(response, 200, {ok: true, requestId});
  }
  const int = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= lo && n <= hi ? n : d; };
  // سقف لعدد الأجهزة المسجّلة علشان الجدول ما يتملاش
  try {
    const c = await rest(env, 'push_subscriptions?select=id&limit=1', {method: 'GET', headers: {Prefer: 'count=exact', Range: '0-0'}}, doFetch);
    const total = Number(String(c.headers?.get?.('content-range') || '').split('/')[1]);
    if (Number.isFinite(total) && total >= MAX_SUBSCRIPTIONS) return sendError(response, 'push_full', 'التنبيهات مليانة دلوقتي، جرّب بعدين.', requestId, 503);
  } catch {}
  const row = {endpoint, tz_offset_min: int(body.tzOffset, -840, 840, 120), morning_hour: int(body.morning, 0, 23, 6), evening_hour: int(body.evening, 0, 23, 17)};
  const res = await rest(env, 'push_subscriptions?on_conflict=endpoint', {method: 'POST', headers: {Prefer: 'resolution=merge-duplicates,return=minimal'}, body: JSON.stringify(row)}, doFetch);
  if (!res.ok) return sendError(response, 'store_failed', 'مقدرناش نحفظ الاشتراك.', requestId, 502);
  return sendJson(response, 200, {ok: true, requestId});
}
