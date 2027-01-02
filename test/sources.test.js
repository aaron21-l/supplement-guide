// 首頁最後面的「這些資料從哪裡來」：寫出來的單位、日期和筆數要和真正用到的資料一樣
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import '../docs/more.js'; import '../docs/data.js'; import '../docs/meds.js'; import '../docs/products.js'; import '../docs/sources.js';
import { LIST } from '../src/alerts.js';
const { NUM, med, pages, lost, html } = globalThis.SOURCES, page = fs.readFileSync('docs/index.html', 'utf8'), all = html();
test('sources: every health source we cite belongs to a named organisation', () => { assert.deepEqual(lost, []); assert.ok(pages > 100); for (const [n, l] of med) assert.ok(l.length && l.every(([t, u]) => t && /^https?:/.test(u)), n); assert.equal(new Set(med.flatMap(([, l]) => l.map(x => x[1]))).size, pages); });
test('sources: journal papers are not counted as government pages', () => { const gov = med.find(([n]) => n.includes('NIH'))[1]; assert.ok(!gov.some(([, u]) => /pmc|pubmed/.test(u))); });
test('sources: dates and counts match the data files', () => { const head = f => fs.readFileSync(f, 'utf8').split('\n', 1)[0].split('\t'); assert.equal(NUM.ads, +head('docs/ads.txt')[1]); assert.equal(NUM.reg, +head('docs/reg.txt')[2]); assert.equal(NUM.alerts, LIST.length); assert.match(all, /民國 115 年 12 月 18 日/); });
test('sources: it is the last section, says nobody endorsed us, and credits the price site as a private one', () => {
  assert.equal(page.match(/<section[^>]*>/g).at(-1), '<section class="band" id="sources">'); assert.match(page, /也沒有推薦這個網站/); assert.match(page, /還沒有請醫師或藥師審過/);
  assert.match(all, /href="https:\/\/nutrientcompare\.com\/"[^>]*>NutrientCompare<\/a><\/b>：民間的比價網站，不是政府單位/); assert.doesNotMatch(all, /undefined|null|NaN|\[object/);
});
