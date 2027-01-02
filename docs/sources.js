// 首頁最後面的「這些資料從哪裡來」。要先載入 more.js、data.js、meds.js、products.js。
// 只列真的有用到的來源。醫學出處是從資料檔自動收集的，不用手動維護；政府資料的日期和筆數，npm test 會和資料檔核對。
{
const {ALL,NC}=DATA,{SRC}=MED,{P}=SHOP;
const NUM={ads:20261218,reg:9259,alerts:222}; // 違規廣告整理到哪一天、登記的產品數、被警告過的產品數
// 網址屬於哪個單位：[單位, 網址規則]，照這個順序顯示。pmc 和 pubmed 也在 nih.gov 底下，但內容是期刊論文，所以另外算
const WHO=[['美國國家衛生研究院（NIH）',/^(?!(pmc|pubmed)\.).*\bnih\.gov$|^medlineplus\.gov$/],['衛生福利部',/^mohw\.gov\.tw$/],['英國國民保健署（NHS）',/^nhs\.uk$/],['紐西蘭藥品安全局（Medsafe）',/^medsafe\.govt\.nz$/],['食品添加物標準',/^laws\.taipei\.gov\.tw$/],['美國 MSK 癌症中心',/^mskcc\.org$/],['考科藍（Cochrane）研究整理',/^cochrane\.org$/],['醫學期刊的研究論文',/^(pmc|pubmed)\.ncbi\.nlm\.nih\.gov$/],['新聞、健康媒體和參考書',/^(health\.tvbs\.com\.tw|edh\.tw|nutraingredients\.com|eurekalert\.org|ebsco\.com)$/]];
const who=u=>{const h=new URL(u).host.replace(/^www\./,'');return WHO.find(([,r])=>r.test(h))?.[0]};
const book=new Map(WHO.map(([n])=>[n,new Map])),lost=[];
// 同一個網址只算一次；研究論文的名稱常常一樣，所以加上是哪一種保健食品的
const put=(n,u,of)=>{const w=who(u),k=u.replace(/[?#].*$|\/$/g,'');if(!w)return lost.push(u);if(!book.get(w).has(k))book.get(w).set(k,[of&&!n.includes(of)?`${of}：${n}`:n,u])};
for(const c of ALL)for(const s of c.src)put(s.n,s.u,c.n.replace(/（.*）/,''));
for(const [n,u] of Object.values(SRC))put(n,u);
const med=[...book].filter(([,m])=>m.size).map(([n,m])=>[n,[...m.values()]]),pages=med.reduce((a,[,l])=>a+l.length,0);
const all=Object.values(P),both=all.filter(p=>p.chk==='all'),miss=all.filter(p=>p.chk==='no'),label=all.filter(p=>p.gov?.[1].includes('dsld'));
const a=(t,u)=>`<a href="${u.replace(/&/g,'&amp;')}" target="_blank" rel="noopener">${t}</a>`,li=(n,t)=>`<li><b>${n}</b>：${t}</li>`;
const day=`民國 ${Math.floor(NUM.ads/1e4)-1911} 年 ${Math.floor(NUM.ads/100)%100} 月 ${NUM.ads%100} 日`;
const unit=n=>n.startsWith('醫學期刊')?'篇':'頁';
const html=()=>`<div><h3>有沒有被政府罰過、警告過</h3><ul>
${li('食品藥物管理署（食藥署）',`違規的${a('食品廣告','https://data.gov.tw/dataset/6949')}和${a('藥品廣告','https://data.gov.tw/dataset/14196')}，整理到${day}。`)}
${li('臺北市、桃園市政府衛生局',`${a('臺北市','https://health.gov.taipei/News.aspx?n=13A23138C06A3532&sms=8E7386D329C4B210')}和${a('桃園市','https://data.gov.tw/dataset/99994')}公布的違規廣告。`)}
${li('衛生福利部',`${a('查到偷加西藥、重金屬超標的產品','https://dep.mohw.gov.tw/docmap/lp-3190-108-1-20.html')}，還有${a('年度十大違規廣告','https://www.mohw.gov.tw/cp-16-81938-1.html')}。`)}
${li('香港衞生署、美國 FDA',`${a('香港','https://www.drugoffice.gov.hk/eps/do/tc/consumer/safety_alerts_and_medical_recalls/index.html')}和${a('美國','https://www.fda.gov/drugs/medication-health-fraud/medication-health-fraud-notifications')}警告過的產品。連台灣一共 ${NUM.alerts} 個，不是全部。`)}</ul></div>
<div><h3>產品裡面登記了什麼</h3><ul>
${li('食藥署',`${a('健康食品','https://data.gov.tw/dataset/6951')}（小綠人標章）、${a('進口錠狀膠囊食品','https://data.gov.tw/dataset/9047')}和${a('國產維生素','https://data.gov.tw/dataset/9046')}，一共 ${NUM.reg.toLocaleString('en-US')} 個產品。國產的飲品、粉包和一般膠囊不用登記，所以查不到很正常。`)}
${li('美國國家衛生研究院',`${a('保健食品標示資料庫','https://dsld.od.nih.gov/')}，用來核對 ${label.length} 款美國產品的成分。`)}</ul></div>
<div><h3>法規和每天的上限</h3><ul>
${li('全國法規資料庫',a('食品廣告哪些話不能說','https://law.moj.gov.tw/LawClass/LawAll.aspx?PCODE=L0040140')+'。')}
${li('衛生福利部',`${a('維他命一天的上限',SRC.law[1])}、${a('Q10 的規定',SRC.q10[1])}。`)}</ul></div>
<div><h3>有沒有用、誰要小心</h3><p>每一種保健食品下面都有出處，一共 ${pages} 個：</p><ul>${med.map(([n,l])=>`<li><b>${n}</b>：${l.length} ${unit(n)}</li>`).join('')}</ul>
<details><summary>打開全部 ${pages} 個出處</summary>${med.map(([n,l])=>`<h4>${n}</h4><ul>${l.map(([t,u])=>`<li>${a(t,u)}</li>`).join('')}</ul>`).join('')}</details></div>
<div><h3>產品的價格和標示</h3><ul>
${li('品牌官網',`${all.length} 款範例裡，${both.length} 款的成分和價格都和官網核對過，${all.length-both.length-miss.length} 款只對到一部分。不一樣的，已經改成官網寫的。另外 ${miss.length} 款的官網讀不到：${miss.map(p=>`<a href="compare.html#${p.id}">${p.name}</a>`).join('、')}。`)}
${li(a('NutrientCompare',NC),'民間的比價網站，不是政府單位。產品的價格、份數和標示，一開始抄自這裡。')}</ul><p>價格是 2026 年 12 月底到 2027 年 1 月 2 日看到的，會變動。</p></div>
<div><h3>語音和地圖</h3><ul>
${li('陽明交通大學',`台語解說是電腦合成的聲音，由${a('台語語音合成網站','http://tts001.ivoice.tw:8804/')}產生，只供學生專題非商業使用。`)}
${li('Google 地圖','尋找附近的藥局。')}</ul></div>`;
globalThis.SOURCES={NUM,med,pages,lost,html};
}
