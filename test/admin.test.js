import test from 'node:test'; import assert from 'node:assert/strict'; import { createHmac } from 'node:crypto'; import { DatabaseSync } from 'node:sqlite';
import bot, { Stats } from '../src/index.js'; import { LIST } from '../src/alerts.js';
const env = { LINE_CHANNEL_SECRET: 's', LINE_CHANNEL_ACCESS_TOKEN: 't', ADMIN_USER: 'boss', ADMIN_PASSWORD: 'pw-1', ASSETS: { fetch: async () => new Response('', { status: 404 }) } };
function world() {
  const db = new DatabaseSync(':memory:'), jobs = [];
  const sql = { exec: (q, ...a) => { const s = db.prepare(q); return /^SELECT/.test(q) ? s.all(...a) : (s.run(...a), []); } };
  const s = new Stats({ storage: { sql } });
  const ctx = { waitUntil: p => jobs.push(p), exports: { Stats: { idFromName: n => n, get: () => ({ fetch: (u, o) => s.fetch(new Request(u, o)) }) } } };
  const call = async (path, o = {}, e = env) => { const r = await bot.fetch(new Request('https://w.test' + path, o), e, ctx); await Promise.all(jobs); return r; };
  const login = (user, password, ip = '1.1.1.1') => call('/admin/login', { method: 'POST', headers: { origin: 'https://w.test', 'cf-connecting-ip': ip }, body: new URLSearchParams({ user, password }) });
  const enter = async () => ({ cookie: (await login('boss', 'pw-1')).headers.get('set-cookie').split(';')[0] });
  return { db, ctx, call, login, enter, counts: () => Object.fromEntries(db.prepare('SELECT key, n FROM counts').all().map(r => [r.key, r.n])) };
}
const offline = () => { globalThis.fetch = async u => String(u).includes('/reply') ? Response.json({}) : new Response('{}', { status: 500 }); };

test('admin: closed until both secrets are set', async () => { const r = await world().call('/admin', {}, { ...env, ADMIN_PASSWORD: ' ' }); assert.equal(r.status, 503); });
test('admin: no data without a valid login', async () => {
  const w = world();
  for (const cookie of ['', 'admin=9999999999999.abc', `admin=${Date.now() - 1}.` + createHmac('sha256', 'boss\npw-1').update('admin ' + (Date.now() - 1)).digest('base64url')]) assert.match(await (await w.call('/admin', { headers: { cookie } })).text(), /type="password"/);
  assert.equal((await w.login('boss', 'nope')).status, 401); assert.equal((await w.login('nope', 'pw-1')).status, 401);
});
test('admin: login works, cookie is locked down, new password ends old logins', async () => {
  offline(); const w = world(), r = await w.login('boss', 'pw-1'), set = r.headers.get('set-cookie');
  assert.equal(r.status, 303); for (const x of ['HttpOnly', 'Secure', 'SameSite=Strict']) assert.ok(set.includes(x));
  const headers = { cookie: set.split(';')[0] }, page = await (await w.call('/admin', { headers })).text();
  assert.match(page, /監控後台/); assert.match(page, /項目異常/); assert.doesNotMatch(page, /pw-1|boss/);
  assert.match(await (await w.call('/admin', { headers }, { ...env, ADMIN_PASSWORD: 'pw-2' })).text(), /type="password"/);
});
test('admin: guessing is stopped after five tries, other networks still get in', async () => {
  const w = world(); for (let i = 0; i < 5; i++) assert.equal((await w.login('boss', 'x' + i)).status, 401);
  assert.equal((await w.login('boss', 'pw-1')).status, 429); assert.equal((await w.login('boss', 'pw-1', '2.2.2.2')).status, 303);
  assert.ok(!JSON.stringify(w.db.prepare('SELECT * FROM tries').all()).includes('1.1.1.1'));
});
test('admin: other sites cannot post to it', async () => { assert.equal((await world().call('/admin/check', { method: 'POST', headers: { origin: 'https://evil.test' } })).status, 403); });
test('page views: only known pages and topics are counted, and only from our own page', async () => {
  const w = world(), hit = (body, origin = 'https://w.test') => w.call('/hit', { method: 'POST', body, headers: { origin } });
  await hit('home#fish-oil'); await hit('home'); await hit('#lutein'); await hit('evil#<script>'); assert.equal((await hit('home', 'https://evil.test')).status, 403);
  assert.deepEqual(w.counts(), { 'web:home': 2, 'topic:fish-oil': 1, 'topic:lutein': 1 });
});
test('bot: counts events but stores no message or LINE id', async () => {
  offline(); const w = world(), raw = JSON.stringify({ events: [{ type: 'message', replyToken: 'r', source: { type: 'user', userId: 'U-secret' }, message: { type: 'text', id: '1', text: '七天根治，快匯款' } }, { type: 'follow', replyToken: 'r', source: { type: 'user', userId: 'U-secret' } }] });
  await w.call('/webhook', { method: 'POST', body: raw, headers: { 'x-line-signature': createHmac('sha256', 's').update(raw).digest('base64') } });
  assert.deepEqual(w.counts(), { 'line:text': 1, 'line:follow': 1, 'level:danger': 1, 'ai:fail': 1 });
  assert.doesNotMatch(JSON.stringify(['counts', 'checks', 'tries'].map(t => w.db.prepare('SELECT * FROM ' + t).all())), /secret|根治/);
});
test('warned products: counted apart from fined ads, and as a found search on the page', async () => {
  offline(); const w = world(), raw = JSON.stringify({ events: [{ type: 'message', replyToken: 'r', source: { type: 'user', userId: 'U' }, message: { type: 'text', id: '1', text: LIST[0].name } }] });
  await w.call('/webhook', { method: 'POST', body: raw, headers: { 'x-line-signature': createHmac('sha256', 's').update(raw).digest('base64') } });
  await w.call('/ads?ask', { method: 'POST', body: LIST[0].name }); const n = w.counts();
  assert.equal(n['level:alert'], 1); assert.equal(n['level:skull'], undefined); assert.equal(n['ads:hit'], 1);
});
test('bot: a broken counter never stops the reply', async () => {
  let sent = 0; globalThis.fetch = async u => { if (String(u).endsWith('/reply')) sent++; return Response.json({}); };
  const w = world(); w.ctx.exports.Stats.get = () => ({ fetch: async () => { throw new Error('quota'); } });
  const raw = JSON.stringify({ events: [{ type: 'message', replyToken: 'r', source: { type: 'user', userId: 'U' }, message: { type: 'text', id: '1', text: '七天根治' } }] });
  await w.call('/webhook', { method: 'POST', body: raw, headers: { 'x-line-signature': createHmac('sha256', 's').update(raw).digest('base64') } }); assert.equal(sent, 1);
});
test('scheduled check is recorded', async () => { offline(); const w = world(); await bot.scheduled({}, env, w.ctx); assert.deepEqual(JSON.parse(w.db.prepare('SELECT bad FROM checks').get().bad), ['page', 'line', 'hook', 'ai', 'ads']); });
