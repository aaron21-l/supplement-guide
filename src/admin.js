// 監控後台 /admin。計數只記「發生幾次」，不記訊息內容、LINE 帳號、誰看了網頁或誰在吃什麼藥。
// 唯一看得到內容的是 /admin/reports：大家自己送出的回報（src/report.js）
// 帳號密碼放在 Cloudflare 的 Secrets：ADMIN_USER、ADMIN_PASSWORD
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import '../docs/more.js'; import '../docs/data.js';
import { KEEP, KINDS, net, store as reports } from './report.js';

const { ALL } = globalThis.DATA;
const HOUR = 3600e3, DAY = 24 * HOUR;
const TRIES = 5, WAIT = 15 * 60e3; // 同一個網路 15 分鐘內最多輸入 5 次
const STAY = 7 * DAY; // 登入後 7 天內不用再登入
const day = (t = Date.now()) => new Date(t + 8 * HOUR).toISOString().slice(0, 10); // 台灣日期
const clock = t => new Date(t + 8 * HOUR).toISOString().slice(5, 16).replace('-', '/').replace('T', ' ');
const safe = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// 計數存在 Cloudflare 的 Durable Object，第一次部署時會自動建立
export class Stats {
  constructor(ctx) {
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS counts (day TEXT, key TEXT, n INTEGER, PRIMARY KEY (day, key)) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE IF NOT EXISTS checks (t INTEGER PRIMARY KEY, bad TEXT)'); // bad：當次不正常的項目
    this.sql.exec('CREATE TABLE IF NOT EXISTS tries (t INTEGER, who TEXT)');
  }
  async fetch(req) {
    const { op, keys, bad, who, from } = await req.json(), now = Date.now(), all = (q, ...a) => [...this.sql.exec(q, ...a)];
    if (op === 'add') for (const k of keys) all('INSERT INTO counts VALUES (?, ?, 1) ON CONFLICT (day, key) DO UPDATE SET n = n + 1', day(now), k);
    if (op === 'check') { all('INSERT OR REPLACE INTO checks VALUES (?, ?)', now, JSON.stringify(bad)); all('DELETE FROM checks WHERE t < ?', now - 30 * DAY); }
    if (op === 'try') { // 先記一次再比對密碼，同時送很多次也會被擋
      all('DELETE FROM tries WHERE t < ?', now - WAIT);
      if (all('SELECT COUNT(*) AS n FROM tries WHERE who = ?', who)[0].n >= TRIES) return Response.json({ ok: false });
      all('INSERT INTO tries VALUES (?, ?)', now, who);
    }
    if (op === 'clear') all('DELETE FROM tries WHERE who = ?', who);
    if (op === 'read') return Response.json({ counts: all('SELECT day, key, n FROM counts WHERE day >= ?', from), checks: all('SELECT t, bad FROM checks ORDER BY t DESC').map(c => ({ t: c.t, bad: JSON.parse(c.bad) })) });
    return Response.json({ ok: true });
  }
}
// 沒有綁定時（例如測試）回傳 null，機器人照常回覆
async function store(ctx, body) {
  const ns = ctx?.exports?.Stats;
  if (!ns) return null;
  const r = await ns.get(ns.idFromName('main')).fetch('https://stats/', { method: 'POST', body: JSON.stringify(body) });
  if (!r.ok) throw new Error('stats ' + r.status);
  return r.json();
}
// 計數壞掉或額度用完時，不能影響機器人回覆
export const add = (ctx, keys) => keys.length ? store(ctx, { op: 'add', keys }).catch(x => console.error('count failed', x?.message)) : undefined;

// 網頁載入時由 docs/look.js 送來，只收這幾種固定的字
export function hit(raw, req, ctx) {
  const url = new URL(req.url), [page, topic] = raw.slice(0, 60).split('#'), keys = [];
  if (req.headers.get('origin') !== url.origin) return new Response(null, { status: 403 });
  if (page === 'home' || page === 'compare') keys.push('web:' + page);
  if (ALL.some(c => c.id === topic)) keys.push('topic:' + topic);
  ctx.waitUntil(Promise.resolve(add(ctx, keys)));
  return new Response(null, { status: 204 });
}

const NAMES = { page: '網頁', line: 'LINE 帳號', hook: 'LINE 接收訊息', ai: 'AI 判讀', ads: '違規廣告資料' };
export const check = async (ctx, health) => store(ctx, { op: 'check', bad: Object.entries(await health()).filter(([, ok]) => !ok).map(([k]) => k) });

const digest = t => createHash('sha256').update(t).digest();
const same = (a, b) => timingSafeEqual(digest(a), digest(b));
// 登入憑證用帳號密碼簽名，所以改了密碼，舊的登入會全部失效
const sign = (env, until) => createHmac('sha256', `${env.ADMIN_USER}\n${env.ADMIN_PASSWORD}`).update('admin ' + until).digest('base64url');
const cookie = (v, age) => `admin=${v}; Path=/admin; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;
function inside(req, env) {
  const [, until, sig] = (req.headers.get('cookie') ?? '').match(/(?:^|;\s*)admin=(\d+)\.([\w-]+)/) ?? [];
  return !!sig && +until > Date.now() && same(sig, sign(env, until));
}
const go = (to, set) => new Response(null, { status: 303, headers: { location: to, 'cache-control': 'no-store', ...(set && { 'set-cookie': set }) } });

export async function admin(req, env, ctx, health) {
  const url = new URL(req.url), post = req.method === 'POST';
  if (!env.ADMIN_USER || !env.ADMIN_PASSWORD) return html('後台還沒設定帳號密碼', `<div class="login"><h1>後台還沒設定帳號密碼</h1><p>請到 Cloudflare 的 <b>supplement-guide → Settings → Variables and Secrets</b>，新增兩筆 Secret：<code>ADMIN_USER</code> 和 <code>ADMIN_PASSWORD</code>，再重新整理這一頁。</p></div>`, 503);
  if (post && req.headers.get('origin') !== url.origin) return new Response('forbidden', { status: 403 });
  if (url.pathname === '/admin/login' && post) {
    const who = createHmac('sha256', env.ADMIN_PASSWORD).update(net(req)).digest('base64url').slice(0, 16); // 不存 IP 原文，15 分鐘後刪除
    const f = new URLSearchParams((await req.text()).slice(0, 2000));
    if ((await store(ctx, { op: 'try', who }))?.ok === false) return login('輸入錯誤太多次了。請等 15 分鐘再試。', 429);
    const user = same((f.get('user') ?? '').trim(), env.ADMIN_USER), pass = same((f.get('password') ?? '').trim(), env.ADMIN_PASSWORD);
    if (!user || !pass) return login('帳號或密碼不對，請再試一次。', 401);
    await store(ctx, { op: 'clear', who });
    const until = Date.now() + STAY;
    return go('/admin', cookie(`${until}.${sign(env, until)}`, STAY / 1000));
  }
  if (!inside(req, env)) return url.pathname === '/admin' ? login() : go('/admin');
  if (url.pathname === '/admin/logout' && post) return go('/admin', cookie('', 0));
  if (url.pathname === '/admin/check' && post) { await check(ctx, health); return go('/admin'); }
  if (url.pathname === '/admin/reports') {
    const all = url.searchParams.get('show') === 'all', back = '/admin/reports' + (all ? '?show=all' : '');
    if (post) {
      const f = new URLSearchParams((await req.text()).slice(0, 200)), id = f.get('id') ?? '', op = f.get('op');
      if (op === 'drop') await reports(ctx, { op, id });
      if (op === 'done' || op === 'open') await reports(ctx, { op: 'mark', id, done: op === 'done' });
      return go(back);
    }
    const r = await reports(ctx, { op: 'list' });
    return r ? html('大家的回報', letters(r, all, back)) : html('讀不到回報', '<div class="login"><h1>現在讀不到回報</h1><p>請過幾分鐘再試。</p><a href="/admin">回到後台</a></div>', 503);
  }
  if (url.pathname !== '/admin') return go('/admin');
  const days = [7, 30, 90].find(d => String(d) === url.searchParams.get('days')) ?? 7, from = day(Date.now() - (days - 1) * DAY);
  let data;
  try {
    data = await store(ctx, { op: 'read', from });
    if (data && !data.checks.length) { await check(ctx, health); data = await store(ctx, { op: 'read', from }); }
  } catch (x) { console.error('dashboard failed', x?.message); }
  const inbox = data && await reports(ctx, { op: 'list' });
  return data ? html('監控後台', board(data, days, inbox)) : html('讀不到統計資料', '<div class="login"><h1>現在讀不到統計資料</h1><p>網站和機器人不受影響。請過幾分鐘再試。如果今天用量很大，可能是 Cloudflare 的免費額度用完了，早上 8 點會重新計算。</p><a href="/admin">重新整理</a></div>', 503);
}

const login = (msg, code = 200) => html('登入監控後台', `<form class="login" method="post" action="/admin/login"><h1>保健食品照妖鏡<br>監控後台</h1>${msg ? `<p role="alert" class="msg">${msg}</p>` : ''}
<label for="u">帳號</label><input id="u" name="user" autocomplete="username" autocapitalize="none" spellcheck="false" required autofocus>
<label for="p">密碼</label><input id="p" name="password" type="password" autocomplete="current-password" required><button class="main">登入</button></form>`, code);

// 直條圖：一天一條。滑鼠移上去或按一下會顯示數字
function columns(title, note, rows) {
  const W = 560, H = 190, L = 40, B = 24, T = 18, top = Math.max(4, ...rows.map(r => r.n));
  const unit = [1, 2, 5].flatMap(x => [0, 1, 2, 3, 4, 5].map(p => x * 10 ** p)).sort((a, b) => a - b).find(s => s * 4 >= top), max = Math.ceil(top / unit) * unit;
  const y = n => T + (H - T - B) * (1 - n / max), slot = (W - L) / rows.length, w = Math.min(24, Math.max(2, slot - 2));
  const ticks = Array.from({ length: max / unit + 1 }, (_, i) => i * unit), step = Math.ceil(rows.length / 7), peak = rows.reduce((a, r) => r.n > a.n ? r : a, rows[0]);
  const mark = (r, i) => {
    const x = L + slot * i + (slot - w) / 2, h = y(0) - y(r.n), q = Math.min(4, h, w / 2), label = r.day.slice(5).replace('-', '/');
    return `<g class="col" data-tip="${label}：${r.n} 次"><rect class="area" x="${L + slot * i}" y="${T}" width="${slot}" height="${H - T - B}"/>${r.n ? `<path d="M${x} ${y(0)}v${-(h - q)}q0 ${-q} ${q} ${-q}h${w - 2 * q}q${q} 0 ${q} ${q}v${h - q}z"/>` : ''}</g>`
      + (r.n && r === peak ? `<text class="val" x="${x + w / 2}" y="${y(r.n) - 5}" text-anchor="middle">${r.n}</text>` : '')
      + ((rows.length - 1 - i) % step === 0 ? `<text x="${x + w / 2}" y="${H - 6}" text-anchor="middle">${label}</text>` : '');
  };
  return `<section><h2>${title}</h2><p class="note">${note}</p><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}，每天的次數，數字在下面的表格">
${ticks.map(t => `<line class="${t ? 'grid' : 'base'}" x1="${L}" x2="${W}" y1="${y(t)}" y2="${y(t)}"/><text x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${t}</text>`).join('')}${rows.map(mark).join('')}</svg>
<details><summary>看表格</summary><table><tr><th>日期</th><th>次數</th></tr>${[...rows].reverse().map(r => `<tr><td>${r.day}</td><td>${r.n}</td></tr>`).join('')}</table></details></section>`;
}
// 橫條圖：每一列都直接寫數字
function bars(title, note, rows) {
  const max = Math.max(1, ...rows.map(r => r.n)), total = rows.reduce((a, r) => a + r.n, 0);
  return `<section><h2>${title}</h2><p class="note">${note}</p>${total ? `<table class="bars">${rows.map(r => `<tr data-tip="${r.name}：${r.n} 次，占 ${Math.round(r.n / total * 100)}%"><th scope="row">${r.name}</th><td><i class="${r.tone ?? ''}" style="width:${r.n / max * 100}%"></i><b>${r.n}</b></td></tr>`).join('')}</table>` : '<p class="empty">這段時間還沒有資料。</p>'}</section>`;
}

// 大家的回報。內容是外面的人寫的，一律當成純文字，網址也不做成連結
const FROM = { line: 'LINE', web: '網站' };
const letter = r => `<p class="note">${clock(r.t)}　${FROM[r.src] ?? ''}${r.src === 'line' ? '　' + safe(KINDS.find(k => k.id === r.kind)?.name) : ''}　編號 ${safe(r.id)}</p><p class="said">${r.text ? safe(r.text) : '（只選了類型，沒有寫字）'}</p>${r.reply ? `<p class="said"><b>想收到回覆：</b>${safe(r.reply)}</p>` : ''}`;
function letters({ open, rows }, all, back) {
  const list = rows.filter(r => all || !r.done), form = (id, op, t, main) => `<form method="post" action="${back}"><input type="hidden" name="id" value="${safe(id)}"><button name="op" value="${op}"${main ? ' class="main"' : ''}>${t}</button></form>`;
  return `<header><h1>大家的回報</h1><nav aria-label="要看哪些"><a href="/admin/reports"${all ? '' : ' aria-current="page"'}>還沒處理 ${open}</a><a href="/admin/reports?show=all"${all ? ' aria-current="page"' : ''}>全部 ${rows.length}</a></nav><nav><a href="/admin">回到後台</a></nav></header>
${list.length ? list.map(r => `<section class="letter${r.done ? ' old' : ''}">${letter(r)}<div class="acts">${r.done ? form(r.id, 'open', '改成還沒處理') : form(r.id, 'done', '處理好了', true)}<details><summary>刪除</summary><p>刪掉就不能復原。</p>${form(r.id, 'drop', '確定刪除')}</details></div></section>`).join('') : `<section><p class="empty">${all ? '還沒有人回報。' : '沒有還沒處理的回報。'}</p></section>`}
<footer>單位名稱和內容都是對方自己寫的，改資料以前請先查證，也不要隨便打開裡面的網址。每一筆 ${KEEP} 天後自動刪除。最多列出 300 筆。</footer>`;
}

function board({ counts, checks }, days, inbox) {
  const today = day(), sum = (keys, d) => counts.reduce((a, c) => a + (keys.includes(c.key) && (!d || c.day === d) ? c.n : 0), 0);
  const list = Array.from({ length: days }, (_, i) => day(Date.now() - (days - 1 - i) * DAY)), daily = keys => list.map(d => ({ day: d, n: sum(keys, d) }));
  const WEB = ['web:home', 'web:compare'], LINE = ['line:text', 'line:image', 'line:audio', 'line:group'], RED = ['level:danger', 'level:skull', 'level:alert'];
  const tile = (name, keys) => `<div class="tile"><span>${name}</span><b>${sum(keys, today).toLocaleString('en')}</b><small>近 ${days} 天共 ${sum(keys).toLocaleString('en')}</small></div>`;
  const last = checks[0], week = checks.filter(c => c.t > Date.now() - 7 * DAY), old = Date.now() - last.t > 2 * HOUR;
  const fine = !last.bad.length && !old;
  const aiBad = sum(['ai:fail'], today), aiAll = aiBad + sum(['ai:ok'], today), lost = sum(['send:fail'], today);
  const state = Object.entries(NAMES).map(([k, name]) => {
    const bad = last.bad.includes(k), rate = week.filter(c => !c.bad.includes(k)).length / (week.length || 1) * 100;
    return `<tr><th scope="row">${name}</th><td><span class="dot ${bad ? 'bad' : 'good'}" aria-hidden="true">${bad ? '✕' : '✓'}</span>${bad ? '異常' : '正常'}</td><td>${Math.floor(rate * 10) / 10}%</td></tr>`;
  }).join('');
  const broken = checks.filter(c => c.bad.length).slice(0, 8);
  const topics = ALL.map(c => ({ name: safe(c.n), n: sum(['topic:' + c.id]) })).sort((a, b) => b.n - a.n).slice(0, 8).filter(r => r.n);
  return `<header><h1>保健食品照妖鏡 監控後台</h1><nav aria-label="時間範圍">${[7, 30, 90].map(d => `<a href="/admin?days=${d}"${d === days ? ' aria-current="page"' : ''}>近 ${d} 天</a>`).join('')}</nav><form method="post" action="/admin/logout"><button>登出</button></form></header>
<section class="health"><div class="lead"><span class="dot big ${fine ? 'good' : 'bad'}" aria-hidden="true">${fine ? '✓' : '!'}</span><div><h2>${old ? '自動檢查停了' : fine ? '全部正常' : `${last.bad.length} 個項目異常`}</h2><p class="note">上次檢查 ${clock(last.t)}，每 30 分鐘自動檢查一次</p></div><form method="post" action="/admin/check"><button class="main">立刻檢查</button></form></div>
<div class="two"><table class="state"><tr><th>項目</th><th>現在</th><th>近 7 天正常率</th></tr>${state}</table>
<div><h3>最近的異常</h3>${broken.length ? `<ul>${broken.map(c => `<li>${clock(c.t)}　${c.bad.map(k => NAMES[k] ?? safe(k)).join('、')}</li>`).join('')}</ul>` : '<p class="empty">最近 30 天的檢查都沒有異常。</p>'}
<h3>今天的機器人</h3><p>AI 判讀 ${aiAll} 次，失敗 ${aiBad} 次。回覆沒送出 ${lost} 次。</p>${aiBad ? '<p class="note">AI 失敗多半是免費額度用完或忙線，那幾則改用關鍵字檢查，或請對方晚點再傳。</p>' : ''}<p class="note">想看詳細設定，打開 <a href="/status">設定檢查頁</a>。</p></div></div></section>
${inbox ? `<section class="inbox"><div class="lead"><span class="dot big ${inbox.open ? 'todo' : 'good'}" aria-hidden="true">${inbox.open ? '!' : '✓'}</span><div><h2>${inbox.open ? `還有 ${inbox.open} 筆回報沒處理` : '回報都處理好了'}</h2><p class="note">LINE 的「回報問題」和網站的「聯絡我們」</p></div><a class="btn main" href="/admin/reports">看大家的回報</a></div>${inbox.rows.filter(r => !r.done).slice(0, 3).map(r => `<div class="peek">${letter(r)}</div>`).join('')}</section>` : ''}
<h2 class="sr">今天的使用量</h2><div class="tiles">${tile('今天網頁瀏覽', WEB)}${tile('今天 LINE 查證', LINE)}${tile('今天紅燈和骷髏頭', RED)}${tile('今天新加好友', ['line:follow'])}${tile('今天查違規廣告', ['ads:hit', 'ads:none'])}</div>
<div class="grid">${columns('每天的網頁瀏覽', '首頁和比較頁被打開的次數，同一個人重看也會算', daily(WEB))}${columns('每天的 LINE 查證', '文字、圖片、語音，加上群組裡有回覆的訊息', daily(LINE))}
${bars('判讀結果', `近 ${days} 天，機器人回覆的燈號`, [['骷髏頭（產品有問題）', 'alert', 'ink'], ['骷髏頭（廣告被罰過）', 'skull', 'ink'], ['紅燈', 'danger', 'bad'], ['黃燈', 'caution', 'warn'], ['沒有明顯警訊', 'ok', 'gray'], ['一般問答', 'chat', 'gray']].map(([name, k, tone]) => ({ name, tone, n: sum(['level:' + k]) })))}
${bars('最多人看的種類', `近 ${days} 天，網頁上被點開的保健食品`, topics)}
${bars('大家怎麼問', `近 ${days} 天，LINE 收到的查證`, [['文字', 'text'], ['圖片', 'image'], ['語音', 'audio'], ['群組', 'group']].map(([name, k]) => ({ name, n: sum(['line:' + k]) })))}
${bars('我在吃的藥', `近 ${days} 天，只數次數，看不到誰選了什麼藥`, [['打開', 'open'], ['同意', 'agree'], ['提醒過', 'hit'], ['刪除', 'wipe']].map(([name, k]) => ({ name, n: sum(['meds:' + k]) })))}
${bars('回報問題', `近 ${days} 天，打開和送出的次數`, [['LINE 打開選單', 'open'], ['LINE 送出', 'line'], ['網站送出', 'web']].map(([name, k]) => ({ name, n: sum(['report:' + k]) })))}
${bars('網頁查違規廣告', `近 ${days} 天，在網頁上搜尋產品名稱`, [['查到政府紀錄', 'hit'], ['沒有查到', 'none']].map(([name, k]) => ({ name, n: sum(['ads:' + k]) })))}</div>
<footer>除了大家自己送出的回報，這裡只記錄次數，不記錄訊息內容、LINE 帳號、搜尋的字，也看不到誰在吃什麼藥。日期以台灣時間計算。</footer><div id="tip" role="status" hidden></div>`;
}

const CSS = `:root{color-scheme:light dark;--page:light-dark(#f9f9f9,#0b0b0b);--card:light-dark(#fff,#191919);--ink:light-dark(#191919,#efefef);--soft:light-dark(#666,#9c9c9c);--line:light-dark(#e7e7e7,#303030);--base:light-dark(#c2c2c2,#474747);--bar:light-dark(#257de0,#338ced);--act:light-dark(#1f5c3a,#a5dcb5);--actink:light-dark(#fff,#16261b);--good:#0aac23;--bad:#dc3c3d;--warn:#fbb315}
*{box-sizing:border-box;min-width:0}body{margin:0 auto;max-width:1200px;padding:24px 16px 48px;background:var(--page);color:var(--ink);font:16px/1.6 "Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif}
h1{font-size:24px;line-height:1.35;margin:0}h2{font-size:18px;margin:0}h3{font-size:16px;margin:16px 0 4px}h3:first-child{margin-top:0}p{margin:4px 0}a{color:inherit}.note,small,footer,.empty{color:var(--soft);font-size:14px}.sr{position:absolute;clip-path:inset(50%)}
button,nav a,.btn{font:inherit;min-height:44px;padding:8px 16px;border:1px solid var(--base);border-radius:10px;background:var(--card);color:var(--ink);cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;white-space:nowrap}.main,[aria-current]{background:var(--act)!important;color:var(--actink)!important;border-color:var(--act)!important;font-weight:700}:focus-visible{outline:3px solid var(--bar);outline-offset:2px}
header{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:16px}header h1{flex:1 1 280px}nav{display:flex;gap:8px}
section,.tile,.login{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:20px}.lead{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:16px}.lead>div{flex:1 1 200px}
.dot{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;color:#fff;font-size:13px;font-weight:700;margin-right:8px;flex:none}.dot.good{background:#006c10}.dot.bad{background:var(--bad)}.dot.todo{background:var(--warn);color:#191919}.big{width:44px;height:44px;font-size:24px;margin:0}
.inbox{margin-top:16px}.inbox .lead{margin:0}.peek{border-top:1px solid var(--line);margin-top:16px;padding-top:12px}.said{white-space:pre-wrap;overflow-wrap:anywhere}.peek .said{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.letter{margin-bottom:16px}.old{opacity:.7}.acts{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start;margin-top:12px}.acts details{margin:0}
.two,.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.two{gap:32px}ul{margin:0;padding-left:1.2em}
.tiles{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:16px;margin:16px 0}.tile{display:flex;flex-direction:column;padding:16px}.tile b{font-size:34px;line-height:1.25}
table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:8px 4px;border-bottom:1px solid var(--line);font-weight:400}.state tr:first-child th,details th{color:var(--soft);font-size:14px}.state td:last-child,details td{font-variant-numeric:tabular-nums}
svg{display:block;width:100%;height:auto;margin-top:8px;overflow:visible}svg text{font-size:12px;fill:var(--soft)}svg .val{fill:var(--ink);font-weight:700}.grid line{stroke-width:1}line.grid{stroke:var(--line)}line.base{stroke:var(--base)}.col path{fill:var(--bar)}.area{fill:transparent}.col:hover .area{fill:var(--line)}
details{margin-top:8px;font-size:14px}summary{cursor:pointer;padding:8px 0}.bars{margin-top:8px}.bars th,.bars td{border:0;padding:6px 0}.bars th{width:42%;padding-right:12px}.bars td{display:flex;align-items:center;gap:8px;padding-right:48px;border-left:1px solid var(--base)}.bars i{height:20px;flex:none;border-radius:0 4px 4px 0;background:var(--bar)}.bars i.bad{background:var(--bad)}.bars i.warn{background:var(--warn)}.bars i.gray{background:var(--base)}.bars i.ink{background:var(--ink)}
#tip{position:fixed;pointer-events:none;background:var(--ink);color:var(--card);padding:6px 10px;border-radius:8px;font-size:14px;white-space:nowrap}footer{margin-top:24px}
.login{max-width:420px;margin:8vh auto 0;display:flex;flex-direction:column;gap:8px;padding:28px}.login label{margin-top:8px}.login input{font:inherit;font-size:18px;min-height:48px;padding:8px 12px;border:1px solid var(--soft);border-radius:10px;background:var(--card);color:var(--ink)}.login button{justify-content:center;margin-top:16px}.msg{border-left:4px solid var(--bad);padding-left:12px}
@media(max-width:820px){svg text{font-size:18px}.two,.grid{grid-template-columns:minmax(0,1fr)}.tiles{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}section{padding:16px}}`;
const JS = `const t=document.getElementById('tip');if(t){const f=e=>{const g=e.target.closest?.('[data-tip]');t.hidden=!g;if(g){t.textContent=g.dataset.tip;const r=t.getBoundingClientRect();t.style.left=Math.max(4,Math.min(innerWidth-r.width-4,e.clientX-r.width/2))+'px';t.style.top=Math.max(4,e.clientY-r.height-14)+'px'}};addEventListener('pointermove',f);addEventListener('pointerdown',f);setTimeout(()=>location.reload(),300000)}`;
function html(title, body, status = 200) {
  const nonce = randomBytes(16).toString('base64');
  return new Response(`<!DOCTYPE html><html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><style>${CSS}</style></head><body>${body}<script nonce="${nonce}">${JS}</script></body></html>`, { status, headers: {
    'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin',
    'content-security-policy': `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'`,
  } });
}
