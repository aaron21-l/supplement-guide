// 把食藥署的三個產品登記檔整理成 docs/reg.txt，讓機器人用產品名稱查到登記的成分
// 用法：node tools/reg.mjs 健康食品.csv 進口錠狀膠囊食品.csv 國產維生素類.csv（順序不拘，看欄位分辨）
// 只留品名、主要成分和核准的功效。廠商名稱、電話和地址都不放進來
import fs from 'node:fs';
import '../docs/ads.js';
import '../docs/more.js';
import '../docs/data.js';
import { csv } from './csv.mjs';
const { norm } = globalThis.ADS, KNOWN = new Set(globalThis.DATA.ALL.map(c => c.id));
// 成分 → 網頁上的種類。進口檔寫英文，國產檔寫中文
const TYPE = Object.entries({
  'fish-oil': /FISH (BODY )?OIL|KRILL|SALMON OIL|SEAL OIL|\bDHA\b|\bEPA\b|ALGAL OIL|OMEGA-?3|魚油|藻油|磷蝦/,
  lutein: /LUTEIN|ZEAXANTHIN|MARIGOLD|葉黃素|玉米黃|金盞花/,
  probiotic: /LACTOBAC|BIFIDO|LACTICASEI|LACTIPLANT|LIMOSI|STREPTOCOCCUS THERM|BACILLUS (COAG|SUBT)|LACTOCOCCUS|ENTEROCOCC|PEDIOCOCC|PROBIOTIC|LACTIC ACID BAC|益生菌|乳酸菌|桿菌|雙歧|比菲德|腸球菌|嗜熱鏈/,
  'red-yeast-rice': /RED YEAST|MONASCUS|MONACOLIN|紅[麴麯]/,
  glucosamine: /GLUCOSAMINE|CHONDROITIN|METHYLSULF?PH?ONYL|METHYLSULFONYL|\bMSM\b|TYPE[ -]?(II|2)\b|(SHARK|CHICKEN|NASAL) CARTILAGE|GREEN LIPPED|葡萄[糖醣]胺|軟骨|甲基硫|二甲基碸|二型膠原|貽貝/,
  calcium: /CALCIUM (CARBONATE|CITRATE|AMINO|GLUCONATE|LACTATE|MALATE|BISGLY|HVP|PHOSPHATE, TRIBASIC)|(CORAL|MILK|EGGSHELL|SEAWEED|CHELATED) CALCIUM|RED ALGAE|OYSTER SHELL|HYDROXYAPATITE|(碳酸|檸檬酸|乳酸|葡萄糖酸|海藻|珊瑚|乳清|牛奶|螯合)鈣|牡蠣[殼貝]|磷酸三鈣/,
  'b-complex': /THIAMI|RIBOFLAVIN|PYRIDOX|COBALAMIN|NICOTINAMIDE(?! MONO)|NICOTINIC|NIACIN|PANTOTHEN|FOLIC|FOLATE|BIOTIN|VITAMIN B|維[生他][素命]B|硫胺|核黃素|吡哆|鈷胺|菸鹼|本多酸|泛酸|葉酸|生物素/,
  curcumin: /TURMERIC|CURCUM|薑黃/,
  coq10: /COENZYME|UBIQUI|CO-?ENZYME|CO ?-?Q|輔酵素|輔酶/,
  collagen: /COLLAGEN(?! TYPE)|膠原/,
  'bitter-melon': /BITTER (MELON|GOURD)|MOMORDICA|苦瓜/,
  enzymes: /BROMELAIN|PAPAIN|AMYLASE|PROTEASE|LIPASE|LACTASE|CELLULASE|PANCREATIN|DIASTASE|(?<!CO-?)ENZYME|(?<!輔)酵素|澱粉酶|脂肪酶|蛋白酶/,
  'vitamin-a': /VITAMIN A\b|RETIN[YO]L|CAROTENE|FISH LIVER|COD LIVER|維[生他][素命]A|胡蘿蔔素|視網醇|魚肝油/,
  'vitamin-c': /ASCORB(?!YL PALM)|VITAMIN C\b|ACEROLA|ROSE ?HIP|抗壞血酸(?!棕)|維[生他][素命]C|西印度櫻桃/,
  'vitamin-d': /CALCIFEROL|VITAMIN D|鈣化醇|維[生他][素命]D/,
  'vitamin-e': /TOCOPHER|TOCOTRIEN|VITAMIN E\b|WHEAT GERM OIL|生育醇|維[生他][素命]E|小麥胚芽油|生育三烯/,
  'vitamin-k': /MENAQUIN|PHYLLOQUIN|PHYTONAD|VITAMIN K|維[生他][素命]K/,
  iron: /FERROUS|FERRIC (?!OXIDE)|CARBONYL IRON|HEME|(?<!氧化)鐵(?!氧)|亞鐵|血紅素/,
  zinc: /\bZINC|鋅/,
  magnesium: /MAGNESIUM (?!STEARATE|SILIC|TRISIL)|(檸檬酸|甘胺酸|氧化|氯化|碳酸|硫酸|蘋果酸|葡萄糖酸)鎂/,
  chromium: /CHROMIUM|鉻/,
  selenium: /SELEN|硒/,
  bilberry: /BILBERR|BLUEBERR|VACCINIUM MYRT|LINGONBERR|山桑子|藍莓/,
  astaxanthin: /ASTAXANTHIN|HAEMATOCOCC|蝦紅素|蝦青素|[紅血]球藻/,
  nattokinase: /NATTO|納豆/,
  garlic: /GARLIC|ALLIUM SATIVUM|蒜/,
  ginkgo: /GINKGO|銀杏/,
  flaxseed: /FLAX|LINSEED|PERILLA|亞麻|紫蘇[油籽]/,
  'grape-seed': /GRAPE|RESVERATROL|PINE BARK|POLYGONUM CUSP|葡萄籽|白藜蘆醇|松樹皮|虎杖/,
  lecithin: /PHOSPHATIDYL ?SERINE|磷脂醯?質?絲胺酸/,
  'royal-jelly': /ROYAL JELLY|蜂王[乳漿]/,
  propolis: /PROPOLIS|蜂膠/,
  reishi: /REISHI|GANODERMA|靈芝/,
  antrodia: /ANTRODIA|TAIWANOFUNGUS|樟芝/,
  cordyceps: /CORDYCEPS|冬蟲|蟲草/,
  ginseng: /GINSENG|PANAX|人[參蔘]|高麗[參蔘]|[紅西粉]洋?[參蔘]/,
  'deer-antler': /ANTLER|DEER|TURTLE|鹿(?!角菜)|龜板/,
  'birds-nest': /BIRD.?S? ?NEST|燕[窩窝]/,
  'chicken-essence': /CHICKEN (ESSENCE|EXTRACT)|雞精|雞肉萃/,
  clam: /CLAM\b|CORBICULA|蜆/,
  'dong-quai': /ANGELICA|DONG QUAI|當歸|四物/,
  fiber: /PSYLLIUM|INULIN|DIETARY FIB|GLUCOMANNAN|KONJAC|XYLOOLIGO|FRUCTOOLIGO|洋?車前[子草]|菊[糖苣]|膳食纖維|難消化性|葡甘露|寡糖/,
  'milk-thistle': /MILK THISTLE|SILYM|SILYB|ARTICHOKE|[水奶乳]飛?薊|朝鮮薊/,
  gaba: /AMINO ?-?BUTYR|\bGABA\b|胺基丁酸/,
  sesame: /SESAM|芝麻/,
  melatonin: /MELATONIN|褪黑/,
  cranberry: /CRANBERR|蔓越莓/,
  'pumpkin-seed': /PUMPKIN|SAW PALMETTO|南瓜[籽子]|鋸葉?棕/,
  'soy-isoflavone': /ISOFLAVON|RED CLOVER|BLACK COHOSH|DAIDZ|GENIST|異黃酮|苜蓿花|黑升麻/,
  maca: /\bMACA\b|[瑪馬]卡|瑪咖/,
  'evening-primrose': /PRIMROSE|BORAGE|月見草|琉璃苣/,
  hyaluronic: /HYALURON|ROOSTER COMB|玻尿酸|透明質酸|雞冠/,
  glutathione: /GLUTATHIONE|[穀榖麩]胱甘/,
  'kidney-bean': /KIDNEY BEAN|PHASEOLUS|GARCINIA|HYDROXYCITR|BRINDALL|CARNITINE|白腎豆|藤黃果|肉鹼/,
  'green-tea': /GREEN TEA|CATECHIN|綠茶|兒茶素/,
  fucoidan: /FUCO|FUCUS|BROWN (ALGAE|SEAWEED)|褐藻|藻褐/,
  amino: /L-(LEUCINE|ISOLEUCINE|VALINE|ARGININE|GLUTAMINE|CITRULL|ORNITH)|WHEY|CREATINE|白胺酸|纈胺酸|精胺酸|麩醯胺酸|乳清蛋白|肌酸|瓜胺酸|鳥胺酸|支鏈胺基酸/,
  algae: /SPIRULINA|CHLORELLA|螺旋藻|藍藻|綠藻|小球藻/,
  noni: /\bNONI|MORINDA|諾麗/,
  nmn: /NICOTINAMIDE (MONONUC|RIBO)|\bNMN\b|單核苷酸/,
  rhodiola: /RHODIOLA|紅景天/,
  lactoferrin: /LACTOFERRIN|COLOSTRUM|乳鐵蛋白|初乳/,
}).map(([id, re]) => [id, new RegExp(re.source, 'i')]).filter(([id]) => KNOWN.has(id));
// 網頁上沒有說明、但值得告訴長輩的成分
const OTHER = Object.entries({ 綠咖啡: 'GREEN COFFEE|綠咖啡|生咖啡', 
  番茄紅素: 'LYCOPENE|TOMATO|[番蕃]茄紅素', 小米草: 'EYEBRIGHT', 貓爪藤: "CAT'S CLAW|貓爪藤", 牛磺酸: 'TAURINE|牛磺酸', 花粉: 'POLLEN|花粉', 色胺酸: 'TRYPTOPHAN|色胺酸', 決明子: 'CASSIAE TORAE|決明子', 薑: 'GINGER(?! FLAVOR)|(?<!生)薑(?!黃)', 葉下珠: 'PHYLLANTHUS|CHANCA|葉下珠', 洋蔥: 'ONION|洋蔥', 黃耆: 'ASTRAGAL|黃耆', 洋甘菊: 'CHAMOMILE|CAMOMILE|洋甘菊', 酵母葡聚醣: 'BETA-GLUCAN|葡聚[醣糖]', 山藥: 'WILD YAM|山藥', 甲殼素: 'CHITOSAN|甲殼', 植物固醇: 'PHYTOSTEROL|植物固醇', 蕁麻: 'NETTLE|蕁麻', 鯊魚肝油: 'SHARK LIVER|SQUAL[EA]NE|鯊魚肝|鯊烯', 甘露糖: 'D-MANNOSE|甘露糖', 山楂: 'HAWTHORN|山楂', 聖潔莓: 'CHASTE|聖潔莓', 西番蓮: 'PASSION FLOWER|西番蓮', 茶胺酸: 'THEANINE|茶胺酸', 橄欖葉: 'OLIVE LEAF|橄欖葉', 石榴: 'POMEGRANATE|石榴', 黑種草: 'BLACK CUMIN|黑種草', 珍珠粉: 'PEARL POWDER|珍珠粉', 紫錐花: 'ECHINACEA|紫錐', 肉蓯蓉: 'CISTANCHE|肉蓯蓉', 武靴葉: 'GYMNEMA|武靴', 五味子: 'SCHISANDRA|五味子', 刺五加: 'ELEUTHERO|刺五加', 葫蘆巴: 'FENUGREEK|葫蘆巴', 番紅花: 'SAFFRON|番紅花', 枸杞: 'LYCII|WOLFBERRY|枸杞', 巴拿巴葉: 'BANABA|巴拿巴', 瓜拿納: 'GUARANA|瓜拿納', 酸棗仁: 'ZIZIPHI|酸棗仁', 桑葉: 'MULBERRY|桑葉', 積雪草: 'GOTU KOLA|CENTELLA|積雪草', 啤酒花: 'HOPS|啤酒花', 蘆薈: 'ALOE|蘆薈', 纈草: 'VALERIAN|纈草', 東革阿里: 'TONGKAT|東革', 牡蠣: 'OYSTER (MEAT|EXTRACT)|牡蠣(?![殼貝])', 啤酒酵母: 'BREWER|BEER YEAST|啤酒酵母', 薄荷: 'PEPPERMINT (?!FLAVOR)|薄荷(?!腦)', 茴香: 'FOENICULI|茴香', 膠原酵母: 'CANDIDA UTILIS', 乳木果: 'SHEA BUTTER', 椰子油: 'COCONUT OIL|椰子油', 胎盤: 'PLACENTA|胎盤', 神經醯胺: 'CERAMIDE|神經醯胺', 辣椒: 'CAPSICUM|CAYENNE|辣椒', 燕麥纖維: 'OAT FIB|β-聚葡萄|聚葡萄[糖醣]', 聚麩胺酸: 'POLYGLUTAM|聚麩胺酸' }).map(([n, re]) => [n, new RegExp(re, 'i')]);
const VIT = new Set(['b-complex', 'vitamin-a', 'vitamin-c', 'vitamin-d', 'vitamin-e', 'vitamin-k', 'calcium', 'iron', 'zinc', 'magnesium', 'chromium', 'selenium']);
const RE = Object.fromEntries(TYPE);
const hit = (L, t) => L.filter(([, re]) => re.test(t)).map(([k]) => k);
// 名稱裡有的排最前面；五種以上維他命和礦物質一起出現，就算綜合維他命；常拿來當抗氧化劑或色素的排最後
function kinds(name, ing) {
  const first = hit(TYPE, name).sort((a, b) => name.search(RE[a]) - name.search(RE[b])), all = hit(TYPE, ing.join('\n')), rest = all.filter(k => !first.includes(k));
  const vit = rest.filter(k => VIT.has(k)), many = all.filter(k => VIT.has(k)).length > 4 && !first.some(k => VIT.has(k) && k !== 'b-complex');
  const out = [...first, ...rest.filter(k => !VIT.has(k)), ...(many ? ['multivitamin'] : vit.filter(k => k !== 'vitamin-e' && k !== 'vitamin-a')), ...(many ? [] : vit.filter(k => k === 'vitamin-e' || k === 'vitamin-a').filter(() => first.length + rest.length < 3))];
  if (many && /綜合|多種|善存|MULTI/i.test(name)) out.sort((a, b) => (b === 'multivitamin') - (a === 'multivitamin'));
  return out;
}
const ent = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const roc = d => { const m = /^(\d{2,3})(\d\d)(\d\d)$/.exec(d ?? ''); return m ? +m[1] + 1911 + m[2] + m[3] : ''; };
const today = new Date().toISOString().slice(0, 10).replaceAll('-', ''), by = new Map(), count = { h: 0, i: 0, d: 0 };
for (const f of process.argv.slice(2)) for (const r of csv(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''))) {
  const src = '許可證字號' in r ? 'h' : '核備函字號' in r ? 'i' : '查驗登記證號' in r ? 'd' : ''; if (!src) throw new Error('看不懂這個檔案：' + f);
  const name = ent(r.中文品名).replace(/\s+/g, ' ').trim().slice(0, 60), n = norm(name); if (!n) continue;
  const old = src === 'h' ? !/核可|併証/.test(r.證況) : roc(r.有效日期) < today;
  const ing = ent(src === 'h' ? r.保健功效相關成分 : r.成分 ?? '').split(src === 'h' ? /[\r\n,，、;；]+/ : ';;').map(x => x.trim()).filter(Boolean);
  const ids = kinds(name + ' ' + (r.英文品名 ?? ''), ing), more = hit(OTHER, ing.join('\n'));
  const claim = src === 'h' ? [...new Set((r.保健功效 ?? '').split(/[,，、]/).map(x => x.replace(/^.*（規格標準）-/, '').replace(/功能$/, '').trim()).filter(Boolean))].join('、') : '';
  const row = { name, src, old, ids: ids.slice(0, 5), more: more.slice(0, Math.max(0, 5 - ids.length)), total: ids.length + more.length, claim, no: src === 'h' ? r.許可證字號.replace(/[(（].*$/, '') : '' }, was = by.get(n);
  if (!was || was.old && !old || was.old === old && src === 'h') by.set(n, row);
}
const rows = [...by].sort((a, b) => a[0].localeCompare(b[0]));
for (const [, r] of rows) count[r.src]++;
fs.writeFileSync(new URL('../docs/reg.txt', import.meta.url), ['reg', process.env.DATE ?? today, rows.length].join('\t') + '\n' + rows.map(([n, r]) => [n, r.name, r.src + (r.old ? '-' : ''), r.ids.join(','), r.more.join('、'), r.total > r.ids.length + r.more.length ? 1 : '', r.claim, r.no].join('\t')).join('\n') + '\n');
console.log(`整理成 ${rows.length} 個產品：健康食品 ${count.h}、進口錠狀膠囊 ${count.i}、國產維生素類 ${count.d}；已到期 ${rows.filter(r => r[1].old).length}；看不出主要成分 ${rows.filter(r => !r[1].ids.length && !r[1].more.length).length}`);
