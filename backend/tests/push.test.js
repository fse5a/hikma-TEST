import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync, createPublicKey, createVerify} from 'node:crypto';
import {vapidAuthorization, dueSlot, pushConfigured, isAllowedPushEndpoint} from '../lib/push.js';
import tick from '../handlers/push-tick.js';
import subscribe from '../handlers/push-subscribe.js';

function keys() {
  const {privateKey} = generateKeyPairSync('ec', {namedCurve: 'prime256v1'});
  const jwk = privateKey.export({format: 'jwk'});
  const pub = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')]).toString('base64url');
  return {VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: jwk.d, VAPID_SUBJECT: 'mailto:t@example.com', SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 's', PUSH_TICK_SECRET: 'sec'};
}
const rec = () => ({statusCode: 0, payload: null, status(c) { this.statusCode = c; return this; }, json(p) { this.payload = p; return this; }});

test('VAPID header is a valid ES256 JWT for the endpoint origin', () => {
  const env = keys();
  const auth = vapidAuthorization('https://fcm.googleapis.com/fcm/send/abc', env, 1000);
  const m = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(auth);
  assert.ok(m);
  const claims = JSON.parse(Buffer.from(m[2], 'base64url'));
  assert.equal(claims.aud, 'https://fcm.googleapis.com');
  assert.equal(claims.exp, 1000 + 12 * 3600);
  const pub = Buffer.from(env.VAPID_PUBLIC_KEY, 'base64url');
  const key = createPublicKey({key: {kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url')}, format: 'jwk'});
  assert.ok(createVerify('SHA256').update(`${m[1]}.${m[2]}`).verify({key, dsaEncoding: 'ieee-p1363'}, Buffer.from(m[3], 'base64url')));
});

test('dueSlot respects device timezone and once-per-day', () => {
  const sub = {tz_offset_min: -120, morning_hour: 6, evening_hour: 17, last_morning: null, last_evening: null};
  assert.deepEqual(dueSlot(sub, new Date('2026-11-28T04:10:00Z')), {slot: 'morning', day: '2026-11-28'}); // 06:10 محلي
  assert.equal(dueSlot(sub, new Date('2026-11-28T02:00:00Z')), null); // 04:00 محلي
  assert.equal(dueSlot({...sub, last_morning: '2026-11-28'}, new Date('2026-11-28T04:10:00Z')), null);
  assert.deepEqual(dueSlot(sub, new Date('2026-11-28T15:05:00Z')), {slot: 'evening', day: '2026-11-28'}); // 17:05 محلي
  assert.equal(dueSlot(sub, new Date('2026-11-28T12:00:00Z')), null); // 14:00 محلي
});

test('tick rejects wrong secret, sends once, drops dead endpoints', async () => {
  const env = keys(); const calls = [];
  const subs = [{id: 'a', endpoint: 'https://fcm.googleapis.com/fcm/send/a', tz_offset_min: -120, morning_hour: 6, evening_hour: 17, last_morning: null, last_evening: null}, {id: 'b', endpoint: 'https://fcm.googleapis.com/fcm/send/b', tz_offset_min: -120, morning_hour: 6, evening_hour: 17, last_morning: null, last_evening: null}];
  const f = async (url, init = {}) => {
    calls.push([init.method || 'GET', String(url)]);
    if (String(url).includes('push_subscriptions')) return {ok: true, json: async () => subs, status: 200};
    return {ok: true, status: String(url).endsWith('/b') ? 410 : 201};
  };
  const bad = rec(); await tick({headers: {authorization: 'Bearer nope'}}, bad, {env, fetch: f}); assert.equal(bad.statusCode, 401);
  const res = rec(); await tick({headers: {authorization: 'Bearer sec'}}, res, {env, fetch: f, now: new Date('2026-11-28T04:10:00Z')});
  assert.equal(res.payload.sent, 1); assert.equal(res.payload.removed, 1);
  assert.ok(calls.some(c => c[0] === 'PATCH'));
  assert.ok(calls.some(c => c[0] === 'DELETE'));
});

test('subscribe says not configured without keys, serves public key with them, rejects non-https endpoints', async () => {
  const saved = {...process.env};
  for (const k of ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']) delete process.env[k];
  try {
    const r1 = rec(); await subscribe({method: 'GET', headers: {}}, r1); assert.equal(r1.statusCode, 503);
    Object.assign(process.env, keys());
    assert.ok(pushConfigured());
    const r2 = rec(); await subscribe({method: 'GET', headers: {}}, r2); assert.equal(r2.payload.publicKey, process.env.VAPID_PUBLIC_KEY);
    const r3 = rec(); await subscribe({method: 'POST', headers: {}, body: {endpoint: 'http://evil.example/x'}}, r3); assert.equal(r3.statusCode, 400);
    for (const bad of ['https://169.254.169.254/latest', 'http://fcm.googleapis.com/fcm/send/x', 'https://push.example.com/x', 'https://fcm.googleapis.com.evil.example/x', 'https://fcm.googleapis.com@evil.example/x', 'https://fcm.googleapis.com:8443/x', 'https://notify.windows.com/x', 'https://127.0.0.1/x']) { const r = rec(); await subscribe({method: 'POST', headers: {}, body: {endpoint: bad}}, r, {quota: async () => true, fetch: async () => { throw new Error('must not reach storage'); }}); assert.equal(r.statusCode, 400, bad); }
    for (const good of ['https://fcm.googleapis.com/fcm/send/abc', 'https://updates.push.services.mozilla.com/wpush/v2/abc', 'https://web.push.apple.com/QAbc', 'https://wns2-par02p.notify.windows.com/w/?token=x']) { assert.ok(isAllowedPushEndpoint(good), good); }
    const calls = []; const ok = rec(); await subscribe({method: 'POST', headers: {}, body: {endpoint: 'https://fcm.googleapis.com/fcm/send/abc'}}, ok, {quota: async () => true, fetch: async (u, i) => { calls.push(i.method); return {ok: true, status: 200, headers: {get: () => '0-0/3'}}; }}); assert.equal(ok.statusCode, 200); assert.ok(calls.includes('POST'));
    const full = rec(); await subscribe({method: 'POST', headers: {}, body: {endpoint: 'https://fcm.googleapis.com/fcm/send/abc'}}, full, {quota: async () => true, fetch: async () => ({ok: true, status: 200, headers: {get: () => '0-0/2000'}})}); assert.equal(full.statusCode, 503);
    const limited = rec(); await subscribe({method: 'POST', headers: {}, body: {endpoint: 'https://fcm.googleapis.com/fcm/send/abc'}}, limited, {quota: async () => false, fetch: async () => { throw new Error('no'); }}); assert.notEqual(limited.statusCode, 200);
  } finally { for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k]; Object.assign(process.env, saved); }
});

import describe from '../handlers/describe.js';
test('describe: rejects bad mime, bad image, oversized image, wrong method; ok with a provider', async () => {
  const run = async (req, deps = {}) => { const r = rec(); await describe({headers: {}, ...req}, r, {skipAuth: true, provider: {describe: async () => ({text: 'وصف', provider: 'gemini'})}, ...deps}); return r; };
  assert.equal((await run({method: 'GET'})).statusCode, 405);
  assert.equal((await run({method: 'POST', body: {mime: 'image/gif', image: 'AAAA'}})).statusCode, 400);
  assert.equal((await run({method: 'POST', body: {mime: 'image/png', image: ''}})).statusCode, 400);
  assert.equal((await run({method: 'POST', body: {mime: 'image/png', image: 'A'.repeat(3_600_000)}})).statusCode, 400);
  assert.equal((await run({method: 'POST', body: {mime: 'image/png', image: 'AAAA'}}, {provider: null})).statusCode, 503);
  const ok = await run({method: 'POST', body: {mime: 'image/jpeg', image: 'data:image/jpeg;base64,AAAA'}});
  assert.equal(ok.statusCode, 200); assert.equal(ok.payload.text, 'وصف');
  assert.equal((await run({method: 'POST', body: {mime: 'image/jpeg', image: 'AAAA'}}, {provider: {describe: async () => { throw new Error('x'); }}})).statusCode, 502);
});
