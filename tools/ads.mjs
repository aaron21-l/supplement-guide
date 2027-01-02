// 把食藥署的開放資料整理成 docs/ads.txt。用法：node tools/ads.mjs 食品廣告.csv 藥品廣告.csv
// 只留「處分結案」（真的被罰）的紀錄；輔導、未違規、沒有寫結果的都不用。廠商和負責人的名字不放進來
// 藥品檔裡有一大半是「沒有執照的人在網路上賣藥」或「沒有登記的進口藥」，同名的藥可能是正常的（例如合利他命），所以只留廣告說錯話的
import fs from 'node:fs';
import '../docs/ads.js';
const { norm, split, stopWords } = globalThis.ADS;
function csv(t) { // 欄位裡可能有換行和逗號
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c; }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows.shift(); return rows.filter(r => r.length === head.length).map(r => Object.fromEntries(head.map((h, i) => [h, r[i].trim()])));
}
const day = s => { const m = /^(\d+)\s+(\d+)\s+(\d{4})/.exec(s); return m && +m[3] > 2000 ? m[3] + m[1].padStart(2, '0') + m[2].padStart(2, '0') : ''; };
const files = process.argv.slice(2); if (!files.length) throw new Error('請給 CSV 檔');
const all = files.flatMap(f => csv(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')));
for (const k of ['違規產品名稱', '處分機關', '處分日期', '查處情形']) if (!(k in all[0])) throw new Error('缺少欄位：' + k);
const wrongAd = r => !('違規情節' in r) || (/廣告|宣播|刊播|療效/.test(r.違規情節) && !/無照|非藥商|藥商資格|查驗登記|偽藥|禁藥|菸|第?27條/.test(r.違規情節 + r.處分法條));
const fined = all.filter(r => r.查處情形 === '處分結案' && day(r.處分日期) && wrongAd(r));
// 很多不同賣家都用的字不是品牌，不能拿來辨認產品
const stop = stopWords(all.map(r => [norm(r.違規產品名稱), r.違規廠商名稱或負責人]));
const by = new Map();
for (const r of fined) {
  const name = r.違規產品名稱.replace(/\s+/g, ' ').slice(0, 120), n = norm(name); if (!n) continue;
  const d = day(r.處分日期), o = by.get(n);
  if (!o) by.set(n, { name, d, who: r.處分機關, n: 1 }); else { o.n++; if (d > o.d) Object.assign(o, { d, who: r.處分機關 }); }
}
// 各縣市公告裡有、食藥署開放資料還沒有的名稱
const more = fs.readFileSync(new URL('more-ads.tsv', import.meta.url), 'utf8').split('\n').filter(l => l && l[0] !== '#').map(l => l.split('\t'));
let extra = 0;
for (const [d, who, name] of more) { const n = norm(name); if (n && !by.has(n)) { by.set(n, { name, d, who, n: 1 }); extra++; } }
const until = fined.map(r => day(r.處分日期)).sort().at(-1);
const rows = [...by].sort((a, b) => b[1].d.localeCompare(a[1].d));
fs.writeFileSync(new URL('../docs/ads.txt', import.meta.url), ['ads', until, rows.length, [...stop].join(' ')].join('\t') + '\n' + rows.map(([n, o]) => [n, o.name, o.d, o.who, o.n].join('\t')).join('\n') + '\n');
console.log(`全部 ${all.length} 筆，被罰 ${fined.length} 筆，整理成 ${rows.length} 個產品名稱（縣市公告補了 ${extra} 個），最新 ${until}，常見字 ${stop.size} 個`);
if (process.env.SHOW) { const y = {}; for (const r of fined) { const k = day(r.處分日期).slice(0, 4); y[k] = (y[k] ?? 0) + 1; } console.log(y); console.log([...stop].slice(0, 400).join(' ')); }
