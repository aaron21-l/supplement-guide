import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import '../docs/more.js'; import '../docs/data.js'; import '../docs/products.js';
const { C } = globalThis.DATA, { P, KEY, MEDS, LEVEL, SRC, warn, talkGroup, talkProduct, talkMeds } = globalThis.SHOP;
const ids = C.flatMap(c => c.p.map(p => p[3]));
test('compare: every product in the list has its own complete page', () => {
  assert.equal(new Set(ids).size, 36); assert.deepEqual(Object.keys(P).sort(), [...ids].sort());
  for (const p of Object.values(P)) { for (const k of ['name', 'brand', 'full', 'each']) assert.ok(p[k], p.id + ' ' + k); assert.ok(p.price > 0 && p.servings > 0 && p.ing.length, p.id); assert.match(p.url, /^https:\/\/nutrientcompare\.com\/supplements\//); }
  for (const c of C) assert.ok(KEY[c.id], c.id);
});
test('compare: a limit warning always shows a source and a real excess', () => {
  for (const p of Object.values(P)) { for (const [n, max, has, s] of p.over ?? []) { const f = x => parseFloat(String(x).replace(/,/g, '')); assert.ok(f(has) > f(max), p.id + n); assert.ok(SRC[s], p.id + n); } for (const w of warn(p)) { if (w.s) assert.ok(SRC[w.s]); if (w.med) assert.ok(w.med === 'drugs' || MEDS.some(m => m.id === w.med)); } }
  for (const m of MEDS) for (const [l, x, t, s] of m.r) { assert.ok(LEVEL[l] && t, m.id); if (x.c) assert.ok(C.some(c => c.id === x.c)); if (x.has) assert.ok(Object.values(P).some(p => p.has?.includes(x.has))); if (s) assert.ok(SRC[s]); }
});
test('compare: spoken texts are complete', () => { for (const t of [...C.map(c => talkGroup(c.id)), ...ids.map(talkProduct), talkMeds('drugs'), ...MEDS.map(m => talkMeds(m.id))]) { assert.ok(t.length > 30, t); assert.doesNotMatch(t, /undefined|null|NaN|\[object/); } });
test('compare: our pages link to ourselves; only the credit goes to the source site', () => {
  const index = fs.readFileSync('docs/index.html', 'utf8'), page = fs.readFileSync('docs/compare.html', 'utf8');
  assert.doesNotMatch(index, /nutrientcompare\.com|\$\{NC\}/); assert.match(index, /compare\.html#\$\{p\[3\]\}/); assert.match(page, /credit\(p\.url/);
  for (const c of C) assert.ok(!c.src.some(s => /nutrientcompare/.test(s.u)), c.id);
});
