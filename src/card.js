// LINE 的大字卡片（Flex Message）。scaling 讓字再跟著長輩在 LINE 設定的字級放大
const INK = '#222222';
const TONE = {
  danger: { bg: '#C62828', fg: '#FFFFFF' }, caution: { bg: '#FFD54F', fg: INK }, ok: { bg: '#E0E0E0', fg: INK }, chat: { bg: '#1F5C3A', fg: '#FFFFFF' },
};
const LIGHT = { '🔴': '#FDE7E5', '🟡': '#FFF3C4', '⚪': '#EFEFEF' };
const cut = (t, n) => { const c = [...String(t ?? '').trim()]; return c.length > n ? c.slice(0, n - 1).join('') + '…' : c.join(''); };
// LINE 不收空白的文字元件，所以空的直接略過
const text = (t, n, more = {}) => cut(t, n) ? [{ type: 'text', text: cut(t, n), wrap: true, scaling: true, size: '20px', lineSpacing: '8px', color: INK, ...more }] : [];
const box = (contents, more = {}) => ({ type: 'box', layout: 'vertical', contents, ...more });
const head = t => text(t, 60, { size: '22px', weight: 'bold', margin: 'xxl', color: '#1F5C3A' });
const LOOK = { red: ['#C62828', '#FFFFFF'], green: ['#1F5C3A', '#FFFFFF'], plain: ['#E6F0E9', '#1F5C3A'] };
// 用 box 當按鈕，字放大時會換行，不會被截掉
const button = (label, uri, look) => box(text(label, 60, { weight: 'bold', align: 'center', color: LOOK[look][1] }), { backgroundColor: LOOK[look][0], cornerRadius: '12px', paddingAll: '14px', margin: 'md', action: { type: 'uri', label: cut(label, 20), uri } });
const bubble = (tone, title, body, footer = []) => ({
  type: 'bubble', size: 'giga',
  header: box(title, { backgroundColor: TONE[tone].bg, paddingAll: '20px' }),
  body: box(body, { paddingAll: '20px', backgroundColor: '#FFFFFF' }),
  ...(footer.length && { footer: box(footer, { paddingAll: '20px', paddingTop: '4px', backgroundColor: '#FFFFFF' }) }),
});
const flex = (alt, contents) => ({ type: 'flex', altText: cut(alt, 390), contents });

// 固定說明（歡迎、群組介紹、提醒）：第一段當標題，其他段落照原文；紅黃燈各放一格底色
const prose = (t, footer = []) => {
  const [title, ...rest] = t.trim().split(/\n{2,}/);
  const body = rest.flatMap(p => LIGHT[[...p][0]]
    ? p.split('\n').map(l => box(text(l, 200, { weight: 'bold' }), { backgroundColor: LIGHT[[...l][0]] ?? '#FFFFFF', cornerRadius: '10px', paddingAll: '12px', margin: 'md' }))
    : text(p, 900, { margin: 'lg' }));
  return bubble('chat', text(title.replace(/好，/, '好，\n'), 200, { size: '23px', weight: 'bold', color: TONE.chat.fg }), body.length ? body : text(title, 200), footer);
};
export const notice = t => flex(t, prose(t));
export const greeting = (texts, hints) => flex(texts.join('\n\n'), { type: 'carousel', contents: texts.map((t, i) => prose(t, text(hints[i], 60, { size: '18px', align: 'center', color: '#1F5C3A', weight: 'bold' }))) });

// 判斷結果。w 是固定文字（中文或英文），about 是群組裡原本那則訊息
export function answer(a, w, { links, share, about, short }) {
  const [nr, ns, nl] = short ? [1, 1, 1] : [3, 3, 2];
  const c = TONE[a.level].fg, [name, sub] = w.card[a.level];
  const reasons = (a.reasons ?? []).slice(0, nr).flatMap(x => {
    const t = [...text(x.quote && w.q(cut(x.quote, 60)).replace(/[:：]\s*$/, ''), 70, { weight: 'bold', color: '#8E1B1B' }), ...text(x.why, 200)];
    return t.length ? [box(t, { margin: 'lg', spacing: 'xs' })] : [];
  });
  const steps = (a.steps ?? []).filter(x => cut(x, 1)).slice(0, ns).flatMap((x, i, all) => text((all.length > 1 ? `${i + 1}. ` : '') + x, 150, { margin: 'lg' }));
  const more = links.slice(0, nl);
  const body = [
    ...text(about && w.about(cut(about, 30)), 60, { size: '17px', color: '#5A5A5A' }),
    ...text(a.text, 900, { weight: a.level === 'chat' ? 'regular' : 'bold', margin: about ? 'lg' : 'none' }),
    ...(reasons.length ? [...head(w.why), ...reasons] : []),
    ...(steps.length ? [...head(w.next), ...steps] : []),
    ...(more.length ? [...head(w.tap), ...more.map(l => button(l.label, l.uri, 'plain'))] : []),
    ...text(a.basic && w.basic, 200, { size: '17px', color: '#5A5A5A', margin: 'xl' }),
  ];
  const footer = [
    ...(a.level === 'danger' ? [button(w.call, 'tel:165', 'red')] : []),
    ...(share ? [button(w.send, share, 'green')] : []),
  ];
  return flex([name, sub, a.text].filter(Boolean).join('\n'), bubble(a.level,
    [...text(name, 60, { size: sub ? '32px' : '24px', weight: 'bold', color: c }), ...text(sub, 80, { size: '22px', weight: 'bold', color: c })],
    body.length ? body : text(sub || name, 80), footer));
}
