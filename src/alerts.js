// 政府說「產品本身有問題」的名單：偷摻藥物、重金屬超標。這比「廣告被罰」嚴重，所以分開放，卡片的說法也不同。
// 每一筆都抄自政府網頁（台灣衛福部、香港衞生署、美國 FDA），最後讀取日期 2027/1/2。不放廠商和負責人的名字。
// 沒放進來的：名稱太普通、會冤枉別人的（例如「葉黃素軟膠囊」「Vitality」），只有單一批號細菌超標的，以及網頁上沒有寫產品名稱的。
import '../docs/ads.js';
const { norm } = globalThis.ADS;
// 驗出什麼。白話寫法：[中文, 英文]
export const WHAT = {
  hide: ['沒有標示的西藥', 'undeclared drugs'], hid: ['瓶子上沒寫的成分', 'ingredients not on the label'], slim: ['已經禁用的減肥藥', 'a banned slimming drug'], sex: ['壯陽藥', 'an erectile dysfunction drug'],
  pain: ['止痛藥', 'painkillers'], steroid: ['類固醇', 'steroids'], sugar: ['降血糖藥', 'a diabetes drug'], fever: ['止痛退燒藥', 'paracetamol'], water: ['利尿劑', 'a water pill'],
  mood: ['抗憂鬱藥', 'an antidepressant'], press: ['血壓藥', 'a blood pressure drug'], fat: ['降血脂藥', 'a cholesterol drug'], lax: ['瀉藥', 'a laxative'], germ: ['抗生素', 'an antibiotic'], fungus: ['抗黴菌藥', 'an antifungal'],
  lead: ['太多鉛', 'too much lead'], mercury: ['太多汞（水銀）', 'too much mercury'],
};
const WHO = { tw: ['衛福部', 'Taiwan MOHW'], hk: ['香港衞生署', 'Hong Kong DH'], us: ['美國 FDA', 'US FDA'] };
const TCM = 'https://dep.mohw.gov.tw/docmap/cp-3190-', MOHW = 'https://www.mohw.gov.tw/cp-', HK = 'https://www.info.gov.hk/gia/general/', FDA = 'https://www.fda.gov/drugs/medication-health-fraud-notifications/';
const PAGE = { p: 'pain-and-arthritis-products-containing-hidden-ingredients', w: 'weight-loss-product-notifications', s: 'sexual-enhancement-and-energy-product-notifications', o: 'sleep-skin-bodybuilding-and-other-product-notifications' };
// 日期｜驗出什麼｜網址｜名稱（同一個產品的不同寫法用 / 分開，不同產品用 ; 分開）。? 是公告寫「可能含有」
const TW = `
20170120|slim|M2621-9274-1|Li Da Daidaihua Weight Loss Capsule Plus;美容院線速效減肥膠囊/美容院线速效减肥胶囊
20170120|pain lax|M2621-9274-1|Li Da Dai Dai Hua
20161013|slim lax|M2632-14692-1|賽維歐左旋肉鹼
20160503|fever|18193|長城牌銀翹解毒片
20150723|hide|18213|金源牌血管清道夫
20150508|hide|18211|蛇毒血清丸
20150119|lead|18206|啟華回春丹鹿尾丸
20141212|lead|18222|牛頭牌通血丸/牛頭通血丸
20141203|fever|21237|長城牌清肺抑火片
20140423|lead|18219|怡安堂烏雞白鳳丸
20140113|hide|22428|寺得消
20130319|fever ?|18238|仙然濕特療追風透骨丸;仙然百痛敵追風透骨丸
20130517|mercury|18243|同仁堂健體五補丸
20121213|lead|18257|鳳城牌天麻丸
20121031|pain steroid ?|18264|甲茸壯骨通痹膠囊/甲茸壯骨通痺膠囊
20121025|pain ?|18268|姑嫂調經丸;養吾堂天喜丸
20121025|pain steroid ?|18268|蛇粉風濕靈
20121012|pain ?|18274|龍仁堂蝮蛇骨王膠囊
20120904|pain steroid ?|18283|全蝎筋骨通/全蠍筋骨通
20120817|hide ?|18287|複方特級人蔘風濕丸
20120515|mercury|18298|虎丘牌牛黃消炎丸
20120419|hide|18303|靈芝麝香通脈丹
20120419|pain steroid|18299|複方川羚定喘膠囊
20120313|hide|18306|中聯牌鼻炎片
20111024|press fat|18339|消脂心康寶
20111013|fever|18338|白雲山牌感冒清膠囊
20110927|fever|18335|華順追風透骨丸
20110825|sugar|18333|健胰康
20110713|lead|18328|濟生堂萬應金裝疳癪肥仔散
20100527|slim|M16-26491-1|美麗S纖體素膠囊;纖體素S膠囊;舒宜纖膠囊
20100527|sex|M16-26491-1|勝利強扶豎膠囊;扶豎膠囊
20090330|slim|M3162-27750-1|One Day One 簡單膠囊食品;速羚膠囊狀食品/速羚膠囊
20090330|sex|M3162-27750-1|Maca 猛戈膠囊/瑪卡猛戈膠囊
20090326|sex|M3162-27748-1|黑蟻雄精膠囊;Cialis-2;巨人倍增枸杞膠囊;壯陽回春王延時膠囊;第五代一粒神生精膠囊/一粒神生精膠囊;東方神龍生精膠囊;Pride Impact;中國神方
20090224|slim|M3162-27815-1|新維亭;維亭纖體魔芋晶;秀姿減肥膠囊
20080619|sex slim|M16-28421-1|Zhong Hua Niu Bian
20080528|slim|M16-28456-1|康婷清脂素;康婷醫之纖
20080528|sex|M16-28456-1|男仕強草本膠囊;58小時轟天炮;全新特強來康力/特強來康力`;
const HKG = `
20261222|pain steroid|202612/22/P2026122100632|麥華黃靈草丸
20260910|sex|202609/10/P2026091000580|天然草藥咖啡 Natural Herbs Coffee/Kopi Panggung/Natural Herbs Coffee
20260129|water mood|202601/29/P2026012900612|KRN+PM
20260114|sex|202601/14/P2026011400590|The Goat Sublingual Strip
20251211|slim water|202512/11/P2025121100543|Hello Girl time to show your figure
20251124|steroid fungus|202511/24/P2025112400600|榮氏高膚康醫用退熱凝膠/榮氏高膚康/荣氏高肤康
20250617|steroid fungus|202506/17/P2025061700708|昱順新升級藏藥癬毒王草本乳膏/昱顺新升级藏药癣毒王草本乳膏/藏藥癬毒王;昱順苗藥毒癢王抑菌乳膏/昱顺苗药毒痒王抑菌乳膏/苗藥毒癢王;合生美狼毒王二十四味草本乳膏/合生美狼毒王;昱順中華真菌王抑菌乳膏/昱顺中华真菌王抑菌乳膏/中華真菌王
20250109|steroid|202501/09/P2025010900447|濕療妥/湿疗妥
20241212|sex|202412/12/P2024121200549|Mints Plus+
20241129|pain fungus|202411/29/P2024112900524|天麻杜仲七葉參
20241030|sex|202410/30/P2024103000602|東革阿里即溶咖啡
20240806|slim water|202408/06/P2024080600564|Z FIT 純中藥減脂丸/Z FIT 減脂丸
20240416|slim mood|202404/16/P2024041600438|Honey Q Level Up
20231208|slim water|202312/08/P2023120800411|Simple Heart Specific Slimming Product
20230815|steroid fungus|202308/15/P2023081500613|廯康王草本乳膏/癬康王草本乳膏
20221222|sex|202212/22/P2022122200577|Super P-Force Oral Jelly;Kamagra Oral Jelly
20220511|pain steroid|202205/11/P2022051100676|百痛敵2X
20220225|slim|202202/25/P2022022500464|Million Burning`;
// 美國 FDA 的名單只寫「藏有沒標示的成分」，沒有在名單上寫是哪一種
const USA = `
p|20261112|Ismerely Mire-X/Mire-X;Yuan Bone
p|20261028|RX7 Articulaciones;Ort-Flx
p|20261023|Ultra Bon
p|20260825|Qu Feng Huo Luo Dan
p|20260714|Xian Ling
p|20260529|Tawon Liar;Baipho Herbs Tea Drink
p|20260515|Sâm Xương Khớp Ông Tiên
p|20260407|Yeicob Ácido Hialurónico;Kuka Flex CBD;Dina Acido Hialurónico;RM Joe;Curcuflex;Umary
p|20260313|Kian Pee Wan
p|20260303|Artri Ajo Rey;Artri Ajo King
p|20260226|Ultra Advanc3/Ultra Advance 3
p|20251006|Osteo Sin Max
p|20251003|Contra Reumas
p|20251002|Kuka Flex Forte
p|20250930|Me Vale Madre
p|20250923|Flexi Bion;Silintan
p|20250905|FTX Plus;Reuma King
p|20250822|Pain Flex
p|20250515|Umovy;Unavy;Dolotrex
p|20250425|Artrifan King
p|20250423|Painflex Forte
p|20250210|Advance King
p|20241122|Force Forever
p|20241101|Nhan Sam Tuyet Lien Truy Phong Hoan
p|20241030|OneMultivitaminic GAF-Plus Advance/GAF-Plus Advance
p|20241007|Trinity Gold
p|20240731|RMSOL Gracian;Sili Pharma
p|20240620|Infla-650
p|20240417|Ossos-Sans
p|20240229|Quick Rheumatism Capsule;Tiger Wang Biaod;Snake Bones Anti-Rheumatic
p|20231117|Himalayan Pain Relief Tea;Tepee Herbal Tea;Notoginseng Formula Special Gout Granule
p|20230929|Reumo Flex
p|20230831|Tapee Tea
p|20230508|Fast-Act Rheuma Capsule;New Fast-Act Rheumatism Capsule;UA-Block
p|20230413|AK Forte
p|20220420|Artri King;Ortiga Mas Ajo Rey
p|20200205|RMFLEX
p|20171030|Linsen Double Caulis Plus/靈仙雙藤素/靈仙双藤素
p|20150605|Pyrola Advanced Joint Formula
p|20150504|Saurean Fong Sep Lin;Jianbu Huqian Wan;Ginseng She Lian Wan;Asihuri Plus Forte
p|20140213|Arth-Q
p|20140115|Pro ArthMax
o|20250923|Agebox iKids Growth
o|20241206|Fouzee SugarLin
o|20240710|Vail-Bon Jie Yang Wan/偉安解癢丸
o|20191218|U-Dream Full Night;U-Dream Lite
w|20261027|Demograss Premier
w|20260904|ZUBB Dietary Supplement
w|20260818|Esbelta Chupapanza;Esbelta Intense Loss
w|20260812|B. MAGI;DMagic Plus
w|20260714|Detoxi Slim
w|20260604|Lipofit Extreme
w|20250722|FATZorb
w|20250624|Toki Slimming Candy
w|20241127|LipoFit Turbo
w|20241030|ITCHA XS
w|20231221|Govvi WOW
w|20230505|Phentamene XT
w|20230208|Alfia Weight Loss Capsules
w|20220722|Lipopastilla + Gold Max
w|20220715|Dr. Reade Slim Sense
w|20210726|Hydro Pinapple Burn/Hydro Pineapple Burn
w|20210709|Cholestene
w|20210701|Genesis Ultra Slim Gold
w|20210630|365 Skinny High Intensity
w|20210604|Miss Slim
w|20210429|Tummy Tuck Max
w|20210226|Vy & Tea
s|20260925|Miracle Power of King Kong Honey;Candy Power For Man
s|20260915|LUZE Fit Intensity
s|20260902|Maxman Coffee
s|20260812|OrgaZEN 10000;Anaconda Premium 500K
s|20260723|Kangaroo Intense Venus 3000
s|20260610|Branch Manager for Men
s|20260529|X10 Natural Enhancement Supplement;Erectus Plus;Sensual Miracle Honey
s|20260330|Red Bull Extreme;Blue Bull Extreme;Boner Bears Honey
s|20260213|Lovion Chocolate with Ginseng;Fantasy Aphrodisiac Chocolate;DTF Sexual Chocolate;Boner Bears Chocolate
s|20260211|Rhino Choco VIP;ilum Male Sexual Enhancement Chocolate
s|20251121|mR.7 Super 700000
s|20251017|Black Tie Honey;Ashfiat Alharamain Energy Support
s|20251006|Mojo Max Fusion
s|20250918|Primal Herbs Volume
s|20250708|Versace Real Honey;Black Panther Miracle Honey;Secret Miracle Honey;Black Horse Miracle Honey
s|20250210|HimGo;Special Edition Platinum 10K
s|20241227|Natural MiracleZEN Platinum;RigidRX;X3 500K Gold Edition
s|20241226|Rhino 69 Gummy;Rhino 11 Gummy;Lucky Guy Platinum 18000;Rhino Gummy Royal 50000
s|20241119|HON-E-LING
s|20241108|Vitafer-L Gold;PeakMax;VitalityXtra;ZapMax;ZoomMax
s|20240710|Gold Hard Steel Plus
s|20240130|Schwinnng
s|20240102|ForeverMen;Seraphim Z`;
const lines = t => t.trim().split('\n').map(l => l.split('|'));
const url = u => u[0] === 'M' ? MOHW + u.slice(1) + '.html' : TCM + u + '-108.html';
// 「牌」字、空白、劑型不同，都算同一個名稱；異體字統一
const flat = s => norm(s).replace(/[蝎]/g, '蠍').replace(/[痹]/g, '痺').replace(/双/g, '雙').replace(/牌/g, '').replace(/ +/g, ' ').trim();
const short = s => { const x = s.replace(/(軟?膠囊(狀?食品)?)$/, '').trim(); return [...x.replace(/ /g, '')].length > 3 ? x : s; };
const make = (who, list) => list.flatMap(([date, what, link, names]) => names.split(';').map(x => { const alias = x.split('/'); return { name: alias[0], date, who, what: what.split(' '), link, keys: alias.map(n => short(flat(n))) }; }));
export const LIST = [...make('tw', lines(TW).map(([d, w, u, n]) => [d, w, url(u), n])), ...make('hk', lines(HKG).map(([d, w, u, n]) => [d, w, HK + u + '.htm', n])), ...make('us', lines(USA).map(([p, d, n]) => [d, 'hid', FDA + PAGE[p], n]))].sort((a, b) => b.date.localeCompare(a.date));
const CJK = /[\u3400-\u9fff]/;
// 有中文的名稱：連在一起出現就算。英文名稱：要整個字一樣，才不會把別的字的一部分當成它
const hit = (t, k) => CJK.test(k) ? t.replace(/ /g, '').includes(k.replace(/ /g, '')) : ` ${t} `.includes(` ${k} `);
// 從名稱和訊息裡找。最長的名稱優先，才不會把「加強版」認成別的
export function alert(...texts) {
  const all = texts.flatMap(t => String(t ?? '').split(/[\n。！？；;，,、]+/)).map(flat).filter(Boolean);
  let best = null, size = 0;
  for (const x of LIST) for (const k of x.keys) if (k.length > size && all.some(t => hit(t, k))) { best = x; size = k.length; }
  return best && { name: best.name, date: best.date, url: best.link, who: WHO[best.who], maybe: best.what.includes('?'), what: [0, 1].map(i => best.what.filter(w => w !== '?').map(w => WHAT[w][i])) };
}
