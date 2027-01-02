// 種類、搜尋，和用產品名稱查登記成分
import test from 'node:test'; import assert from 'node:assert/strict'; import { createHmac } from 'node:crypto'; import fs from 'node:fs';
import bot from '../src/index.js'; import { height, ROOM } from '../src/card.js';
const { ALL, C, M, GROUPS, LK, SYS, TALK, seek, about, basic } = globalThis.DATA, ADS = globalThis.ADS;
const read = f => fs.readFileSync(new URL('../docs/' + f, import.meta.url), 'utf8');
ADS.load(read('ads.txt')); const db = ADS.loadReg(read('reg.txt'));

test('types: every entry is complete, sourced and short enough to read', () => {
  for (const c of M) {
    for (const k of ['n', 'en', 'one', 'level', 'ev']) assert.ok(c[k], `${c.id} ${k}`);
    assert.ok(c.k instanceof RegExp && c.src.length && c.src.every(s => s.n && /^https:\/\//.test(s.u)) && c.care.length >= 2, c.id);
    assert.ok([...c.one].length <= 36, `${c.id} ${[...c.one].length}`); assert.ok([...c.ev].length <= 75, `${c.id} ev ${[...c.ev].length}`); assert.ok([...c.n].length <= 9, c.id);
    assert.ok(c.care.every(x => [...x].length <= 32), c.id); assert.doesNotMatch(c.one + c.ev + c.care, /undefined|——|→/);
  }
  assert.equal(new Set(ALL.map(c => c.id)).size, ALL.length);
});
test('types: each one is in a group and has words for the page, the voice and the bot', () => {
  const all = new Set(GROUPS.flatMap(g => g[1])); for (const c of ALL) { assert.ok(all.has(c.id), c.id); assert.ok(LK[c.id] && TALK[c.id], c.id); assert.ok(SYS.includes(`\n${c.id}｜`), c.id); }
  for (const id of all) assert.ok(ALL.some(c => c.id === id), id);
});
test('search: names, other names and whole product names lead to the type', () => {
  for (const c of ALL) { assert.equal(seek(c.n)[0]?.id, c.id, c.n); for (const a of (c.a ?? '').split('、').filter(Boolean)) assert.ok(seek(a).some(x => x.id === c.id), a); }
  for (const [q, id] of [['蜂王乳', 'royal-jelly'], ['蜂王', 'royal-jelly'], ['蜂王漿膠囊', 'royal-jelly'], ['維生素c', 'vitamin-c'], ['高麗蔘', 'ginseng'], ['omega-3', 'fish-oil'], ['維骨力', 'glucosamine'], ['某某牌蔓越莓錠', 'cranberry']]) assert.ok(seek(q).some(c => c.id === id), q);
  assert.deepEqual(seek('不存在的東西'), []); assert.deepEqual(seek(' '), []);
});
test('keywords: a message names its types without mixing up look-alikes', () => {
  assert.deepEqual(about('蜂王乳膠囊'), ['royal-jelly']); assert.deepEqual(about('輔酵素Q10'), ['coq10']); assert.deepEqual(about('我搭高鐵去台北'), []); assert.ok(basic('蜂王乳根治失眠').links.includes('royal-jelly'));
});
test('register: finds the product, and only that product', () => {
  const same = q => ADS.findReg(db, q).same;
  assert.deepEqual(same('娘家大紅麴').ids, ['red-yeast-rice']); assert.match(same('娘家大紅麴').claim, /調節血脂/); assert.deepEqual(same('100% 蜂王乳錠').ids, ['royal-jelly']); assert.ok(same('挺立').ids.includes('calcium'));
  for (const q of ['蜂王乳', '魚油', '銀杏膠囊', '甲乙丙牌魚油', '']) assert.equal(same(q), null, q);
  assert.ok(ADS.findReg(db, '善存').near.length > 1); assert.equal(same('善存'), null);
  assert.ok(db.total > 9000); assert.doesNotMatch(read('reg.txt'), /股份有限公司|\d{2}-\d{7}/); // 不放廠商、電話
});

const flat = x => Array.isArray(x) ? x.map(flat).join('') : !x || typeof x !== 'object' ? '' : x.type === 'text' ? x.text + '\n' : flat([x.contents, x.header, x.body]) + (x.action?.uri ? x.action.uri + '\n' : '');
const ASSETS = { fetch: async u => { const p = new URL(u).pathname; return /ads\.txt|reg\.txt/.test(p) ? new Response(read(p.slice(1))) : new Response('', { status: 404 }); } };
const env = { LINE_CHANNEL_SECRET: 's', LINE_CHANNEL_ACCESS_TOKEN: 't', GEMINI_API_KEY: 'g', ASSETS };
async function say(text, ai, source = { type: 'user', userId: 'U' }) {
  let msgs; globalThis.fetch = async (u, o) => { if (String(u).includes('generativelanguage')) return ai ? Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(ai) }] } }] }) : new Response('{}', { status: 429 }); if (String(u).endsWith('/reply')) msgs = JSON.parse(o.body).messages; return Response.json({}); };
  const raw = JSON.stringify({ events: [{ type: 'message', replyToken: 'r', source, message: { type: 'text', id: '1', text } }] }), w = [];
  await bot.fetch(new Request('https://w.test/webhook', { method: 'POST', body: raw, headers: { 'x-line-signature': createHmac('sha256', 's').update(raw).digest('base64') } }), env, { waitUntil: p => w.push(p) });
  await Promise.all(w); if (!msgs) return ''; const b = msgs[0].contents; if (b.type === 'bubble') assert.ok(height(b) <= ROOM, text + ' ' + height(b)); return flat(b);
}
const a = { level: 'caution', text: '要先查清楚', reasons: [{ quote: '顧關節', why: '食品不能說顧關節' }, { quote: '限時優惠', why: '催您快點決定' }], steps: ['先不要急著買', '問藥師'], links: ['claims'], products: ['挺立'], unknown: true, lang: 'zh' };
test('bot: a product the AI does not know is explained from the register', async () => {
  const t = await say('挺立顧關節，限時優惠', a); assert.match(t, /黃燈/); assert.match(t, /主要成分是/); assert.match(t, /政府登記的「挺立全方位綜合錠」/); assert.match(t, /有登記不代表有效/); assert.doesNotMatch(t, /不認識/);
  const en = await say('Is Caltrate good? 挺立', { ...a, lang: 'en', text: 'x', reasons: [], steps: [] }); assert.match(en, /Its main ingredient: /); assert.match(en, /does not mean it works/);
});
test('bot: when nobody knows the product it says so and asks for the label', async () => {
  const t = await say('甲乙丙神奇飲好嗎', { ...a, level: 'chat', reasons: [], steps: [], products: ['甲乙丙神奇飲'] }); assert.match(t, /我不認識這個產品/); assert.match(t, /拍包裝背面的成分/); assert.match(t, /#ads/);
  assert.match(await say('善存好嗎', { ...a, level: 'chat', reasons: [], steps: [], products: ['善存'] }), /名稱很像的登記產品/);
});
test('bot: a red light keeps its own words, and a known ingredient keeps the AI answer', async () => {
  const red = await say('挺立根治關節炎，先匯款', { ...a, level: 'danger', text: '說能治病，還要先匯錢' }); assert.match(red, /說能治病，還要先匯錢/); assert.match(red, /tel:165/);
  const t = await say('蜂王乳有用嗎', { ...a, level: 'chat', text: '研究很少，沒有證明能治病。', reasons: [], steps: [], products: [], unknown: false, links: ['royal-jelly', 'made-up'] }); assert.match(t, /研究很少/); assert.match(t, /#royal-jelly/); assert.doesNotMatch(t, /made-up|不認識/);
});
test('bot: the register still answers when the AI is down, and groups stay one short card', async () => {
  assert.match(await say('人參精萃膠囊', null), /核准的功效：免疫調節/);
  assert.match(await say('照妖鏡，挺立好嗎', a, { type: 'group', groupId: 'G', userId: 'U' }), /主要成分是/);
});
test('page: looking up a product returns its registered ingredients', async () => {
  const r = await bot.fetch(new Request('https://w.test/ads', { method: 'POST', body: '娘家大紅麴' }), env, {}), x = await r.json(); assert.deepEqual(x.reg.ids, ['red-yeast-rice']); assert.equal(x.vague, false); assert.equal(x.alert, null);
});
