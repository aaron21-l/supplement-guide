// 外觀設定：字的大小、顏色。長輩的選擇只記在自己的手機或電腦。
// 網址加 #blue、#warm、#dark 可以直接看某個配色（不會記住）。
{
const css=`
:root{color-scheme:light dark;--k:1;
--bg:light-dark(#fff,#241b14);--ink:light-dark(#2b2118,#fbf1e4);--soft:light-dark(#5f5144,#d6c5b2);--link:light-dark(#1f5c3a,#a5dcb5);--line:light-dark(#d9c9b3,#6b5643);--panel:light-dark(#fdf3e4,#33271d);
--hero:light-dark(#ffdcae,#4a3420);--heroink:light-dark(#2b2118,#fff3e2);--tile:light-dark(#fff,#2b2017);--tileink:var(--ink);--tline:light-dark(#e5b981,#7d6046);
--act:light-dark(#1f5c3a,#a5dcb5);--actink:light-dark(#fff,#16261b);--hi:light-dark(#ffdcae,#5a3f24);--hiink:var(--ink);--bar:light-dark(#c8752a,#e39a52);
--call:light-dark(#fde4de,#4a1f1a);--callink:var(--ink);--num:light-dark(#b3261e,#ffb3a6);--ok:#ebe4da;--focus:light-dark(#1f5c3a,#ffdcae)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
:root[data-look=blue]{--bg:light-dark(#fff,#10163a);--ink:light-dark(#141a3c,#f3f4ff);--soft:light-dark(#4a5074,#bcc3ec);--link:light-dark(#2140b8,#a9bbff);--line:light-dark(#c9cfea,#3a4684);--panel:light-dark(#eef1ff,#1b2454);
--hero:light-dark(#2140b8,#2a48c4);--heroink:#fff;--tile:#fff;--tileink:#141a3c;--tline:#fff;--act:#ffd84a;--actink:#141a3c;--hi:#ffd84a;--hiink:#141a3c;--bar:light-dark(#2140b8,#8ea4ff);--call:#c8281a;--callink:#fff;--num:#fff;--ok:#dfe5ff;--focus:#ffd84a}
:root[data-look=dark]{color-scheme:dark;--bg:#000;--ink:#fff;--soft:#fff;--link:#ffe34d;--line:#fff;--panel:#1c1c1c;--hero:#000;--heroink:#fff;--tile:#000;--tileink:#fff;--tline:#fff;--act:#ffe34d;--actink:#000;--hi:#ffe34d;--hiink:#000;--bar:#ffe34d;--call:#000;--callink:#fff;--num:#ffe34d;--ok:#fff;--focus:#fff}
:root[data-size="2"]{--k:1.2}:root[data-size="3"]{--k:1.4}
#look{background:var(--bg);color:var(--ink);border-bottom:2px solid var(--line);padding:8px max(5vw,16px);font-size:20px;line-height:1.3}
#look>div{max-width:1120px;margin:auto;display:flex;flex-wrap:wrap;align-items:center;gap:8px}
#look button{min-height:48px;padding:4px 12px;border:2px solid var(--line);border-radius:10px;font-size:20px;background:var(--bg);color:var(--ink);white-space:nowrap}
#look [data-size="2"]{font-size:24px}#look [data-size="3"]{font-size:28px}
#look [aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
::placeholder{color:var(--soft);opacity:1}
#look #hue{margin-left:auto}#hues{margin-top:8px!important}#hues[hidden]{display:none!important}
`;
const R=document.documentElement,K='supp-look',st=document.createElement('style');st.textContent=css;document.head.prepend(st);
let v={size:'1',look:'warm'};
try{const o=JSON.parse(localStorage.getItem(K));if('123'.includes(o.size))v.size=o.size;if(['warm','blue','dark'].includes(o.look))v.look=o.look}catch{}
const peek=()=>{const h=location.hash.slice(1);if(['warm','blue','dark'].includes(h))v.look=h};peek();
const S=[['1','大'],['2','更大'],['3','最大']],L=[['warm','暖色'],['blue','藍色'],['dark','黑底']];
const btn=(k,a)=>a.map(([x,t])=>`<button type="button" data-${k}="${x}">${t}</button>`).join('');
function apply(){R.dataset.size=v.size;R.dataset.look=v.look;document.querySelectorAll('#look [data-size],#look [data-look]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.size?b.dataset.size===v.size:b.dataset.look===v.look))}
apply();
addEventListener('hashchange',()=>{peek();apply()});
addEventListener('DOMContentLoaded',()=>{const e=document.getElementById('look');
 e.innerHTML=`<div role="group" aria-label="字的大小"><span>字</span>${btn('size',S)}<button type="button" id="hue" aria-expanded="false" aria-controls="hues">換顏色</button></div><div id="hues" role="group" aria-label="顏色" hidden>${btn('look',L)}</div>`;
 e.onclick=x=>{const d=x.target.dataset;if(x.target.id==='hue'){const h=document.getElementById('hues');h.hidden=!h.hidden;x.target.setAttribute('aria-expanded',!h.hidden);return}
  if(!d.size&&!d.look)return;if(d.size)v.size=d.size;if(d.look)v.look=d.look;apply();if(d.look){document.getElementById('hues').hidden=true;document.getElementById('hue').setAttribute('aria-expanded','false');document.getElementById('hue').focus()}try{localStorage.setItem(K,JSON.stringify(v))}catch{}};apply()});
// 只算「哪一頁被打開幾次」，不記是誰。見 src/admin.js
const tell=p=>{try{const h=location.hash.slice(1);if(p||/^[a-z0-9-]{1,30}$/.test(h))navigator.sendBeacon('/hit',p+(/^[a-z0-9-]{1,30}$/.test(h)?'#'+h:''))}catch{}};
if(location.protocol==='https:'||location.hostname==='localhost'){tell(/compare/.test(location.pathname)?'compare':'home');addEventListener('hashchange',()=>tell(''))}
}
