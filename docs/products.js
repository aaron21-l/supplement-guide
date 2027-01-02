// 產品比較頁（compare.html）的資料。價格和份數在 data.js 的 p，這裡是每個產品的成分和注意事項。
// 成分、過敏原、價格一開始抄自 NutrientCompare 各產品頁，2027/1/2 再和品牌官網、食藥署登記和美國標示資料庫核對，不一樣的以官網和政府為準（對到哪裡寫在 WEB）。說明文字是我們自己寫的。
// 台灣的每日上限取自法規附表，藥物的注意事項取自下面 SRC 列的官方或醫院網頁。
{
const {C,NC}=DATA;
const SRC=globalThis.MED.SRC; // 出處都放在 docs/meds.js
// [品牌, 完整名稱, 每次吃多少, 成分, 做成膠囊用的材料, 過敏原（空白＝來源沒有寫）, 其他]
// none：官網寫沒有常見的過敏原。tip 可以是好幾句
// us：價格是美國官網的參考價；mark：健康食品字號；over：超過台灣上限；has：含有會影響藥物的成分；tip：這一款才有的提醒
const D={
'carlson-1751':['Carlson','Elite Omega-3 + D & K 魚油軟膠囊 60 顆','1 顆',[['EPA','400 毫克'],['DHA','200 毫克'],['維他命 D3','50 微克'],['維他命 K2','90 微克']],'牛明膠、甘油、純水、葵花油、天然香料、混合生育酚、迷迭香萃取物','魚',{us:1,beef:1,has:['k'],over:[['維他命 D','20 微克','50 微克','law']]}],
'carlson-1686':['Carlson','Elite EPA Gems 濃縮 EPA 魚油 60 顆','1 顆',[['EPA','1,000 毫克']],'牛明膠、甘油、純水、混合生育酚','魚',{us:1,beef:1}],
'carlson-1716':['Carlson','Elite Omega-3 Gems 濃縮魚油 60 顆','2 顆',[['EPA','800 毫克'],['DHA','600 毫克'],['魚油','2,500 毫克'],['維他命 E','13.4 毫克']],'牛明膠、甘油、純水、天然香料、混合生育酚','魚',{us:1,beef:1}],
'doctors-best-11685':["Doctor's Best",'FloraGLO 葉黃素 20 毫克 60 顆','1 顆',[['葉黃素','20 毫克']],'紅花籽油、蜂蠟、葵花卵磷脂、牛明膠、甘油、純水','',{us:1,beef:1}],
'jarrow-lu60':['Jarrow','Lutemax 2020 葉黃素 20 毫克 60 顆','1 顆',[['葉黃素','20 毫克'],['玉米黃素','4 毫克']],'葵花油、牛明膠、甘油、純水、蜂蠟、混合生育酚','',{us:1,beef:1,none:1}],
'vitabox-lutein':['VITABOX','7 合 1 游離型葉黃素 30 粒','1 粒',[['葉黃素','10 毫克'],['玉米黃素','2 毫克'],['黑豆種皮萃取物','100 毫克'],['鋅酵母','50 毫克'],['硒酵母','50 毫克'],['葡萄籽萃取','20 毫克'],['紅藻萃取物','20 毫克']],'玉米來源可溶性纖維、米糠濃縮物','',{has:['mineral']}],
'fjb100-intimate-comfort-probiotics':['豐傑生醫','私密舒益生菌 30 粒','1 粒',[['複合益生菌','50 到 100 億個'],['甘露醣','460 毫克'],['蔓越莓萃取','240 毫克'],['洛神花萼萃取','200 毫克'],['前花青素','36 毫克']],'','',{tip:'官網說 100 億個是 2 粒的量，比價網站卻寫 1 粒就有。買之前看清楚包裝。'}],
'daikenshop-4710255450760':['大研生醫','1000 億益生菌粉包 PLUS+ 30 包','1 包',[['8 種益生菌','約 1,000 億個']],'玉米澱粉、麥芽糊精、米糠濃縮物','',{none:1}],
'weider-sales-only-cranberry-probiotics-30disney':['威德','蔓越莓益生菌 30 包','1 包（3 公克）',[['蔓越莓萃取物','500 毫克'],['3 種益生菌','沒有寫多少'],['菊苣纖維','沒有寫多少']],'乳糖、蔗糖、葡萄糖、砂糖、麥芽糊精、香料、檸檬酸、色素等','牛奶、大豆',{tip:'材料裡有好幾種糖，血糖高的人要留意。'}],
'sentosa-6166870705435802d28f140a':['三多','紅麴膠囊 60 粒','2 粒',[['紅麴菌素 K','12 毫克']],'紅麴米粉、二氧化矽、明膠、甘油、食用色素等','',{mark:'衛部健食規字第000076號',tip:'許可證的警語：和降血脂藥、葡萄柚一起吃，可能傷肝、傷腎、傷肌肉。'}],
'weider-natto-red-mold-rice120':['威德','納豆紅麴 120 粒','2 粒',[['紅麴菌素 K','7 毫克'],['納豆激酶','3,000 單位']],'乳糖、羥丙基甲基纖維素、二氧化矽、硬脂酸鎂、鹿角菜膠、色素等','牛奶、大豆',{has:['natto']}],
'huato-695b7b1b071b58f5779f098c':['華陀扶元堂','旨樂清膠囊 30 顆 × 3 盒','2 顆',[['紅麴菌素 K','9.6 到 14.25 毫克'],['維他命 E','9.29 毫克'],['香檸檬、松樹皮、芝麻萃取物','沒有寫多少']],'','芝麻',{mark:'衛部健食字第A00440號',tip:['許可證的警語：和降血脂藥、葡萄柚一起吃，可能傷肝、傷腎、傷肌肉。','許可證寫一天不要超過 2 顆。']}],
'doctors-best-69821':["Doctor's Best",'GreenGrown 素食葡萄糖胺 180 顆','2 顆',[['葡萄糖胺','1,500 毫克']],'羥丙基甲基纖維素、硬脂酸、二氧化矽、微晶纖維素','',{us:1,tip:'官網說這款是素食，原料不是蝦蟹殼。'}],
'doctors-best-21':["Doctor's Best",'葡萄糖胺＋MSM 180 顆','3 顆',[['葡萄糖胺','750 毫克'],['MSM（甲基硫醯基甲烷）','1,500 毫克'],['維他命 C','150 毫克']],'牛明膠、微晶纖維素、硬脂酸鎂、二氧化矽','蝦、蟹等甲殼類',{us:1,beef:1,tip:'廠商寫一天吃 2 次，這樣一天的花費要加倍。'}],
'doctors-best-22':["Doctor's Best",'葡萄糖胺＋軟骨素＋MSM 120 顆','4 顆',[['葡萄糖胺','1,500 毫克'],['軟骨素','1,200 毫克'],['MSM（甲基硫醯基甲烷）','1,000 毫克']],'羥丙基甲基纖維素、硬脂酸鎂、微晶纖維素、二氧化矽','蝦、蟹等甲殼類',{us:1,tip:'一次要吃 4 顆，吞藥困難的人要先想好。'}],
'carlson-5470':['Carlson','螯合鈣鎂錠 60 錠','1 錠',[['鈣','200 毫克'],['鎂','100 毫克']],'米粉、微晶纖維素、硬脂酸、交聯羧甲基纖維素鈉、二氧化矽、硬脂酸鎂等','',{us:1,has:['mineral']}],
'nowlife-c0080':['NOW 健而婷','珊瑚鈣鎂 D 加強配方 100 粒','1 粒',[['鈣','250 毫克'],['鎂','125 毫克'],['維他命 D','5 微克（200 IU）']],'植物硬膠囊','',{has:['mineral'],tip:['廠商寫一天吃 2 次，這樣一天的花費要加倍。','我們讀官網時，這一款缺貨。']}],
'daikenshop-4710255451095':['大研生醫','海藻鈣海洋精華膠囊 60 粒','3 粒',[['鈣','502 毫克'],['鎂','256 毫克'],['維他命 D','10.2 微克'],['維他命 K','21 微克']],'難消化性麥芽糊精、米糠濃縮物、阿拉伯膠、蔗糖、羥丙基甲基纖維素等','',{has:['mineral','k']}],
'terra-apollovitaminb':['TERRA','阿波羅男性 B 群 30 粒','1 粒',[['B12','3.21 微克'],['B6','1.37 毫克'],['B1','1.41 毫克'],['B2','1.22 毫克'],['菸鹼素（B3）','13.6 毫克'],['泛酸（B5）','4.11 毫克'],['葉酸','405 微克'],['生物素','116 微克'],['含鋅酵母','50 毫克'],['瓜拿納、牛磺酸','沒有寫多少']],'羥丙基甲基纖維素、純水、鹿角菜膠、氯化鉀','',{has:['mineral'],tip:['有瓜拿納，裡面有咖啡因。廠商說睡前 6 小時內不要吃。','官網買 7 盒，平均一盒 374 元。這裡的 229 元可能是體驗價。']}],
'jarrow-b':['Jarrow','B-Right 活性 B 群 100 顆','1 顆',[['B12','100 微克'],['B6','35 毫克'],['B1','25 毫克'],['B2','25 毫克'],['菸鹼素（B3）','25 毫克'],['泛酸（B5）','100 毫克'],['葉酸','400 微克'],['生物素','300 微克'],['膽素','50 毫克'],['肌醇','50 毫克']],'羥丙基甲基纖維素、純水、微晶纖維素、二氧化矽、磷酸氫鈣、硬脂酸鎂、硬脂酸','',{us:1,none:1}],
'carlson-2073':['Carlson','B-100 綜合 B 群 100 顆','2 顆',[['B12','100 微克'],['B6','100 毫克'],['B1','100 毫克'],['B2','100 毫克'],['菸鹼素（B3）','100 毫克'],['泛酸（B5）','100 毫克'],['葉酸','800 微克'],['生物素','100 微克']],'大豆油、蜂蠟、牛明膠、甘油、純水、角豆粉、中鏈三酸甘油酯','大豆、堅果',{us:1,beef:1,over:[['B6','80 毫克','100 毫克','law'],['B1','50 毫克','100 毫克','law']]}],
'life-extension-02407':['Life Extension','Curcumin Elite 薑黃膠囊 60 顆','1 顆',[['薑黃素','200 毫克'],['薑黃酮','15 毫克'],['葫蘆巴纖維','150 毫克']],'微晶纖維素、羥丙基甲基纖維素、硬脂酸鎂、二氧化矽','',{us:1,tip:'標榜高吸收。這類產品曾有傷肝的報告。'}],
'jarrow-cur':['Jarrow','Curcumin 95 薑黃膠囊 60 顆','1 顆',[['薑黃素','475 毫克'],['薑黃根萃取物（含上面的薑黃素）','500 毫克']],'羥丙基甲基纖維素、純水、微晶纖維素、硬脂酸鎂、二氧化矽','',{us:1,none:1}],
'doctors-best-23084':["Doctor's Best",'Meriva 磷脂薑黃素 60 顆','2 顆',[['薑黃素','180 毫克'],['磷脂薑黃素複合物（含上面的薑黃素）','1,000 毫克']],'羥丙基甲基纖維素、微晶纖維素、硬脂酸鎂、二氧化矽','',{us:1,tip:'加了磷脂來提高吸收。高吸收的薑黃產品曾有傷肝的報告。'}],
'doctors-best-20':["Doctor's Best",'高吸收 Q10 100 毫克 60 顆','1 顆',[['Q10','100 毫克'],['黑胡椒萃取物','5 毫克']],'米粉、羥丙基甲基纖維素、硬脂酸鎂、二氧化矽','',{us:1,over:[['Q10','30 毫克','100 毫克','q10']]}],
'doctors-best-69208':["Doctor's Best",'高吸收 Q10 200 毫克 60 顆','1 顆',[['Q10','200 毫克'],['黑胡椒萃取物','5 毫克']],'葵花油、鹿角菜膠、辛烯基丁二酸鈉澱粉、甘油、純水、蜂蠟、葵花卵磷脂','',{us:1,over:[['Q10','30 毫克','200 毫克','q10']]}],
'life-extension-01929':['Life Extension','還原型 Q10 100 毫克 60 顆','1 顆',[['還原型 Q10','100 毫克']],'橄欖油、牛明膠、甘油、蜂蠟、純水、葵花卵磷脂、抗壞血酸棕櫚酸酯、胭脂樹紅','',{us:1,beef:1,over:[['Q10','30 毫克','100 毫克','q10']]}],
'doctors-best-19109':["Doctor's Best",'水解膠原蛋白粉 200 公克','1 匙（6.6 公克）',[['膠原蛋白（牛）','6,600 毫克']],'','',{us:1,beef:1}],
'vitabox-collagen':['VITABOX','雙效膠原蛋白粉 15 份','1 份',[['膠原蛋白','2,300 毫克'],['半乳寡糖','600 毫克'],['西印度櫻桃','400 毫克'],['玄米萃取物','6 毫克']],'米糠濃縮物','魚、牛奶',{}],
'dietician-1146':['營養師輕食','FORMOSA 膠原蛋白 30 份','1 份',[['膠原蛋白（魚皮）','5,000 毫克'],['維他命 C','125 毫克'],['玉米胚芽萃取物','120 毫克'],['雞冠萃取物','50 毫克'],['神經醯胺','1,200 微克']],'難消化性麥芽糊精、綜合莓果萃取物、甜菜根粉','魚',{tip:'我們讀官網時，這一款缺貨。'}],
'uniqman-n0029-60':['UNIQMAN','雙專利黑苦瓜膠囊 60 粒','1 粒',[['發酵黑苦瓜','320 毫克'],['黑大蒜萃取物','50 毫克'],['維他命 E','5.4 毫克'],['B6','1 毫克'],['鋅','0.6 毫克'],['鉻','72 微克']],'純水、乳糖、乾燥葡萄糖漿、硬脂酸鎂','乳糖',{has:['mineral']}],
'bhks-q0116b-60':["BHK's",'專利苦瓜胜肽 EX2 60 粒','2 粒',[['山苦瓜萃取物（含苦瓜胜肽）','750 毫克'],['桑葉萃取','130 毫克'],['鎂','62.2 毫克'],['鋅','6.6 毫克'],['鉻','100 微克']],'羥丙基甲基纖維素、純水、二氧化鈦、麥芽糊精、硬脂酸鎂、脂肪酸蔗糖酯等','',{has:['mineral']}],
'yohopower-bitter-melon-peptide-capsule-60':['悠活原力','好代謝苦瓜胜肽＋牛樟芝 60 粒','1 粒',[['苦瓜萃取粉','150 毫克'],['牛樟芝菌絲體','100 毫克'],['綠咖啡萃取物','100 毫克'],['桑葉萃取粉','71.25 毫克'],['鉻','93.2 微克']],'麥芽糊精、玉米澱粉、二氧化矽、羥丙基甲基纖維素、純水、鹿角菜膠、焦糖色素、氯化鉀','',{}],
'doctors-best-20961':["Doctor's Best",'鳳梨酵素 500 毫克 90 顆','1 顆',[['鳳梨酵素','500 毫克']],'羥丙基甲基纖維素、微晶纖維素','',{us:1,has:['bromelain']}],
'vitabox-enzyme':['VITABOX','19 種酵素＋鳳梨酵素 30 粒','1 粒',[['綜合消化酵素','200 毫克'],['鳳梨酵素','200 毫克']],'米糠濃縮物','鳳梨',{has:['bromelain'],tip:'廠商寫一天吃 2 次，這樣一天的花費要加倍。'}],
'terra-hypnossleepenzymes':['TERRA','睡神晚安酵素 30 粒','2 粒',[['綜合胺基酸（含色胺酸）','400 毫克'],['芝麻素萃取','200 毫克'],['GABA','200 毫克'],['鎂','200 毫克'],['晚安多酚','100 毫克']],'羥丙基甲基纖維素、純水、鹿角菜膠、植物纖維、氯化鉀','',{has:['mineral'],tip:['名字有「酵素」，但官網的成分表沒有寫是哪一種酵素。','官網買 7 盒，平均一盒 448 元。這裡的 269 元可能是體驗價。']}]};
// 每一類比哪個成分：[名稱, 單位, 三款的數字（沒有寫是 null，可以是 [最少, 最多]）, 白話提醒, 來源]
const KEY={
'fish-oil':['EPA 加 DHA','毫克',[600,1000,1400],'多不代表比較好。想吃高劑量，先問醫師。','fish'],
lutein:['葉黃素','毫克',[20,20,10],'美國護眼研究的配方是葉黃素 10 毫克、玉米黃素 2 毫克。多吃不代表更好。','eye'],
probiotic:['益生菌','億個',[[50,100],1000,null],'菌數多，不代表比較好。要看是哪一種菌。'],
'red-yeast-rice':['紅麴菌素 K','毫克',[12,7,[9.6,14.25]],'它和一種降膽固醇的藥構造相同，所以不是越多越好。','red'],
glucosamine:['葡萄糖胺','毫克',[1500,750,1500],'美國大型研究用一天 1,500 毫克，整體結果和吃沒有成分的膠囊差不多。','gait'],
calcium:['鈣','毫克',[200,250,502],'先算三餐吃了多少鈣，不夠才補。'],
'b-complex':['B12','微克',[3.21,100,100],'成人一天只需要 2.4 微克。多吃不會更有精神。','b12'],
curcumin:['薑黃素','毫克',[200,475,180],'三款的吸收方式不同，數字不能直接比。'],
coq10:['Q10','毫克',[100,200,100],'台灣規定食品一天最多 30 毫克，這三款都超過。','q10'],
collagen:['膠原蛋白','毫克',[6600,2300,5000],'不收廠商錢的研究，看不出對皮膚有幫助，所以不用比誰多。'],
'bitter-melon':['苦瓜原料','毫克',[320,750,150],'三家用的原料不一樣，數字不能直接比。'],
enzymes:['鳳梨酵素','毫克',[500,200,null],'三款的內容差很多，第三款沒有寫是哪一種酵素。']};
// 產品裡會影響藥物的成分。哪些藥要小心，寫在 docs/meds.js
const HAS={k:['有維他命 K。吃可邁丁等抗凝血藥的人，先問醫師。','blood'],mineral:['有鈣、鎂或鋅。正在吃抗生素或甲狀腺藥的人，先問藥師要隔多久。','antibiotic'],natto:['有納豆激酶。吃抗凝血藥的人，先問醫師。','blood'],bromelain:['有鳳梨酵素。吃抗凝血藥或阿斯匹靈的人、快要開刀的人，先問醫師。','blood']};
// 2027/1/2 前後核對的結果：[品牌官網, 對到哪裡, 政府資料的名稱, 政府資料的網址]
// all 成分和價格都對過；ing 對過成分，官網看不到單盒價格；part 只對到一部分成分；price 只對過價格；no 官網讀不到
const CHECK={all:'成分和價格都對過',ing:'對過成分，看不到一盒的價格',part:'只對到一部分成分',price:'對過價格，沒有寫每份的成分',no:'讀不到，沒有對過'};
const CL='https://www.carlsonlabs.com/products/',DB='https://doctorsbest.com/products/doctor-s-best-',JF='https://jarrow.com/products/',LE='https://www.lifeextension.com/vitamins-supplements/',VB='https://shop.vitabox.com.tw/products/',DK='https://www.daikenshop.com/product.php?code=',WD='https://www.weider.tw/zh-TW/products/',BH='https://www.bhks.com.tw/product/detail/',TR='https://www.terratw.com/item/';
const DS=n=>['美國國家衛生研究院的標示資料庫','https://dsld.od.nih.gov/label/'+n],FD=n=>['食藥署的健康食品許可證','https://consumer.fda.gov.tw/Food/InfoHealthFoodDetail.aspx?nodeID=162&id='+n];
const WEB={
'carlson-1751':[CL+'elite-omega-3-d-k','all',...DS(306147)],'carlson-1686':[CL+'elite-epa-gems','all',...DS(337516)],'carlson-1716':[CL+'elite-omega-3-gems','all'],
'doctors-best-11685':[DB+'lutein-60-softgels-11685','all'],'jarrow-lu60':[JF+'lutein-softgels','all'],'vitabox-lutein':[VB+'lutein','ing'],
'fjb100-intimate-comfort-probiotics':['https://www.fjb100.com/products/intimate-comfort-probiotics','part'],'daikenshop-4710255450760':[DK+'4710255450760','all'],'weider-sales-only-cranberry-probiotics-30disney':[WD+'sales-only-cranberry-probiotics-30disney','no'],
'sentosa-6166870705435802d28f140a':['https://www.sentosa.com.tw/products/%E4%B8%89%E5%A4%9A%E5%81%A5%E5%BA%B7%C2%AE%E7%B4%85%E9%BA%B4%E8%86%A0%E5%9B%8A-60%E7%B2%92%E7%9B%92','all',...FD(1498)],'weider-natto-red-mold-rice120':[WD+'natto-red-mold-rice120','all'],'huato-695b7b1b071b58f5779f098c':['https://www.shop-ugo.tw/products/'+encodeURIComponent('【華陀扶元堂】旨樂清健字號認證降血脂好評組x3盒組'),'price',...FD(1538)],
'doctors-best-69821':[DB+'vegan-glucosamine-180-veggie-caps-69821','all'],'doctors-best-21':[DB+'synergistic-glucosamine-msm-formula-with-optimsm-180-capsules-21','all'],'doctors-best-22':[DB+'glucosamine-chondroitin-msm-120-veggie-capsules-22','all'],
'carlson-5470':[CL+'chelated-cal-mag','all',...DS(309935)],'nowlife-c0080':['https://www.nowlife.com.tw/product/detail/108107','all','食藥署的進口食品登記','https://data.gov.tw/dataset/9047'],'daikenshop-4710255451095':[DK+'4710255451095','all'],
'terra-apollovitaminb':[TR+'ApolloVitaminB','ing'],'jarrow-b':[JF+'b-right-100-veggie-caps','part'],'carlson-2073':[CL+'b-100-gels','all'],
'life-extension-02407':[LE+'item02407/curcumin-elite-turmeric-extract','all'],'jarrow-cur':[JF+'curcumin-95-500-mg-veggie-caps','all'],'doctors-best-23084':[DB+'curcumin-phytosome-60-veggie-caps-500-mg-per-capsule-23084','all'],
'doctors-best-20':[DB+'high-absorption-coq10-100-mg-60-veggie-caps-20','all'],'doctors-best-69208':[DB+'high-absorption-coq10-60-veggie-softgel-69208','all'],'life-extension-01929':[LE+'item01929/super-ubiquinol-coq10','all'],
'doctors-best-19109':[DB+'pure-collagen-types-1-and-3-powder-7-1-oz-200-g-19109','all'],'vitabox-collagen':[VB+'collagen','ing'],'dietician-1146':['https://www.dietician.com.tw/products/item/1146-poog.html','all'],
'uniqman-n0029-60':[BH+'1247788','price'],'bhks-q0116b-60':[BH+'293882','all'],'yohopower-bitter-melon-peptide-capsule-60':['https://www.yohopower.tw/products/bitter-melon-peptide-capsule-60','no'],
'doctors-best-20961':[DB+'high-potency-bromelain-500-mg-90-veggie-caps-20961','all'],'vitabox-enzyme':[VB+'enzyme','ing'],'terra-hypnossleepenzymes':[TR+'HypnosSleepEnzymes','ing']};
const P={};
for(const c of C)c.p.forEach((p,i)=>{const d=D[p[3]];if(!d)return;const [brand,full,each,ing,other,allergy,x]=d;
 P[p[3]]={id:p[3],c:c.id,name:p[0].replace(/\s*\d+ 份$/,''),price:p[1],servings:p[2],day:p[1]/p[2],brand,full,each,ing,other,allergy,key:KEY[c.id][2][i],url:NC+'supplements/'+p[3],web:WEB[p[3]][0],chk:WEB[p[3]][1],gov:WEB[p[3]][2]&&WEB[p[3]].slice(2),...x}});
const num=n=>Array.isArray(n)?n.map(num).join(' 到 '):n==null?'':n.toLocaleString('en-US');
const cat=id=>C.find(c=>c.id===id),group=id=>cat(id).p.map(p=>P[p[3]]);
const yuan=p=>Math.round(p.day);
// 這一款要注意的事：先放超過上限，再放藥物、過敏、吃素
function warn(p){const w=[];
 for(const [n,max,now,s] of p.over??[])w.push({t:`${n}：台灣規定這類食品一天最多 ${max}，這款一份就有 ${now}。`,s,bad:1});
 for(const t of [p.tip??[]].flat())w.push({t,tip:1});
 for(const h of p.has??[])w.push({t:HAS[h][0],med:HAS[h][1]});
 w.push({t:p.allergy?`對${p.allergy}過敏的人不要吃。`:p.none?'官網寫沒有常見的過敏原。買之前還是看一下包裝。':'來源沒有寫過敏原，買之前看清楚包裝。'});
 if(p.beef)w.push({t:p.c==='collagen'?'原料是牛。不吃牛、吃素的人要注意。':'膠囊是牛的明膠做的。不吃牛、吃素的人要注意。'});
 return w}
// 念給長輩聽的內容
function talkGroup(id){const c=cat(id),g=[...group(id)].sort((a,b)=>a.day-b.day),[a]=g,b=g.at(-1),k=KEY[id];
 return `${c.n}，三種比一比。假設一天吃一份，${a.name}最便宜，一天大約${yuan(a)}元。${b.name}最貴，一天大約${yuan(b)}元。貴不代表比較有效。${k[3]}想看哪一種，就按它的名字。`}
function talkProduct(id){const p=P[id],w=warn(p).filter(x=>x.bad||x.med||x.tip).slice(0,2).map(x=>x.t).join('');
 return `${p.brand}，${p.full}。一天大約${yuan(p)}元，一次吃${p.each.replace(/（.*）/,'')}。${w}這是食品，不是藥。有在吃藥的人，先問藥師。`}
globalThis.SHOP={P,KEY,CHECK,num,cat,group,yuan,warn,talkGroup,talkProduct};
}
