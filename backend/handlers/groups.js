// ============================================================
// مجموعات الفصل والعيلة: إنشاء كود، إرسال أرقام تقدّم (صفحات/دقايق/مستوى/نقاط) باسم مستعار من قايمة ثابتة، وعرضها بالكود.
// مفيش أسماء ولا نص حر من الأطفال. الجداول مقفولة، والقراءة كلها من هنا.
// ============================================================
import {randomInt} from 'node:crypto';
import {sendError, parseJsonBody, getRequestId, sendJson} from '../lib/response.js';
import {enforceApiQuota} from '../lib/quota.js';

export const NICKS = ['أسد', 'فهد', 'صقر', 'نمر', 'دبدوب', 'أرنب', 'نسر', 'دلفين', 'فيل', 'زرافة', 'باندا', 'بطريق'];
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_RE = /^[A-HJ-NP-Z2-9]{10}$/;
const num = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
export const makeCode = () => Array.from({length: 10}, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

function db(env) {
  const base = String(env.SUPABASE_URL || '').replace(/\/$/, ''), key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) return null;
  const h = {apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json'};
  const call = async (path, init = {}) => {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 8000);
    try {
      const r = await fetch(`${base}/rest/v1/${path}`, {...init, headers: {...h, ...(init.headers || {})}, signal: c.signal});
      if (!r.ok) throw new Error('db ' + r.status);
      return r.status === 204 ? null : r.json().catch(() => null);
    } finally { clearTimeout(t); }
  };
  return call;
}

export default async function handler(request, response, deps = {}) {
  const requestId = getRequestId(request);
  if (request.method && request.method.toUpperCase() !== 'POST') return sendError(response, 'method_not_allowed', 'This endpoint accepts POST requests only.', requestId, 405);
  const env = deps.env || process.env;
  const call = deps.db || db(env);
  if (!call) return sendError(response, 'groups_not_configured', 'Groups are not configured.', requestId, 503);
  const body = parseJsonBody(request);
  const action = String(body?.action || '');
  if (!['create', 'report', 'view'].includes(action)) return sendError(response, 'invalid_action', 'Unknown action.', requestId, 400);
  if (!deps.skipQuota && !await enforceApiQuota(request, response, requestId, null, 'groups')) return;
  try {
    if (action === 'create') {
      const kind = body.kind === 'family' ? 'family' : 'class';
      const code = makeCode();
      await call('hikma_groups', {method: 'POST', body: JSON.stringify({code, kind}), headers: {Prefer: 'return=minimal'}});
      return sendJson(response, 200, {ok: true, requestId, code, kind});
    }
    const code = String(body.code || '').toUpperCase();
    if (!CODE_RE.test(code)) return sendError(response, 'invalid_code', 'Invalid code.', requestId, 400);
    const found = await call(`hikma_groups?code=eq.${code}&select=code,kind`);
    if (!Array.isArray(found) || !found.length) return sendError(response, 'group_not_found', 'Group not found.', requestId, 404);
    const kind = found[0].kind;
    if (action === 'report') {
      const nick = String(body.nick || '');
      if (!NICKS.includes(nick)) return sendError(response, 'invalid_nick', 'Pick a nickname from the list.', requestId, 400);
      const row = {code, nick, pages: num(body.pages, 100000), minutes: num(body.minutes, 100000), level: num(body.level, 1000), score: num(body.score, 10000000), updated_at: new Date().toISOString()};
      await call('hikma_group_progress?on_conflict=code,nick', {method: 'POST', body: JSON.stringify(row), headers: {Prefer: 'resolution=merge-duplicates,return=minimal'}});
      await call(`hikma_groups?code=eq.${code}`, {method: 'PATCH', body: JSON.stringify({last_seen: new Date().toISOString()}), headers: {Prefer: 'return=minimal'}});
      return sendJson(response, 200, {ok: true, requestId});
    }
    const rows = await call(`hikma_group_progress?code=eq.${code}&select=nick,pages,minutes,level,score,updated_at&order=score.desc&limit=60`);
    return sendJson(response, 200, {ok: true, requestId, kind, members: Array.isArray(rows) ? rows : []});
  } catch {
    return sendError(response, 'groups_failed', 'Groups are temporarily unavailable.', requestId, 502);
  }
}
