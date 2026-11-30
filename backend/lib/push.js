// ============================================================
// إشعارات الويب بدون مكتبات وبدون نص مشفّر: الإشعار بيوصل فاضي، والنص بيتكتب في الـservice worker.
// الـVAPID: توقيع ES256 بـnode:crypto.
// ============================================================
import {createPrivateKey, createSign} from 'node:crypto';

const b64u = buf => Buffer.from(buf).toString('base64url');

// بيبني مفتاح التوقيع من المفتاحين (العام 65 بايت، الخاص 32 بايت) بصيغة base64url
function signingKey(publicKey, privateKey) {
  const pub = Buffer.from(publicKey, 'base64url');
  if (pub.length !== 65 || pub[0] !== 4) throw new Error('bad VAPID public key');
  return createPrivateKey({key: {kty: 'EC', crv: 'P-256', x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33)), d: privateKey}, format: 'jwk'});
}

export function pushConfigured(env = process.env) {
  return Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);
}

// ترويسة Authorization لخدمة الإشعارات اللي بتوصل للمتصفح
export function vapidAuthorization(endpoint, env = process.env, nowSec = Math.floor(Date.now() / 1000)) {
  const aud = new URL(endpoint).origin;
  const head = b64u(JSON.stringify({typ: 'JWT', alg: 'ES256'}));
  const claims = b64u(JSON.stringify({aud, exp: nowSec + 12 * 3600, sub: env.VAPID_SUBJECT || 'mailto:hikma@example.com'}));
  const sig = createSign('SHA256').update(`${head}.${claims}`).sign({key: signingKey(env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY), dsaEncoding: 'ieee-p1363'});
  return `vapid t=${head}.${claims}.${b64u(sig)}, k=${env.VAPID_PUBLIC_KEY}`;
}

// بيبعت إشعار فاضي. بيرجّع كود الرد (404/410 يعني الاشتراك اتلغى)
export async function sendEmptyPush(endpoint, env = process.env, fetchImpl = fetch) {
  const res = await fetchImpl(endpoint, {method: 'POST', headers: {Authorization: vapidAuthorization(endpoint, env), TTL: '3600', Urgency: 'normal', 'Content-Length': '0'}});
  return res.status;
}

// بيحدد هل ميعاد الصباح أو المساء جه (بتوقيت جهاز المستخدم) ولسه ما اتبعتش النهاردة
export function dueSlot(sub, now = new Date()) {
  const local = new Date(now.getTime() - Number(sub.tz_offset_min) * 60000); // tz_offset_min زي Date.getTimezoneOffset
  const day = local.toISOString().slice(0, 10), h = local.getUTCHours();
  if (h >= sub.morning_hour && h < sub.morning_hour + 4 && sub.last_morning !== day) return {slot: 'morning', day};
  if (h >= sub.evening_hour && h < sub.evening_hour + 4 && sub.last_evening !== day) return {slot: 'evening', day};
  return null;
}

// بنقبل بس عناوين خدمات الإشعارات الحقيقية للمتصفحات (Chrome/Edge/Opera وFirefox وSafari وEdge القديم)، https من غير بورت ولا يوزر ولا IP.
const PUSH_HOSTS = new Set(['fcm.googleapis.com', 'android.googleapis.com', 'jmt17.google.com', 'updates.push.services.mozilla.com', 'web.push.apple.com']);
const PUSH_SUFFIXES = ['.push.services.mozilla.com', '.push.apple.com', '.notify.windows.com'];
export function isAllowedPushEndpoint(endpoint) {
  let url;
  try { url = new URL(String(endpoint)); } catch { return false; }
  if (url.protocol !== 'https:' || url.port !== '' || url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  if (!host || /^[\d.]+$/.test(host) || host.includes(':')) return false;
  return PUSH_HOSTS.has(host) || PUSH_SUFFIXES.some(suffix => host.endsWith(suffix) && host.length > suffix.length);
}
