// 比對「政府處罰過的廣告」紀錄。網頁、機器人和整理資料的工具共用同一套規則
// 原則：寧可少標，也不要冤枉。品牌和產品種類都對得上，才算同一個產品
{
// 產品種類：光有這些字不能算同一個產品，但兩邊種類不同就不是同一個
const KIND='魚油 藻油 葉黃素 玉米黃素 蝦紅素 益生菌 乳酸菌 酵素 紅麴 納豆 葡萄糖胺 軟骨素 鈣 鎂 鋅 鐵 維他命 維生素 b群 薑黃 輔酵素 q10 膠原蛋白 膠原 胜肽 苦瓜 靈芝 人參 牛樟芝 樟芝 褐藻 褐藻醣膠 蜂膠 蜂王乳 瑪卡 青汁 蔓越莓 黑棗 黑蒜 大蒜 芝麻 芝麻素 明列子 山桑子 藍莓 枸杞 黃耆 紅景天 冬蟲夏草 蟲草 鹿茸 龜鹿 滴雞精 雞精 燕窩 珍珠粉 珍珠 螺旋藻 綠藻 酵母 卵磷脂 薏仁 穀胱甘肽 穀胱甘太 白藜蘆醇 大豆異黃酮 異黃酮 月見草 琉璃苣 聖潔莓 甲殼素 藤黃果 綠咖啡 咖啡 綠茶 黑薑 辣椒 左旋肉鹼 肉鹼 精胺酸 色胺酸 芝麻明 gaba 褪黑激素 酸棗仁 纈草 番茄紅素 南瓜籽 鋸棕櫚 硫胺素 核黃素 菸鹼酸 葉酸 生物素 甲鈷胺 非變性 二型膠原 貓爪草 魚鉤草 乳香 玻尿酸 神經醯胺 乳清蛋白 蛋白粉 高蛋白 奶粉 蜂蜜 醋 茶 貼布 噴霧 b1 b2 b6 b12 c d d3 e k k2 epa dha omega msm uc ii'.split(' ');
// 劑型、數量和賣場用語：比對時完全不看
const NOISE='保健食品 健康食品 營養補充品 營養品 補充品 食品 產品 商品 膠囊 軟膠囊 素食膠囊 植物膠囊 膜衣錠 錠狀 口含錠 咀嚼錠 發泡錠 錠 粉包 粉末 粉 顆粒 顆 粒 包 瓶 盒 罐 組 入 條 片 袋 支 份 滴 液 飲品 口服液 隨身包 家庭號 毫克 微克 公克 毫升 天份 日份 買一送一 免運 特價 優惠 官方 正品 正貨 現貨 代購 公司貨 原裝 進口 原裝進口 台灣製造 台灣製 台灣 美國 日本 韓國 德國 法國 澳洲 紐西蘭 加拿大 瑞士 英國 義大利 印度 中國 大陸 全新 新品 升級版 升級 加強版 加強 強化 強效 高效 特效 超級 頂級 推薦 熱銷 必需 必備 專用 專用組 問題 套組 組合 禮盒 每瓶 各一瓶 一瓶 的 和 與 及 含 有效 效果 功效 使用 食用 服用 適用 mg mcg ug iu g kg ml cc new vitamin vitamins vita complex formula capsules capsule softgels tablets tablet caps tabs powder drink dr the and with for of in usa taiwan japan gmp iso sgs hplc x a b s 軟膏 乳膏 藥膏 眼藥水 飲'.split(' ');
// 常見的形容和功效：不能拿來辨認產品，但查詢的名稱裡有，紀錄裡也要有
const PLAIN='高單位 高劑量 高濃度 高純度 濃縮 專利 天然 純天然 有機 植物 草本 漢方 複方 配方 獨家 精華 萃取 萃取物 提取物 活性 高活性 複合 綜合 多合一 三合一 二合一 全方位 每日 成人 男性 女性 男士 女士 孕婦 哺乳 哺乳女性 兒童 銀髮族 銀髮 長輩 老人 媽媽 口味 風味 免疫 免疫力 自體免疫 免疫低下 提升 增強 增強免疫 調節 調整 改善 修復 修護 保護 預防 治療 緩解 舒緩 舒壓 抗焦慮 焦慮 憂鬱 抑鬱 安眠 助眠 幫助入睡 好眠 睡眠 失眠 疲勞 解除疲勞 抗疲勞 體力 活力 精力 元氣 精神 記憶 記憶力 專注 專注力 大腦 腦 思覺 神經 修復神經 眼睛 護眼 視力 眼部 眼退 明亮 關節 骨關節 骨質 骨骼 護骨 疼痛 止痛 消炎 痠痛 心臟 心血管 血管 心臟血管 清血管 血液循環 循環 血壓 血糖 血脂 膽固醇 三高 糖尿病 高血壓 肝 護肝 保肝 肝腎 心肝 腎 腎臟 補腎 呼吸 呼吸系統 肺 過敏 抗過敏 皮膚 美白 抗老 抗氧化 美容 養顏 豐胸 減肥 瘦身 減重 燃脂 代謝 新陳代謝 體重 體態 窈窕 纖體 排毒 排便 便秘 順暢 腸胃 腸道 消化 幫助消化 胃 更年期 月經 調經 婦科 私密 男性保養 攝護腺 前列腺 壯陽 持久 戒斷 抗癌 癌症 腫瘤 保養 健康 養生 營養 調理 見效 plus pro max ultra super extra'.split(' ');
// 一般食物和常見藥名，不是品牌
const FOOD='綠豆芽 葉綠汁 乳漿蛋白 鴨血豆腐 綠豆 氫分子 骨頭湯 雙寶 黑種草 高麗菜精 高麗菜 茭白筍 香梨 蘿蔔糕 氫水 水素 牛軋糖 解酒藥 解酒 機能軟糖 蚵仔煎 山葵椒鹽 玄米油 蘆薈汁 藏紅花 西藏紅花 番紅花 羽衣甘藍 厚優格 鴨肉松 鵝肉 鱷魚膏 毛綠豆 虱目魚肚 桃膠 冰菊 蒟蒻果凍 木瓜牛奶 花膠 雪霜柿餅 沙棘籽油 沙棘油 沙棘 仙草 紫菜 三寶粥 銀耳露 銀耳 黃金果凍 鹿胎盤素 虎奶菇 紫錐菊 天山雪蓮 辣木清汁 洋蔥 人蔘皂甘 人蔘皂苷 蘋果多酚 薄荷精油 養身果汁 牛初乳 初乳 桶裝水 炭烤地瓜 地瓜 花蓮薯糬 白蘿蔔 紅蘿蔔 蘿蔔 八仙果 牛樟菇 黑豆漿 薑母糖 黃秋葵 秋葵 化痰陳皮 紫花苜蓿 煲湯 鱸鰻油 鱸鰻精 紅莧菜 荔枝干 真菌三萜 魚類 百花蜜 鮑魚 栗子南瓜 拉拉梅 藥品 檸檬乾 黑糖蜜 海苔酥 海苔 手炒黑糖 烏蔘雞 磷蝦油 鳳梨釋迦 蔓越梅 芋頭 履歷洋蔥 黃金初乳 洋車前子 諾麗果汁 美生菜 蔘雞湯 黃金蕎麥 宜蘭米 金花苦苣 杏鮑菇 花椰菜 軟殼蟹 南瓜子油 原味胡桃 胡桃 陳年蔭梅 黃金牛蒡 紀州梅精 蜂巢蜜 蜂蜜 海帶芽 香菇 核桃油 海苔捲 冰糖金棗 芭樂果乾 木耳 番茄汁 迷迭香 羊胚胎素 山楂果汁 南瓜杏仁 梅肉精 冬炙薑汁 薑汁 松茸 黑種草油 炸物 黑木耳絲 杏仁果 陳皮梅 開心果 核桃椰果 原味黑豆 紅石榴汁 金鯧魚 豆漿 鮮百合 麥芽腰果 原味腰果 松子 黃金葡萄 美胸軟糖 紫蘇梅 紫蘇 金桔軟糖 豆渣餅 地瓜葉 山芙蓉 花生芽 葡聚醣 幾丁聚醣 白蝦 甲魚肉 甲魚 胎盤 山竹汁 手作鵝油 鱉甲魚精 鱉精 活絡水 鵝蛋 麥草精 韭菜籽 檸檬香茅 百里香 秋刀魚 鷹嘴豆 碧蘿芷 精氣米 梅鹽麴 鮮蜜雪耳 花腹鯖魚 竹筴魚 鮮菇鍋 越南腰果 海鱺 原味薑糖 墨魚麵 日式芋泥 狗尾草 桑黃菇 貢糖 南瓜子糖 桂花釀 海豹油 多益菌 柚子蔘 紫心地瓜 美西芹 木寡糖 龜苓膏 夯番薯 番薯 引藻 寒天藻絲 寒天 黃金蜜麥 羊肉 牛肉 雞肉 豬肉 苦茶油 苦茶 麻油 青草茶 四物湯 四神湯 紅棗茶 桂圓茶 枸杞茶 決明子茶 冬瓜茶 養生茶 草本茶 花草茶 雞湯 養生 糙米 五穀米 燕麥片 黃耆茶 人參茶 當歸 阿膠 何首烏 川芎 肉蓯蓉 鎖陽 淫羊藿 茯苓 山藥 百合 蓮子 黑芝麻 白芝麻 亞麻仁 亞麻籽油 亞麻仁油 紫蘇油 印加果油 酪梨 奇亞籽 羅漢果茶 羊奶 羊奶粉 牛奶 優格 優酪乳 豆奶 茶葉 綠茶粉 抹茶 水果 蔬菜 維他命 面膜 眼藥水 止痛藥 感冒藥 胃藥 疫苗 口罩 血糖機 血壓計 檸檬汁 布丁 咖哩 蔬果汁 旗魚鬆 芹菜 五穀 大棗 果仁 羊乳 鹿血 白樺茸 巴西蘑菇 薄鹽鯖魚 白鯧魚 葡聚糖 夏威夷豆 雜穀 牛樟葉 冰糖 火山豆 紅藜大麥 分離乳清 智利鮭魚 生鮮橄欖 無糖可可 植化素 小綠人 止咳糖 健骨 口感 直接 來源 價值 折扣 行動 喜悅 秋天 一夜 一起 神仙 好過 俄羅斯 荷蘭 比利時 時代 白白 水水 早安 你好 謝謝 最好 中醫師 醫師 藥師'.split(' ');
// 很多賣家都在賣的品牌：雖然常見，還是品牌
const BRAND=new Set('swisse dhc 婕樂纖 jerosse orihiro sulloc 光淬漾肌 fancl 可妮絲 pola blackmores kanis ivenor 艾多美 atomy 終極老妖 minami 葡眾 chocola 船井 kowa unichi 芳珂 transino 樂敦 rohto 澳佳寶 gnc 白兔牌 池田模範堂 曼秀雷敦 第一三共 maju doppelherz once doctorsbest lifeextension nowfoods naturemade 林製藥 武田 俏正美 極萃皙 葡萄王 三勝精寶 美巨峰 yanhee bhk 極光植萃 多燕瘦 沛泉菁華 若元 wakamoto 正製藥 finn ultiboost 山本富也 muhi roihi pillbox nuskin 美神契約 樂康膏 realwoman 美極客 纖酵宿 安麗 艾力康 schiff itoh swanson natrol mollers 井藤 得麗珊瑚 諾得 hythiol 益甘 tsuboko 清唯美 台塑生醫 明治 康爾喜 茉本森 tr90 wagner 鄭多燕 阿桐伯 白蘭氏 comvita 俏魔女 明師中醫 聚安堂 lycee 參天 嘉康利 醇養妍 wedar 台鹽生技 fitne 萊萃美 華陀 資生堂 同仁堂 旭福 玫琳凱 ageloc myprotein 俏妃糖 表飛鳴 sante purtier 三多 老行家 bioglan 婕斯 雪花紫纖 久保雅司 nida biobalance 蕾萌 科克蘭 kirkland 賽洛美 holland barrett 桂格 皇漢堂 護麗顏素 娘家 kopiko 綠膳纖 jarrow 維骨力 hydrodol 妙利散 huons 喜多山 威瑪舒培 康貝兒 瑪莉家族 康維他 fatblaster 自然之寶 華齊堂 鍾根堂 asahi gesunde pipingrock 龍角散 合利他命 合力他命 武田合利他命 得麗活骨 天良生技 宏醫 家家生醫 超視王 健安喜 usana 得麗靈菇精 正官庄 芙媚琳 大研生醫 寶齡富錦 清唐速 絲蓓緹俏綺麗 典悅生醫 健喬信元 myni 賀寶芙 南京同仁堂 北京同仁堂 雙峰牧場 皇家肌秘 獅王 諾得威鋒寶 三得利 sunvenus 變變熊 自然革命 彌尚 聚安堂糖立康 芙婷寶 喜樂纖 喜兒法 佐藤 譙韻堂 樸諾 紐斯葆 沛泉 悠活原力 多寶雙心 umasou neocell 比芬恩 優莎納 健而婷 geneherbs 勁膳美 愛清優 好顧醇 沛體旺 青春永駐 晶亮凍 保洸能 優青素 靈菇精 每代紫 普麗普萊 酒豪傳說 血力旺 大漢酵素 朝日 meiji lotte boto 蕭風 蕭風飲 七日纖 益菌多 走若飛 活沛多'.split(' '));
const long=(a,b)=>b.length-a.length,esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const cjk=a=>[...new Set(a)].filter(w=>/[\u3400-\u9fff]/.test(w)).sort(long);
const KINDS=new Set(KIND),NOISES=new Set(NOISE.filter(w=>!KINDS.has(w))),PLAINS=new Set([...NOISES,...[...PLAIN,...FOOD].filter(w=>!KINDS.has(w))]);
const CUT=new RegExp(cjk([...KIND,...NOISE,...PLAIN,...FOOD]).map(esc).join('|'),'g');
// 全形變半形、大寫變小寫、異體字統一；中文和英數之間放空白，才不會把 vita 當成 vitalbulk
const ONE=[[/doctor.?s best/g,'doctorsbest'],[/life extension/g,'lifeextension'],[/now foods/g,'nowfoods'],[/nature made/g,'naturemade'],[/臺/g,'台'],[/蔘/g,'參'],[/麯/g,'麴'],[/祕/g,'秘'],[/氨基/g,'胺基'],[/駝鳥/g,'鴕鳥']];
const norm=s=>ONE.reduce((t,[a,b])=>t.replace(a,b),String(s??'').normalize('NFKC').toLowerCase()).replace(/維生素/g,'維他命').replace(/b\s*群/g,'b群').replace(/[^\u3400-\u9fffa-z0-9+]+/g,' ').replace(/([\u3400-\u9fff])(?=[a-z0-9])/g,'$1 ').replace(/([a-z0-9+])(?=[\u3400-\u9fff])/g,'$1 ').replace(/\bb 群/g,'b群').replace(/\+(?![a-z0-9])|(?<![a-z0-9])\+/g,' ').replace(/ +/g,' ').trim();
// 把名稱拆成：能辨認的字（品牌、品名）和產品種類
const KEEP=/^(?=.*[a-z])[a-z0-9+]{3,}$/;
let stop=new Set();
function split(n){const own=new Set(),kind=new Set(),more=new Set(),line=new Set();
 const put=(w,ok)=>{if(KINDS.has(w))kind.add(w);else if(PLAINS.has(w)||stop.has(w)){if(!NOISES.has(w)){more.add(w);if(!PLAINS.has(w))line.add(w)}}else if(ok)own.add(w)};
 for(const w of n.split(' ')){if(!w)continue;
  if(w==='b群'||!/[\u3400-\u9fff]/.test(w)){if(!/^\d+[a-z]{0,4}$/.test(w))put(w,KEEP.test(w));continue}
  for(const k of w.match(CUT)??[])put(k);
  for(const x of w.replace(CUT,' ').split(' '))if(x.length>1)put(x,true)}
 return{own:[...own],kind:[...kind],more:[...more],line:[...line]}}
const has=(pad,w)=>/[\u3400-\u9fff]/.test(w)&&w!=='b群'?pad.includes(w):pad.includes(` ${w} `);
// 從全部紀錄裡找出「很多不同賣家都在用」的字。many：至少幾個不同賣家
function stopWords(list,many=12){const who=new Map();
 for(const[n,seller]of list)for(const w of split(n).own){if(!who.has(w))who.set(w,new Set());who.get(w).add(seller)}
 return new Set([...who].filter(([w,s])=>s.size>=many&&!BRAND.has(w)).sort((a,b)=>b[1].size-a[1].size).map(([w])=>w))}
const YEARS=5; // 幾年內的處罰才顯示骷髏頭；更早的只請人自己比對
// 紀錄檔：第一行是說明，之後每行一個產品：整理過的名稱、原始名稱、最近一次處罰日期、機關、筆數
function load(t){const i=t.indexOf('\n'),h=t.slice(0,i).split('\t');stop=new Set((h[3]??'').split(' ').filter(Boolean));return{body:t.slice(i),until:h[1],since:String(+h[1]-YEARS*10000),total:+h[2]||0}}
const MAX=400; // 太常見的字不拿來查，免得列出一大堆不相干的
function rows(db,w){const out=[],b=db.body;let i=-1;while((i=b.indexOf(w,i+1))>=0){const s=b.lastIndexOf('\n',i)+1,e=b.indexOf('\n',i),l=b.slice(s,e<0?undefined:e);i=e<0?b.length:e;const f=l.split('\t');if(has(` ${f[0]} `,w))out.push(f);if(out.length>MAX)return null}return out}
const row=f=>({name:f[1],date:f[2],who:f[3],n:+f[4]||1});
const newest=(a,b)=>b[2].localeCompare(a[2]);
// 回傳 same：同一個產品；near：很久以前的，或名稱有一部分一樣，要自己比對
// strict：名稱要連在一起、一字不差地出現在紀錄裡，而且不能只是兩三個字的詞（用在沒有 AI 幫忙找名稱的時候）
const tight=s=>s.replace(/ /g,'');
function find(db,name,strict){const n=norm(name),c=split(n),none={same:[],near:[],own:c.own};if(!db||!c.own.length)return none;
 const key=[...c.own].sort(long)[0],all=rows(db,key);if(!all)return none;
 const same=[],near=[];
 for(const f of all.filter(f=>c.own.every(w=>has(` ${f[0]} `,w))).sort(newest)){const pad=` ${f[0]} `,r=split(f[0]);
  const ok=f[2]>=db.since&&[...c.kind,...c.more].every(w=>has(pad,w))&&(c.kind.length>0||!r.kind.length&&r.line.every(w=>has(` ${n} `,w))&&r.own.every(w=>c.own.some(x=>x.includes(w))))&&(!strict||(c.kind.length>0||c.own.some(w=>w.length>3))&&tight(f[0]).includes(tight(n)));
  (ok?same:near).push(f)}
 return{same:same.map(row),near:near.map(row),own:c.own}}
// 政府的產品登記（reg.txt）：這個產品登記了什麼成分。只用來說明，不會說它有效或安全
// 回傳 same：名稱完全對得上，或只有一個產品符合；near：名稱很像的，要自己比對
function loadReg(t){const i=t.indexOf('\n'),h=t.slice(0,i).split('\t');return{body:t.slice(i),date:h[1],total:+h[2]||0}}
const item=f=>({name:f[1],src:f[2][0],old:f[2][1]==='-',ids:f[3]?f[3].split(','):[],more:f[4]?f[4].split('、'):[],etc:f[5]==='1',claim:f[6]||'',no:f[7]||''});
function findReg(db,name){const n=norm(name),c=split(n),none={same:null,near:[]};if(!db||!n)return none;
 const i=db.body.indexOf(`\n${n}\t`);if(i>=0)return{same:item(db.body.slice(i+1,db.body.indexOf('\n',i+1)).split('\t')),near:[]};
 if(!c.own.length)return none;
 const all=rows(db,[...c.own].sort(long)[0]);if(!all)return none;
 const ok=all.filter(f=>[...c.own,...c.kind].every(w=>has(` ${f[0]} `,w))).sort((a,b)=>a[0].length-b[0].length);
 const t=tight(n),hit=ok.filter(f=>{const x=tight(f[0]);return x.replace(CUT,'')===t.replace(CUT,'')&&split(f[0]).kind.join()===c.kind.join()});
 return hit.length||ok.length===1&&c.kind.length?{same:item(hit[0]??ok[0]),near:[]}:{same:null,near:ok.slice(0,5).map(item)}}
// 從一段話裡找可能的產品名稱（AI 沒有回答時用）
const ASK=/請問|請幫我查|幫我查|查一下|我想買|想買|我買了|這個|那個|這款|可不可以|可以|能不能|有沒有|違規|是真的嗎|真的嗎|好不好|有用嗎|有效嗎|好嗎|吃嗎|安全嗎|嗎|呢|的廣告|廣告/g;
const names=t=>[...new Set(String(t??'').split(/[\n。！？!?；;，,、：:「」『』【】\[\]（）()<>《》]+/).map(x=>x.replace(ASK,' ').trim()).filter(x=>x.length>1&&x.length<=40))].slice(0,8);
const when=d=>{const m=/^(\d{4})(\d\d)(\d\d)$/.exec(d);return m?`民國 ${m[1]-1911} 年 ${+m[2]} 月${+m[3]?` ${+m[3]} 日`:''}`:''};
globalThis.ADS={norm,split,load,find,loadReg,findReg,names,when,stopWords,KINDS,PLAINS};
}
