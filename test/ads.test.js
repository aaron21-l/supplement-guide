import test from 'node:test'; import assert from 'node:assert/strict'; import { createHmac } from 'node:crypto'; import fs from 'node:fs';
import bot from '../src/index.js'; import { height, ROOM } from '../src/card.js'; import { alert, LIST, WHAT } from '../src/alerts.js';
const { norm, load, find, names } = globalThis.ADS;
// 前三筆是食藥署查詢網站上的真實紀錄；「甲乙丙」是假的品牌，只用來測試
const ROWS = [['優維特 VITA 維他命B1 50mg 高劑量 含鈣配方 硫胺素 錠狀 哺乳女性 修復神經 合利他命 解除疲勞 必需維生素', '20261231', '臺東縣衛生局', 1], ['美國原裝進口 VitalBulk 色胺酸（Tryptophan） 500mg 幫助入睡 安眠 抗焦慮 憂鬱 抑鬱 舒壓', '20261231', '臺東縣衛生局', 1], ['COO+3 大腦/眼睛/心臟血管/戒斷問題 專用組', '20261231', '臺東縣衛生局', 1], ['甲乙丙牌黃金葉黃素膠囊', '20250301', '臺北市政府衛生局', 3], ['甲乙丙牌黃金葉黃素膠囊60粒', '20260401', '臺北市政府衛生局', 2], ['陳年牌葉黃素', '20150401', '臺北市政府衛生局', 1]];
const file = `ads\t20261231\t${ROWS.length}\t\n` + ROWS.map(([n, ...r]) => [norm(n), n, ...r].join('\t')).join('\n') + '\n', db = load(file);
const level = q => { const x = find(db, q); return x.same.length ? 'same' : x.near.length ? 'near' : 'none'; };
test('ads: brand and kind must both match before it counts as the same product', () => {
  for (const q of ['優維特維他命B1', '優維特 VITA 維他命 b1 50mg', 'VitalBulk 色胺酸', 'COO+3', 'coo+3 專用組', '甲乙丙牌黃金葉黃素']) assert.equal(level(q), 'same', q);
  for (const q of ['優維特維他命B12', '優維特', '甲乙丙牌魚油', '甲乙丙牌', '甲乙丙牌兒童葉黃素', '陳年牌葉黃素']) assert.equal(level(q), 'near', q);
  for (const q of ['維他命B1 50mg', '解除疲勞', '葉黃素', '色胺酸', '美國原裝進口 魚油', 'Vital', 'vita', '膠囊', '', 'b1', '善存葉黃素', '小綠人', '謝謝']) assert.equal(level(q), 'none', q);
});
test('ads: names can be picked out of a question', () => { assert.ok(names('請問「優維特 維他命B1」可以吃嗎？').includes('優維特 維他命B1')); assert.ok(names('幫我查COO+3好嗎').includes('COO+3')); });

const ASSETS = { fetch: async u => String(u).endsWith('ads.txt') ? new Response(file) : new Response('', { status: 404 }) };
const env = { LINE_CHANNEL_SECRET: 's', LINE_CHANNEL_ACCESS_TOKEN: 't', GEMINI_API_KEY: 'g', ASSETS };
const flat = x => Array.isArray(x) ? x.map(flat).join('') : !x || typeof x !== 'object' ? '' : x.type === 'text' ? x.text + '\n' : flat([x.contents, x.header, x.body]) + (x.action ? (x.action.uri ?? x.action.data) + '\n' : '');
async function send(ev, a, e = env) {
  const calls = []; globalThis.fetch = async (u, o) => { u = String(u); calls.push(u); if (u.includes('generativelanguage')) return a ? Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(a) }] } }] }) : new Response('{}', { status: 429 }); if (u.includes('/content')) return new Response(new Uint8Array([1]), { headers: { 'content-type': 'image/jpeg' } }); if (u.endsWith('/reply')) calls.msgs = JSON.parse(o.body).messages; return Response.json({}); };
  const raw = JSON.stringify({ events: [{ type: 'message', replyToken: 'r', source: { type: 'user', userId: 'U' }, ...ev }] }), w = [];
  await bot.fetch(new Request('https://w.test/webhook', { method: 'POST', body: raw, headers: { 'x-line-signature': createHmac('sha256', 's').update(raw).digest('base64') } }), e, { waitUntil: p => w.push(p) });
  await Promise.all(w); return { msgs: calls.msgs, out: calls.msgs && decodeURIComponent(flat(calls.msgs[0].contents)) };
}
const msg = text => ({ message: { type: 'text', id: '1', text } }), ans = { level: 'chat', text: '一般人不用天天吃', reasons: [], steps: [], links: ['lutein'], products: [], lang: 'zh' };
test('ads: a penalised product gets the black skull card, whatever the AI thinks', async () => {
  for (const [ev, a] of [[msg('優維特維他命B1好嗎'), { ...ans, products: ['優維特維他命B1'] }], [{ message: { type: 'image', id: '9' } }, { ...ans, level: 'ok', products: ['甲乙丙牌黃金葉黃素膠囊'] }], [msg('甲乙丙牌黃金葉黃素好嗎'), null]]) {
    const { msgs, out } = await send(ev, a), b = msgs[0].contents; assert.match(out, /☠️ 廣告被政府罰過/); assert.match(out, /民國 11\d 年/); assert.match(out, /不代表產品有毒/); assert.match(out, /#ads=/); assert.equal(b.header.backgroundColor, '#111111'); assert.ok(height(b) <= ROOM, height(b)); assert.doesNotMatch(out, /查看附近藥局/); assert.equal(msgs[1].originalContentUrl, 'https://w.test/audio/caution.mp3');
  }
  assert.match((await send({ message: { type: 'image', id: '9' } }, { ...ans, products: ['甲乙丙牌黃金葉黃素'] })).out, /民國 115 年 4 月 1 日，臺北市政府衛生局。一共 5 筆/);
});
test('ads: the longest record and AI text still fit one screen, in Chinese and English', async () => { const big = { ...ans, text: '很長的字'.repeat(40), products: ['VitalBulk 色胺酸'] }; for (const lang of ['zh', 'en']) { const { msgs } = await send(msg('VitalBulk 色胺酸 好嗎'), { ...big, lang }); assert.ok(height(msgs[0].contents) <= ROOM, lang + height(msgs[0].contents)); } });
test('ads: a similar name only adds one line, and no match never says it is safe', async () => { const near = await send(msg('甲乙丙牌魚油好嗎'), { ...ans, products: ['甲乙丙牌魚油'] }); assert.doesNotMatch(near.out, /☠️/); assert.match(near.out, /處罰紀錄，有 2 筆/); assert.ok(height(near.msgs[0].contents) <= ROOM); for (const t of ['魚油好嗎', '小綠人標章是什麼', '謝謝', '早安']) assert.doesNotMatch((await send(msg(t), ans)).out, /☠️|處罰紀錄/, t); });
test('ads: in a group, family chat stays silent but an ad for a penalised product speaks up', async () => { const g = t => ({ source: { type: 'group', groupId: 'G' }, ...msg(t) }); assert.equal((await send(g('我早上吃了優維特維他命B1'), ans)).msgs, undefined); assert.match((await send(g('優維特維他命B1 特價 990 元，快加賴訂購'), { ...ans, products: ['優維特維他命B1'] })).out, /☠️/); });
test('ads: without the record file everything works as before', async () => { const { out } = await send(msg('優維特維他命B1好嗎'), ans, { ...env, ASSETS: undefined }); assert.match(out, /不用天天吃/); assert.doesNotMatch(out, /☠️/); });
const ask = async (q, e = env) => bot.fetch(new Request('https://w.test/ads', { method: 'POST', body: q }), e, {});
test('ads: the page can look up a name, and is told when a word is too broad', async () => { const x = await (await ask('甲乙丙牌黃金葉黃素')).json(); assert.equal(x.same.length, 2); assert.equal(x.until, '20261231'); assert.equal((await (await ask('葉黃素')).json()).vague, true); assert.equal((await ask('x', { ...env, ASSETS: undefined })).status, 503); });
// 正式的資料檔
const real = load(fs.readFileSync(new URL('../docs/ads.txt', import.meta.url), 'utf8'));
test('ads: the real file is complete, has no seller column and finds known records', () => {
  const lines = real.body.trim().split('\n'); assert.equal(lines.length, real.total); assert.ok(real.total > 15000); assert.match(real.until, /^20\d{6}$/);
  for (const l of lines) { const f = l.split('\t'); assert.equal(f.length, 5, l); assert.match(f[2], /^20\d{6}$/); assert.match(f[3], /衛生|食品藥物管理|食藥署/, l); }
  for (const q of ['聚安堂納豆紅麴', '大研生醫 1000 億益生菌']) assert.ok(find(real, q).same.length, q);
  for (const q of ['魚油', '維他命C', '感冒藥', '小綠人', '普拿疼', '紅麴和降膽固醇藥可以一起吃嗎', 'Life Extension 還原型 Q10', '船井']) assert.equal(find(real, q).same.length, 0, q);
});

// 產品本身有問題（src/alerts.js）
test('alerts: every entry has a real date, a known finding, an official link and no duplicate name', () => {
  const seen = new Set(); assert.ok(LIST.length > 200);
  for (const x of LIST) {
    assert.match(x.date, /^20[0-2]\d(0[1-9]|1[0-2])([0-2]\d|3[01])$/, x.name); assert.ok(x.date <= '20270102', x.name); assert.ok(x.what.some(w => w !== '?') && x.what.every(w => w === '?' || WHAT[w]), x.name);
    assert.match(x.link, /^https:\/\/(www\.mohw\.gov\.tw|dep\.mohw\.gov\.tw|www\.info\.gov\.hk|www\.fda\.gov)\//);
    for (const k of new Set(x.keys)) { assert.ok(!seen.has(k), k); seen.add(k); assert.ok(k.replace(/ /g, '').length >= 3, k); }
    assert.equal(alert(x.name)?.name, x.name);
  }
});
test('alerts: the full brand name must be there, so generic words and other brands are not blamed', () => {
  for (const [q, n] of [['請問 ARTRI  KING 可以吃嗎', 'Artri King'], ['阿嬤買了全蠍筋骨通', '全蝎筋骨通'], ['長城清肺抑火片', '長城牌清肺抑火片'], ['美容院线速效减肥胶囊', '美容院線速效減肥膠囊'], ['牛頭牌通血丸', '牛頭牌通血丸']]) assert.equal(alert(q)?.name, n, q);
  for (const q of ['清肺抑火片', '追風透骨丸', '銀翹解毒片', '通血丸', '龍角散', 'red bull', 'vitality', 'ultra bonus', 'pain relief', '減肥膠囊', '東革阿里', '膝蓋痛怎麼辦', '維骨力', '百痛', '', undefined]) assert.equal(alert(q), null, String(q));
});
test('alerts: a dangerous product gets its own wording, source and date, and wins over a fined ad', async () => {
  const a = await send(msg('Artri King 好嗎'), { ...ans, products: ['Artri King'] }); assert.match(a.out, /☠️ 政府警告過|☠️ 政府說：不要用/); assert.match(a.out, /民國 111 年 4 月 20 日，美國 FDA公布/); assert.match(a.out, /fda\.gov/); assert.match(a.out, /tel:1919/); assert.doesNotMatch(a.out, /罰的是廣告|查看附近藥局/);
  const b = await send({ message: { type: 'image', id: '9' } }, { ...ans, products: ['麥華黃靈草丸', '甲乙丙牌黃金葉黃素'] }); assert.match(b.out, /☠️ 政府說：不要用/); assert.match(b.out, /驗出：止痛藥、類固醇。民國 115 年 12 月 22 日，香港衞生署公布/); assert.match(b.out, /怎麼停/); assert.doesNotMatch(b.out, /廣告被政府罰過/);
  assert.match((await send(msg('全蠍筋骨通有效嗎'), null)).out, /☠️ 政府警告過這個產品/); // AI 不能用、紀錄檔讀不到時也要能提醒
  assert.match((await send(msg('全蠍筋骨通有效嗎'), ans, { ...env, ASSETS: undefined })).out, /可能含有：止痛藥、類固醇/);
  const g = t => ({ source: { type: 'group', groupId: 'G' }, ...msg(t) }); assert.match((await send(g('Artri King 特價 990 元，快加賴訂購'), ans)).out, /☠️/);
  assert.match((await send(msg('Is Artri King safe?'), { ...ans, lang: 'en', text: 'x' })).out, /US FDA 2022\/04\/20/);
});
test('alerts: every card fits one phone screen in Chinese and English', async () => {
  for (const x of LIST) for (const lang of ['zh', 'en']) { const { msgs, out } = await send(msg(x.name), { ...ans, lang, text: '很長的字'.repeat(30) }); assert.match(out, /☠️/, x.name); assert.ok(height(msgs[0].contents) <= ROOM, `${x.name} ${lang} ${height(msgs[0].contents)}`); }
});
test('alerts: the page gets the alert too, even for a name with no fined ad', async () => { const x = await (await ask('百痛敵2X')).json(); assert.equal(x.alert.name, '百痛敵2X'); assert.equal(x.vague, false); assert.deepEqual(x.same, []); assert.equal((await (await ask('甲乙丙牌黃金葉黃素')).json()).alert, null); });
test('ads: names from city lists are in the real file, and a month without a day reads well', () => { for (const q of ['睡眠邱比特', '戰慎唐膠囊', '原輔堂立順芯', '神農太醫堂千金方加味排毒祛濕飲']) assert.ok(find(real, q).same.length, q); assert.equal(globalThis.ADS.when('20251200'), '民國 114 年 12 月'); });
