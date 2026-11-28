// ============================================================
// وصف صورة بالعربي المصري عبر Gemini (مفتاح مجاني). الصورة بتتبعت لـGemini بس لما المستخدم يطلب، ومبتتخزنش.
// ============================================================
import {sendError, parseJsonBody, getRequestId, sendJson} from '../lib/response.js';
import {resolveSupabaseUser} from '../lib/supabase-auth.js';
import {enforceApiQuota} from '../lib/quota.js';
import {createGeminiVisionProvider} from '../lib/gemini-provider.js';

const MIMES = ['image/jpeg', 'image/png', 'image/webp'];

export default async function handler(request, response, deps = {}) {
  const requestId = getRequestId(request);
  if (request.method && request.method.toUpperCase() !== 'POST') return sendError(response, 'method_not_allowed', 'This endpoint accepts POST requests only.', requestId, 405);
  const env = deps.env || process.env;
  const provider = deps.provider || createGeminiVisionProvider(env);
  if (!provider) return sendError(response, 'describe_not_configured', 'Image description is not configured.', requestId, 503);
  const body = parseJsonBody(request);
  const mime = String(body?.mime || '');
  const image = String(body?.image || '').replace(/^data:[^,]*,/, '');
  if (!MIMES.includes(mime)) return sendError(response, 'invalid_image', 'Image must be JPEG, PNG or WebP.', requestId, 400);
  if (!image || image.length > 3_500_000 || !/^[A-Za-z0-9+/=]+$/.test(image)) return sendError(response, 'invalid_image', 'Image is missing, malformed or too large.', requestId, 400);
  if (!deps.skipAuth) {
    const user = await resolveSupabaseUser(request, response, requestId, {providerConfigured: true});
    if (!user) return;
    if (!await enforceApiQuota(request, response, requestId, user.userId, 'describe')) return;
  }
  try {
    const out = await provider.describe({imageBase64: image, mime});
    return sendJson(response, 200, {ok: true, requestId, text: out.text, provider: out.provider});
  } catch {
    return sendError(response, 'describe_provider_failed', 'Image description is temporarily unavailable.', requestId, 502);
  }
}
