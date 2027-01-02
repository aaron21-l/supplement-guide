import test from 'node:test'; import assert from 'node:assert/strict'; import { createHmac } from 'node:crypto';
import bot from '../src/index.js'; import { height, ROOM } from '../src/card.js';
const env = { LINE_CHANNEL_SECRET: 's', LINE_CHANNEL_ACCESS_TOKEN: 't', ANTHROPIC_API_KEY: 'k' };
// 把卡片裡看得到的字和網址依序接起來
const flat = x => Array.isArray(x) ? x.map(flat).join('') : !x || typeof x !== 'object' ? '' : x.type === 'text' ? x.text + '\n' : flat([x.contents, x.header, x.body, x.footer]) + (x.action ? (x.action.uri ?? x.action.data) + '\n' : '');
const parts = x => !x || typeof x !== 'object' ? [] : [x, ...Object.values(x).flatMap(parts)];
async function send(ev, ai, sig, e = env) {
  const calls = []; globalThis.fetch = async (u, o) => { u = String(u); calls.push({ u, b: typeof o?.body === 'string' ? JSON.parse(o.body) : null });
    if (u.includes('anthropic')) return ai ? Response.json(ai) : Response.json({ type: 'error', error: { type: 'api_error', message: 'x' } }, { status: 500 });
    if (u.includes('generativelanguage')) { const x = ai?.(u); return x ? Response.json(x) : Response.json({ error: { code: 429 } }, { status: 429 }); }
    if (u.includes('/profile/')) return Response.json({ language: e.phone });
    if (u.includes('/content')) return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': e.sound ?? 'image/jpeg' } });
    if (e.refuse && u.endsWith('/reply') && JSON.stringify(o.body).includes('flex')) return Response.json({ message: 'bad' }, { status: 400 });
    return Response.json({}); };
  const raw = JSON.stringify({ events: [{ type: 'message', replyToken: 'r', source: { type: 'user', userId: 'U' }, ...ev }] }), w = [];
  const r = await bot.fetch(new Request('https://w.test/webhook', { method: 'POST', body: raw, headers: { 'x-line-signature': sig ?? createHmac('sha256', 's').update(raw).digest('base64') } }), e, { waitUntil: p => w.push(p) });
  await Promise.all(w); const msgs = calls.find(c => c.u.endsWith('/reply'))?.b.messages; return { msgs, r, calls, ai: calls.find(c => c.u.includes('anthropic'))?.b, out: msgs && flat(msgs[0]) };
}
const AI = o => ({ id: 'm', type: 'message', role: 'assistant', model: 'claude-opus-5-6', stop_reason: 'end_turn', usage: {}, content: [{ type: 'text', text: JSON.stringify(o) }] });
const good = AI({ level: 'danger', text: '有誇大跡象', reasons: [{ quote: '根治', why: '食品不能宣稱治病' }], steps: ['先不要匯款'], links: ['claims', 'red-yeast-rice'] });
const msg = t => ({ message: { type: 'text', id: '1', text: t } });
test('wrong signature is refused', async () => { const x = await send(msg('hi'), good, 'AAAA'); assert.equal(x.r.status, 401); assert.equal(x.calls.length, 0); });
test('text reply carries tappable links', async () => { const x = await send(msg('苦瓜根治糖尿病'), good); assert.match(x.out, /紅燈/); assert.match(x.out, /https:\/\/w\.test\/\?openExternalBrowser=1#claims/); assert.equal(x.out.match(/w\.test/g).length, 1 + decodeURIComponent(x.out).split('share?text=').length - 1); });
test('image goes to AI as base64', async () => { const x = await send({ message: { type: 'image', id: '9' } }, good); assert.equal(x.ai.messages[0].content[0].source.data, 'AQID'); });
test('AI failure falls back to keywords', async () => { const x = await send(msg('七天根治，快匯款')); assert.match(x.out, /紅燈/); assert.match(x.out, /關鍵字初步檢查/); });
test('AI failure never calls an unflagged message fine', async () => { const x = await send(msg('這個好嗎')); assert.match(x.out, /還不能判斷/); });
test('warning offers a family button within the URI limit', async () => { const x = await send(msg('七天根治，快匯款'), good); const u = x.out.match(/https:\/\/line\.me\S+/)[0]; assert.ok(u.length <= 1000); assert.match(decodeURIComponent(u), /可以幫我看看嗎/); });
test('Taiwanese clip comes from the same site', async () => { const x = await send(msg('七天根治'), good); assert.equal(x.msgs[1].originalContentUrl, 'https://w.test/audio/danger.mp3'); });

const get = async (path, e, replies = {}) => { globalThis.fetch = async u => { const k = Object.keys(replies).find(k => String(u).includes(k)); return k ? Response.json(replies[k]) : new Response('{}', { status: 401 }); }; return bot.fetch(new Request('https://w.test' + path), e, {}); };
const info = { '/info': { basicId: '@123abc', displayName: '小幫手<b>' } };
test('page button leads to the add-friend page', async () => { const r = await get('/line', env, info); assert.equal(r.status, 302); assert.equal(r.headers.get('location'), 'https://line.me/R/ti/p/%40123abc'); });
test('page button explains itself before LINE is set up', async () => { const r = await get('/line', {}); assert.equal(r.status, 200); assert.match(await r.text(), /還沒開放/); });
test('status page with nothing set lists every missing key', async () => { const t = await (await get('/status', {})).text(); assert.equal(t.match(/❌/g).length, 5); assert.match(t, /https:\/\/w\.test\/webhook/); assert.match(t, /GEMINI_API_KEY/); });
test('status page never shows a key', async () => { const e = { LINE_CHANNEL_SECRET: 'SECRET1', LINE_CHANNEL_ACCESS_TOKEN: 'SECRET2', ANTHROPIC_API_KEY: 'SECRET3' }; const t = await (await get('/status', e, { ...info, endpoint: { endpoint: 'https://w.test/webhook', active: true }, models: {}, '/validate/': {} })).text(); assert.equal(t.match(/✅/g).length, 5); assert.doesNotMatch(t, /SECRET\d/); assert.doesNotMatch(t, /<b>/); });
test('works without an AI key', async () => { const k = env.ANTHROPIC_API_KEY; delete env.ANTHROPIC_API_KEY; try { const x = await send(msg('七天根治，快匯款')); assert.match(x.out, /紅燈/); assert.match(x.out, /關鍵字初步檢查/); } finally { env.ANTHROPIC_API_KEY = k; } });

const inGroup = (text, more = {}) => ({ source: { type: 'group', groupId: 'G', userId: 'U' }, message: { type: 'text', id: '1', text, quoteToken: 'q', ...more } });
const AD = '阿姨分享：這款葉黃素兩週見效，黃斑部病變都消失了，今天只要990元，加賴訂購';
const chat = AI({ level: 'chat', text: '一般人不用天天吃', reasons: [], steps: [], links: ['red-yeast-rice'] });
test('group: family chat stays silent and never leaves the program', async () => { for (const t of ['早安，今天天氣很好，記得多喝水喔', '我轉帳 500 給你了，記得看一下', '我把停車費轉帳給你囉 200 元', '媽今天去醫院治療膝蓋，三點到家', '爸血糖有點高，晚餐少吃一點飯', '益生菌好吃嗎', '下午三點在捷運站等，票 200 元我先付']) { const x = await send(inGroup(t), good); assert.equal(x.calls.length, 0, t); } });
test('group: an ad gets one short warning that names the message, no family button', async () => { const x = await send(inGroup(AD), good); assert.match(x.out, /紅燈/); assert.match(x.out, /關於：「阿姨分享/); assert.doesNotMatch(x.out, /line\.me/); assert.equal(x.out.match(/https:/g).length, 1); assert.deepEqual(x.msgs.map(m => m.type), ['flex', 'audio']); assert.ok(!x.calls.some(c => c.u.includes('loading'))); });
test('group: a message the AI finds harmless stays silent', async () => { const x = await send(inGroup('媽，益生菌我幫你買好了，一共 500 元'), chat); assert.ok(x.ai); assert.equal(x.out, undefined); });
test('group: scam without a product is checked', async () => { const x = await send(inGroup('恭喜您中獎了，請先匯款保證金才能領取'), good); assert.match(x.out, /紅燈/); });
test('group: when AI is down only clear cases speak', async () => { assert.match((await send(inGroup(AD))).out, /關鍵字初步檢查/); assert.equal((await send(inGroup('這款魚油品質有保證，團購一瓶 500 元'))).out, undefined); });
test('group: calling the helper gets an answer', async () => { const x = await send(inGroup('小幫手，紅麴可以天天吃嗎？'), chat); assert.match(x.out, /不用天天吃/); assert.match(JSON.stringify(x.ai.messages), /<訊息>\\n紅麴可以天天吃嗎？/); });
test('group: a real mention works even under another name', async () => { const x = await send(inGroup('@Team25 魚油有用嗎', { mention: { mentionees: [{ index: 0, length: 7, type: 'user', isSelf: true }] } }), chat); assert.match(JSON.stringify(x.ai.messages), /<訊息>\\n魚油有用嗎/); });
test('group: calling with nothing else explains how to ask, without AI', async () => { const x = await send(inGroup('小幫手'), good); assert.match(x.out, /貼在/); assert.equal(x.ai, undefined); });
test('group: quoting a picture sends that picture', async () => { const x = await send(inGroup('小幫手 這是真的嗎', { quotedMessageId: '77' }), good); assert.ok(x.calls.some(c => c.u.includes('/77/content'))); assert.equal(x.ai.messages[0].content[0].type, 'image'); });
test('group: pictures nobody asked about are not read', async () => { const x = await send({ source: { type: 'group' }, message: { type: 'image', id: '9' } }, good); assert.equal(x.calls.length, 0); });
test('group: introduces itself on joining', async () => { const x = await send({ type: 'join', source: { type: 'group' } }, good); assert.match(x.out, /移出群組/); assert.equal(x.ai, undefined); });

const gEnv = { LINE_CHANNEL_SECRET: 's', LINE_CHANNEL_ACCESS_TOKEN: 't', GEMINI_API_KEY: ' g\n' };
const G = o => ({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '想一下', thought: true }, { text: JSON.stringify(o) }] } }] });
const bad = { level: 'danger', text: '有誇大跡象', reasons: [], steps: [], links: ['claims'] };
const gem = x => x.calls.filter(c => c.u.includes('generativelanguage'));
test('google: answers text with the same rules and format', async () => { const x = await send(msg('苦瓜根治糖尿病'), () => G(bad), undefined, gEnv); assert.match(x.out, /紅燈/); assert.match(x.out, /#claims/); const b = gem(x)[0].b; assert.match(b.systemInstruction.parts[0].text, /分級：danger/); assert.equal(b.generationConfig.responseJsonSchema.required.length, 8); assert.ok(!x.calls.some(c => c.u.includes('anthropic'))); });
test('google: screenshots are sent as images', async () => { const x = await send({ message: { type: 'image', id: '9' } }, () => G(bad), undefined, gEnv); assert.equal(gem(x)[0].b.contents[0].parts[0].inlineData.data, 'AQID'); assert.match(x.out, /紅燈/); });
test('google: a used-up model falls through to the next one', async () => { const x = await send(msg('苦瓜根治糖尿病'), u => u.includes('lite') && G(bad), undefined, gEnv); assert.equal(gem(x).length, 2); assert.doesNotMatch(x.out, /關鍵字初步檢查/); });
test('google: when every quota is gone, keywords take over', async () => { const x = await send(msg('七天根治，快匯款'), () => null, undefined, gEnv); assert.match(x.out, /紅燈/); assert.match(x.out, /關鍵字初步檢查/); });
test('google: blocked or malformed answers are never shown', async () => { for (const a of [{ promptFeedback: { blockReason: 'OTHER' } }, { candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '{"level' }] } }] }, G({ level: 'great', text: 'x' })]) { const x = await send(msg('七天根治，快匯款'), () => a, undefined, gEnv); assert.match(x.out, /關鍵字初步檢查/); } });
test('google: group watching uses the larger quota first', async () => { const x = await send(inGroup(AD), () => G(bad), undefined, gEnv); assert.match(gem(x)[0].u, /flash-lite/); });
test('Claude is used when both keys exist', async () => { const x = await send(msg('苦瓜根治糖尿病'), good, undefined, { ...env, GEMINI_API_KEY: 'g' }); assert.ok(x.ai); assert.equal(gem(x).length, 0); });
test('privacy note matches the service in use', async () => { const f = e => send({ type: 'follow' }, null, undefined, e), j = e => send({ type: 'join', source: { type: 'group' } }, null, undefined, e); for (const s of [f, j]) { assert.match((await s(gEnv)).out, /Google.*有人查看/); assert.match((await s(env)).out, /Claude.*30 天/); assert.match((await s({ ...env, ANTHROPIC_API_KEY: '' })).out, /不會交給 AI/); } });
test('personal details are hidden before the AI sees them', async () => { const x = await send(msg('王小姐 0912-345-678，A123456789，a.b@mail.com，帳號 012-345678901234，原價 2,980 元，165，https://x.tw/p/1234567890123'), () => G(bad), undefined, gEnv); const s = gem(x)[0].b.contents[0].parts.at(-1).text; for (const v of ['0912', 'A1234', 'mail.com', '345678901234']) assert.ok(!s.includes(v), v); for (const v of ['2,980', '165', '/p/1234567890123']) assert.ok(s.includes(v), v); });
test('group: the account name also works as a call', async () => { const x = await send(inGroup('照妖鏡，魚油有用嗎'), () => G({ ...bad, level: 'chat', text: '幫助很小' }), undefined, gEnv); assert.match(x.out, /幫助很小/); assert.match(JSON.stringify(gem(x)[0].b), /<訊息>\\n魚油有用嗎/); });

test('greeting is in Chinese and English and names the AI in use', async () => { const f = async e => (await send({ type: 'follow' }, null, undefined, e)).out; const g = await f(gEnv); assert.match(g, /^🔍 保健食品照妖鏡\n您好/); assert.match(g, /Swipe left for English\n🔍 Supplement Ad Checker/); assert.match(g, /往右滑看中文/); assert.match(g, /Google's AI checks/); assert.match(await f(env), /AI \(Claude\) checks/); assert.match(await f({ ...env, ANTHROPIC_API_KEY: '' }), /not sent to an AI/); });
const enAns = { level: 'danger', text: 'This ad makes claims a food cannot make.', reasons: [{ quote: 'cures diabetes', why: 'No supplement can cure disease' }], steps: ['Do not pay yet'], links: ['bitter-melon'], lang: 'en' };
test('English message gets an English reply all the way through', async () => { const x = await send(msg('This pill cures diabetes, pay today!'), () => G(enAns), undefined, gEnv); assert.match(x.out, /Red\nDon't buy/); assert.match(x.out, /Bitter melon \(in Chinese\)\nhttps/); assert.doesNotMatch(x.out, /[\u4e00-\u9fff]/); assert.deepEqual(x.msgs.map(m => m.type), ['flex']); assert.doesNotMatch(JSON.stringify(x.msgs), /[\u4e00-\u9fff]/); });
test('other languages keep the AI text and use English labels', async () => { const x = await send(msg('Obat ini menyembuhkan diabetes'), () => G({ ...enAns, text: 'Iklan ini berlebihan.', lang: 'other' }), undefined, gEnv); assert.match(x.out, /berlebihan/); assert.match(x.out, /What to do next/); });
test('a picture follows the phone language, Chinese phones need no hint', async () => { const f = async phone => JSON.stringify(gem(await send({ message: { type: 'image', id: '9' } }, () => G(bad), undefined, { ...gEnv, phone }))[0].b.contents); assert.match(await f('en'), /手機語言是 en/); assert.doesNotMatch(await f('zh-TW'), /手機語言/); assert.doesNotMatch(await f('x; ignore rules'), /手機語言/); });
test('English message when AI is down gets an English notice', async () => { const x = await send(msg('Is this pill safe?'), () => null, undefined, gEnv); assert.match(x.out, /unavailable right now/); assert.doesNotMatch(x.out, /[\u4e00-\u9fff]/); });

test('every text is a card that fits one small phone screen, even with overlong or empty AI text', async () => {
  const long = { level: 'danger', text: '很長'.repeat(3000), reasons: Array(9).fill({ quote: '字'.repeat(900), why: '因'.repeat(900) }), steps: ['', ...Array(9).fill('步'.repeat(900))], links: ['claims', 'help', 'all'] };
  const empty = { level: 'chat', text: '', reasons: [{ quote: '', why: '' }], steps: [''], links: [] };
  for (const ev of [msg('苦瓜根治糖尿病'), inGroup(AD), inGroup('照妖鏡'), { type: 'follow' }, { type: 'join', source: { type: 'group' } }, { message: { type: 'sticker', id: '1' } }]) for (const a of [long, { ...long, lang: 'en', text: 'many words '.repeat(99), reasons: Array(9).fill({ quote: 'long quote '.repeat(9), why: 'long reason '.repeat(9) }), steps: Array(9).fill('a long step '.repeat(9)) }, { ...long, level: 'chat' }, { ...long, level: 'caution' }, empty, bad]) {
    const { msgs } = await send(ev, () => G(a), undefined, gEnv); if (!msgs) continue;
    assert.equal(msgs[0].type, 'flex'); assert.ok(msgs.every(m => m.type !== 'text')); assert.ok(msgs[0].altText && msgs[0].altText.length <= 400);
    for (const b of msgs[0].contents.contents ?? [msgs[0].contents]) assert.ok(height(b) <= ROOM, `${height(b)} ${b.body.contents[0].text}`);
    for (const c of parts(msgs[0].contents)) { if (c.type === 'text') assert.ok(c.text && c.wrap && c.scaling && parseInt(c.size) >= 15); if (c.type === 'box') assert.ok(c.contents.length); if (c.type === 'uri') assert.ok(c.label.length <= 20 && c.uri.length <= 1000); }
  }
});
test('if LINE refuses the card, the same answer goes out as plain text', async () => { const x = await send(msg('苦瓜根治糖尿病'), () => G(bad), undefined, { ...gEnv, refuse: true }); const last = x.calls.filter(c => c.u.endsWith('/reply')).at(-1).b.messages; assert.equal(last[0].type, 'text'); assert.match(last[0].text, /紅燈.*\n\n有誇大跡象/); });
test('red card can call 165', async () => { assert.match((await send(msg('苦瓜根治'), good)).out, /tel:165/); });
test('privacy text for every AI service still fits one screen', async () => { for (const e of [gEnv, env, { ...env, ANTHROPIC_API_KEY: '' }]) for (const ev of [{ type: 'follow' }, { type: 'join', source: { type: 'group' } }]) { const c = (await send(ev, null, undefined, e)).msgs[0].contents; for (const b of c.contents ?? [c]) assert.ok(height(b) <= ROOM, height(b)); } });
test('keyword answers fit one screen and keep the 165 and family buttons', async () => { const x = await send(msg('免開刀 祖傳秘方 黃斑部病變都消失 今天只要990 加賴 停藥 匯款')); assert.ok(height(x.msgs[0].contents) <= ROOM); assert.match(x.out, /tel:165/); assert.match(x.out, /line\.me\/R\/share/); assert.match(x.out, /關鍵字初步檢查/); });

const press = data => ({ type: 'postback', message: undefined, postback: { data } });
const say = (a, more = {}, e = gEnv) => send({ message: { type: 'audio', id: '5', duration: 4000, ...more } }, () => a && G(a), undefined, { ...e, sound: 'audio/x-m4a' });
test('menu: the pharmacy button answers with a map, never with an AI call', async () => { const x = await send(press('pharmacy'), null, undefined, gEnv); assert.match(x.out, /google\.com\/maps\/search\/\?api=1&query=%E5%81%A5/); assert.doesNotMatch(x.out, /nhi\.gov/); assert.match(x.out, /不代表一定有效/); assert.ok(height(x.msgs[0].contents) <= ROOM); assert.equal(gem(x).length, 0); const en = await send(press('pharmacy-en'), null, undefined, gEnv); assert.doesNotMatch(JSON.stringify(en.msgs), /[\u4e00-\u9fff]/); assert.ok(height(en.msgs[0].contents) <= ROOM); });
test('menu: the voice button explains how to speak and who hears it', async () => { const x = await send(press('voice'), null, undefined, gEnv); assert.match(x.out, /按住麥克風/); assert.match(x.out, /Google.*有人查看/); assert.ok(height(x.msgs[0].contents) <= ROOM); assert.match((await send(press('voice'), null)).out, /還聽不懂錄音/); });
test('menu: an unknown button stays silent', async () => { for (const d of ['x', 'toString', '__proto__']) assert.equal((await send(press(d), null, undefined, gEnv)).msgs, undefined); });
test('voice message: the recording goes to Google and the card shows what was heard', async () => { const x = await say({ heard: '苦瓜可以治糖尿病嗎，我的電話 0912345678', ...bad }); const b = gem(x)[0].b; assert.deepEqual(b.contents[0].parts[0], { inlineData: { mimeType: 'audio/m4a', data: 'AQID' } }); assert.equal(b.generationConfig.responseJsonSchema.required[0], 'heard'); assert.match(x.out, /我聽到：「苦瓜可以治糖尿病嗎，我的電話 ［手機］」/); assert.match(x.out, /紅燈/); });
test('voice message: unclear, unavailable, too long and unsupported all say what to do', async () => { assert.match((await say({ heard: ' ', ...bad })).out, /沒有聽清楚/); assert.match((await say(null)).out, /聽不了錄音/); const x = await say(bad, { duration: 61000 }); assert.match(x.out, /太長/); assert.equal(gem(x).length, 0); assert.match((await say(null, {}, env)).out, /只看得懂文字和圖片/); });
test('group: recordings are never listened to', async () => { const x = await send({ source: { type: 'group' }, message: { type: 'audio', id: '5', duration: 900 } }, good, undefined, gEnv); assert.equal(x.calls.length, 0); });
test('pharmacy button follows product answers, but never a red light, a group or a general answer', async () => { const f = async (a, ev = msg('魚油有用嗎')) => (await send(ev, () => G({ ...bad, ...a }), undefined, gEnv)); const ok = await f({ level: 'chat', links: ['fish-oil'] }); assert.match(ok.out, /查看附近藥局\npharmacy/); assert.ok(height(ok.msgs[0].contents) <= ROOM); assert.match((await f({ level: 'caution', links: ['lutein'] })).out, /傳給家人[^]*查看附近藥局/); assert.match((await f({ level: 'chat', links: ['pharmacy'] })).out, /查看附近藥局/); assert.match((await f({ level: 'chat', links: ['lutein'], lang: 'en' })).out, /Find a pharmacy\npharmacy-en/); for (const x of [await f({ links: ['lutein', 'pharmacy'] }), await f({ level: 'chat', links: ['claims'] }), await f({ level: 'chat', links: ['fish-oil'] }, inGroup('照妖鏡 魚油有用嗎'))]) assert.doesNotMatch(x.out, /藥局\npharmacy/); });

// 假的 LINE 選單後台
async function setup(box, e = {}) {
  const ok = x => Response.json(x ?? {}), log = [];
  globalThis.fetch = async (u, o = {}) => { u = String(u); const how = o.method ?? 'GET', id = u.match(/richmenu\/(m\d+)/)?.[1];
    if (u.endsWith('/info')) return ok(info['/info']); if (u.includes('webhook/endpoint')) return ok({ endpoint: e.hook ?? 'https://w.test/webhook', active: true });
    if (!u.includes('richmenu')) return ok(); log.push(how + ' ' + u.split('/bot/')[1]);
    if (u.endsWith('/list')) return e.nolist ? new Response('', { status: 500 }) : ok({ richmenus: box.menus });
    if (u.endsWith('/user/all/richmenu')) return box.now ? ok({ richMenuId: box.now }) : new Response('{}', { status: 404 });
    if (u.endsWith('/content')) { assert.equal(o.headers['content-type'], 'image/png'); return e.noimage ? new Response('', { status: 400 }) : ok(); }
    if (u.includes('/user/all/')) { box.now = id; return ok(); }
    if (how === 'DELETE') { box.menus = box.menus.filter(m => m.richMenuId !== id); return ok(); }
    const m = { ...JSON.parse(o.body), richMenuId: 'm' + ++box.n }; box.menus.push(m); return ok({ richMenuId: m.richMenuId }); };
  const r = await bot.fetch(new Request('https://w.test/status'), { ...gEnv, ASSETS: { fetch: async () => new Response(e.image ?? 'png') } }, {});
  return { log, t: await r.text() };
}
test('menu: opening the status page installs it once, replaces an old version and leaves other menus alone', async () => {
  const box = { n: 2, now: 'm1', menus: [{ richMenuId: 'm1', name: '四格選單 old' }, { richMenuId: 'm2', name: '別人的' }] };
  let x = await setup(box); assert.match(x.t, /✅ 選單已經裝好/); assert.equal(box.now, 'm3'); assert.deepEqual(box.menus.map(m => m.richMenuId), ['m2', 'm3']);
  const a = box.menus[1].areas; assert.deepEqual(a.map(s => s.action.label), ['我在吃的藥', '網站', '語音輸入', '查看附近藥局', '撥打165', '回報問題']); assert.equal(a[0].action.data, 'meds'); assert.equal(a[2].action.inputOption, 'openVoice'); assert.equal(a[4].action.uri, 'tel:165'); assert.equal(a[5].action.data, 'report'); assert.deepEqual(a.map(s => Object.values(s.bounds)), [[0, 0, 1250, 400], [1250, 0, 1250, 400], [0, 400, 1250, 400], [1250, 400, 1250, 400], [0, 800, 1250, 400], [1250, 800, 1250, 400]]);
  x = await setup(box); assert.ok(x.log.every(l => l.startsWith('GET'))); assert.match(x.t, /✅ 選單/);
  await setup(box, { image: 'new picture' }); assert.equal(box.now, 'm4'); assert.deepEqual(box.menus.map(m => m.richMenuId), ['m2', 'm4']);
});
test('menu: failures are shown, leave the old menu working and clean up', async () => {
  const box = { n: 1, now: 'm1', menus: [{ richMenuId: 'm1', name: '四格選單 old' }] };
  assert.match((await setup(box, { noimage: true })).t, /❌ 選單還沒裝好：LINE 不接受選單圖片 400/); assert.deepEqual([box.now, box.menus.length], ['m1', 1]);
  assert.match((await setup(box, { nolist: true })).t, /❌ 選單/); assert.equal(box.menus.length, 1);
  const x = await setup(box, { hook: 'https://other.test/webhook' }); assert.equal(x.log.length, 0); assert.doesNotMatch(x.t, /選單/);
});
test('menu picture meets the limits of LINE', async () => { const { readFileSync } = await import('node:fs'); const b = readFileSync(new URL('../docs/menu.png', import.meta.url)); assert.ok(b.length < 1e6); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [2500, 1200]); });
