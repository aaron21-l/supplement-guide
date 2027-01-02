// 回報問題：LINE 的按鈕和打字、網站的文字框、後台
import test from 'node:test'; import assert from 'node:assert/strict'; import { createHmac } from 'node:crypto'; import { DatabaseSync } from 'node:sqlite'; import fs from 'node:fs';
import bot, { Reports, Stats } from '../src/index.js'; import { KEEP, KINDS, MAX, typed } from '../src/report.js'; import { height, ROOM } from '../src/card.js';
const env = { LINE_CHANNEL_SECRET: 's', LINE_CHANNEL_ACCESS_TOKEN: 't', GEMINI_API_KEY: 'g', ADMIN_USER: 'boss', ADMIN_PASSWORD: 'pw', ASSETS: { fetch: async () => new Response('', { status: 404 }) } };
const parts = x => !x || typeof x !== 'object' ? [] : [x, ...Object.values(x).flatMap(parts)], DAY = 864e5;
function world({ down } = {}) {
  const db = new DatabaseSync(':memory:'), sdb = new DatabaseSync(':memory:'), alarms = [], jobs = [], calls = [];
  const sql = d => ({ exec: (q, ...a) => { const s = d.prepare(q); return /^SELECT/.test(q) ? s.all(...a) : (s.run(...a), []); } });
  const box = new Reports({ storage: { sql: sql(db), setAlarm: async t => { alarms.push(t); } } }), stats = new Stats({ storage: { sql: sql(sdb) } });
  const one = (o, broken) => ({ idFromName: n => n, get: () => ({ fetch: (u, q) => broken ? Promise.reject(new Error('down')) : o.fetch(new Request(u, q)) }) });
  const ctx = { waitUntil: p => jobs.push(p), exports: { Reports: one(box, down), Stats: one(stats) } };
  const call = async (path, o = {}) => { const r = await bot.fetch(new Request('https://w.test' + path, o), env, ctx); for (let i = 0; i < jobs.length; i++) await jobs[i]; return r; };
  const event = async ev => {
    calls.length = 0; globalThis.fetch = async (u, o) => { calls.push({ u: String(u), b: typeof o?.body === 'string' ? JSON.parse(o.body) : null }); return Response.json({}); };
    const raw = JSON.stringify({ events: [{ replyToken: 'r', source: { type: 'user', userId: 'Uabc' }, ...ev }] });
    await call('/webhook', { method: 'POST', body: raw, headers: { 'x-line-signature': createHmac('sha256', 's').update(raw).digest('base64') } });
    const c = calls.find(c => c.u.endsWith('/reply'))?.b.messages[0].contents, all = parts(c); if (c) assert.ok(height(c) <= ROOM, height(c));
    return { out: all.filter(p => p.type === 'text').map(p => p.text).join('\n'), acts: all.filter(p => ['postback', 'uri'].includes(p.type)), ai: calls.some(c => c.u.includes('generativelanguage')) };
  };
  const tap = data => event({ type: 'postback', postback: { data } }), type = (text, more) => event({ type: 'message', message: { type: 'text', id: '1', text }, ...more });
  const web = (body, h = {}) => call('/report', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { origin: 'https://w.test', 'cf-connecting-ip': '1.1.1.1', ...h } });
  const rows = () => db.prepare('SELECT * FROM reports').all().map(r => ({ ...r }));
  const cookie = async () => (await call('/admin/login', { method: 'POST', headers: { origin: 'https://w.test' }, body: new URLSearchParams({ user: 'boss', password: 'pw' }) })).headers.get('set-cookie').split(';')[0];
  return { db, box, alarms, call, tap, type, web, rows, cookie, counts: () => Object.fromEntries(sdb.prepare("SELECT key, n FROM counts WHERE key LIKE 'report%'").all().map(r => [r.key, r.n])) };
}

test('line: two taps send a report, nothing is stored before the last one', async () => {
  const w = world(); let x = await w.tap('report'); for (const k of KINDS) assert.ok(x.acts.some(a => a.data === 'report:ask:' + k.id)); assert.ok(x.acts.some(a => a.uri === 'tel:165'));
  for (const k of KINDS) { x = await w.tap('report:ask:' + k.id); assert.match(x.out, /不記您是誰/); assert.ok(x.out.includes(KEEP + ' 天後刪掉')); } assert.equal(w.rows().length, 0);
  x = await w.tap('report:send:read'); assert.match(x.out, /收到了/); const [r] = w.rows(); assert.deepEqual([r.src, r.kind, r.text, r.done], ['line', 'read', '', 0]);
  await w.tap('report:send:read'); assert.equal(w.rows().length, 1); // 連按兩下只算一次
  const drop = x.acts.find(a => a.data?.startsWith('report:drop:')).data; assert.equal(drop, 'report:drop:' + r.id); assert.match((await w.tap(drop)).out, /已經刪掉/); assert.equal(w.rows().length, 0); assert.match((await w.tap(drop)).out, /已經不在了/);
  assert.deepEqual(w.counts(), { 'report:open': 1, 'report:line': 1 });
});
test('line: the keyboard opens with a start that turns the next message into a report, not an AI question', async () => {
  const w = world();
  for (const k of KINDS) { const a = (await w.tap('report:ask:' + k.id)).acts.find(a => a.inputOption === 'openKeyboard'); assert.ok(a.fillInText.length <= 300); const x = await w.type(a.fillInText + '某某魚油應該是紅燈'); assert.match(x.out, /收到了/); assert.equal(x.ai, false); assert.deepEqual([w.rows().at(-1).kind, w.rows().at(-1).text], [k.id, '某某魚油應該是紅燈']); }
  assert.equal((await w.tap('report:write')).out, ''); await w.type('回報：字太小，我的電話 0912345678'); assert.equal(w.rows().at(-1).text, '字太小，我的電話 ［手機］');
  for (const t of ['回報問題', '我要回報', '聯絡我們', '回報：']) assert.match((await w.type(t)).out, /哪裡有問題/);
});
test('line: other messages that begin alike are still checked as usual', async () => { for (const t of ['回報好消息：這款膠囊七天根治糖尿病，加賴訂購', '回報率最高的投資', '魚油有用嗎']) assert.equal(typed(t), null, t); assert.equal((await world().type('回報好消息：這款膠囊七天根治，加賴')).ai, true); });
test('line: nothing says who sent it, groups are sent to the private chat, a broken store is not called a success', async () => {
  let w = world(); await w.type('回報：看不懂'); assert.doesNotMatch(JSON.stringify(['reports', 'senders'].map(t => w.db.prepare('SELECT * FROM ' + t).all())), /Uabc/);
  assert.match((await w.type('照妖鏡 回報問題', { source: { type: 'group', groupId: 'G', userId: 'Uabc' } })).out, /單獨告訴我/); assert.equal(w.rows().length, 1);
  w = world({ down: true }); assert.match((await w.tap('report:send:read')).out, /送不出去/); for (const d of ['report:send:evil', 'report:evil', 'report:ask:toString']) assert.equal((await w.tap(d)).out, '');
});
test('web: the text box is stored as plain text with the contact the person chose to leave', async () => {
  const w = world(), r = await w.web({ text: '  價格寫錯\n身分證 A123456789，字號 1051301234 號 ', reply: 'a@b.tw\n' }), { id } = await r.json(); assert.equal(r.status, 200);
  const [x] = w.rows(); assert.deepEqual([x.id, x.src, x.text, x.reply], [id, 'web', '價格寫錯\n身分證 ［身分證］，字號 1051301234 號', 'a@b.tw']); assert.deepEqual(w.counts(), { 'report:web': 1 });
  await w.web({ text: '長'.repeat(5000) }); assert.equal([...w.rows()[1].text].length, MAX); assert.deepEqual(await (await w.web({ drop: id })).json(), { gone: true }); assert.equal(w.rows().length, 1);
});
test('web: other sites, empty text, bad data, robots and floods are kept out', async () => {
  const w = world(); assert.equal((await w.web({ text: 'x' }, { origin: 'https://evil.test' })).status, 403); for (const b of [{ text: ' ' }, {}, 'null', '{', '"x"', 'x'.repeat(9999)]) assert.equal((await w.web(b)).status, 400);
  assert.equal((await w.web({ text: 'buy', site: 'http://spam' })).status, 200); assert.equal(w.rows().length, 0);
  for (let i = 0; i < 10; i++) assert.equal((await w.web({ text: 'x' + i })).status, 200); assert.equal((await w.web({ text: 'more' })).status, 429); assert.equal((await w.web({ text: 'hi' }, { 'cf-connecting-ip': '2.2.2.2' })).status, 200);
  assert.doesNotMatch(JSON.stringify(w.db.prepare('SELECT * FROM senders').all()), /1\.1\.1\.1/); assert.equal((await world({ down: true }).web({ text: 'x' })).status, 503);
});
test('reports are deleted on time, and sender codes after a day', async () => {
  const w = world(); await w.web({ text: 'new' }); w.db.prepare('INSERT INTO reports VALUES (?,?,?,?,?,?,0)').run('OLD', Date.now() - KEEP * DAY - 1, 'web', 'other', 'old', ''); w.db.prepare('UPDATE senders SET t = ?').run(Date.now() - DAY - 1);
  await w.box.alarm(); assert.deepEqual(w.rows().map(r => r.text), ['new']); assert.equal(w.db.prepare('SELECT * FROM senders').all().length, 0); assert.ok(Math.abs(w.alarms.at(-1) - Date.now() - KEEP * DAY) < 5000);
});
test('admin: reports need the login, are shown as plain text, and can be marked and deleted', async () => {
  const w = world(); await w.web({ text: '<script>alert(1)</script> https://evil.test', reply: '"><b>x' }); const [{ id }] = w.rows();
  assert.equal((await w.call('/admin/reports')).headers.get('location'), '/admin'); assert.equal((await w.call('/admin/reports', { method: 'POST', headers: { origin: 'https://w.test' }, body: 'op=drop&id=' + id })).status, 303); assert.equal(w.rows().length, 1);
  const cookie = await w.cookie(), see = async (p = '/admin/reports') => (await w.call(p, { headers: { cookie } })).text(), act = (op, origin = 'https://w.test') => w.call('/admin/reports', { method: 'POST', headers: { cookie, origin }, body: new URLSearchParams({ op, id }) });
  let t = await see(); assert.ok(t.includes(id)); assert.doesNotMatch(t, /<script>alert|"><b>x|href="https:\/\/evil/); assert.match(await see('/admin'), /還有 1 筆回報沒處理/);
  assert.equal((await act('done', 'https://evil.test')).status, 403); await act('done'); assert.ok(!(await see()).includes(id)); assert.ok((await see('/admin/reports?show=all')).includes(id)); assert.match(await see('/admin'), /回報都處理好了/);
  await act('open'); assert.equal(w.rows()[0].done, 0); await act('drop'); assert.equal(w.rows().length, 0);
});
test('pages: the text box, its notice and the privacy page agree with the code', () => {
  const page = fs.readFileSync('docs/index.html', 'utf8'), priv = fs.readFileSync('docs/privacy.html', 'utf8'); assert.ok(page.includes(`maxlength="${MAX}"`)); for (const t of [page, priv]) assert.ok(t.includes(KEEP + ' 天')); assert.match(priv, /id="report"/); assert.match(page, /privacy\.html#report/); assert.ok(globalThis.DATA.TALK.contact);
});
