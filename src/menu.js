// 聊天室下面的選單（LINE 圖文選單）：六格，兩格一排。圖在 docs/menu.png，原圖是 tools/menu.html
// 打開 /status 時會檢查，圖或按鈕改過就自動換成新的。只在手機的一對一聊天出現，群組和電腦版看不到
const W = 2500, H = 1200, TAG = '照妖鏡選單 ', OURS = /^(照妖鏡|四格)選單 /; // 四格：改版以前的名字，要一起清掉
const spot = (x, y, action) => ({ bounds: { x: x * W / 2, y: y * H / 3, width: W / 2, height: H / 3 }, action });
export const design = site => ({
  size: { width: W, height: H }, selected: true, chatBarText: '按這裡開關選單',
  areas: [
    spot(0, 0, { type: 'postback', label: '我在吃的藥', data: 'meds', displayText: '我在吃的藥' }),
    spot(1, 0, { type: 'uri', label: '網站', uri: site + '?openExternalBrowser=1' }),
    spot(0, 1, { type: 'postback', label: '語音輸入', data: 'voice', inputOption: 'openVoice' }), // 直接打開 LINE 的錄音鍵
    spot(1, 1, { type: 'postback', label: '查看附近藥局', data: 'pharmacy', displayText: '查看附近藥局' }),
    spot(0, 2, { type: 'uri', label: '撥打165', uri: 'tel:165' }),
    spot(1, 2, { type: 'postback', label: '回報問題', data: 'report', displayText: '回報問題' }),
  ],
});

// 裝好回傳空字串，沒裝好回傳原因。可以重複執行，已經是最新的就不動
export async function install(env, ask, line) {
  const auth = { authorization: `Bearer ${env.LINE_CHANNEL_ACCESS_TOKEN}` };
  const drop = id => fetch('https://api.line.me/v2/bot/richmenu/' + id, { method: 'DELETE', headers: auth }).catch(() => {});
  try {
    const file = await env.ASSETS?.fetch(new URL('menu.png', env.SITE).href);
    if (!file?.ok) return '找不到選單圖片';
    const image = await file.arrayBuffer(), look = design(env.SITE);
    const hash = await crypto.subtle.digest('SHA-256', await new Blob([JSON.stringify(look), image]).arrayBuffer());
    const name = TAG + [...new Uint8Array(hash)].slice(0, 6).map(b => b.toString(16).padStart(2, '0')).join('');
    const [list, now] = await Promise.all([ask(env, 'richmenu/list'), ask(env, 'user/all/richmenu')]);
    if (!list) return '讀不到目前的選單';
    const ours = (list.richmenus ?? []).filter(m => OURS.test(m.name)), same = ours.filter(m => m.name === name);
    if (now && same.some(m => m.richMenuId === now.richMenuId)) return '';
    const use = async id => (await line(env, 'user/all/richmenu/' + id)).ok;
    let done = false;
    for (const m of same) done ||= await use(m.richMenuId);
    if (!done) {
      const made = await line(env, 'richmenu', { ...look, name });
      if (!made.ok) return 'LINE 不接受選單設定 ' + made.status;
      const id = (await made.json()).richMenuId;
      const put = await fetch(`https://api-data.line.me/v2/bot/richmenu/${id}/content`, { method: 'POST', headers: { ...auth, 'content-type': 'image/png' }, body: image });
      if (!put.ok || !await use(id)) { await drop(id); return put.ok ? '選單沒有辦法啟用' : 'LINE 不接受選單圖片 ' + put.status; }
    }
    // 只刪掉自己做的舊版，不動別人做的選單
    await Promise.all(ours.filter(m => m.name !== name).map(m => drop(m.richMenuId)));
    return '';
  } catch (x) { console.error('menu failed', x?.message); return '連線失敗'; }
}
