import test from 'node:test'; import assert from 'node:assert/strict'; import { createHmac } from 'node:crypto'; import fs from 'node:fs';
import bot, { Meds, Stats } from '../src/index.js'; import { PICK, KEEP } from '../src/meds.js'; import { height, ROOM, spoken } from '../src/card.js'; import { DatabaseSync } from 'node:sqlite';
const { ALL } = globalThis.DATA, { MEDS, LEVEL, SRC, clash, named } = globalThis.MED;
const env = { LINE_CHANNEL_SECRET: 's', LINE_CHANNEL_ACCESS_TOKEN: 't', GEMINI_API_KEY: 'g' };
const flat = x => Array.isArray(x) ? x.map(flat).join('') : !x || typeof x !== 'object' ? '' : x.type === 'text' ? x.text + '\n' : flat([x.contents, x.header, x.body]) + (x.action ? (x.action.uri ?? x.action.data) + '\n' : '');
// 假的 Cloudflare：每個名字一個盒子，可以看到裡面存了什麼
function world({ down } = {}) {
  const boxes = {}, alarms = {}, calls = [], db = new DatabaseSync(':memory:');
  const make = name => new Meds({ storage: { get: async k => structuredClone(boxes[name]?.[k]), put: async (k, v) => { (boxes[name] ??= {})[k] = structuredClone(v); }, deleteAll: async () => { delete boxes[name]; }, setAlarm: async t => { alarms[name] = t; }, deleteAlarm: async () => { delete alarms[name]; } } });
  const stats = new Stats({ storage: { sql: { exec: (q, ...a) => { const s = db.prepare(q); return /^SELECT/.test(q) ? s.all(...a) : (s.run(...a), []); } } } });
  const exports = { Meds: { idFromName: n => n, get: n => ({ fetch: (u, o) => down ? Promise.reject(new Error('down')) : make(n).fetch(new Request(u, o)) }) }, Stats: { idFromName: n => n, get: () => ({ fetch: (u, o) => stats.fetch(new Request(u, o)) }) } };
  const send = async (ev, a) => {
    const log = []; globalThis.fetch = async (u, o) => { u = String(u); const b = typeof o?.body === 'string' ? JSON.parse(o.body) : null; log.push({ u, b }); calls.push({ u, b });
      if (u.includes('generativelanguage')) return a ? Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({ reasons: [], steps: [], links: [], products: [], unknown: false, lang: 'zh', ...a }) }] } }] }) : new Response('{}', { status: 429 });
      if (u.includes('/content')) return new Response(new Uint8Array([1]), { headers: { 'content-type': 'image/jpeg' } }); return Response.json({}); };
    const raw = JSON.stringify({ events: [{ type: 'message', replyToken: 'r', source: { type: 'user', userId: 'Uabc' }, ...ev }] }), w = [];
    await bot.fetch(new Request('https://w.test/webhook', { method: 'POST', body: raw, headers: { 'x-line-signature': createHmac('sha256', 's').update(raw).digest('base64') } }), env, { waitUntil: p => w.push(p), exports }); await Promise.all(w);
    const msg = log.find(c => c.u.endsWith('/reply'))?.b.messages[0];
    if (msg) for (const b of msg.contents.contents ?? [msg.contents]) assert.ok(height(b) <= ROOM, height(b) + ' ' + flat(b).slice(0, 80));
    return { msg, out: flat(msg?.contents), ai: log.filter(c => c.u.includes('generativelanguage')) };
  };
  const tap = (data, more) => send({ type: 'postback', message: undefined, postback: { data }, ...more }), type = (text, a, more) => send({ message: { type: 'text', id: '1', text }, ...more }, a);
  const take = async (...ids) => { await tap('meds:yes'); for (const i of ids) await tap('meds:add:' + i); };
  return { boxes, alarms, calls, db, make, send, tap, type, take, ids: () => Object.values(boxes)[0]?.r.ids };
}
const chat = { level: 'chat', text: '幫助很小' };

test('meds table: every row names known supplements, has a level, a text and a source', () => {
  for (const m of MEDS) for (const [l, ids, t, s, x] of m.r) { assert.ok(LEVEL[l] && ids.length && t.length <= 45, m.id + t); for (const i of ids) assert.ok(ALL.some(c => c.id === i), i); for (const k of s) assert.match(SRC[k][1], /^https:/); assert.ok(s.length || ids[0] === 'probiotic', m.id + ids); if (x?.has) assert.ok(Object.values(globalThis.SHOP?.P ?? {}).every(Boolean)); }
  for (const p of PICK) assert.ok([...p.name].length <= 5 && [...p.tip].length <= 6);
});
test('meds table: agrees with the cautions shown on the supplement pages', () => {
  const W = { blood: /抗凝血|warfarin|阿斯匹靈|抗血小板/, pressure: /血壓藥|利尿/, sugar: /血糖藥|胰島素/, statin: /膽固醇藥/, thyroid: /甲狀腺藥/, bone: /骨鬆藥/, sleep: /安眠藥/, antibiotic: /抗生素/ };
  for (const c of ALL) for (const t of c.care) for (const k in W) if (W[k].test(t)) assert.ok(clash([k], [c.id]).length, `${c.id} ${k}`);
});
test('meds: an effect word is not an ingredient', () => { assert.deepEqual(named('降血糖、顧膝蓋、降膽固醇、護眼'), []); assert.deepEqual(named('大紅麴加Q10'), ['coq10', 'red-yeast-rice']); });

test('meds: nothing is stored before the person agrees', async () => {
  const w = world(), x = await w.tap('meds'); assert.match(x.out, /同不同意/); assert.match(x.out, /不記姓名和藥單/); assert.match(x.out, /privacy\.html/); assert.match(x.out, /meds:yes/);
  await w.tap('meds:add:blood'); await w.tap('meds:view'); assert.match((await w.tap('meds:no')).out, /我不會記/); await w.type('薑黃好嗎', chat); assert.deepEqual(w.boxes, {});
});
test('meds: pick, change and see the list; old buttons can be pressed again safely', async () => {
  const w = world(); let x = await w.tap('meds:yes'); for (const p of PICK) assert.ok(x.out.includes(p.name));
  await w.tap('meds:add:blood'); await w.tap('meds:add:blood'); x = await w.tap('meds:add:pressure'); assert.equal(x.out.match(/✓ 已選/g).length, 2); assert.match(x.out, /meds:del:blood/); assert.deepEqual(w.ids(), ['blood', 'pressure']);
  await w.tap('meds:add:evil'); await w.tap('meds:del:pressure'); await w.tap('meds:del:pressure'); assert.deepEqual(w.ids(), ['blood']);
  x = await w.type('我的藥'); assert.match(x.out, /抗凝血藥/); assert.match(x.out, /不要一起吃\n.*納豆激酶/); assert.match(x.out, /不要自己停/); assert.equal(x.ai.length, 0);
  for (const t of ['我在吃的藥', '我在吃的藥要在哪裡弄？']) assert.match((await w.type(t)).out, /更新/); assert.equal((await w.type('我在吃的藥可以配魚油嗎？', chat)).ai.length, 1);
});
test('meds: what is stored is only types and dates, under a code, with an expiry date', async () => {
  const w = world(); await w.take('blood'); const [name, box] = Object.entries(w.boxes)[0];
  assert.doesNotMatch(name, /Uabc/); assert.deepEqual(Object.keys(box), ['r']); assert.deepEqual(Object.keys(box.r).sort(), ['agreed', 'at', 'ids', 'used']); assert.doesNotMatch(JSON.stringify(box), /Uabc/);
  assert.ok(Math.abs(w.alarms[name] - Date.now() - KEEP * 864e5) < 5000); await w.make(name).alarm(); assert.deepEqual([w.boxes, w.alarms], [{}, {}]);
});
test('meds: delete asks once, then removes everything; blocking the bot does too', async () => {
  const w = world(); await w.take('blood'); let x = await w.type('刪除我的資料'); assert.match(x.out, /要刪掉嗎/); assert.ok(w.ids()); x = await w.tap('meds:wipe'); assert.match(x.out, /已經刪掉/); assert.deepEqual([w.boxes, w.alarms], [{}, {}]);
  assert.match((await w.type('刪除我的資料')).out, /沒有您的資料/); assert.match((await w.tap('meds:add:blood')).out, /同不同意/); assert.deepEqual(w.boxes, {});
  await w.take('blood'); assert.match((await w.tap('meds:no')).out, /要刪掉嗎/); await w.send({ type: 'unfollow', replyToken: undefined, message: undefined }); assert.deepEqual(w.boxes, {});
});

test('meds: a clash becomes the headline, worded only from the table', async () => {
  const w = world(); await w.take('blood', 'statin');
  let x = await w.type('薑黃可以吃嗎', { ...chat, links: ['curcumin'] }); assert.match(x.out, /^💊 不要一起吃\n您在吃抗凝血藥\n薑黃素：不要一起吃\n曾有人吃可邁丁/); assert.match(x.out, /不要自己停/); assert.match(x.out, /幫助很小/);
  assert.doesNotMatch(x.msg.altText, /抗凝血/); // 手機鎖定畫面的通知不能露出吃什麼藥
  x = await w.type('魚油好嗎', chat); assert.match(x.out, /^💊 先問藥師/);
  x = await w.type('納豆紅麴加Q10加薑黃加魚油', chat); assert.match(x.out, /您在吃抗凝血藥、降膽固醇藥/); assert.match(x.out, /還有/);
  x = await w.type('苦瓜好嗎', chat); assert.match(x.out, /沒有查到和您在吃的藥有關的提醒，不代表可以一起吃/); assert.doesNotMatch(x.out, /💊/);
});
test('meds: red lights, black skulls and pictures carry the reminder too', async () => {
  const w = world(); await w.take('blood'); const bad = { level: 'danger', text: '有誇大跡象', reasons: [{ quote: '根治', why: '食品不能宣稱治病' }], steps: ['先不要匯款'], links: ['claims'] };
  let x = await w.type('薑黃七天根治關節炎', bad); assert.match(x.out, /^紅燈/); assert.match(x.out, /您在吃抗凝血藥\n薑黃素：不要一起吃/); assert.match(x.out, /tel:165/); assert.doesNotMatch(decodeURIComponent(x.out.match(/line\.me\S+/)[0]), /抗凝血/);
  x = await w.send({ message: { type: 'image', id: '9' } }, { ...chat, links: ['coq10'] }); assert.match(x.out, /如果有 ?Q10：不要一起吃/);
  x = await w.send({ message: { type: 'image', id: '9' } }, { ...chat, products: ['某某薑黃膠囊'] }); assert.match(x.out, /\n薑黃素：不要一起吃/);
  const { LIST } = await import('../src/alerts.js'); x = await w.type(LIST[0].name + ' 薑黃', chat); assert.match(x.out, /^☠️/); assert.match(x.out, /您在吃抗凝血藥。薑黃素不要一起吃/);
  x = await w.type('Is turmeric good?', { ...chat, text: 'Small benefit', lang: 'en', links: ['curcumin'] }); assert.match(x.out, /Do not take together\nYou take blood thinners\nIf it contains Turmeric|Do not take together\nYou take blood thinners\nIf it contains Curcumin/); assert.doesNotMatch(x.out, /[\u4e00-\u9fff]/);
});
test('meds: the longest reminders still fit one small phone screen', async () => {
  const w = world(); await w.take(...PICK.map(p => p.id)); assert.ok((await w.type('我的藥')).out); const long = { text: '很長'.repeat(99), reasons: Array(3).fill({ quote: '字'.repeat(30), why: '因'.repeat(40) }), steps: Array(3).fill('步'.repeat(40)), products: [], links: ['claims'] };
  for (const level of ['danger', 'caution', 'ok', 'chat']) for (const lang of ['zh', 'en']) for (const t of ['薑黃當歸納豆Q10紅麴', '鈣片、鎂、綜合維他命', '靈芝人參綠茶GABA褪黑激素', '苦瓜']) assert.ok((await w.type(t, { ...long, level, lang })).out);
});
test('meds: other medicines, unknown products and a broken store never read as safe', async () => {
  let w = world(); await w.take('other'); assert.match((await w.type('苦瓜好嗎', chat)).out, /還有吃別的藥，買之前先問藥師/); assert.match((await w.type('某某膠囊好嗎', { ...chat, unknown: true })).out, /沒辦法對照/);
  w = world({ down: true }); assert.match((await w.type('薑黃好嗎', chat)).out, /沒有對照/); assert.match((await w.tap('meds')).out, /打不開/); assert.match((await w.tap('meds:wipe')).out, /打不開/);
  w = world(); assert.match((await w.type('薑黃好嗎', chat)).out, /按選單的「我在吃的藥」/); assert.doesNotMatch((await w.type('葉黃素好嗎', chat)).out, /我在吃的藥/);
});
test('meds: the AI, the counters and groups never learn what anyone takes', async () => {
  const w = world(); await w.take('blood'); await w.type('薑黃可以吃嗎', { ...chat, links: ['curcumin'] }); const ai = w.calls.filter(c => c.u.includes('generativelanguage')); assert.ok(ai.length); for (const c of ai) assert.doesNotMatch(JSON.stringify(c.b.contents), /抗凝血|阿斯匹靈|blood/);
  const keys = w.db.prepare('SELECT key, n FROM counts').all().filter(r => r.key.startsWith('meds')).map(r => r.key).sort(); assert.deepEqual(keys, ['meds:agree', 'meds:hit']);
  const g = { source: { type: 'group', groupId: 'G', userId: 'Uabc' } }; let x = await w.type('照妖鏡 薑黃可以吃嗎', { ...chat, links: ['curcumin'] }, g); assert.match(x.out, /幫助很小/); assert.doesNotMatch(x.out, /您在吃|💊/);
  x = await w.type('照妖鏡 我的藥', chat, g); assert.match(x.out, /單獨問我/); assert.equal(x.ai.length, 0); assert.match((await w.send({ type: 'join', message: undefined, source: { type: 'group' } })).out, /不會說出誰在吃什麼藥/);
});
test('meds: the privacy page says the same things as the code', () => { const t = fs.readFileSync(new URL('../docs/privacy.html', import.meta.url), 'utf8'); assert.ok(t.includes(`超過 ${KEEP} 天`)); for (const x of ['刪除我的資料', '不會交給 AI', '封鎖小幫手', '不給可以嗎']) assert.ok(t.includes(x)); });
test('meds: a refused card is sent as plain text with the same words', () => { assert.ok(spoken({ contents: { header: { contents: [{ type: 'text', text: 'a' }] }, body: { contents: [{ type: 'box', contents: [{ type: 'text', text: 'b' }] }] } } }) === 'a\nb'); });
