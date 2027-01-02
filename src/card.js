// LINE 的大字卡片（Flex Message）。每張都要在一個手機畫面內看完，不用上下滑
// scaling 讓字跟著使用者在 LINE 設定的字級縮放
const INK = '#222222';
const TONE = {
  danger: { bg: '#C62828', fg: '#FFFFFF' }, caution: { bg: '#FFD54F', fg: INK }, ok: { bg: '#E0E0E0', fg: INK }, chat: { bg: '#1F5C3A', fg: '#FFFFFF' },
  record: { bg: '#111111', fg: '#FFFFFF' }, // 黑色骷髏頭：產品被政府警告，或廣告被罰過
};
const LIGHT = { '🔴': '#FDE7E5', '🟡': '#FFF3C4', '⚪': '#EFEFEF' };
const LOOK = { red: ['#C62828', '#FFFFFF'], green: ['#1F5C3A', '#FFFFFF'], plain: ['#E6F0E9', '#1F5C3A'], dark: ['#222222', '#FFFFFF'] };
const cut = (t, n) => { const c = [...String(t || '').trim()]; return c.length > n ? c.slice(0, n - 1).join('') + '…' : c.join(''); };
// LINE 不收空白的文字元件，所以空的直接略過
const text = (t, n, size = 18, more = {}) => cut(t, n) ? [{ type: 'text', text: cut(t, n), wrap: true, scaling: true, size: size + 'px', lineSpacing: '5px', color: INK, ...more }] : [];
const box = (contents, more = {}) => ({ type: 'box', layout: 'vertical', contents, ...more });
// 用 box 當按鈕，字放大時會換行，不會被截掉
// to 是網址，或 LINE 的按鈕動作
const button = (label, to, look) => box(text(label, 60, 17, { weight: 'bold', align: 'center', color: LOOK[look][1] }), { flex: 1, backgroundColor: LOOK[look][0], cornerRadius: '10px', paddingAll: '9px', action: typeof to === 'string' ? { type: 'uri', label: cut(label, 20), uri: to } : to });
// 一排一排的按鈕：[文字, 動作, 顏色, 第二行小字]
const grid = (rows, gap = '8px') => rows.map(r => ({ type: 'box', layout: 'horizontal', spacing: '8px', margin: gap, contents: r.map(([label, to, look, small]) => { const b = button(label, to, look); return small ? { ...b, paddingAll: '7px', contents: [...b.contents, ...text(small, 20, 15, { align: 'center', color: LOOK[look][1], lineSpacing: '2px' })] } : b; }) }));
const bubble = (tone, title, body) => ({
  type: 'bubble', size: 'giga',
  header: box(title, { backgroundColor: TONE[tone].bg, paddingAll: '12px', paddingStart: '14px' }),
  body: box(body, { paddingAll: '14px', backgroundColor: '#FFFFFF' }),
});
const flex = (alt, contents) => ({ type: 'flex', altText: cut(alt, 390), contents });

// 估計卡片在小手機上的高度：卡片寬 280，LINE 字級「普通」。小手機的聊天畫面大約看得到 530
export const ROOM = 520;
const px = v => parseInt(v) || 0;
const wide = t => [...t].reduce((n, c) => n + (c.codePointAt(0) > 0x2000 ? 1 : .55), 0);
function tall(c, w) {
  const m = px(c.margin);
  if (c.type === 'text') return m + c.text.split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(wide(l) * px(c.size) / w - .01)), 0) * (px(c.size) * 1.2 + px(c.lineSpacing));
  const pad = px(c.paddingAll) * 2, row = c.layout === 'horizontal', inner = row ? (w - pad - px(c.spacing) * (c.contents.length - 1)) / c.contents.length : w - pad;
  const all = c.contents.map(x => tall(x, inner));
  return m + pad + (row ? Math.max(...all) : all.reduce((a, b) => a + b, 0));
}
export const height = b => Math.round(tall(b.header, 280) + tall(b.body, 280));

// 固定說明（歡迎、群組介紹、提醒）：第一段是標題；紅黃燈各放一格底色；後面的說明字小一點
const prose = (t, [main, small] = [18, 16], hint, buttons = []) => {
  const [title, ...rest] = t.trim().split(/\n{2,}/);
  let fine = false;
  const body = rest.flatMap((p, i) => {
    if (LIGHT[[...p][0]]) { fine = true; return p.split('\n').map(l => box(text(l, 60, main, { weight: 'bold' }), { backgroundColor: LIGHT[[...l][0]] ?? '#FFFFFF', cornerRadius: '8px', paddingAll: '6px', paddingStart: '10px', margin: '6px' })); }
    return text(p, 400, fine || i > 1 ? small : main, i ? { margin: '10px' } : {});
  });
  return bubble('chat', text(title, 60, main + 2, { weight: 'bold', color: TONE.chat.fg }), [...body, ...text(hint, 60, 16, { weight: 'bold', align: 'center', color: '#1F5C3A', margin: '10px' }), ...buttons.map(b => ({ ...button(...b), margin: '10px' }))]);
};
export const notice = (t, buttons) => flex(t, prose(t, undefined, '', buttons));
// 「我在吃的藥」用的卡片。通知和鎖定畫面只會看到標題，不會露出吃什麼藥
const BACK = { red: '#FDE7E5', yellow: '#FFF3C4' };
export const sheet = (title, parts, rows) => flex(title, bubble('chat', text(title, 60, 20, { weight: 'bold', color: TONE.chat.fg }), [
  ...parts.filter(Boolean).flatMap((p, i) => { const margin = i ? '6px' : '0px', t = text(p.text, 400, p.size ?? 18, { ...(p.bold ? { weight: 'bold' } : {}), ...(p.soft ? { color: '#5A5A5A' } : {}) }); return p.back ? [box(t, { backgroundColor: BACK[p.back], cornerRadius: '8px', paddingAll: '9px', margin })] : [{ ...t[0], margin }]; }),
  ...grid(rows),
]));
// 卡片上的字，卡片傳不出去時改用這個
export const spoken = c => { const f = x => Array.isArray(x) ? x.flatMap(f) : !x ? [] : x.type === 'text' ? [x.text] : f([x.header, x.body, x.contents]); return f(c.contents).join('\n'); };
// 判讀卡片裡的用藥提醒。head：標題已經寫了，就不再寫一次「您在吃…」
const careful = (m, w, head, n, margin = '8px') => box([
  ...(head ? [] : text(w.meds.sub(m), 90, 17, { weight: 'bold' })),
  ...m.hits.slice(0, n ? 2 : 1).flatMap((h, i) => [...text(w.meds.row(h), 90, 17, { weight: 'bold', color: '#8E1B1B', ...(i || !head ? { margin: '6px' } : {}) }), ...(i < n ? text(w.meds.text(h), 70, 16) : [])]),
  ...text(w.meds.more(m.hits.slice(n ? 2 : 1)), 90, 16, { margin: '6px' }),
  ...text(w.meds.keep, 80, 16, { weight: 'bold', margin: '6px' }),
], { backgroundColor: m.level === 'no' ? BACK.red : BACK.yellow, cornerRadius: '8px', paddingAll: '10px', margin });

// 中文在第一張，英文在第二張。LINE 會把兩張拉成一樣高，所以兩張的長度要接近
export const greeting = ([zh, en], [toEn, toZh]) => flex(zh + '\n\n' + en, { type: 'carousel', contents: [prose(zh, [18, 16], toEn), prose(en, [16, 15], toZh)] });

// 查到政府的紀錄：alert 是產品本身有問題，record 是廣告被罰過。a.text 是 AI 對這則訊息的結論
export function record(a, w, { url, share, about, heard }) {
  const r = a.alert ?? a.record, t = a.alert ? { ...w.alert, title: w.alert.title(r), sub: w.alert.sub(r), fair: w.alert.fair(r) } : w.record, c = TONE.record.fg;
  const note = heard ? w.heard(cut(heard, 36)) : about && w.about(cut(about, 11));
  const build = (nn, na) => bubble('record', [...text(t.title, 60, 24, { weight: 'bold', color: c }), ...text(t.sub, 80, 18, { weight: 'bold', color: c })], [
    ...text(note, 100, 15, { color: '#5A5A5A' }),
    ...text(t.name(cut(r.name, nn)), 120, 18, { weight: 'bold', ...(note ? { margin: '4px' } : {}) }),
    ...text(t.when(r), 120, 18, { margin: '8px' }),
    ...text(t.fair, 140, 16, { color: '#5A5A5A', margin: '8px' }),
    ...text(a.meds && w.meds.line(a.meds), 120, 16, { weight: 'bold', color: '#8E1B1B', margin: '8px' }),
    ...text(na && a.text, na, 18, { margin: '8px' }),
    { ...button(t.more, url, 'plain'), margin: '12px' },
    { type: 'box', layout: 'horizontal', spacing: '8px', margin: '8px', contents: [a.alert ? button(t.call, 'tel:1919', 'red') : button(w.call, 'tel:165', 'red'), ...(share ? [button(w.send, share, 'green')] : [])] },
  ]);
  const long = w.latin ? 2 : 1, cards = [[30, 60 * long], [24, 36 * long], [20, 0]].map(x => build(...x));
  return flex([t.title, t.sub, t.name(r.name), t.when(r)].join('\n'), cards.find(b => height(b) <= ROOM) ?? cards.at(-1));
}

// 判斷結果。w 是固定文字（中文或英文），about 是群組裡原本那則訊息，heard 是從錄音聽到的話
export function answer(a, w, { links, share, shop, about, heard, short, near }) {
  const m = a.meds, head = m && (a.level === 'ok' || a.level === 'chat'); // 沒有別的警訊時，用藥提醒就是這張卡片的結論
  const tone = head ? m.level === 'no' ? 'danger' : 'caution' : a.level;
  const c = TONE[tone].fg, [name, sub] = head ? [w.meds.title[m.level], w.meds.sub(m)] : w.card[a.level], chat = a.level === 'chat';
  const long = w.latin ? 2.2 : 1; // 英文同樣的意思，字元數大約是中文的兩倍
  const note = heard ? w.heard(cut(heard, 36 * long)) : about && w.about(cut(about, 11));
  const build = (nr, ns, nt, nn = 110, nm = 2, nl = 1) => bubble(tone,
    [...text(name, 60, sub ? 24 : 20, { weight: 'bold', color: c }), ...text(sub, 80, 18, { weight: 'bold', color: c })],
    [
      ...text(note, 100, 15, { color: '#5A5A5A', margin: '0px' }),
      ...(head ? [careful(m, w, true, nm, note ? '8px' : '0px')] : []),
      ...text(nt && (a.text || sub || name), nt * long, 18, { weight: chat || head ? 'regular' : 'bold', margin: head ? '10px' : note ? '4px' : '0px' }),
      ...(m && !head ? [careful(m, w, false, nm)] : []),
      ...(a.reasons ?? []).slice(0, nr).flatMap(x => [...text(x.quote && w.q(cut(x.quote, 14 * long)).replace(/[:：]\s*$/, ''), 80, 16, { weight: 'bold', color: '#8E1B1B', margin: '10px' }), ...text(x.why, 40 * long, 18, { margin: '0px' })]),
      ...(a.steps ?? []).filter(x => cut(x, 1)).slice(0, ns).flatMap((x, i) => [...(i ? [] : text(w.next, 60, 18, { weight: 'bold', color: '#1F5C3A', margin: '12px' })), ...text('・' + x, 30 * long, 18, { margin: '2px' })]),
      ...text(a.basic && w.basic, 100 * long, 15, { color: '#5A5A5A', margin: '10px' }),
      ...text(nn && near, nn * long, 16, { color: '#5A5A5A', margin: '10px' }),
      ...links.slice(0, nl).map(l => ({ ...button(l.label, l.uri, 'plain'), margin: '12px' })),
      ...(a.level === 'danger' || share || shop ? [{ type: 'box', layout: 'horizontal', spacing: '8px', margin: '8px', contents: [
        ...(a.level === 'danger' ? [button(w.call, 'tel:165', 'red')] : []), ...(share ? [button(w.send, share, 'green')] : []), ...(shop ? [button(w.shop, shop, 'green')] : []),
      ] }] : []),
    ]);
  // 太長時先少列一個下一步，再少列一個理由，最後才縮短結論。按鈕一定留著
  const tries = m ? [[1, 1, 70, 90], [1, 0, 70, 90], [0, 1, 70, 90], [0, 0, 70, 90], [0, 0, 70, 0], [0, 0, 40, 0, 1], [0, 0, head ? 0 : 30, 0, 1], [0, 0, head ? 0 : 30, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]] : short ? [[1, 1, 60], [1, 0, 60], [0, 0, 60], [0, 0, 60, 60]] : [[2, 2, chat ? 140 : 70], [2, 1, chat ? 140 : 70], [1, 1, 70], [1, 0, 70], [0, 1, 70, 90], [0, 0, 70, 90], [0, 0, 70, 50]];
  const cards = tries.map(t => build(...t));
  return flex([name, !head && sub, a.text].filter(Boolean).join('\n'), cards.find(b => height(b) <= ROOM) ?? cards.at(-1));
}
