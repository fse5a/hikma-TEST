// ============================================================
// لوحة الصدارة العامة (اختيارية): المستخدم لازم يوافق الأول. بنخزّن رقم لاعب عشوائي، ولقب من قايمة + 4 أرقام، ونجوم/أيام/مستوى بس.
// الجدول مقفول، والقراءة كلها من هنا. مفيش أسماء ولا إيميلات ولا نص حر.
// ============================================================
import {sendError, parseJsonBody, getRequestId, sendJson} from '../lib/response.js';
import {enforceApiQuota} from '../lib/quota.js';
import {NICKS} from './groups.js';

const PLAYER_RE = /^[a-f0-9]{24}$/;
const num = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));

function db(env) {
  const base = String(env.SUPABASE_URL || '').replace(/\/$/, ''), key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) return null;
  return async (path, init = {}) => {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 8000);
    try {
      const r = await fetch(`${base}/rest/v1/${path}`, {...init, headers: {apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...(init.headers || {})}, signal: c.signal});
      if (!r.ok) throw new Error('db ' + r.status);
      return r.status === 204 ? null : r.json().catch(() => null);
    } finally { clearTimeout(t); }
  };
}

export default async function handler(request, response, deps = {}) {
  const requestId = getRequestId(request);
  if (request.method && request.method.toUpperCase() !== 'POST') return sendError(response, 'method_not_allowed', 'This endpoint accepts POST requests only.', requestId, 405);
  const call = deps.db || db(deps.env || process.env);
  if (!call) return sendError(response, 'board_not_configured', 'The leaderboard is not configured.', requestId, 503);
  const body = parseJsonBody(request);
  const action = String(body?.action || '');
  if (!['join', 'report', 'view', 'leave'].includes(action)) return sendError(response, 'invalid_action', 'Unknown action.', requestId, 400);
  if (!deps.skipQuota && !await enforceApiQuota(request, response, requestId, null, 'board')) return;
  try {
    if (action === 'view') {
      const rows = await call('hikma_global_board?select=nick,score,streak,level&order=score.desc,streak.desc&limit=50');
      return sendJson(response, 200, {ok: true, requestId, top: Array.isArray(rows) ? rows : []});
    }
    const player = String(body.player || '');
    if (!PLAYER_RE.test(player)) return sendError(response, 'invalid_player', 'Invalid player id.', requestId, 400);
    if (action === 'leave') {
      await call(`hikma_global_board?player=eq.${player}`, {method: 'DELETE', headers: {Prefer: 'return=minimal'}});
      return sendJson(response, 200, {ok: true, requestId});
    }
    const numbers = {score: num(body.score, 10000000), streak: num(body.streak, 100000), level: num(body.level, 1000)};
    if (action === 'join') {
      const idx = Number.isInteger(body.nick) ? body.nick : -1;
      if (idx < 0 || idx >= NICKS.length) return sendError(response, 'invalid_nick', 'Pick a nickname from the list.', requestId, 400);
      const nick = `${NICKS[idx]} ${1000 + (parseInt(player.slice(0, 6), 16) % 9000)}`;
      await call('hikma_global_board?on_conflict=player', {method: 'POST', body: JSON.stringify({player, nick, ...numbers, updated_at: new Date().toISOString()}), headers: {Prefer: 'resolution=merge-duplicates,return=minimal'}});
      return sendJson(response, 200, {ok: true, requestId, nick});
    }
    // report: بنحدّث الأرقام بس لو اللاعب موجود (اللي مش منضم مبيتسجلش)
    await call(`hikma_global_board?player=eq.${player}`, {method: 'PATCH', body: JSON.stringify({...numbers, updated_at: new Date().toISOString()}), headers: {Prefer: 'return=minimal'}});
    return sendJson(response, 200, {ok: true, requestId});
  } catch {
    return sendError(response, 'board_failed', 'The leaderboard is temporarily unavailable.', requestId, 502);
  }
}
