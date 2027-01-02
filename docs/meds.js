// 「在吃的藥」和保健食品的對照表。網頁（compare.html#drugs）和 LINE 的「我在吃的藥」共用這一份。
// 機器人只會照這張表提醒，不會用 AI 猜。每一列都要有出處；還沒有請醫師或藥師審過。改完請跑 npm test
// 一列：[等級, [保健食品代號], 說明, [出處], {n:另外取的名稱, has:產品裡的成分（見 products.js）}]
{const SRC={
 law:['食品添加物標準附表','https://www.laws.taipei.gov.tw/lawatt/Law/A040170050005600-20230810-2000-008.pdf'],
 q10:['衛福部 Q10 規定','https://mohw.gov.tw/dl-56733-0e328171-80e2-4095-b69d-8ef6721edb02.html'],
 k:['美國國家衛生研究院 維他命 K','https://ods.od.nih.gov/factsheets/VitaminK-HealthProfessional/'],
 fish:['美國國家衛生研究院 Omega-3','https://ods.od.nih.gov/factsheets/Omega3FattyAcids-Consumer/'],
 turmeric:['紐西蘭藥品安全局 薑黃','https://medsafe.govt.nz/safety/EWS/2018/Turmeric.asp'],
 joint:['NCCIH 葡萄糖胺','https://www.nccih.nih.gov/health/chondroitin'],
 red:['NCCIH 紅麴','https://www.nccih.nih.gov/health/red-yeast-rice'],
 ca:['美國國家衛生研究院 鈣和藥物','https://ods.od.nih.gov/factsheets/Calcium-HealthProfessional/'],
 mg:['美國國家衛生研究院 鎂和藥物','https://ods.od.nih.gov/factsheets/Magnesium-HealthProfessional/'],
 zn:['美國國家衛生研究院 鋅和藥物','https://ods.od.nih.gov/factsheets/Zinc-HealthProfessional/'],
 fe:['美國國家衛生研究院 鐵和藥物','https://ods.od.nih.gov/factsheets/Iron-HealthProfessional/'],
 cr:['美國國家衛生研究院 鉻和藥物','https://ods.od.nih.gov/factsheets/Chromium-HealthProfessional/'],
 d:['美國國家衛生研究院 維他命 D','https://ods.od.nih.gov/factsheets/VitaminD-Consumer/'],
 e:['美國國家衛生研究院 維他命 E','https://ods.od.nih.gov/factsheets/VitaminE-Consumer/'],
 wl:['美國國家衛生研究院 減重產品','https://ods.od.nih.gov/factsheets/WeightLoss-HealthProfessional/'],
 melon:['美國 MSK 癌症中心 苦瓜','https://www.mskcc.org/cancer-care/integrative-medicine/herbs/bitter-melon'],
 coq:['NCCIH Q10','https://www.nccih.nih.gov/health/coenzyme-q10'],
 b12:['美國國家衛生研究院 B12','https://ods.od.nih.gov/factsheets/VitaminB12-Consumer/'],
 natto:['美國 MSK 癌症中心 納豆激酶','https://www.mskcc.org/cancer-care/integrative-medicine/herbs/nattokinase'],
 fuco:['美國 MSK 癌症中心 褐藻醣膠','https://www.mskcc.org/cancer-care/integrative-medicine/herbs/fucoidan'],
 brom:['美國 MSK 癌症中心 鳳梨酵素','https://www.mskcc.org/cancer-care/integrative-medicine/herbs/bromelain'],
 royal:['美國 MSK 癌症中心 蜂王乳','https://www.mskcc.org/cancer-care/integrative-medicine/herbs/royal-jelly'],
 prop:['美國 MSK 癌症中心 蜂膠','https://www.mskcc.org/cancer-care/integrative-medicine/herbs/propolis'],
 reishi:['美國 MSK 癌症中心 靈芝','https://www.mskcc.org/cancer-care/integrative-medicine/herbs/reishi-mushroom'],
 cordy:['美國 MSK 癌症中心 冬蟲夏草','https://www.mskcc.org/cancer-care/integrative-medicine/herbs/cordyceps'],
 grape:['美國 MSK 癌症中心 葡萄籽','https://www.mskcc.org/cancer-care/integrative-medicine/herbs/grape-seed'],
 epo:['美國 MSK 癌症中心 月見草油','https://www.mskcc.org/cancer-care/integrative-medicine/herbs/evening-primrose-oil'],
 maca:['美國 MSK 癌症中心 瑪卡','https://www.mskcc.org/cancer-care/integrative-medicine/herbs/maca'],
 mela:['美國 MSK 癌症中心 褪黑激素','https://www.mskcc.org/cancer-care/integrative-medicine/herbs/melatonin'],
 nhs:['英國 NHS 褪黑激素和其他藥','https://www.nhs.uk/medicines/melatonin/taking-melatonin-with-other-medicines-and-herbal-supplements/'],
 herb:['中草藥和 warfarin（英文）','https://pmc.ncbi.nlm.nih.gov/articles/PMC3976951/'],
 bleed:['保健食品和流血（英文）','https://pmc.ncbi.nlm.nih.gov/articles/PMC9586694/'],
 garlic:['NCCIH 大蒜','https://www.nccih.nih.gov/health/garlic'],
 gins:['NCCIH 人參','https://www.nccih.nih.gov/health/asian-ginseng'],
 flax:['NCCIH 亞麻仁','https://www.nccih.nih.gov/health/flaxseed-and-flaxseed-oil'],
 ps:['EBSCO 磷脂醯絲胺酸（英文）','https://www.ebsco.com/research-starters/health-and-medicine/phosphatidylserine-therapeutic-supplement'],
 tea:['NCCIH 綠茶','https://www.nccih.nih.gov/health/green-tea'],
 rhod:['NCCIH 紅景天','https://www.nccih.nih.gov/health/rhodiola'],
 noni:['NCCIH 諾麗果','https://www.nccih.nih.gov/health/noni'],
 milk:['NCCIH 水飛薊','https://www.nccih.nih.gov/health/milk-thistle'],
 gaba:['GABA 安全整理（英文）','https://pmc.ncbi.nlm.nih.gov/articles/PMC8399837/'],
 gaba2:['TVBS 營養師說明','https://health.tvbs.com.tw/nutrition/368124'],
 sesam:['芝麻素研究整理（英文）','https://pmc.ncbi.nlm.nih.gov/articles/PMC8931661/'],
 resv:['白藜蘆醇研究整理（英文）','https://pmc.ncbi.nlm.nih.gov/articles/PMC13196030/'],
 se:['硒和癌症研究（英文）','https://pmc.ncbi.nlm.nih.gov/articles/PMC4441528/'],
 thy:['甲狀腺藥和食物（英文）','https://pmc.ncbi.nlm.nih.gov/articles/PMC8002057/'],
 alen:['美國國家醫學圖書館 骨鬆藥','https://medlineplus.gov/druginfo/meds/a601011.html'],
 eye:['美國國家眼科研究所','https://www.nei.nih.gov/eye-health-information/clinical-trials/age-related-eye-disease-studies-aredsareds2/aredsareds2-frequently-asked-questions'],
 gait:['美國 GAIT 研究','https://www.nih.gov/node/22461']};
const LEVEL={no:'不要一起吃',gap:'要隔開時間',ask:'先問醫師或藥師'};
// s、tip、en：LINE 按鈕和卡片用的短名稱、舉例、英文。short：短期吃的藥，只放網頁，LINE 不記
const MEDS=[
{id:'blood',n:'抗凝血藥、阿斯匹靈',s:'抗凝血藥',tip:'阿斯匹靈也算',en:'blood thinners',ex:'例如可邁丁、保栓通',r:[
 ['no',['nattokinase'],'可能大出血。納豆的維他命 K 也會讓可邁丁沒效。',['natto'],{has:'natto'}],
 ['no',['coq10'],'台灣規定包裝要寫：吃 warfarin（可邁丁）的人不宜食用。',['q10']],
 ['no',['curcumin'],'曾有人吃可邁丁又吃薑黃產品，幾週後血變得很難凝固。煮菜用的薑黃不算。',['turmeric']],
 ['no',['dong-quai'],'有人吃可邁丁又吃當歸，血變得很難凝固。四物裡面也有當歸。',['herb']],
 ['no',['fucoidan'],'可能加強藥效，比較容易流血。',['fuco']],
 ['ask',['vitamin-k'],'會讓可邁丁的藥效變弱。不要自己加，也不要突然停。',['k'],{has:'k',n:'維他命 K，或含維他命 K 的產品'}],
 ['ask',['multivitamin'],'裡面常有維他命 K，會影響可邁丁。買之前先看成分。',['k']],
 ['ask',['fish-oil'],'吃很多魚油，可能比較容易流血。',['fish']],
 ['ask',['glucosamine'],'和可邁丁一起吃，可能比較容易流血。',['joint']],
 ['ask',['ginkgo','garlic','cranberry'],'可能加強可邁丁的藥效，比較容易流血。',['herb','garlic']],
 ['ask',['royal-jelly','propolis'],'和可邁丁一起吃，可能比較容易流血。',['royal','prop']],
 ['ask',['ginseng'],'可能影響血液凝固，也可能影響可邁丁的藥效。',['gins','herb']],
 ['ask',['reishi','cordyceps'],'可能比較容易流血。',['reishi','cordy']],
 ['ask',['vitamin-e'],'吃高劑量，可能比較容易流血。',['e']],
 ['ask',['flaxseed','evening-primrose','grape-seed'],'可能比較容易流血。',['flax','epo','grape']],
 ['ask',['lecithin'],'裡面的 PS 可能讓血比較不容易凝固。',['ps']],
 ['ask',['melatonin'],'可能比較容易流血。',['mela','nhs']],
 ['ask',['algae','green-tea'],'可能讓可邁丁的藥效變弱。',['bleed','herb']],
 ['ask',['enzymes'],'鳳梨酵素可能比較容易流血。買之前先看成分。',['brom'],{has:'bromelain',n:'含鳳梨酵素的產品'}]]},
{id:'pressure',n:'高血壓藥',s:'高血壓藥',tip:'例如脈優',en:'blood pressure medicine',ex:'例如脈優、利尿劑',r:[
 ['ask',['gaba'],'GABA 也可能降血壓。兩個加在一起，血壓可能太低。',['gaba']],
 ['ask',['sesame'],'可能讓血壓變低一點。加在一起要小心。',['sesam']],
 ['ask',['grape-seed'],'白藜蘆醇可能讓血壓變低。加在一起要小心。',['resv']],
 ['ask',['green-tea'],'綠茶可能讓一種叫 nadolol 的藥效果變差。',['tea']],
 ['ask',['rhodiola'],'可能影響一種叫 losartan 的藥。',['rhod']],
 ['ask',['maca'],'動物研究發現，可能加強一種叫 losartan 的藥。',['maca']],
 ['ask',['noni'],'可能影響血壓藥。裡面的鉀很多，腎不好的人更要小心。',['noni']],
 ['ask',['melatonin'],'可能影響血壓藥，讓血壓太低或變高。',['nhs','mela']],
 ['ask',['vitamin-d'],'有一種利尿劑加上維他命 D，血裡的鈣可能太高。',['d']],
 ['ask',['kidney-bean'],'減肥產品可能和血壓藥互相影響。',['wl']]]},
{id:'sugar',n:'血糖藥、胰島素',s:'血糖藥',tip:'胰島素也算',en:'diabetes medicine',ex:'例如庫魯化',r:[
 ['ask',['bitter-melon'],'兩個加在一起，血糖可能降太低。',['melon']],
 ['ask',['ginseng','cordyceps','milk-thistle','chromium'],'可能讓血糖變低。和藥加在一起，血糖可能降太低。',['gins','cordy','milk','cr']],
 ['ask',['coq10'],'可能影響胰島素的作用。',['coq']],
 ['ask',['glucosamine'],'有些人吃了，血糖會變高。',['joint']],
 ['ask',['selenium'],'有研究發現，長期多吃硒，得糖尿病的人可能比較多。',['se']],
 ['ask',['grape-seed'],'白藜蘆醇可能影響血糖。',['resv']],
 ['ask',['kidney-bean'],'減肥產品可能和血糖藥互相影響。',['wl']],
 ['ask',['b-complex'],'庫魯化吃久了，身體可能缺 B12。請醫師抽血檢查，再決定要不要補。',['b12']]]},
{id:'statin',n:'降膽固醇藥',s:'降膽固醇藥',tip:'例如立普妥',en:'cholesterol medicine',ex:'例如立普妥、冠脂妥',r:[
 ['no',['red-yeast-rice'],'紅麴的作用像同一類的藥。一起吃，可能傷到肌肉和肝。',['red']],
 ['ask',['green-tea'],'綠茶產品可能影響立普妥的藥效。',['tea']],
 ['ask',['vitamin-d'],'吃高劑量，可能讓這種藥的效果變差。',['d']]]},
{id:'thyroid',n:'甲狀腺藥',s:'甲狀腺藥',tip:'例如昂特欣',en:'thyroid medicine',ex:'例如昂特欣',r:[
 ['gap',['calcium'],'鈣會讓藥吸收變差，至少隔開 4 小時。',['ca']],
 ['gap',['iron'],'鐵會讓藥吸收變差，至少隔開 4 小時。',['fe']],
 ['gap',['multivitamin'],'裡面常有鈣和鐵，會讓藥吸收變差，至少隔開 4 小時。',['ca','fe']],
 ['gap',['chromium','fiber'],'可能讓藥吸收變差。要隔開多久，問藥師。',['thy','cr']],
 ['ask',['soy-isoflavone'],'黃豆做的東西，可能讓藥吸收變差。',['thy']]]},
{id:'bone',n:'骨鬆藥（用吃的）',s:'骨鬆藥',tip:'例如福善美',en:'osteoporosis tablets',ex:'例如福善美。打針的不算',r:[
 ['gap',['calcium'],'早上先吃骨鬆藥，至少等 30 分鐘再吃鈣。醫師開的鈣，照常吃。',['alen']],
 ['gap',['magnesium'],'鎂會讓藥吸收變差，至少隔開 2 小時。',['mg']],
 ['gap',['multivitamin','iron','zinc'],'早上先吃骨鬆藥，至少等 30 分鐘再吃別的。',['alen']]]},
{id:'sleep',n:'安眠藥',s:'安眠藥',tip:'睡前吃的',en:'sleeping pills',ex:'睡前吃、幫助睡覺的藥',r:[
 ['ask',['melatonin'],'兩個加在一起會更昏沉，半夜起床容易跌倒。',['nhs']],
 ['ask',['gaba'],'不要自己加在一起吃，先請醫師或藥師確認。',['gaba2']]]},
{id:'antibiotic',n:'抗生素',ex:'有人叫它消炎藥，不確定就問藥師',short:1,r:[
 ['gap',['calcium'],'有些抗生素碰到鈣，效果會變差。至少隔開 2 小時，確切時間問藥師。',['ca']],
 ['gap',['magnesium','zinc'],'有些抗生素要在吃鎂或鋅之前 2 小時，或之後 4 到 6 小時再吃。時間問藥師。',['mg','zn'],{has:'mineral',n:'含鎂或鋅的產品'}],
 ['ask',['probiotic'],'要隔開多久，請問藥師。',[]]]}];

const ALL=globalThis.DATA.ALL,type=id=>ALL.find(c=>c.id===id);
// 一列在畫面上的名稱
const names=([,ids,,,x])=>x?.n??ids.map(i=>type(i).n).join('、');
const RANK={no:0,gap:1,ask:2};
// 吃 meds 這些藥的人，遇到 ids 這些保健食品要注意什麼。嚴重的排前面；同一種保健食品只寫最嚴重的一條，with 列出所有相關的藥
function clash(meds,ids){const out=[];
 for(const m of MEDS.filter(m=>meds.includes(m.id)))for(const [level,list,text] of m.r)for(const id of list)if(ids.includes(id))out.push({med:m.id,level,id,text});
 out.sort((a,b)=>RANK[a.level]-RANK[b.level]||ids.indexOf(a.id)-ids.indexOf(b.id));
 return out.filter((x,i)=>out.findIndex(y=>y.id===x.id)===i).map(x=>({...x,with:out.filter(y=>y.id===x.id).map(y=>y.med)}))}
// 吃 meds 這些藥的人，要注意的保健食品總表
function avoid(meds){const all=clash(meds,ALL.map(c=>c.id)),pick=f=>all.filter(x=>f(x.level)).map(x=>x.id);return{no:pick(l=>l==='no'),gap:pick(l=>l==='gap'),ask:pick(l=>l==='ask')}}
// 文字裡真的寫出來的保健食品。「降血糖」「膝蓋」這種只寫效果的不算，免得把沒有的成分說成有
const ONLY={lutein:/葉黃素/,'red-yeast-rice':/紅[麴麯]/,glucosamine:/葡萄糖胺|軟骨素|維骨力/,calcium:/鈣(?!化|離子)/,'bitter-melon':/苦瓜/};
const named=t=>{t=String(t??'');return[...new Set([...globalThis.DATA.about(t).filter(k=>!ONLY[k]),...Object.keys(ONLY).filter(k=>ONLY[k].test(t))])]};
function talkMeds(id){const m=MEDS.find(x=>x.id===id);return m?`有在吃${m.n}的人，請注意。`+m.r.map(r=>`${names(r)}，${LEVEL[r[0]]}。${r[2]}`).join('')+'不要自己停藥。':'有在吃藥嗎？按一下您吃的那一種，看哪些保健食品要小心。不確定自己吃什麼藥，把藥袋拿給藥師看。'}
globalThis.MED={SRC,LEVEL,MEDS,names,clash,avoid,named,talkMeds};
}
