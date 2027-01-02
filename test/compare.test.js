import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import '../docs/more.js'; import '../docs/data.js'; import '../docs/meds.js'; import '../docs/products.js';
const { C } = globalThis.DATA, { P, KEY, CHECK, warn, talkGroup, talkProduct } = globalThis.SHOP, { MEDS, SRC, talkMeds } = globalThis.MED;
const ids = C.flatMap(c => c.p.map(p => p[3]));
test('compare: every product in the list has its own complete page', () => {
  assert.equal(new Set(ids).size, 36); assert.deepEqual(Object.keys(P).sort(), [...ids].sort());
  for (const p of Object.values(P)) { for (const k of ['name', 'brand', 'full', 'each']) assert.ok(p[k], p.id + ' ' + k); assert.ok(p.price > 0 && p.servings > 0 && p.ing.length, p.id); assert.match(p.url, /^https:\/\/nutrientcompare\.com\/supplements\//); }
  for (const c of C) assert.ok(KEY[c.id], c.id);
});
test('compare: a limit warning always shows a source and a real excess', () => {
  for (const p of Object.values(P)) { for (const [n, max, has, s] of p.over ?? []) { const f = x => parseFloat(String(x).replace(/,/g, '')); assert.ok(f(has) > f(max), p.id + n); assert.ok(SRC[s], p.id + n); } for (const w of warn(p)) { if (w.s) assert.ok(SRC[w.s]); if (w.med) assert.ok(w.med === 'drugs' || MEDS.some(m => m.id === w.med)); } }
});
test('compare: spoken texts are complete', () => { for (const t of [...C.map(c => talkGroup(c.id)), ...ids.map(talkProduct), talkMeds('drugs'), ...MEDS.map(m => talkMeds(m.id))]) { assert.ok(t.length > 30, t); assert.doesNotMatch(t, /undefined|null|NaN|\[object/); } });
test('compare: every product says what was checked on the official page', () => {
  for (const p of Object.values(P)) { assert.match(p.web, /^https:\/\//, p.id); assert.ok(CHECK[p.chk], p.id); if (p.gov) assert.match(p.gov[1], /\.gov(\.tw)?\//, p.id); if (p.mark) assert.match(p.gov[1], /consumer\.fda\.gov\.tw/, p.id); assert.ok(!(p.none && p.allergy), p.id); }
  const say = warn(P['doctors-best-21']).map(w => w.t).join(); assert.match(say, /蝦、蟹/); // 官網寫含蝦蟹，不可以漏掉
  for (const [id, n] of [['carlson-1751', 60], ['carlson-5470', 60], ['carlson-2073', 50]]) assert.equal(P[id].servings, n, id); // 官網價目表上，這個價格是小瓶的
});
test('compare: our pages link to ourselves; only the credit goes to the source site', () => {
  const index = fs.readFileSync('docs/index.html', 'utf8'), page = fs.readFileSync('docs/compare.html', 'utf8');
  assert.doesNotMatch(index, /nutrientcompare\.com|\$\{NC\}/); assert.match(index, /compare\.html#\$\{p\[3\]\}/); assert.match(page, /credit\(p\.url/);
  for (const c of C) assert.ok(!c.src.some(s => /nutrientcompare/.test(s.u)), c.id);
});
