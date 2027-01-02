// LINE 的「我在吃的藥」：先問同不同意，再按按鈕選藥的種類。之後傳來廣告，就照 docs/meds.js 的表提醒。
// 只記藥的種類。不交給 AI、不寫進紀錄檔、不算進後台，在群組裡也不會說出來
import { createHmac } from 'node:crypto';
import '../docs/more.js'; import '../docs/data.js'; import '../docs/meds.js';
import { height, notice, ROOM, sheet } from './card.js';

const { ALL } = globalThis.DATA, { MEDS, avoid, clash, named } = globalThis.MED;
const DAY = 86400e3;
export const KEEP = 180; // 幾天沒有用到就自動刪除
export const PICK = [...MEDS.filter(m => !m.short).map(m => ({ id: m.id, name: m.s, tip: m.tip })), { id: 'other', name: '其他藥', tip: '不知道名字' }];
const called = id => PICK.find(p => p.id === id).name;
const type = id => ALL.find(c => c.id === id).n;

// 每個人一個小盒子，存在 Cloudflare 的 Durable Object。盒子的名字是 LINE 帳號加密後的代碼，看不出是誰
export class Meds {
  constructor(ctx) { this.box = ctx.storage; }
  async fetch(req) {
    const { op, id } = await req.json(), now = Date.now();
    if (op === 'wipe') { await this.alarm(); return Response.json(null); }
    let r = await this.box.get('r') ?? null;
    if (op === 'agree') r ??= { agreed: now, ids: [], at: now };
    if (!r) return Response.json(null); // 沒有同意，就什麼都不記
    if (op === 'add' || op === 'del') r = { ...r, ids: PICK.map(p => p.id).filter(x => x === id ? op === 'add' : r.ids.includes(x)), at: now };
    if (op !== 'read' || !(now - r.used < DAY)) { r.used = now; await this.box.put('r', r); await this.box.setAlarm(now + KEEP * DAY); }
    return Response.json(r);
  }
  // 太久沒用時自動執行；使用者按刪除也是走這裡
  async alarm() { await this.box.deleteAlarm(); await this.box.deleteAll(); }
}

// 回傳這個人的紀錄；沒有同意過是 null；讀不到是 { lost: true }，不能當成「沒有在吃藥」
export async function ask(ctx, env, user, op = 'read', id) {
  const ns = ctx?.exports?.Meds;
  if (!ns || !user) return null;
  try {
    const name = createHmac('sha256', env.LINE_CHANNEL_SECRET).update('meds ' + user).digest('base64url');
    const r = await ns.get(ns.idFromName(name)).fetch('https://meds/', { method: 'POST', body: JSON.stringify({ op, id }) });
    if (!r.ok) throw new Error('meds ' + r.status);
    return await r.json();
  } catch (x) { console.error('meds failed', x?.message); return { lost: true }; }
}

const press = (label, data) => ({ type: 'postback', label, data, displayText: label });
const list = site => site + 'compare.html?openExternalBrowser=1#drugs';
const PAGE = site => site + 'privacy.html?openExternalBrowser=1';
const day = t => { const d = new Date(t + 8 * 3600e3); return `${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日`; };

const agree = site => sheet('💊 我在吃的藥', [
  { text: '選好您吃的藥。以後您傳廣告來，我會提醒能不能一起吃。' },
  { text: '要先問您同不同意', size: 18, bold: true },
  { text: '・只記藥的種類，不記姓名和藥單\n・只用來提醒您，不給 AI、家人或廠商\n・存在 Cloudflare 的主機，可能在國外\n・' + KEEP + ' 天沒用就刪，也能隨時刪\n・不同意，其他功能一樣能用', size: 16 },
  { text: '這是學生專題，不能代替醫師或藥師。', size: 15, soft: true },
], [[['同意，開始選', press('同意，開始選', 'meds:yes'), 'green']], [['先不要', press('先不要', 'meds:no'), 'plain'], ['看完整說明', PAGE(site), 'plain']]]);

const picker = r => sheet('💊 您在吃哪幾種藥？', [{ text: '長期在吃的才選。有吃的按一下，再按一次就取消。', size: 16 }], [
  ...[0, 2, 4, 6].map(i => PICK.slice(i, i + 2).map(p => { const on = r.ids.includes(p.id); return [p.name, press(on ? '取消' + p.name : '我有吃' + p.name, `meds:${on ? 'del' : 'add'}:${p.id}`), on ? 'green' : 'plain', on ? '✓ 已選' : p.tip]; })),
  [['選好了', press('選好了', 'meds:view'), 'dark']],
]);

const some = (ids, n) => ids.slice(0, n).map(type).join('、') + (ids.length > n ? `等 ${ids.length} 種` : '');
function view(r, site) {
  const a = avoid(r.ids), soft = [...a.gap, ...a.ask], known = r.ids.some(x => x !== 'other');
  const build = (size, n) => sheet('💊 我在吃的藥', [
    { text: r.ids.map(called).join('、'), size, bold: true },
    a.no.length && { text: '不要一起吃\n' + some(a.no, 9), size: 17, back: 'red' },
    soft.length && { text: n ? '先問藥師，或隔開時間\n' + some(soft, n) : `另外 ${soft.length} 種，先問藥師`, size: 17, back: 'yellow' },
    r.ids.includes('other') && { text: '其他藥我查不到，都先問藥師。', size: 16 },
    { text: `藥照常吃，不要自己停。${known ? '沒有列到的，不代表安全。' : ''}`, size: 16 },
    { text: `${day(r.at)}更新，換藥時要改。`, size: 15, soft: true },
  ], [[['更改', press('更改', 'meds:pick'), 'green'], ['看完整清單', list(site), 'plain']], [['刪除我的資料', press('刪除我的資料', 'meds:drop'), 'plain']]]);
  const cards = [[20, 6], [18, 4], [17, 2], [16, 0]].map(x => build(...x)); // 選很多種藥時，少列幾個名字，完整清單在網頁
  return cards.find(c => height(c.contents) <= ROOM) ?? cards.at(-1);
}

// 沒辦法記、拒絕、刪除時的說明
const SAY = {
  lost: '💊 現在打不開您的藥\n\n請過幾分鐘再試一次。急著知道能不能一起吃，請打電話問藥師。',
  no: '💊 好，我不會記\n\n您還是可以照常傳廣告給我看。\n\n想知道吃哪些藥要小心，按下面就能看，不會留下紀錄。',
  none: '💊 沒有您的資料\n\n我沒有記您在吃什麼藥。',
  drop: '💊 要刪掉嗎？\n\n刪掉以後，我就不能提醒您哪些不要一起吃。',
  gone: '💊 已經刪掉了\n\n您在吃什麼藥，我這裡都沒有了。\n\n聊天室裡的舊卡片還在您的手機上。不想留，請長按卡片，再按刪除。',
  group: '💊 這是您自己的事\n\n您在吃什麼藥，我不會在群組說。請點我的頭像，單獨問我。',
};
export const PRIVATE = notice(SAY.group);
const OPEN = /^我?(現在|正在|在)?吃的?藥$|^我的(藥|用藥)$/, DROP = /^(請|幫我)*(刪除|刪掉|清除|清掉)我(的|在吃的)(資料|藥|紀錄|記錄)$/;
const plain = t => t.replace(/[\s「」。．.！!？?，,]/g, '');
// 打字找這個功能。「我在吃的藥要在哪裡弄」也算；問「可不可以配魚油」不算，那要照平常回答
export const typed = t => { t = plain(t); return DROP.test(t) ? 'meds:drop' : OPEN.test(t) || t.length <= 20 && /(我在?吃的?|我的)藥/.test(t) && /哪裡|哪邊|怎麼|設定|選|改|記/.test(t) && !named(t).length ? 'meds' : ''; };

// 處理選單、卡片上的按鈕，和打字的「我的藥」「刪除我的資料」。回傳要傳的卡片
export async function meds(data, ctx, env, user) {
  const [, op, id] = data.split(':'), see = [['看哪些藥要小心', list(env.SITE), 'green']], go = (...x) => ask(ctx, env, user, ...x);
  const count = k => env.seen.push('meds:' + k); // 只記次數，不記選了什麼
  if (!ctx?.exports?.Meds) return notice(SAY.lost, see);
  if (op === 'wipe') { const r = await go('wipe'); if (r?.lost) return notice(SAY.lost); count('wipe'); return notice(SAY.gone); }
  if ((op === 'add' || op === 'del') && !PICK.some(p => p.id === id)) return;
  const r = op === 'yes' ? await go('agree') : op === 'add' || op === 'del' ? await go(op, id) : await go();
  if (r?.lost) return notice(SAY.lost, see);
  if (op === 'no' && !r) return notice(SAY.no, see);
  if (op === 'drop' || op === 'no') return r ? notice(SAY.drop, [['刪掉', press('刪掉', 'meds:wipe'), 'red'], ['不要刪', press('不要刪', 'meds'), 'plain']]) : notice(SAY.none);
  if (op === 'yes') count('agree');
  if (!op) count('open');
  if (!r) return agree(env.SITE);
  return ['yes', 'add', 'del', 'pick'].includes(op) || !r.ids.length ? picker(r) : view(r, env.SITE);
}

// 對照：text 是對方傳的字，a 是判讀結果，r 是這個人的紀錄。結論只看 docs/meds.js 的表，AI 的文字不會影響
// 名稱寫在訊息、錄音、包裝或政府登記裡的才直接說；只有 AI 覺得有關的，前面加「如果有」
export function match(a, r, text) {
  const sure = [...new Set([text, a.heard, ...(Array.isArray(a.products) ? a.products : [])].flatMap(named).concat(a.reg?.ids ?? []))];
  const ids = sure.length || a.basic ? sure : (a.links ?? []).filter(k => ALL.some(c => c.id === k));
  if (!r) return ids.some(id => RISKY.includes(id)) ? { say: 'hint' } : null;
  if (r.lost) return ids.length || a.unknown ? { say: 'lost' } : null;
  if (!r.ids.length) return null;
  const hits = clash(r.ids, ids);
  if (!hits.length) return !ids.length && !a.unknown ? null : { say: !ids.length ? 'blind' : r.ids.every(x => x === 'other') ? 'other' : 'none' };
  const mine = PICK.filter(p => hits.some(h => h.with.includes(p.id)));
  return { level: hits[0].level, mine: mine.map(p => p.name), mineEn: mine.map(p => MEDS.find(m => m.id === p.id).en), hits: hits.map(h => ({ id: h.id, name: type(h.id), level: h.level, text: h.text, maybe: !sure.length })) };
}
// 有「不要一起吃」的保健食品。還沒選過藥的人問到這幾種，就介紹這個功能
const RISKY = avoid(MEDS.map(m => m.id)).no;

// 給 /status 檢查格式用的樣本
export const samples = site => { const r = { ids: PICK.map(p => p.id), at: 0 }; return [agree(site), picker(r), view(r, site)]; };
