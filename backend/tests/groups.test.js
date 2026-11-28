import test from 'node:test';
import assert from 'node:assert/strict';
import groups, {NICKS, makeCode} from '../handlers/groups.js';
const rec = () => ({statusCode: 0, payload: null, status(c) { this.statusCode = c; return this; }, json(p) { this.payload = p; return this; }});
const mk = () => { const calls = []; const db = async (path, init = {}) => { calls.push({path, init}); if (path.startsWith('hikma_groups?code=eq.')) return init.method === 'PATCH' ? null : [{code: 'x', kind: 'class'}]; if (path.startsWith('hikma_group_progress?code')) return [{nick: 'أسد', pages: 3, minutes: 0, level: 2, score: 15, updated_at: 'now'}]; return null; }; return {calls, db}; };
const run = async (body, deps, method = 'POST') => { const r = rec(); await groups({method, headers: {}, body}, r, {skipQuota: true, ...deps}); return r; };
test('groups: codes are 10 chars from the safe alphabet', () => { for (let i = 0; i < 50; i++) assert.match(makeCode(), /^[A-HJ-NP-Z2-9]{10}$/); });
test('groups: validation', async () => {
  const {db} = mk();
  assert.equal((await run({}, {db}, 'GET')).statusCode, 405);
  assert.equal((await run({action: 'x'}, {db})).statusCode, 400);
  assert.equal((await run({action: 'view', code: 'short'}, {db})).statusCode, 400);
  assert.equal((await run({action: 'report', code: 'ABCDEFGHJK', nick: 'محمد سيد', pages: 1}, {db})).statusCode, 400, 'free-text names rejected');
  assert.equal((await run({action: 'view', code: 'ABCDEFGHJK'}, {})).statusCode, 503, 'not configured');
});
test('groups: create, report (clamped numbers), view', async () => {
  const m = mk();
  const c = await run({action: 'create', kind: 'family'}, {db: m.db}); assert.equal(c.statusCode, 200); assert.match(c.payload.code, /^[A-HJ-NP-Z2-9]{10}$/);
  assert.equal(JSON.parse(m.calls[0].init.body).kind, 'family');
  const r = await run({action: 'report', code: 'ABCDEFGHJK', nick: NICKS[0], pages: -5, minutes: 'x', level: 99999, score: 5}, {db: m.db}); assert.equal(r.statusCode, 200);
  const row = JSON.parse(m.calls.find(x => x.path.startsWith('hikma_group_progress?on_conflict')).init.body);
  assert.deepEqual([row.pages, row.minutes, row.level, row.score], [0, 0, 1000, 5]);
  const v = await run({action: 'view', code: 'abcdefghjk'}, {db: m.db}); assert.equal(v.statusCode, 200); assert.equal(v.payload.members[0].nick, 'أسد');
  assert.ok(!('name' in v.payload.members[0]) && !('email' in v.payload.members[0]));
  const nf = await run({action: 'view', code: 'ABCDEFGHJK'}, {db: async () => []}); assert.equal(nf.statusCode, 404);
  const bad = await run({action: 'view', code: 'ABCDEFGHJK'}, {db: async () => { throw new Error('x'); }}); assert.equal(bad.statusCode, 502);
});
