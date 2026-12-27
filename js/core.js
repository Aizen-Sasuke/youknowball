/* YouKnowBall — core utilities, matching, config, storage, audio & haptics. */
const MAX_IN=64;
const CODE="abcdefghjkmnpqrstuvwxyz23456789",genCode=()=>Array.from({length:6},()=>CODE[Math.floor(Math.random()*CODE.length)]).join("");
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const foldStr=s=>String(s==null?"":s).replace(/[øØ]/g,"o").replace(/[łŁ]/g,"l").replace(/ß/g,"ss").replace(/[đĐ]/g,"d").replace(/ı/g,"i").replace(/İ/g,"i").replace(/[æÆ]/g,"ae").replace(/[œŒ]/g,"oe").replace(/[ðÐ]/g,"d").replace(/[þÞ]/g,"th");
const norm=s=>foldStr(s).slice(0,MAX_IN).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z ]/g,"").trim();
/* Krillion answers use a stricter normaliser (digits kept, spaces collapsed) that matches
   the one used by pipeline/krillion.py when it generated js/krillion-data.js. */
const knorm=s=>foldStr(s).slice(0,MAX_IN).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g," ").replace(/\s+/g," ").trim();
let KD=(typeof KDATA==="object"&&KDATA&&Array.isArray(KDATA.prompts))?KDATA:null;
const syncKD=()=>{if(!KD&&typeof KDATA==="object"&&KDATA&&Array.isArray(KDATA.prompts))KD=KDATA;return KD};
const SP={};SPR.split("\n").forEach(l=>{const[n,a,b]=l.split("~");SP[n]=[a,b]});
const P=RAW.split("\n").map(l=>{const[n,nat,pos,yr,cl,f,x,r]=l.split("|");const[fl,ft]=f.includes("~")?f.split("~"):["Fact",f];const w=n.split(" ");const a=[norm(n)];if(w.length>1)a.push(norm(w[w.length-1]));(x||"").split(",").filter(Boolean).forEach(e=>a.push(norm(e)));const lg=LG[n]||"OT";const cp=(typeof COMP==="object"&&COMP&&COMP[n])||"";return{n,nat,pos,yr,cl,fl,ft,r:+r,a,sp:SP[n],lg,comp:cp,ini:w.map(s=>s[0].toUpperCase()+".").join(" ")}});
{const c={};P.forEach(p=>p.a.forEach(x=>{(c[x]=c[x]||new Set()).add(p.n)}));P.forEach(p=>{p.a=p.a.filter(x=>c[x].size===1)})}
const HARD=new Set("Lev Yashin,Ferenc Puskas,Eusebio,Alfredo Di Stefano,Gerd Muller,Michel Platini,George Best,Eric Cantona,Dennis Bergkamp,Raul,Lothar Matthaus,Romario,Rivaldo,George Weah,Roberto Baggio,Luis Figo,Carles Puyol,Ryan Giggs,Marcelo,Yaya Toure,Riyad Mahrez,Yassine Bounou,Ruben Dias,Edinson Cavani,Samuel Eto'o,Paolo Maldini,Cafu,Mesut Ozil".split(","));
const EASY=new Set("Lionel Messi,Cristiano Ronaldo,Neymar,Kylian Mbappe,Erling Haaland,Mohamed Salah,Diego Maradona,Pele,Ronaldinho,Zinedine Zidane,David Beckham,Thierry Henry,Zlatan Ibrahimovic,Harry Kane,Luka Modric,Jude Bellingham".split(","));
const TN=["Easy","Medium","Hard"];
/* one source of truth for league codes -> human labels. The player card, the Wordle
   "League" column and every pool picker read from here, so labels can never drift. */
const LGL={PL:"Premier League",LL:"La Liga",SA:"Serie A",BL:"Bundesliga",L1:"Ligue 1",OT:"Other"};
const LGO=Object.entries(LGL);
/* Filter pools beyond league/star/legend: extended competition ("comp:<label>"),
   nation ("n:<name>"), and birth-decade era ("y:<decade>"). League codes stay bare for old links. */
const COMPS=[...new Set(P.map(p=>p.comp).filter(Boolean))].sort((a,b)=>a.localeCompare(b)).map(c=>["comp:"+c,c]);
const NATIONS=[...new Set(P.map(p=>p.nat))].sort((a,b)=>a.localeCompare(b)).map(n=>["n:"+n,n]);
const ERAS=[...new Set(P.map(p=>Math.floor(+p.yr/10)*10))].filter(y=>y>=1900).sort((a,b)=>b-a).map(d=>["y:"+d,d+"s"]);
const POOLNAME=v=>v==="x"?"Everyone":v==="0"?"Current stars":v==="1"?"Legends":v.indexOf("comp:")===0?v.slice(5):v.indexOf("n:")===0?v.slice(2):v.indexOf("y:")===0?v.slice(2)+"s":(LGL[v]||v);
const POOLSET=new Set(["x","0","1",...COMPS.map(o=>o[0]),...LGO.map(o=>o[0]),...NATIONS.map(o=>o[0]),...ERAS.map(o=>o[0])]);
/* current club + "data refreshed" date come from the offline Wikidata refresh (js/data.js).
   CURTIDY is presentation only: Wikidata labels carry legal suffixes, and the stored value
   in CURRENT stays exactly as sourced. */
const DATA_DATE=(typeof DATA_UPDATED==="string")?DATA_UPDATED:"";
function CURTIDY(c){return ({"Los Angeles FC":"LAFC"})[c]||c
 .replace(/^Club Atlético /,"").replace(/^Clube de Regatas do /,"")
 .replace(/^FC /,"").replace(/^AS /,"").replace(/^AC /,"").replace(/^SSC /,"").replace(/^OGC /,"")
 .replace(/ Club de Fútbol$/,"").replace(/ Football Club$/,"").replace(/ Sports Club$/,"")
 .replace(/ FC$/,"").replace(/ F\.C\.$/,"").replace(/ CF$/,"").replace(/ SFC$/,"")
 .replace(/ SC$/,"").replace(/ J\.K\.$/,"").replace(/ S\.K\.$/,"").replace(/ F\.R\.$/,"")
 .replace(/ Istanbul$/,"")}
function curOf(n){return (typeof CURRENT==="object"&&CURRENT&&CURRENT[n])?CURTIDY(CURRENT[n]):""}
const TIERTXT=["Easy tier","Star tier","Legend tier"];
const tier=p=>HARD.has(p.n)?2:EASY.has(p.n)?0:1;
const DL='<datalist id="dl">'+P.map(p=>p.n).sort().map(n=>'<option value="'+esc(n)+'">').join("")+'</datalist>';
const lev=(a,b)=>{a=String(a).slice(0,MAX_IN);b=String(b).slice(0,MAX_IN);const m=[];for(let i=0;i<=a.length;i++)m[i]=[i];for(let j=1;j<=b.length;j++)m[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return m[a.length][b.length]};
/* filter pools: "x" everyone, "0"/"1" star pool, "comp:<label>", bare league code, "n:<nation>" or "y:<decade>" */
function inPool(p,pl){if(pl==="x")return true;if(pl==="0"||pl==="1")return String(p.r)===pl;
 if(pl.indexOf("comp:")===0)return p.comp===pl.slice(5);
 if(pl.indexOf("n:")===0)return p.nat===pl.slice(2);
 if(pl.indexOf("y:")===0)return String(Math.floor(+p.yr/10)*10)===pl.slice(2);
 return p.lg===pl}
const allowedD=x=>x.length<=3?0:x.length<=5?1:2;
/* Adjacent-letter swaps are a typo, not a different name. Only build the variants
   for longer keys so a guess never explodes into hundreds of near matches. */
const swaps=x=>{const o=[];for(let i=0;i<x.length-1;i++)o.push(x.slice(0,i)+x[i+1]+x[i]+x.slice(i+2));return o};
const nearKeys=x=>x.length<6?[x]:[x,...swaps(x)];
const keysOf=p=>{if(p.k)return p.k;const s=new Set([norm(p.n),...p.a]);p.n.split(/[\s-]+/).map(norm).forEach(w=>{if(w.length>=3)s.add(w)});p.n.split(" ").map(norm).forEach(w=>{if(w.length>=3)s.add(w)});const parts=p.n.split(/\s+/).filter(Boolean);if(parts.length>1)s.add(norm(parts.slice().reverse().join(" ")));return p.k=[...s].filter(Boolean)};
const bestK=(w,p)=>{let b=99;for(const x of keysOf(p))for(const k of nearKeys(x)){const d=lev(w,k);if(d<=allowedD(x)&&d<b)b=d}return b};
/* Curated nicknames, checked before fuzzy matching. The canonical name must exist
   in the current player data; otherwise the guess falls through to normal matching. */
const NICK={cr7:"Cristiano Ronaldo",cristiano:"Cristiano Ronaldo",goat:"Lionel Messi","la pulga":"Lionel Messi",zizou:"Zinedine Zidane",dinho:"Ronaldinho","ronaldinho gaucho":"Ronaldinho",ibra:"Zlatan Ibrahimovic",zlatan:"Zlatan Ibrahimovic",r9:"Ronaldo Nazario",fenomeno:"Ronaldo Nazario","o fenomeno":"Ronaldo Nazario",nazario:"Ronaldo Nazario",lewa:"Robert Lewandowski","mo salah":"Mohamed Salah",kdb:"Kevin De Bruyne"};
const matchPlayers=v=>{if(!v)return[];const nick=NICK[v];if(nick){const q=P.find(p=>p.n===nick);if(q)return[q]}const ex=P.find(q=>norm(q.n)===v);if(ex)return[ex];const ws=v.split(" ").filter(w=>w.length>=3);if(ws.length<=1){const w=ws[0]||v;const ds=P.map(p=>bestK(w,p));const m=Math.min(...ds);if(m>=99)return[];return P.filter((_,i)=>ds[i]===m)}return P.filter(p=>keysOf(p).includes(v)||ws.every(w=>bestK(w,p)<99))};
const hit=(v,p)=>matchPlayers(v).includes(p);
/* "pepe" is one edit from Pele and Abedi Pele, so the fuzzy matcher returns several
   players; name them so the player can tell what the near-misses were. */
const ambMsg=ms=>"More than one player fits: "+ms.map(p=>p.n).slice(0,5).join(", ")+(ms.length>5?" and "+(ms.length-5)+" more":"")+". Pick one below.";
/* Shared chooser markup. Each candidate names its nation/position so two players
   with the same surname can actually be told apart. Clicking resolves the guess. */
const pickHtml=ms=>'<div class="picklist" role="group" aria-label="Who did you mean?"><p class="who">Who did you mean?</p>'+ms.slice(0,8).map((p,k)=>'<button class="gh pickopt" type="button" data-i="'+k+'">'+esc(p.n)+'<small>'+esc(p.sub||"")+'</small></button>').join('')+'</div>';
const asPick=p=>({n:p.n,sub:p.nat+" · "+p.pos});
const wirePicks=fn=>document.querySelectorAll(".pickopt").forEach(b=>b.onclick=()=>fn(+b.dataset.i));
/* Shared guess-input wrapper with a 44x44px clear button and mobile keyboard hints. */
const inWrapHtml=(id,attrs)=>'<div class="inwrap"><input id="'+esc(id)+'" maxlength="64" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" '+(attrs||"")+'><button class="inclr" id="'+esc(id)+'_clr" type="button" aria-label="Clear guess" hidden>&times;</button></div>';
function wireClear(id,onClear){
 const inp=$(id),btn=$(id+"_clr");if(!inp||!btn)return;
 const sync=()=>{btn.hidden=!inp.value};
 inp.addEventListener("input",sync);
 btn.onclick=()=>{inp.value="";sync();if(onClear)onClear();inp.focus({preventScroll:true})};
 sync();
}
/* Live keyboard-navigable autocomplete powered by full-universe pools so the dropdown
   never leaks only the right answer. Roster modes search all 354 players; Krillion passes
   its own full-category finder (all clubs or all players across the entire bank). */
function findRosterSuggest(raw,limit){
 const q=norm(raw);if(q.length<2)return[];
 const lim=limit||6,scored=[],seen=new Set();
 const nk=NICK[q];
 P.forEach(p=>{
  const pn=norm(p.n),ks=keysOf(p);
  let r=-1;
  if(nk&&p.n===nk)r=0;
  else if(pn.startsWith(q))r=1;
  else if(pn.split(" ").some(w=>w.startsWith(q)))r=2;
  else if(ks.some(k=>k.startsWith(q)))r=3;
  else if(pn.includes(q))r=4;
  if(r>=0&&!seen.has(p.n)){seen.add(p.n);scored.push([r,p])}
 });
 scored.sort((a,b)=>a[0]-b[0]||a[1].n.localeCompare(b[1].n));
 return scored.slice(0,lim).map(x=>x[1]);
}
function wireSuggest(inputId,listId,onPick,finder){
 const inp=$(inputId),list=$(listId);if(!inp||!list)return;
 const getItems=raw=>finder?finder(raw):findRosterSuggest(raw,6).map(p=>({label:p.n,value:p.n,sub:p.nat+" · "+p.pos,raw:p}));
 let items=[],idx=-1,blurTm=null;
 const hide=()=>{items=[];idx=-1;list.hidden=true;list.innerHTML="";list.classList.remove("open");inp.setAttribute("aria-expanded","false");inp.removeAttribute("aria-activedescendant")};
 const pick=i=>{const it=items[i];if(!it)return;inp.value=it.value;const cb=$(inputId+"_clr");if(cb)cb.hidden=false;hide();if(onPick)onPick(it.raw||it);else inp.focus({preventScroll:true})};
 const render=()=>{
  if(!items.length){hide();return}
  const wasHidden=list.hidden;
  list.hidden=false;if(wasHidden){list.classList.remove("open");void list.offsetWidth;list.classList.add("open")}
  inp.setAttribute("aria-expanded","true");
  list.innerHTML=items.map((it,i)=>'<button type="button" role="option" id="'+esc(listId)+'_'+i+'" aria-selected="'+(i===idx)+'" data-si="'+i+'" style="--i:'+i+'"><span>'+esc(it.label)+'</span>'+(it.sub?'<small>'+esc(it.sub)+'</small>':"")+'</button>').join("");
  if(idx>=0)inp.setAttribute("aria-activedescendant",listId+"_"+idx);else inp.removeAttribute("aria-activedescendant");
  list.querySelectorAll("button").forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>pick(+b.dataset.si)});
 };
 inp.setAttribute("role","combobox");inp.setAttribute("aria-autocomplete","list");inp.setAttribute("aria-controls",listId);inp.setAttribute("aria-expanded","false");
 inp.addEventListener("input",()=>{items=getItems(inp.value);idx=-1;render()});
 inp.addEventListener("keydown",e=>{
  if(!list.hidden&&items.length){
   if(e.key==="ArrowDown"){e.preventDefault();idx=(idx+1)%items.length;render();return}
   if(e.key==="ArrowUp"){e.preventDefault();idx=(idx-1+items.length)%items.length;render();return}
   if(e.key==="Escape"){e.preventDefault();hide();return}
   if(e.key==="Enter"&&idx>=0){e.preventDefault();e.stopPropagation();pick(idx);return}
  }
  if(e.key==="Enter")hide();
 });
 inp.addEventListener("blur",()=>{clearTimeout(blurTm);blurTm=setTimeout(hide,120)});
}
const krAvg=()=>{const L=Array.isArray(ST.klog)?ST.klog.filter(r=>r&&typeof r.s==="number"):[];return L.length?Math.round(L.reduce((a,r)=>a+r.s,0)/L.length):0};
const allDailiesToday=(k=dkey(new Date()))=>(ST.daily&&ST.daily[k]?1:0)+(ST.wd&&ST.wd[k]?1:0)+(ST.kdaily&&ST.kdaily[k]?1:0);
let seed=null;
const rnd=()=>{if(seed===null)return Math.random();seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const hs=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const dkey=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const $=id=>document.getElementById(id);
const say=m=>{const e=$("live");if(e){e.textContent="";setTimeout(()=>{e.textContent=m},60)}};
const spl=(s,b)=>{let i=0;return String(s==null?"":s).split(" ").map(w=>'<span class="wd">'+w.split("").map(c=>'<span class="lt" style="animation-delay:'+((b||0)+Math.min(i++*18,340))+'ms">'+esc(c)+"</span>").join("")+"</span>").join(" ")};
/* Optional online scripts stay off the boot path: PeerJS only when Online is opened, the QR
   encoder only for a lobby invite. The ?v= matches app.js so the service-worker cache still matches. */
const VQ=(()=>{const s=Array.from(document.querySelectorAll("script[src]")).find(x=>/app\.js/.test(x.src));const m=s&&/[?&]v=(\d+)/.exec(s.src);return m?"?v="+m[1]:""})();
const loadJs=(src,sri)=>new Promise((res,rej)=>{const s=document.createElement("script");s.src=src;s.async=true;if(sri){s.integrity=sri;s.crossOrigin="anonymous"}s.onload=()=>res(true);s.onerror=()=>{s.remove();rej(new Error("load failed"))};document.head.appendChild(s)});
let qrP=null,peerP=null;
const qrReady=()=>typeof qrcode==="function"?Promise.resolve(true):(qrP||(qrP=loadJs("js/qrcode.js"+VQ).then(()=>true,()=>{qrP=null;return false})));
const PEER_SRI="sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR";
const peerReady=()=>window.Peer?Promise.resolve(true):(peerP||(peerP=loadJs("https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js",PEER_SRI).then(()=>true,()=>{peerP=null;return false})));
const LAZY={kr:["js/krillion-data.js","js/krillion.js"],ol:["js/online.js"],wg:["js/wordle-grid.js"],ex:["js/extra-modes.js"],cl:["js/cloud.js"],ar:["js/arcade.js"],so:["js/social.js"],pz:["js/puzzles.js"]};
const lazyP={},lazyOk={};
const hasMode=k=>(k==="kr"&&typeof krStart==="function"&&!!syncKD())||(k==="ol"&&typeof olSetup==="function")||(k==="wg"&&typeof wordleSetup==="function")||(k==="ex"&&typeof hlSetup==="function")||(k==="cl"&&typeof YKBCloud==="object"&&!!YKBCloud)||(k==="ar"&&typeof gntStart==="function")||(k==="so"&&typeof lgRender==="function")||(k==="pz"&&typeof cnStart==="function");
function modeReady(k){
 if(lazyOk[k]||hasMode(k)){lazyOk[k]=true;if(k==="kr")syncKD();return Promise.resolve(true)}
 if(lazyP[k])return lazyP[k];
 const list=LAZY[k]||[];
 lazyP[k]=list.reduce((p,f)=>p.then(()=>loadJs(f+VQ)),Promise.resolve())
  .then(()=>{if(k==="kr")syncKD();lazyOk[k]=true;delete lazyP[k];return true})
  .catch(()=>{delete lazyP[k];return false});
 return lazyP[k];
}
function runLazy(k,fn,showLoad){
 if(lazyOk[k]||hasMode(k)){lazyOk[k]=true;if(k==="kr")syncKD();fn();return}
 if(runLazy.busy===k)return;
 runLazy.busy=k;
 if(showLoad){const app=$("app");if(app)app.innerHTML='<div class="card narrow"><h3>Loading</h3><p class="who">Preparing this mode…</p></div>'}
 modeReady(k).then(ok=>{
  runLazy.busy="";
  if(ok){const pn=(typeof post==="function"&&post.n)||0;fn();if(showLoad&&typeof post==="function"&&(post.n||0)===pn)post();return}
  toast("Could not load this mode offline. Connect once and try again.");
  hubOpen=true;S={ph:"setup"};enter=true;draw();
 });
}
const UNSAFE_KEYS=new Set(["__proto__","constructor","prototype"]);
const safeAssign=(dst,src)=>{if(!src||typeof src!=="object"||Array.isArray(src))return dst;for(const k of Object.keys(src)){if(!UNSAFE_KEYS.has(k))dst[k]=src[k]}return dst};
let cfg={mode:"k",R:10,T:20,pool:"x",names:[],teams:false,pen:true,ac:false,snd:true,cbk:"classic"};
let ST={g:0,solved:0,best:0,fast:0,ds:0,daily:{},kg:0,kb:0,kdaily:{},krseen:[],klog:[],album:{},quests:{},qxp:0,hlb:0,hlg:0,brb:0,brg:0,mxg:0,mxfull:0,gnt:{},gntb:0,drf:0,drfb:0,cn:{},cnb:0,cnw:0,tl:{},tlb:0,h2h:0,cmpc:0,tr:{},cbk:"classic",lgs:[],shc:0};
try{safeAssign(cfg,JSON.parse(localStorage.getItem("ykb")||"{}"));safeAssign(ST,JSON.parse(localStorage.getItem("ykbs")||"{}"))}catch(e){}
if(!Array.isArray(cfg.names))cfg.names=[];
if(!cfg.cbk||typeof cfg.cbk!=="string")cfg.cbk="classic";
if(!ST.daily||typeof ST.daily!=="object"||Array.isArray(ST.daily))ST.daily={};
if(!ST.kdaily||typeof ST.kdaily!=="object"||Array.isArray(ST.kdaily))ST.kdaily={};
if(!ST.album||typeof ST.album!=="object"||Array.isArray(ST.album))ST.album={};
if(!ST.quests||typeof ST.quests!=="object"||Array.isArray(ST.quests))ST.quests={};
if(!ST.gnt||typeof ST.gnt!=="object"||Array.isArray(ST.gnt))ST.gnt={};
if(!ST.cn||typeof ST.cn!=="object"||Array.isArray(ST.cn))ST.cn={};
if(!ST.tl||typeof ST.tl!=="object"||Array.isArray(ST.tl))ST.tl={};
if(!ST.tr||typeof ST.tr!=="object"||Array.isArray(ST.tr))ST.tr={};
if(ST.tr.t_wom5){delete ST.tr.t_wom5;try{localStorage.setItem("ykbs",JSON.stringify(ST))}catch(e){}}
if(!Array.isArray(ST.lgs))ST.lgs=[];
if(!Array.isArray(ST.krseen))ST.krseen=[];
if(!Array.isArray(ST.klog))ST.klog=[];
const TR_TOTAL=32;
if(cfg.hap===undefined)cfg.hap=true; /* vibration on by default; toggled independently of sound */
const INV=(new URLSearchParams(location.search).get("room")||"").toLowerCase(),invOk=/^[a-z0-9]{6}$/.test(INV);if(invOk)cfg.mode="o";
/* Challenge links: ?seed=abc123&m=c|p|s|w|g|f|u[&r=rounds|&j=solo run][&gd=grid difficulty][&p=pool][&d=YYYY-MM-DD]
   League invite links: ?league=ABC123 */
const QP=new URLSearchParams(location.search);
const LEAGUEQ=(QP.get("league")||"").toUpperCase(),LEAGUEOK=/^[A-Z0-9]{6}$/.test(LEAGUEQ);
const SEEDQ=(QP.get("seed")||"").toLowerCase(),SEEDOK=/^[a-z0-9]{6}$/.test(SEEDQ);
const MODEQ=(QP.get("m")||"").toLowerCase(),MODEOK=["c","p","s","w","g","k","d","h","b","x","f","u","n","t","o"].includes(MODEQ),MODEOPEN=MODEOK&&!invOk;
let CH=null;
const isDayKey=k=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(k)||k>dkey(new Date()))return false;const [y,m,d]=k.split("-").map(Number),dt=new Date(y,m-1,d);return dt.getFullYear()===y&&dt.getMonth()===m-1&&dt.getDate()===d};
const DAILYQ=QP.get("d")||"",DAILYOK=isDayKey(DAILYQ);
/* grid stats labels live up here: the boot IIFE below re-renders setup synchronously,
   and a saved Grid mode would otherwise hit these before their declaration (TDZ). */
const GDN={e:"Easy",m:"Medium",h:"Hard"},GDD={e:"Big clubs and common nations. Every box has 3 or more answers.",m:"Mid-size clubs. Every box has 2 or more answers.",h:"Any club, rare pairings. Some boxes have just one answer."};
/* resume snapshot version + resumable modes: same TDZ reason — rgBanner() runs during that
   early setup render and would otherwise hit these before their declaration */
const RGV=1,RGM=["c","p","s"];
const rgLab=m=>({c:"Classic",p:"Career path",s:"Solo"})[m]||m;
const gbest=d=>(ST.gbd&&ST.gbd[d])||(d==="m"?ST.gb||0:0);
const save=()=>{try{localStorage.setItem("ykb",JSON.stringify(cfg))}catch(e){}};
const sv=()=>{try{localStorage.setItem("ykbs",JSON.stringify(ST))}catch(e){}};
if(MODEOPEN)cfg.mode=MODEQ;
if(SEEDOK&&MODEOPEN&&["c","p","s","w","g","f","n","t"].includes(MODEQ)){CH={code:SEEDQ};
  if(MODEQ==="s"){const j=+QP.get("j")||0;if([10,20,99].includes(j))cfg.sr=j}
  else{const r=+QP.get("r")||0;if([5,10,15,20,99].includes(r))cfg.R=r}
  const gd=QP.get("gd");if(MODEQ==="g"&&["e","m","h"].includes(gd))cfg.gd=gd;
  const pl=QP.get("p");if(pl&&POOLSET.has(pl))cfg.pool=pl;
  if(!cfg.names.length)cfg.names=["You"];save()}
let S={ph:"setup"},iv=null,left=0,ax=null,enter=true;
// Decorative confetti is intentionally not rendered (CSS keeps it hidden).
const HIDE_CONFETTI=true;
const getCpal=()=>document.documentElement.dataset.theme==="dark"?{bg:"#060B18",ink:"#F5F2E8",mut:"#9FB2D4",accent:"#FFD040",accentSoft:"#221C0D",soft:"#12203E",ok:"#32E3A0",okInk:"#05160E",mid:"#FFC83D",midInk:"#0B1426"}:{bg:"#F3E7CF",ink:"#111A2C",mut:"#4F5A6E",accent:"#1B3BD6",accentSoft:"#DEE5FF",soft:"#FBF4E4",ok:"#0B6B45",okInk:"#FFFBF0",mid:"#F5B400",midInk:"#111A2C"};
// Apply the persisted light/dark choice before anything renders (default dark futuristic).
function setTheme(light,persist){
 const r=document.documentElement;r.dataset.theme=light?"light":"dark";
 if(persist!==false){cfg.light=!!light;save()}
 const aria=light?"Switch to dark theme":"Switch to light theme";
 const t=$("tg");if(t){t.setAttribute("aria-pressed",String(!light));t.setAttribute("aria-label",aria)}
 const tl=$("tgl");if(tl)tl.textContent=light?"Dark":"Light";
 const kt=$("ktheme");if(kt){kt.setAttribute("aria-pressed",String(!light));kt.setAttribute("aria-label",aria);kt.textContent=light?"Dark":"Light"}
 const m=document.querySelector('meta[name="theme-color"]:not([media])');if(m)m.content=light?"#F3E7CF":"#060B18"}
function applyOpts(){const r=document.documentElement;if(cfg.cb)r.dataset.cb="1";else delete r.dataset.cb;if(cfg.low)document.body.dataset.low="1";else delete document.body.dataset.low;if(cfg.low&&typeof fxUrgent==="function")fxUrgent(false)}
setTheme(cfg.light===true,false);applyOpts();
const setErr=(id,m)=>{const e=$(id);if(e)e.textContent=m;else if(m)toast(m)};
function beep(f,d,t){if(!cfg.snd)return;try{ax=ax||new(window.AudioContext||window.webkitAudioContext)();const o=ax.createOscillator(),g=ax.createGain();o.type=t||"sine";o.frequency.value=f;g.gain.value=.07;o.connect(g);g.connect(ax.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,ax.currentTime+d);o.stop(ax.currentTime+d)}catch(e){}}
/* Player Album & Daily Quests helpers (local-first; synced opportunistically when signed in) */
function albumUnlock(p){
 const name=typeof p==="string"?p:(p&&p.n);if(!name)return false;
 if(!ST.album||typeof ST.album!=="object"||Array.isArray(ST.album))ST.album={};
 if(ST.album[name])return false;
 ST.album[name]=Date.now();sv();return true;
}
const albumCount=()=>Object.keys(ST.album||{}).length;
const QPOOL=[
 {id:"solve3",kind:"solve",goal:3,xp:60,label:"Solve 3 players in any clue mode"},
 {id:"legend1",kind:"legend",goal:1,xp:70,label:"Unlock or solve 1 Legend tier player"},
 {id:"kr180",kind:"kr",goal:180,xp:80,label:"Score 180+ in a Krillion dive"},
 {id:"hol4",kind:"hol",goal:4,xp:70,label:"Reach a 4 streak in Higher-or-Lower"},
 {id:"br70",kind:"br",goal:70,xp:80,label:"Score 70+ in a Blind Rank run"},
 {id:"mx1",kind:"mx",goal:1,xp:90,label:"Finish a Missing XI pitch"},
 {id:"grid5",kind:"grid",goal:5,xp:75,label:"Fill 5+ boxes in a Grid game"},
 {id:"wordle1",kind:"wd",goal:1,xp:70,label:"Crack a Wordle puzzle"}
];
function dailyQuests(key){
 const k=key||dkey(new Date());
 const prev=seed;seed=hs("ykb-q:"+k);
 const picked=shuf(QPOOL).slice(0,3);seed=prev;
 const day=(ST.quests&&ST.quests[k])||{};
 return picked.map(q=>{const cur=Math.min(q.goal,+(day[q.id]||0)),done=cur>=q.goal,claimed=!!(day["c_"+q.id]);return Object.assign({},q,{cur,done,claimed})});
}
function questBump(kind,val,mode){
 const k=dkey(new Date());
 ST.quests=ST.quests||{};const day=ST.quests[k]||(ST.quests[k]={});
 const qs=dailyQuests(k);let chg=false;
 qs.forEach(q=>{
  if(q.kind!==kind)return;
  const nxt=mode==="max"?Math.max(+(day[q.id]||0),+val||0):(+(day[q.id]||0)+(+val||1));
  if(nxt>(+(day[q.id]||0))){day[q.id]=Math.min(q.goal,nxt);chg=true;if(day[q.id]>=q.goal&&!day["c_"+q.id]){day["c_"+q.id]=1;ST.qxp=(ST.qxp||0)+q.xp;cue("quest");toast("Quest complete (+ "+q.xp+" XP): "+q.label)}}
 });
 if(chg)sv();
}
function cloudPushScore(boardId,score){if(typeof YKBCloud==="object"&&YKBCloud&&YKBCloud.submitScore)YKBCloud.submitScore(boardId,score).catch(()=>{})}
function cloudPostLeague(delta){if(typeof YKBCloud==="object"&&YKBCloud&&YKBCloud.postLeagueScores)YKBCloud.postLeagueScores(delta).catch(()=>{})}
function cloudSyncSoft(){if(typeof YKBCloud==="object"&&YKBCloud&&YKBCloud.syncProfile)YKBCloud.syncProfile(true).catch(()=>{})}
function onModeDone(opts){
 sv();
 if(typeof achCheck==="function")achCheck();
 if(typeof trCheck==="function")trCheck();
 if(opts&&opts.board)cloudPushScore(opts.board,opts.score||0);
 if(opts&&opts.leagueDelta)cloudPostLeague(opts.leagueDelta);
 cloudSyncSoft();
}

/* Named cues: oscillators + procedural stadium noise for whistle, crowd cheer, post clang, card flips, locks, draft links, trophy fanfares, soft UI taps & combo pitch scaling. */
let _lastCueAt=0,_lastTapAt=0;
const CUES={
 tap:{from:420,to:320,dur:.042,type:"sine",vol:.032},
 copy:{notes:[660,880],dur:.065,gap:.048,type:"triangle",vol:.075},
 swish:{notes:[440,587,784],dur:.085,gap:.042,type:"sine",vol:.07},
 combo:n=>{const st=Math.min(10,Math.max(0,(+n||1)-1)),mul=Math.pow(2,st/12);return{notes:[Math.round(523*mul),Math.round(659*mul),Math.round(784*mul)],dur:.11,gap:.05,type:"triangle",vol:.11}},
 goal:pts=>({from:620+(pts||0)*3,to:880+(pts||0)*5,dur:.18,type:"triangle",vol:.13}),
 miss:{from:180,to:90,dur:.3,type:"square",vol:.1},
 reject:{from:150,to:70,dur:.24,type:"square",vol:.09},
 clang:{from:440,to:110,dur:.22,type:"sawtooth",vol:.08},
 flip:{from:520,to:740,dur:.07,type:"triangle",vol:.07},
 lock:{notes:[320,480],dur:.07,gap:.05,type:"triangle",vol:.09},
 draft:{notes:[260,390],dur:.08,gap:.045,type:"triangle",vol:.09},
 link:{notes:[520,680,860],dur:.08,gap:.04,type:"sine",vol:.08},
 tick:{from:880,dur:.055,type:"sine",vol:.06},
 quest:{notes:[523,659,784],dur:.12,gap:.07,type:"triangle",vol:.1},
 group:{notes:[440,554,659,880],dur:.12,gap:.055,type:"triangle",vol:.1},
 cup:{notes:[523,659,784,1047,1319],dur:.16,gap:.075,type:"triangle",vol:.11},
 trophy:{notes:[523,659,784,988,1047],dur:.16,gap:.08,type:"triangle",vol:.11},
 rankup:{notes:[523,659,784,1047],dur:.18,gap:.09,type:"triangle",vol:.11},
 finish:{notes:[784,988,1175,1568],dur:.16,gap:.1,type:"triangle",vol:.09}
};
function wakeAudio(){try{if(ax&&ax.state==="suspended"&&cfg.snd)ax.resume().catch(()=>{})}catch(e){}}
function playNoise(dur,freq,q,vol,attack){
 if(!cfg.snd||!ax)return;
 try{
  const sr=ax.sampleRate||44100,len=Math.max(1,Math.floor(sr*dur)),buf=ax.createBuffer(1,len,sr),ch=buf.getChannelData(0);
  for(let i=0;i<len;i++)ch[i]=(Math.random()*2-1)*0.65;
  const src=ax.createBufferSource();src.buffer=buf;
  const f=ax.createBiquadFilter();f.type="bandpass";f.frequency.setValueAtTime(freq,ax.currentTime);f.Q.setValueAtTime(q||1.2,ax.currentTime);
  const g=ax.createGain();g.gain.setValueAtTime(0,ax.currentTime);
  g.gain.linearRampToValueAtTime(vol||.08,ax.currentTime+(attack||.04));
  g.gain.exponentialRampToValueAtTime(.0001,ax.currentTime+dur);
  src.connect(f);f.connect(g);g.connect(ax.destination);src.start();src.stop(ax.currentTime+dur+.02);
 }catch(e){}
}
function cue(name,arg){if(!cfg.snd)return;const now=Date.now();if(name==="tap"){if(now-_lastTapAt<45)return;_lastTapAt=now}else{_lastCueAt=now}try{ax=ax||new(window.AudioContext||window.webkitAudioContext)();wakeAudio();
 if(name==="whistle"){const t0=ax.currentTime;[2780,2960].forEach(fr=>{const o=ax.createOscillator(),g=ax.createGain();o.type="sine";o.frequency.setValueAtTime(fr,t0);o.frequency.linearRampToValueAtTime(fr+110,t0+.14);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.055,t0+.015);g.gain.exponentialRampToValueAtTime(.0001,t0+.26);o.connect(g);g.connect(ax.destination);o.start(t0);o.stop(t0+.28)});playNoise(.2,2850,6,.03,.015);return}
 if(name==="cheer"){playNoise(.65,1150,.9,.085,.12);cue("goal",arg||20);return}
 const c=typeof CUES[name]==="function"?CUES[name](arg):CUES[name];if(!c)return;const t0=ax.currentTime,notes=c.notes||[c.from];notes.forEach((from,k)=>{const t=t0+(c.gap||0)*k,o=ax.createOscillator(),g=ax.createGain();o.type=c.type||"sine";o.frequency.setValueAtTime(from,t);if(c.to)o.frequency.exponentialRampToValueAtTime(c.to,t+c.dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(c.vol||.1,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+c.dur);o.connect(g);g.connect(ax.destination);o.start(t);o.stop(t+c.dur+.02)})}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(!ax)return;if(document.hidden)ax.suspend().catch(()=>{});else if(cfg.snd)ax.resume().catch(()=>{})});

/* haptics: distinct patterns; cfg.hap gates them separately from sound.
   bad/wrong = two short, good = one tick, solve = short rising pattern, combo = punchy triple, tap = micro nudge */
const VIB={bad:[45,55,45],good:30,solve:[35,45,70],combo:[25,30,50],copy:18,tap:10};
const buzz=p=>{if(cfg.hap===false)return;try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};

/* Delegated tactile tap feel on routine buttons/tabs/tiles; skips when a mode handler already fired a richer cue. */
function initTapFeel(){
 if(initTapFeel._on||typeof document==="undefined")return;
 initTapFeel._on=true;
 document.addEventListener("click",e=>{
  wakeAudio();
  const t=e.target&&e.target.closest?e.target.closest("button,[role='tab'],summary,.seg button,.cn-tile,.drf-pick,.drf-slot,.mx-slot,.gnt-opt,.br-slot,.al-card"):null;
  if(!t||t.disabled||t.getAttribute("aria-disabled")==="true")return;
  if(Date.now()-_lastCueAt<95)return;
  if(t.matches("[role='tab'],[data-sfmt],[data-sbk],#shspoil"))buzz(VIB.tap);
  cue("tap");
 },{passive:true});
 document.addEventListener("change",e=>{
  const id=e.target&&e.target.id;
  if(id==="o_snd"&&e.target.checked)setTimeout(()=>cue("swish"),20);
  if(id==="o_hap"&&e.target.checked)buzz(VIB.good);
 },{passive:true});
}
initTapFeel();
function confetti(){/* decorative fall is hidden by CSS (.cf{display:none}); since v12.1 this early-returns so
   every solve no longer builds 36 DOM nodes that nobody sees. To re-enable, delete this line. */
if(HIDE_CONFETTI)return;const c=document.createElement("div");c.className="cf";const k=["var(--vl)","var(--ice)","var(--hot)","var(--ink)"];for(let i=0;i<36;i++){const e=document.createElement("i");e.style.left=Math.random()*100+"%";e.style.background=k[i%4];e.style.animationDelay=Math.random()*.4+"s";e.style.animationDuration=1+Math.random()+"s";c.appendChild(e)}document.body.appendChild(c);setTimeout(()=>c.remove(),2600)}
const stopT=()=>{clearInterval(iv);iv=null;if(typeof fxUrgent==="function")fxUrgent(false)};
function runT(ex){stopT();if(!S.T)return;if(!S.dl)S.dl=Date.now()+S.T*1000;let lastTick=-1;iv=setInterval(()=>{left=Math.max(0,(S.dl-Date.now())/1000);const b=$("tb"),l=$("tl");if(b){b.style.width=Math.max(0,left/S.T*100)+"%";b.parentNode.classList.toggle("lo",left<=5)}if(l){l.textContent=Math.ceil(left)+"s";l.classList.toggle("lo",left<=5)}if(typeof fxUrgent==="function")fxUrgent(left<=5&&left>0);const sec=Math.ceil(left);if(left<=5&&sec>0&&sec!==lastTick){lastTick=sec;cue("tick")}if(left<=0){stopT();S.dl=0;ex?ex():guess(true)}},100)}
