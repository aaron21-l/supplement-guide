import test from 'node:test'; import assert from 'node:assert/strict';
import '../docs/data.js'; import '../docs/guide.js';
const { find } = globalThis.GUIDE;
const go = (t, id) => assert.deepEqual(find([].concat(t)), { type: 'go', id }, String(t));
test('voice: every category is found by its own name', () => { for (const c of globalThis.DATA.C) go(c.n, c.id); });
test('voice: words the phone often mishears still arrive', () => { for (const [t, id] of [['我想看紅區', 'red-yeast-rice'], ['夜黃素', 'lutein'], ['蓋片', 'calcium'], ['姜黃', 'curcumin'], ['逼群', 'b-complex'], ['Q 十', 'coq10'], ['輔酵素', 'coq10'], ['一生菌好嗎', 'probiotic'], ['交園蛋白', 'collagen'], ['維骨力', 'glucosamine']]) go(t, id); go(['語文', '魚油'], 'fish-oil'); });
test('voice: asking for help wins over a product name', () => { go('我要打電話求助', 'help'); go('我買魚油被騙了', 'help'); go('已經匯錢了', 'help'); go('小綠人標章', 'label'); go('這個廣告是真的嗎', 'claims'); go('全部有哪些', 'all'); });
test('voice: a health problem is never turned into a product by itself', () => { assert.deepEqual(find(['我膝蓋痛']), { type: 'body', ids: ['glucosamine'] }); assert.equal(find(['我血糖太高要吃什麼']).type, 'body'); assert.equal(find(['我胸口很痛']).type, 'sos'); assert.equal(find(['魚油', '喘不過氣']).type, 'sos'); });
test('voice: two names ask which one; page commands; unknown stays unknown', () => { assert.deepEqual(find(['魚油跟葉黃素']).ids, ['fish-oil', 'lutein']); assert.equal(find(['字太小了']).type, 'bigger'); assert.equal(find(['關閉']).type, 'stop'); assert.equal(find(['今天天氣很好']).type, 'none'); });
