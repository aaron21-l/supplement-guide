import test from 'node:test'; import assert from 'node:assert/strict'; import { createHmac } from 'node:crypto';
import bot from '../src/index.js';
const env = { LINE_CHANNEL_SECRET: 's', LINE_CHANNEL_ACCESS_TOKEN: 't', ANTHROPIC_API_KEY: 'k' };
async function send(ev, ai, sig) {
  const calls = []; globalThis.fetch = async (u, o) => { u = String(u); calls.push({ u, b: typeof o?.body === 'string' ? JSON.parse(o.body) : null });
    if (u.includes('anthropic')) return ai ? Response.json(ai) : Response.json({ type: 'error', error: { type: 'api_error', message: 'x' } }, { status: 500 });
    if (u.includes('/content')) return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/jpeg' } });
    return Response.json({}); };
  const raw = JSON.stringify({ events: [{ type: 'message', replyToken: 'r', source: { type: 'user', userId: 'U' }, ...ev }] }), w = [];
  const r = await bot.fetch(new Request('https://w.test/webhook', { method: 'POST', body: raw, headers: { 'x-line-signature': sig ?? createHmac('sha256', 's').update(raw).digest('base64') } }), env, { waitUntil: p => w.push(p) });
  await Promise.all(w); const msgs = calls.find(c => c.u.endsWith('/reply'))?.b.messages; return { msgs, r, calls, ai: calls.find(c => c.u.includes('anthropic'))?.b, out: calls.find(c => c.u.endsWith('/reply'))?.b.messages[0].text };
}
const AI = o => ({ id: 'm', type: 'message', role: 'assistant', model: 'claude-opus-5-6', stop_reason: 'end_turn', usage: {}, content: [{ type: 'text', text: JSON.stringify(o) }] });
const good = AI({ level: 'danger', text: '有誇大跡象', reasons: [{ quote: '根治', why: '食品不能宣稱治病' }], steps: ['先不要匯款'], links: ['claims', 'red-yeast-rice'] });
const msg = t => ({ message: { type: 'text', id: '1', text: t } });
test('wrong signature is refused', async () => { const x = await send(msg('hi'), good, 'AAAA'); assert.equal(x.r.status, 401); assert.equal(x.calls.length, 0); });
test('text reply carries tappable links', async () => { const x = await send(msg('苦瓜根治糖尿病'), good); assert.match(x.out, /紅燈/); assert.match(x.out, /https:\/\/w\.test\/\?openExternalBrowser=1#claims/); assert.match(x.out, /#red-yeast-rice/); });
test('image goes to AI as base64', async () => { const x = await send({ message: { type: 'image', id: '9' } }, good); assert.equal(x.ai.messages[0].content[0].source.data, 'AQID'); });
test('AI failure falls back to keywords', async () => { const x = await send(msg('七天根治，快匯款')); assert.match(x.out, /紅燈/); assert.match(x.out, /關鍵字初步檢查/); });
test('AI failure never calls an unflagged message fine', async () => { const x = await send(msg('這個好嗎')); assert.match(x.out, /還不能判斷/); });
test('groups are ignored', async () => { const x = await send({ ...msg('hi'), source: { type: 'group' } }, good); assert.equal(x.calls.length, 0); });
test('warning offers a family button within the URI limit', async () => { const x = await send(msg('七天根治，快匯款'), good); const u = x.msgs.at(-1).template.actions[0].uri; assert.ok(u.length <= 1000); assert.match(decodeURIComponent(u), /可以幫我看看嗎/); });
test('Taiwanese clip comes from the same site', async () => { const x = await send(msg('七天根治'), good); assert.equal(x.msgs[1].originalContentUrl, 'https://w.test/audio/danger.mp3'); });

const get = async (path, e, replies = {}) => { globalThis.fetch = async u => { const k = Object.keys(replies).find(k => String(u).includes(k)); return k ? Response.json(replies[k]) : new Response('{}', { status: 401 }); }; return bot.fetch(new Request('https://w.test' + path), e, {}); };
const info = { '/info': { basicId: '@123abc', displayName: '小幫手<b>' } };
test('page button leads to the add-friend page', async () => { const r = await get('/line', env, info); assert.equal(r.status, 302); assert.equal(r.headers.get('location'), 'https://line.me/R/ti/p/%40123abc'); });
test('page button explains itself before LINE is set up', async () => { const r = await get('/line', {}); assert.equal(r.status, 200); assert.match(await r.text(), /還沒開放/); });
test('status page with nothing set lists every missing key', async () => { const t = await (await get('/status', {})).text(); assert.equal(t.match(/❌/g).length, 4); assert.match(t, /https:\/\/w\.test\/webhook/); });
test('status page never shows a key', async () => { const e = { LINE_CHANNEL_SECRET: 'SECRET1', LINE_CHANNEL_ACCESS_TOKEN: 'SECRET2', ANTHROPIC_API_KEY: 'SECRET3' }; const t = await (await get('/status', e, { ...info, endpoint: { endpoint: 'https://w.test/webhook', active: true }, models: {} })).text(); assert.equal(t.match(/✅/g).length, 4); assert.doesNotMatch(t, /SECRET\d/); assert.doesNotMatch(t, /<b>/); });
test('works without an AI key', async () => { const k = env.ANTHROPIC_API_KEY; delete env.ANTHROPIC_API_KEY; try { const x = await send(msg('七天根治，快匯款')); assert.match(x.out, /紅燈/); assert.match(x.out, /關鍵字初步檢查/); } finally { env.ANTHROPIC_API_KEY = k; } });
