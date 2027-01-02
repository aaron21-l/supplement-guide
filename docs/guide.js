// 語音帶路：長輩用說的，就帶到那一段；手機不能聽人說話時，改成一個一個念給長輩選。
{
// 國語辨識常把名稱聽成同音字，所以把常見的寫法一起放進來
const SAID={
'fish-oil':/[魚余於漁][油由遊]|omega|深海魚/i,lutein:/[葉夜頁業]黃[素樹]|金盞花/,probiotic:/[益一異意]生[菌軍君均]|乳酸菌|好菌/,
'red-yeast-rice':/[紅洪宏][麴麯曲區取去趣渠]|納豆/,glucosamine:/葡萄糖[胺安按氨]|維骨力|軟骨素/,calcium:/[鈣蓋丐][片騙偏]|鈣/,
'b-complex':/[Bb逼必]\s*[群裙]|維他命\s*[Bb逼]|維生素\s*[Bb逼]|[Bb]\s*12/,curcumin:/[薑姜江將][黃皇]/,coq10:/[Qq]\s*(10|十|ten)|輔酵素|輔酶/i,
collagen:/[膠交焦教][原園元圓]/,'bitter-melon':/苦瓜|胜肽|勝肽/,enzymes:/[酵笑孝校效][素樹]/,
help:/電話|求助|幫忙|幫我|救我|救命|詐騙|被騙|騙錢|匯[錢款]|轉帳|檢舉|165|1919|一六五|一九一九/,pharmacy:/[藥要][局劇]|藥房|藥師|哪[裡裏里邊].{0,4}買|去哪.{0,3}買/,label:/標章|小[綠律]人|認證|許可證/,ads:/違規|警告|[被有]罰|處罰|罰過|骷髏|紀錄|記錄/,claims:/廣告|騙人|警訊|誇大|誇張|真的假的|可以相信|買之前/,contact:/回報|聯絡|聯繫|意見|(寫|資料|內容).{0,2}[錯措]|有錯/,sources:/來源|出處|資料.{0,4}(哪|誰|可靠|可信|真)/,all:/全部|有哪些|有什麼|首頁|最上面|回到?上面|重新開始/};
// 說的是身體狀況時，不直接帶去某一種保健食品，免得像在推薦
const BODY={lutein:/眼睛|黃斑|視力/,glucosamine:/膝蓋|關節|腳痛/,'red-yeast-rice':/膽固醇|血脂/,'bitter-melon':/血糖|糖尿/,calcium:/骨頭|骨質|骨鬆/,probiotic:/便秘|拉肚子|腸胃/,'fish-oil':/心臟|血管/,collagen:/皮膚|皺紋/,enzymes:/消化|減肥|變瘦/};
const SOS=/胸[口部]?(很)?[痛悶]|喘不過|不能呼吸|呼吸困難|昏倒|中風|半邊.{0,3}(無力|麻)|突然看不[見到]|想(不開|死)|自殺/;
// texts：手機聽到的幾種可能，第一個最像
function find(texts){
 const pick=(R,t)=>Object.keys(R).filter(k=>R[k].test(t));
 if(texts.some(t=>SOS.test(t)))return{type:'sos'};
 for(const t of texts){
  const a=pick(SAID,t).filter(k=>k!=='enzymes'||!/輔酵素/.test(t)),c=a.filter(k=>!['help','pharmacy','ads','claims','label','contact','sources','all'].includes(k));
  if(/[藥要][局劇]|藥房/.test(t)&&!/騙|匯|轉帳|165|一六五|救/.test(t))return{type:'go',id:'pharmacy'};
  if(a.includes('help'))return{type:'go',id:'help'};
  if(c.length===1)return{type:'go',id:c[0]};
  if(c.length>1)return{type:'which',ids:c.slice(0,3)};
  if(a.length)return{type:'go',id:a[0]};
  if(/(字|看).{0,4}(太小|大一點|放大|不清楚|不到)/.test(t))return{type:'bigger'};
  if(/^(關閉|關掉|停|停止|不用了|離開)/.test(t.trim()))return{type:'stop'};
  const b=pick(BODY,t);if(b.length)return{type:'body',ids:b.slice(0,3)};
 }
 return{type:'none'};
}
for(const c of globalThis.DATA?.M??[])SAID[c.id]=c.k; // 其他種類照 more.js 的規則認
globalThis.GUIDE={find};

if(globalThis.document){
const css=`
body{padding-bottom:calc(84px*var(--k))}
#mic{position:fixed;inset:auto 0 0;margin:0;z-index:5;width:100%;border-radius:16px 16px 0 0;border:0;border-top:3px solid var(--bg);min-height:calc(72px*var(--k));padding-bottom:max(8px,env(safe-area-inset-bottom));background:var(--act);color:var(--actink);font-size:calc(26px*var(--k));font-weight:900;gap:12px;box-shadow:0 -4px 16px #0004}
#mic svg,#guide svg{width:1.3em;height:1.3em;flex:none}
#guide{width:min(640px,100vw);max-width:100vw;height:100vh;height:100dvh;max-height:none;margin:auto;border-radius:0;padding:20px;overflow:auto}
#guide[open]{display:flex;flex-direction:column;gap:14px}
#guide h2{font-size:calc(30px*var(--k))}#guide p{margin:0;max-width:none;font-size:calc(22px*var(--k));line-height:1.5}#guide p.fine{font-size:calc(17px*var(--k));color:var(--soft)}
#guide .big{flex:1 0 auto;min-height:calc(230px*var(--k));flex-direction:column;gap:14px;border:0;border-radius:24px;background:var(--act);color:var(--actink);font-size:calc(34px*var(--k));font-weight:900;line-height:1.3;text-align:center;padding:20px}
#guide .big svg{width:calc(84px*var(--k));height:calc(84px*var(--k))}#guide .big small{font-size:calc(22px*var(--k));font-weight:700}
#guide .big.on{background:#c62828;color:#fff;animation:beat 1.2s infinite}#guide .big b{font-size:calc(50px*var(--k));line-height:1.2}
@keyframes beat{50%{transform:scale(.97)}}@media(prefers-reduced-motion:reduce){#guide .big.on{animation:none}}
#guide .row>*{flex:1 1 auto}#guide .list{display:grid;gap:14px}#guide .list>*{min-height:calc(76px*var(--k));font-size:calc(28px*var(--k));background:var(--act);color:var(--actink);border-color:var(--act)}
#guide .heard:empty{display:none}
@media print{#mic{display:none}}`;
const st=document.createElement('style');st.textContent=css;document.head.append(st);
const MIC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3" fill="currentColor"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7"/></svg>';
const EAR='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const P=globalThis.PAGE,SR=globalThis.SpeechRecognition||globalThis.webkitSpeechRecognition;
const name=id=>P.names[id]||{help:'打電話求助',pharmacy:'查看附近藥局',ads:'查違規廣告',claims:'哪些廣告不能信',label:'怎麼看標章',sources:'資料從哪裡來',contact:'聯絡我們',all:'全部種類'}[id];
const ITEMS=['help','pharmacy','ads','claims',...P.common]; // 一個一個念只念常見的，其他的用說的或打字找
const bar=document.createElement('button');bar.type='button';bar.id='mic';
const d=document.createElement('dialog');d.id='guide';d.setAttribute('aria-labelledby','gh');document.body.append(bar,d);
let rec=null,miss=0,deaf=!SR,step=0,at=0,since=0;
bar.innerHTML=deaf?EAR+'念給我聽，幫我找':MIC+'按這裡，用說的找';
const show=h=>{d.innerHTML=h;if(!d.open)d.showModal()};
const quiet=()=>{step++;const r=rec;rec=null;try{r?.abort()}catch{}P.hush()};
const shut=()=>{quiet();if(d.open)d.close()};
const CLOSE='<button type="button" data-g="shut">關閉</button>',SCAN='<button type="button" data-g="scan">念給我選</button>';
const FINE='<p class="fine">您說的話，會由手機或瀏覽器的語音服務（例如 Google、Apple）轉成文字，可能會傳到他們的電腦。我們的網頁不錄音，也不保存。</p>';

// 第一次打開：整個畫面就是一顆按鈕。手機規定要先按一下，網頁才能出聲音
function hello(){show(`<h2 id="gh">您好！</h2><button type="button" class="big" data-g="ask">${EAR}<span>按一下這裡，<br>我說給您聽</span></button><button type="button" data-g="self">不用，我自己看</button>`)}
function ask(msg='想看什麼，請用說的',talk='想看哪一種保健食品，請按一下畫面中間的麥克風，再說名字。例如，魚油。想找人幫忙，就說，打電話。'){
 quiet();if(deaf)return scan();
 show(`<h2 id="gh">${msg}</h2><p>例如：「魚油」「紅麴」「打電話」「字大一點」</p><button type="button" class="big" data-g="listen">${MIC}<span>按一下，再說話</span></button>${FINE}<div class="row">${SCAN}${CLOSE}</div>`);P.say(talk)}
function listen(){
 quiet();const n=step,r=rec=new SR();let got=[],err='';r.lang='zh-TW';r.interimResults=true;r.maxAlternatives=5;
 show(`<h2 id="gh">我在聽，請說</h2><p>例如：「魚油」「紅麴」「打電話」「字大一點」</p><button type="button" class="big on" data-g="done">${MIC}<span class="heard" role="status"></span><small>說完等一下就好</small></button>${FINE}<div class="row">${SCAN}${CLOSE}</div>`);
 const end=()=>{if(n!==step)return;clearTimeout(late);rec=null;got.length?act(got):lost(err)},late=setTimeout(()=>{try{r.stop()}catch{}setTimeout(end,1500)},12000);
 r.onresult=e=>{const x=e.results[e.results.length-1];got=[...x].map(a=>a.transcript).filter(Boolean);if(n===step)d.querySelector('.heard').textContent=got[0]?`「${got[0]}」`:''};
 r.onerror=e=>err=e.error;r.onend=end;try{r.start()}catch{err='service-not-allowed';end()}}
function lost(err){
 if(/not-allowed|audio-capture|network|language/.test(err)){deaf=true;bar.innerHTML=EAR+'念給我聽，幫我找';return scan('現在不能用麥克風。沒關係，我念給您選。')}
 if(++miss>1)return scan('我還是聽不清楚。沒關係，我念給您選。');
 ask('沒有聽清楚','我沒有聽清楚。請按一下麥克風，靠近手機，再說一次。')}
function act(texts){
 const f=find(texts);if(f.type!=='none')miss=0;
 if(f.type==='go')return go(f.id);
 if(f.type==='stop')return shut();
 if(f.type==='bigger'){shut();const now=+document.documentElement.dataset.size||1;document.querySelector(`#look [data-size="${Math.min(3,now+1)}"]`)?.click();return void P.say('字變大了。')}
 if(f.type==='sos')return choose('這可能很緊急，請馬上打電話','這可能很緊急。請馬上打一一九，或叫旁邊的人幫忙。',[],'<a class="btn" href="tel:119">打 119 叫救護車</a><a class="btn" href="tel:1925">打 1925 安心專線</a>');
 if(f.type==='which')return choose('您說的是哪一個？',`您說的是哪一個？${f.ids.map(name).join('，還是，')}？請按一下。`,f.ids);
 if(f.type==='body')return choose('身體不舒服，請先看醫師',`身體不舒服，請先看醫師。這裡只說明保健食品，不是治病的藥。您要看的是${f.ids.map(name).join('，還是，')}嗎？是的話，請按一下。`,f.ids);
 lost('')}
function choose(title,talk,ids,more=''){quiet();show(`<h2 id="gh">${title}</h2><p>${talk}</p><div class="list">${more}${ids.map(i=>`<button type="button" data-go="${i}">看「${name(i)}」</button>`).join('')}</div><div class="row">${deaf?'':'<button type="button" data-g="listen">再說一次</button>'}${SCAN}${CLOSE}</div>`);P.say(talk)}
function go(id){shut();P.go(id);if(id==='all')P.say('這裡是常見的保健食品。按一下名字，就可以看說明。想找別的，可以打字，或按下面的分類。');else P.talk(id==='label'?'claims':id)}
// 一個一個念，聽到想看的就按畫面。剛換下一個時按到，算前一個
async function scan(first='我會一個一個念。聽到想看的，就按一下畫面。'){
 quiet();const n=step;at=0;since=0;
 show(`<h2 id="gh">聽到想看的，就按一下</h2><button type="button" class="big" data-g="this"><b></b><small>就是這個，按這裡</small></button><div class="row"><button type="button" data-g="back">上一個</button>${deaf?'':'<button type="button" data-g="listen">用說的</button>'}${CLOSE}</div>`);
 const face=()=>{d.querySelector('.big b').textContent=name(ITEMS[at]);since=Date.now()};face();await P.say(first);
 for(let i=0;n===step&&i<ITEMS.length*2;i++){face();const was=at;await P.say(name(ITEMS[at]));await new Promise(ok=>setTimeout(ok,1800));if(n===step&&was===at)at=(at+1)%ITEMS.length}}
bar.onclick=()=>ask();
d.onclick=e=>{const b=e.target.closest('[data-g],[data-go]');if(!b)return;P.wake();const g=b.dataset.g;
 if(b.dataset.go)go(b.dataset.go);else if(g==='ask')ask();else if(g==='listen')listen();else if(g==='done'){try{rec?.stop()}catch{}}else if(g==='scan')scan();
 else if(g==='this')go(ITEMS[i()]);else if(g==='back'){at=(at-1+ITEMS.length)%ITEMS.length;d.querySelector('.big b').textContent=name(ITEMS[at]);since=0;P.hush()}
 else{if(g==='self')try{localStorage.setItem('supp-self','1')}catch{}shut()}};
const i=()=>Date.now()-since<600&&at>0?at-1:at;
d.onclose=quiet;
P.ask=()=>ask();
let seen=location.hash.length>1;try{seen||=!!(localStorage.getItem('supp-self')||sessionStorage.getItem('supp-hi'));sessionStorage.setItem('supp-hi','1')}catch{}
if(!seen)hello();
}}
