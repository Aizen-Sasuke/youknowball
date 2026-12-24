const norm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z ]/g,"").trim();
/* Krillion answers use a stricter normaliser (digits kept, spaces collapsed) that matches
   the one used by pipeline/krillion.py when it generated js/krillion-data.js. */
const knorm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g," ").replace(/\s+/g," ").trim();
const KD=(typeof KDATA==="object"&&KDATA&&Array.isArray(KDATA.prompts))?KDATA:null;
const SP={};SPR.split("\n").forEach(l=>{const[n,a,b]=l.split("~");SP[n]=[a,b]});
const P=RAW.split("\n").map(l=>{const[n,nat,pos,yr,cl,f,x,r]=l.split("|");const[fl,ft]=f.includes("~")?f.split("~"):["Fact",f];const w=n.split(" ");const a=[norm(n)];if(w.length>1)a.push(norm(w[w.length-1]));(x||"").split(",").filter(Boolean).forEach(e=>a.push(norm(e)));return{n,nat,pos,yr,cl,fl,ft,r:+r,a,sp:SP[n],lg:LG[n]||"OT",ini:w.map(s=>s[0].toUpperCase()+".").join(" ")}});
{const c={};P.forEach(p=>p.a.forEach(x=>{(c[x]=c[x]||new Set()).add(p.n)}));P.forEach(p=>{p.a=p.a.filter(x=>c[x].size===1)})}
const HARD=new Set("Lev Yashin,Ferenc Puskas,Eusebio,Alfredo Di Stefano,Gerd Muller,Michel Platini,George Best,Eric Cantona,Dennis Bergkamp,Raul,Lothar Matthaus,Romario,Rivaldo,George Weah,Roberto Baggio,Luis Figo,Carles Puyol,Ryan Giggs,Marcelo,Yaya Toure,Riyad Mahrez,Yassine Bounou,Ruben Dias,Edinson Cavani,Samuel Eto'o,Paolo Maldini,Cafu,Mesut Ozil".split(","));
const EASY=new Set("Lionel Messi,Cristiano Ronaldo,Neymar,Kylian Mbappe,Erling Haaland,Mohamed Salah,Diego Maradona,Pele,Ronaldinho,Zinedine Zidane,David Beckham,Thierry Henry,Zlatan Ibrahimovic,Harry Kane,Luka Modric,Jude Bellingham".split(","));
const TN=["Easy","Medium","Hard"];
/* one source of truth for league codes -> human labels. The player card, the Wordle
   "League" column and every pool picker read from here, so labels can never drift. */
const LGL={PL:"Premier League",LL:"La Liga",SA:"Serie A",BL:"Bundesliga",L1:"Ligue 1",OT:"Other"};
const LGO=Object.entries(LGL);
/* Filter pools beyond league/star/legend: a nation ("n:<name>") and a birth-decade era ("y:<decade>").
   League codes stay bare so links made before these options existed still resolve. */
const NATIONS=[...new Set(P.map(p=>p.nat))].sort((a,b)=>a.localeCompare(b)).map(n=>["n:"+n,n]);
const ERAS=[...new Set(P.map(p=>Math.floor(+p.yr/10)*10))].filter(y=>y>=1900).sort((a,b)=>b-a).map(d=>["y:"+d,d+"s"]);
const POOLNAME=v=>v==="x"?"Everyone":v==="0"?"Current stars":v==="1"?"Legends":v.indexOf("n:")===0?v.slice(2):v.indexOf("y:")===0?v.slice(2)+"s":(LGL[v]||v);
const POOLSET=new Set(["x","0","1",...LGO.map(o=>o[0]),...NATIONS.map(o=>o[0]),...ERAS.map(o=>o[0])]);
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
const DL='<datalist id="dl">'+P.map(p=>p.n).sort().map(n=>'<option value="'+n.replace(/"/g,"")+'">').join("")+'</datalist>';
const lev=(a,b)=>{const m=[];for(let i=0;i<=a.length;i++)m[i]=[i];for(let j=1;j<=b.length;j++)m[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return m[a.length][b.length]};
/* filter pools: "x" everyone, "0"/"1" star pool, a bare league code, "n:<nation>" or "y:<decade>" */
function inPool(p,pl){if(pl==="x")return true;if(pl==="0"||pl==="1")return String(p.r)===pl;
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
let seed=null;
const rnd=()=>{if(seed===null)return Math.random();seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const hs=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const dkey=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const $=id=>document.getElementById(id);
const say=m=>{const e=$("live");if(e){e.textContent="";setTimeout(()=>{e.textContent=m},60)}};
const spl=(s,b)=>{let i=0;return s.split(" ").map(w=>'<span class="wd">'+w.split("").map(c=>'<span class="lt" style="animation-delay:'+((b||0)+Math.min(i++*18,340))+'ms">'+c.replace(/&/g,"&amp;").replace(/</g,"&lt;")+"</span>").join("")+"</span>").join(" ")};
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
/* Optional online scripts stay off the boot path: PeerJS only when Online is opened, the QR
   encoder only for a lobby invite. The ?v= matches app.js so the service-worker cache still matches. */
const VQ=(()=>{const s=Array.from(document.querySelectorAll("script[src]")).find(x=>/app\.js/.test(x.src));const m=s&&/[?&]v=(\d+)/.exec(s.src);return m?"?v="+m[1]:""})();
const loadJs=src=>new Promise((res,rej)=>{const s=document.createElement("script");s.src=src;s.async=true;s.onload=()=>res(true);s.onerror=()=>{s.remove();rej(new Error("load failed"))};document.head.appendChild(s)});
let qrP=null,peerP=null;
const qrReady=()=>typeof qrcode==="function"?Promise.resolve(true):(qrP||(qrP=loadJs("js/qrcode.js"+VQ).then(()=>true,()=>{qrP=null;return false})));
const peerReady=()=>window.Peer?Promise.resolve(true):(peerP||(peerP=loadJs("https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js").then(()=>true,()=>{peerP=null;return false})));
let cfg={mode:"k",R:10,T:20,pool:"x",names:[],teams:false,pen:true,ac:false,snd:true};
let ST={g:0,solved:0,best:0,fast:0,ds:0,daily:{},kg:0,kb:0,kdaily:{},krseen:[],klog:[]};
try{Object.assign(cfg,JSON.parse(localStorage.getItem("ykb")||"{}"));Object.assign(ST,JSON.parse(localStorage.getItem("ykbs")||"{}"))}catch(e){}
if(cfg.hap===undefined)cfg.hap=true; /* vibration on by default; toggled independently of sound */
const INV=(new URLSearchParams(location.search).get("room")||"").toLowerCase(),invOk=/^[a-z0-9]{6}$/.test(INV);if(invOk)cfg.mode="o";
/* Challenge links: ?seed=abc123&m=c|p|s|w|g[&r=rounds|&j=solo run][&gd=grid difficulty][&p=pool][&d=YYYY-MM-DD]
   ?seed (with a challengeable mode) arms a challenge: deterministic deck + clue order via the js/hash PRNG.
   Daily is unified on the same mechanism already: its seed IS the date (reproducible offline). */
const QP=new URLSearchParams(location.search);
const SEEDQ=(QP.get("seed")||"").toLowerCase(),SEEDOK=/^[a-z0-9]{6}$/.test(SEEDQ);
const MODEQ=(QP.get("m")||"").toLowerCase(),MODEOK=["c","p","s","w","g","k","d","o"].includes(MODEQ),MODEOPEN=MODEOK&&!invOk;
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
if(SEEDOK&&MODEOPEN&&["c","p","s","w","g"].includes(MODEQ)){CH={code:SEEDQ};
  if(MODEQ==="s"){const j=+QP.get("j")||0;if([10,20,99].includes(j))cfg.sr=j}
  else{const r=+QP.get("r")||0;if([5,10,15,20,99].includes(r))cfg.R=r}
  const gd=QP.get("gd");if(MODEQ==="g"&&["e","m","h"].includes(gd))cfg.gd=gd;
  const pl=QP.get("p");if(pl&&POOLSET.has(pl))cfg.pool=pl;
  if(!cfg.names.length)cfg.names=["You"];save()}
let S={ph:"setup"},iv=null,left=0,ax=null,enter=true;
// Decorative confetti is intentionally not rendered (CSS keeps it hidden).
const HIDE_CONFETTI=true;
// Apply the persisted light/dark choice before anything renders (default light).
function setTheme(light,persist){
 const r=document.documentElement;r.dataset.theme=light?"light":"dark";
 if(persist!==false){cfg.light=!!light;save()}
 const t=$("tg");if(t)t.setAttribute("aria-pressed",String(!!light));
 const tl=$("tgl");if(tl)tl.textContent=light?"Dark":"Light";
 const m=document.querySelector('meta[name="theme-color"]:not([media])');if(m)m.content=light?"#F3E7CF":"#0A1120"}
function applyOpts(){const r=document.documentElement;if(cfg.cb)r.dataset.cb="1";else delete r.dataset.cb;if(cfg.low)document.body.dataset.low="1";else delete document.body.dataset.low}
setTheme(cfg.light!==false,false);applyOpts();
const setErr=(id,m)=>{const e=$(id);if(e)e.textContent=m;else if(m)toast(m)};
function beep(f,d,t){if(!cfg.snd)return;try{ax=ax||new(window.AudioContext||window.webkitAudioContext)();const o=ax.createOscillator(),g=ax.createGain();o.type=t||"sine";o.frequency.value=f;g.gain.value=.07;o.connect(g);g.connect(ax.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,ax.currentTime+d);o.stop(ax.currentTime+d)}catch(e){}}
/* Named cues: one envelope per event, with optional pitch sweep and a short arpeggio. */
const CUES={
 goal:pts=>({from:620+(pts||0)*3,to:880+(pts||0)*5,dur:.18,type:"triangle",vol:.13}),
 miss:{from:180,to:90,dur:.3,type:"square",vol:.11},
 reject:{from:150,to:70,dur:.24,type:"square",vol:.10},
 tick:{from:880,dur:.06,type:"sine",vol:.06},
 finish:{notes:[784,988,1175,1568],dur:.16,gap:.1,type:"triangle",vol:.09}
};
function cue(name,arg){if(!cfg.snd)return;try{ax=ax||new(window.AudioContext||window.webkitAudioContext)();const c=typeof CUES[name]==="function"?CUES[name](arg):CUES[name];if(!c)return;const t0=ax.currentTime,notes=c.notes||[c.from];notes.forEach((from,k)=>{const t=t0+(c.gap||0)*k,o=ax.createOscillator(),g=ax.createGain();o.type=c.type||"sine";o.frequency.setValueAtTime(from,t);if(c.to)o.frequency.exponentialRampToValueAtTime(c.to,t+c.dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(c.vol||.1,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+c.dur);o.connect(g);g.connect(ax.destination);o.start(t);o.stop(t+c.dur+.02)})}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(!ax)return;if(document.hidden)ax.suspend().catch(()=>{});else if(cfg.snd)ax.resume().catch(()=>{})});

/* haptics: distinct patterns; cfg.hap gates them separately from sound.
   bad/wrong = two short, good = one tick, solve = short rising pattern, strike = same two-short as a miss */
const VIB={bad:[45,55,45],good:30,solve:[35,45,70]};
const buzz=p=>{if(cfg.hap===false)return;try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
function confetti(){/* decorative fall is hidden by CSS (.cf{display:none}); since v12.1 this early-returns so
   every solve no longer builds 36 DOM nodes that nobody sees. To re-enable, delete this line. */
if(HIDE_CONFETTI)return;const c=document.createElement("div");c.className="cf";const k=["var(--vl)","var(--ice)","var(--hot)","var(--ink)"];for(let i=0;i<36;i++){const e=document.createElement("i");e.style.left=Math.random()*100+"%";e.style.background=k[i%4];e.style.animationDelay=Math.random()*.4+"s";e.style.animationDuration=1+Math.random()+"s";c.appendChild(e)}document.body.appendChild(c);setTimeout(()=>c.remove(),2600)}
const stopT=()=>{clearInterval(iv);iv=null};
function runT(ex){stopT();if(!S.T)return;if(!S.dl)S.dl=Date.now()+S.T*1000;iv=setInterval(()=>{left=Math.max(0,(S.dl-Date.now())/1000);const b=$("tb"),l=$("tl");if(b){b.style.width=Math.max(0,left/S.T*100)+"%";b.parentNode.classList.toggle("lo",left<=5)}if(l){l.textContent=Math.ceil(left)+"s";l.classList.toggle("lo",left<=5)}if(left<=5&&Math.abs(left-Math.round(left))<.05&&left>0.2)cue("tick");if(left<=0){stopT();S.dl=0;ex?ex():guess(true)}},100)}
function clues(p){
if(S.mode==="p"){const c=p.cl.split(", "),o=[];for(let k=1;k<=4;k++)o.push("Career so far: "+c.slice(0,k).join(", then "));o.push("Initials: "+p.ini);return o}
const cl=p.cl.split(", "),C="Clubs: "+p.cl,F=p.fl+": "+p.ft,SPc=p.sp?p.sp[0]+": "+p.sp[1]:null;
const START=cl.length>1?"Started his career at "+cl[0]:null;
/* opener is always a real clue: a fact, a nickname/trivia line, or a club list with 2+ clubs */
const open=[F,SPc,cl.length>1?C:null].filter(Boolean),first=open[Math.floor(rnd()*open.length)];
/* "Started at X" is redundant next to the full club list, so never show both */
const h=[first];
shuf([F,C,SPc,START].filter(x=>x&&x!==first)).forEach(x=>{
  if(h.length>=3)return;
  if((x===START&&h.includes(C))||(x===C&&h.includes(START)))return;
  h.push(x)});
/* thin players (few data fields) get nationality as a middle clue, never as the opener */
const pad=["Nationality: "+p.nat,"Position: "+p.pos];while(h.length<3)h.push(pad.shift());
const late=rnd()<.2?"A "+p.pos+" born "+(rnd()<.5?"in the "+Math.floor(p.yr/10)*10+"s":"in "+p.yr):(pad.length>1?"Nationality: "+p.nat+", "+p.pos:pad[0]);
h.push(late);h.push("Initials: "+p.ini);
if(S.mode==="s"){const w=x=>/^Initials/.test(x)?0:/^(Nationality|Position|A .* born)/.test(x)?1:/^(Clubs|Started)/.test(x)?2:3;h.sort((a,b)=>w(b)-w(a))}
return h}
const pts=()=>Math.max(1,6-S.sh-(S.hl?1:0));
const tm=k=>S.pl.filter((_,i)=>i%2===k).reduce((a,x)=>a+x.s,0);
const grid=r=>r.map(x=>x===0?"⬛":x<=2?"🟩":x<=4?"🟨":"🟧").join("");
/* player card: shown under the reveal (and on the Wordle result) for the round's answer.
   Built only from fields the deck already carries, so it can never disagree with the clues. */
function pcard(p){const tr=tier(p),lg=LGL[p.lg]||p.lg,stars=tr?"★".repeat(tr):"",cur=curOf(p.n);
 return '<section class="pcard" aria-label="Player card: '+esc(p.n)+'">'
 +'<div class="pc-h"><h4>'+esc(p.n)+'</h4><span class="pc-t'+(tr===2?" leg":"")+'" aria-label="Tier: '+TIERTXT[tr]+(tr?" ("+tr+(tr===1?" star":" stars")+")":"")+'"><b aria-hidden="true">'+stars+'</b>'+TN[tr]+'</span></div>'
 +'<dl class="pc-l">'
 +'<div><dt>Nationality</dt><dd>'+esc(p.nat)+'</dd></div>'
 +'<div><dt>Position</dt><dd>'+esc(p.pos)+'</dd></div>'
 +'<div><dt>Born</dt><dd>'+esc(p.yr)+'</dd></div>'
 +(cur?'<div><dt>'+(cur==="Retired"?"Status":"Current club")+'</dt><dd>'+esc(cur)+'</dd></div>':'')
 +'<div><dt>League</dt><dd>'+esc(lg)+'</dd></div>'
 +'<div class="wide"><dt>Clubs</dt><dd>'+esc(p.cl)+'</dd></div>'
 +'<div class="wide"><dt>'+esc(p.fl||"Fact")+'</dt><dd>'+esc(p.ft)+'</dd></div>'
 +'</dl>'
 +'<a class="pc-a" href="https://en.wikipedia.org/wiki/Special:Search?search='+encodeURIComponent(p.n+" footballer")+'" target="_blank" rel="noopener noreferrer">Learn more about '+esc(p.n)+'<span class="sr"> (opens in a new tab)</span></a>'
 +'</section>'}
/* challenge helpers: the armed challenge drives the PRNG; a link reproduces the same round set */
const chSeedCode=()=>"YKBCH"+CH.code;
function chBanner(){if(!CH)return"";return '<div class="chban" role="note"><span>You are playing a challenge</span><b>Seed '+esc(CH.code.toUpperCase())+'</b><button class="gh" type="button" id="cown">Create your own</button></div>'}
function chLink(code,mm){mm=mm||cfg.mode;const q=new URLSearchParams();
 q.set("seed",code);q.set("m",mm);
 if(mm==="s")q.set("j",String(cfg.sr||10));else if(mm==="c"||mm==="p")q.set("r",String(cfg.R));
 if(mm==="g")q.set("gd",cfg.gd||"m");
 if(mm!=="w")q.set("p",cfg.pool);
 return location.origin+location.pathname+"?"+q.toString()}
function challenge(btn){const code=CH?CH.code:genCode(),u=chLink(code);
 if(navigator.share){navigator.share({title:"YouKnowBall",text:"Can you beat this run? Your seed: "+code.toUpperCase(),url:u}).catch(()=>{})}
 else cp(btn,u)}
/* share with the system sheet when possible, clipboard as fallback (cp also restores the label) */
function share(txt,btn){const bl=btn?btn.textContent:null;
 if(navigator.share){navigator.share({title:"YouKnowBall",text:txt}).then(()=>{if(btn){btn.textContent="Shared";clearTimeout(btn._sh);btn._sh=setTimeout(()=>{if(btn.isConnected)btn.textContent=bl},1600)}}).catch(e=>{if(e&&e.name==="AbortError")return;cp(btn,txt)})}
 else cp(btn,txt)}
/* rematch link used inside shared text: the armed challenge replays itself; otherwise a fresh seeded match */
function rematchLink(mm){return chLink(CH?CH.code:genCode(),mm||cfg.mode)}
function reportHref(mode,q,typed){const body="Mode: "+mode+"\nPrompt: "+(q||"")+"\nMy answer: "+(typed||"")+"\n\nI think this answer should count. It is fine to add context above.";return "mailto:?subject="+encodeURIComponent("YouKnowBall answer report")+"&body="+encodeURIComponent(body)}
const reportBtn=(mode,q,typed)=>'<a class="gh rpt" href="'+reportHref(mode,q,typed)+'">Answer should count?</a>';
function cp(b,t){const bl=b.textContent,done=ok=>{b.textContent=ok?"Copied":"Copy failed";clearTimeout(b._cp);b._cp=setTimeout(()=>{b.textContent=bl},1600)};
const legacy=()=>{try{const ta=document.createElement("textarea");ta.className="sr";ta.value=t;document.body.appendChild(ta);ta.select();const ok=document.execCommand("copy");ta.remove();return ok}catch(e){return false}};
try{navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t).then(()=>done(true),()=>done(legacy())):done(legacy())}catch(e){done(legacy())}}
function opt(id,l,v,c){return'<div><label class="lab" for="'+id+'">'+l+'</label><select id="'+id+'">'+v.map(o=>'<option value="'+o[0]+'"'+(String(o[0])===String(c)?" selected":"")+'>'+o[1]+'</option>').join("")+'</select></div>'}
/* the "Players" picker: one native <select> with grouped league/nation/era options, so it stays
   keyboard-reachable and uses the phone's own picker. A non-default filter shows a bar with the
   match count and a Clear action (the guard for thin pools — never a crash or a silent short deck). */
const poolOpt=k=>o=>'<option value="'+o[0]+'"'+(String(o[0])===String(k)?" selected":"")+'>'+o[1]+'</option>';
function poolCtl(cur){return '<div><label class="lab" for="pl">Players</label><select id="pl">'
 +[["x","Everyone"],["0","Current stars"],["1","Legends"]].map(poolOpt(cur)).join("")
 +'<optgroup label="League">'+LGO.map(poolOpt(cur)).join("")+'</optgroup>'
 +'<optgroup label="Nation">'+NATIONS.map(poolOpt(cur)).join("")+'</optgroup>'
 +'<optgroup label="Era">'+ERAS.map(poolOpt(cur)).join("")+'</optgroup></select></div>'}
function poolExtra(cur){if(cur==="x")return"";const n=P.filter(p=>inPool(p,cur)).length,thin=n<3;
 return '<div class="poolbar'+(thin?" thin":"")+'" role="status"><span class="poollab">Filter: <b>'+esc(POOLNAME(cur))+'</b> · '+n+' player'+(n===1?"":"s")+(thin?" — short round set":"")+'</span><button class="gh" id="pclr" type="button">Clear filter</button></div>'}
const MODES=[["c","Classic","Pass the phone","01"],["s","Solo","You against the clock","02"],["w","Wordle","Six tries, colour clues","03"],["g","Grid","3×3 club and nation","04"],["p","Career path","Clubs unlock one by one","05"],["d","Classic daily","Five players, one try","06"],["k","Krillion","Practice & replay","07"],["o","Online","Race friends live","08"]];
let homeIv=null,hubOpen=!(MODEOPEN||DAILYOK||SEEDOK||invOk);
const showHub=()=>hubOpen&&!CH;
const krDay=()=>{const d=new Date();return (Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(d.getFullYear(),0,1))/864e5+1};
const krStreak=()=>{let n=0,d=new Date();if(!ST.kdaily||!ST.kdaily[dkey(d)])d.setDate(d.getDate()-1);while(ST.kdaily&&ST.kdaily[dkey(d)]){n++;d.setDate(d.getDate()-1)}return n};
const MODEICON={
 c:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
 s:'<circle cx="12" cy="13" r="7"/><path d="M12 9v4l2.5 2M9.5 2h5M18.5 4.5L20 6"/>',
 w:'<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
 g:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
 p:'<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18h5a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h8"/>',
 d:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 14h.01M12 17h.01"/>',
 k:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"/>',
 o:'<circle cx="8" cy="8" r="3"/><path d="M2.5 20a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.5"/><path d="M14.5 20a4.5 4.5 0 0 1 7 0"/>'};
function hubHtml(){const key=dkey(new Date()),done=!!(ST.kdaily&&ST.kdaily[key]),s=krStreak();
 return '<div class="hub">'+rgBanner()+'<section class="cover" aria-labelledby="covertitle"><div class="covermain">'
  +'<div class="covertop"><span class="hubday">Krillion daily &middot; Dive #'+krDay()+'</span><span class="hubstreak">'+(s?'<b>'+s+'</b> day streak':'Start a streak today')+'</span></div>'
  +'<h2 id="covertitle">'+(done?"Today's dive is in the bag":"Today's Krillion dive")+'</h2>'
  +'<p class="who">Seven prompts, 25 seconds each. Rarer answers score more.</p>'
  +'<p class="hubcd">Resets in <b id="hcd">'+krClock()+'</b></p>'
  +'<div class="r"><button class="btn" id="hgo" type="button">'+(done?'See Krillion result':'Play Krillion dive')+'</button>'+(done?'<button class="gh" id="hprac" type="button">Practice dive</button>':'')+'<button class="gh" id="hlog" type="button">Dive logbook</button></div>'
  +'</div><div class="coverstub" aria-hidden="true"><span class="stubk">7</span><span class="stubw">prompts</span><span class="stubsub">700 pts</span></div></section>'
  +(cfg.onb?'':'<div class="onb"><div class="onbtop"><h3>Start here</h3><span class="onbmark">New</span></div><ol><li>Type any answer that fits the prompt.</li><li>The rarer the answer, the better the finish and the more points.</li><li>Play the daily Krillion dive for one fixed set of prompts, or practise any time.</li></ol><button class="gh" id="ongot" type="button">Got it</button></div>')
  +'<div class="hubmodes"><div class="modeshead"><h3>More ways to play</h3><p>Pick a game and set up your matchday.</p></div><div class="seg">'+MODES.map(a=>'<button type="button" data-m="'+a[0]+'"><i class="mi" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+(MODEICON[a[0]]||"")+'</svg></i><b>'+a[1]+'</b><small>'+a[2]+'</small></button>').join('')+'</div></div></div>'}

function wireHub(){
 if($("hgo"))$("hgo").onclick=()=>krStart(true);
 if($("hprac"))$("hprac").onclick=()=>krStart(false);
 if($("hlog"))$("hlog").onclick=()=>{clearInterval(homeIv);S={ph:"klog"};enter=true;draw()};
 if($("ongot"))$("ongot").onclick=()=>{cfg.onb=1;save();setup();post()};
 document.querySelectorAll(".hubmodes .seg button").forEach(b=>b.onclick=()=>{hubOpen=false;cfg.mode=b.dataset.m;save();enter=true;S={ph:"setup"};setup();post();try{window.scrollTo(0,0)}catch(e){}});
 if($("hcd")){clearInterval(homeIv);homeIv=setInterval(()=>{const e=$("hcd");if(e)e.textContent=krClock()},1000)}
}

function setup0(){
 stopT();clearInterval(homeIv);homeIv=null;const m=cfg.mode;
 if(showHub()){$("app").innerHTML=hubHtml();wireHub();post();return}
 const back='<button class="gh hback" id="hmback" type="button">&larr; Matchday home</button>';
 let h=chBanner()+'<div class="card setup">'+back+rgBanner()+'<div class="step"><i>01</i>Set up '+(MODES.find(a=>a[0]===m)||MODES[0])[1]+'</div><p class="who mdesc">'+({c:"Five clues in a random order. Fewer clues, more points.",p:"Clubs unlock one by one. Name the player before the career ends.",d:"Same five players for everyone today. One try, no restarts.",w:"Find the mystery player in six tries. Each guess colors league, nation, position, club and birth year.",g:"Fill the 3 by 3 board. Name a player who fits a club row and a nation column.",s:"Just you against the clock. Three misses ends an endless run. Beat your personal best.",k:"Seven open answers. A rarer correct answer scores more — up to 100 points each, 700 total.",o:"Race your friends live on separate phones. First to name the player scores."})[m]+'</p>';
if(m==="o"){olSetup(h);return}
if(m==="k"){krSetup(h);return}
if(m==="s"){soloSetup(h);return}
if(m==="w"){wordleSetup(h);return}
if(m==="g"){gridSetup(h);return}
if(m!=="d")h+='<h3>Who is playing</h3><label class="sr" for="nm">Player name</label><div class="r"><input id="nm" placeholder="Add a name" maxlength="14" autocomplete="off"><button class="gh" id="ad" type="button" style="flex:0 0 auto">Add</button></div><div class="chips" id="ch"></div><div class="r">'+opt("rd","Rounds",[[5,"5"],[10,"10"],[15,"15"],[20,"20"],[99,"All"]],cfg.R)+opt("tm","Turn timer",[[0,"Off"],[15,"15 seconds"],[20,"20 seconds"],[30,"30 seconds"]],cfg.T)+(m==="c"?opt("gmo","Guessing",[["turns","Take turns"],["sim","Simultaneous"]],cfg.gmo||"turns"):"")+poolCtl(cfg.pool)+'</div>'+poolExtra(cfg.pool);
h+='<div class="opts">'+(m!=="d"?[["teams","Teams, A vs B"],["pen","Wrong guess costs 1"],["ac","Easy mode, name hints"]]:[]).concat([["snd","Sound effects"],["hap","Vibration"]]).map(a=>'<label><input type="checkbox" id="o_'+a[0]+'"'+(cfg[a[0]]?" checked":"")+'>'+a[1]+'</label>').join("")+'</div><div class="err" aria-live="polite" id="er"></div><div class="step"><i>03</i>Kick off</div><div class="r"><button class="btn" id="go" type="button">'+(m==="d"?"Play today's challenge":"Kick off")+'</button><button class="gh" id="st" type="button" style="flex:0 0 auto">Stats</button></div></div>';
$("app").innerHTML=h;
 wireHub();
document.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>{cfg.mode=b.dataset.m;save();enter=true;setup();post()});
document.querySelectorAll(".opts input").forEach(i=>i.onchange=()=>{cfg[i.id.slice(2)]=i.checked;save()});
$("st").onclick=()=>openTab("stats");
let add=()=>{};
if(m!=="d"){chips();add=()=>{const v=$("nm").value.trim();if(!v)return;if(cfg.names.length>=8){setErr("er","Eight players max");return}if(cfg.names.some(n=>n.toLowerCase()===v.toLowerCase())){setErr("er","That name is taken");return}cfg.names.push(v);$("nm").value="";setErr("er","");chips()};$("ad").onclick=add;$("nm").onkeydown=e=>{if(e.key==="Enter")add()}}
$("go").onclick=()=>{if(m==="d"){start("d");return}const v=$("nm").value.trim();if(v)add();if(!cfg.names.length){setErr("er","Add at least one player");return}if(cfg.teams&&cfg.names.length<2){setErr("er","Teams need at least two players");return}cfg.R=+$("rd").value;cfg.T=+$("tm").value;if($("gmo"))cfg.gmo=$("gmo").value;cfg.pool=$("pl").value;save();start(m)}}
function soloSetup(h){
const sb=ST.sb||0,sg=ST.sg||0;
h+='<div class="stat" style="margin-top:0"><div><b>'+sb+'</b><span>Personal best</span></div><div><b>'+sg+'</b><span>Solo runs</span></div></div><div class="r">'+opt("sr","Run length",[[10,"10 rounds"],[20,"20 rounds"],[99,"Endless, 3 strikes"]],cfg.sr||10)+opt("tm","Turn timer",[[0,"Off"],[15,"15 seconds"],[20,"20 seconds"],[30,"30 seconds"]],cfg.T)+poolCtl(cfg.pool)+'</div>'+poolExtra(cfg.pool)+'<div class="opts"><label><input type="checkbox" id="o_snd"'+(cfg.snd?" checked":"")+'>Sound effects</label><label><input type="checkbox" id="o_hap"'+(cfg.hap?" checked":"")+'>Vibration</label></div><div class="step"><i>03</i>Kick off</div><button class="btn" id="go" type="button" style="width:100%">Start solo run</button></div>';
$("app").innerHTML=h;
 wireHub();
document.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>{cfg.mode=b.dataset.m;save();enter=true;setup();post()});
document.querySelectorAll(".opts input").forEach(i=>i.onchange=()=>{cfg[i.id.slice(2)]=i.checked;save()});
$("go").onclick=()=>{cfg.sr=+$("sr").value;cfg.T=+$("tm").value;cfg.pool=$("pl").value;save();start("s")}}
function chips(){$("ch").innerHTML=cfg.names.map((n,k)=>'<span class="chip">'+esc(n)+'<button type="button" data-k="'+k+'" aria-label="Remove '+esc(n)+'">&times;</button></span>').join("");$("ch").querySelectorAll("button").forEach(b=>b.onclick=()=>{cfg.names.splice(+b.dataset.k,1);chips()})}
function start(mode,dk,rand){
if(mode==="w"){wordleStart(dk,rand);return}if(mode==="g"){gridStart();return}
const key=dk||dkey(new Date());let pool,names,R=cfg.R,pen=cfg.pen,ac=cfg.ac,teams=cfg.teams,T=cfg.T;
if(mode==="d"){if(ST.daily[key]){S={ph:"dd",dk:key};draw();return}seed=hs(key);pool=P;names=["You"];R=5;pen=true;ac=false;teams=false;T=0}
else{seed=CH?hs(chSeedCode()):null;pool=P.filter(p=>inPool(p,cfg.pool)&&(mode!=="p"||p.cl.split(", ").length>=4));names=mode==="s"?["You"]:cfg.names;if(mode==="s"){R=cfg.sr||10;pen=false;ac=false;teams=false}}
S={ph:"play",mode,dk:key,pl:names.map(n=>({n,s:0})),deck:shuf(pool).slice(0,Math.min(R,pool.length)),i:0,sh:1,t:0,done:false,msg:"",err:"",last:-1,hl:false,cs:null,res:[],run:0,t0:0,dl:0,pen,ac,teams,T,solo:mode==="s"?{miss:0,endless:R>=99}:null};if(mode==="c"&&cfg.gmo==="sim"){S.sim=true;S.gs=Array(S.pl.length).fill(null);S.pend=0;S.step="gate"}enter=true;
if(!S.deck.length){/* never let an empty pool start a round; go back and say why */
S={ph:"setup"};enter=true;draw();setErr("er","No players match "+POOLNAME(cfg.pool)+(mode==="p"?" with a career path of 4+ clubs":"")+". Pick another filter (or Everyone).");return}
draw()}
function classicGoal(){
const p=S.deck[S.i],me=S.pl[S.t];stopT();const q=pts(),b=S.last===S.t?1:0,tb=tier(p),tot=q+b+tb;me.s+=tot;S.last=S.t;S.run++;S.done=true;S.res.push(S.sh);S.msg=me.n+" scored "+tot+" ("+q+(b?", +1 streak":"")+(tb?", +"+tb+" "+TN[tb].toLowerCase()+" bonus":"")+")";S.err="";ST.solved++;bumpDist(S.mode,S.sh);ST.lg=ST.lg||{};ST.lg[p.lg]=(ST.lg[p.lg]||0)+1;{const dc=Math.floor(+p.yr/10)*10;ST.era=ST.era||{};ST.era[dc]=(ST.era[dc]||0)+1}const ms=Date.now()-S.t0;if(!ST.fast||ms<ST.fast)ST.fast=ms;ST.best=Math.max(ST.best,S.run);sv();achCheck();cue("goal",q);buzz(VIB.solve);confetti();S.fx="glow";draw()}
function classicMiss(skip,pn){
const me=S.pl[S.t];
if(S.sh<5){S.sh++;S.t=(S.t+1)%S.pl.length;S.dl=0;S.err=(skip?"Skipped. ":"Not quite"+(pn?", minus 1. ":". "))+"Clue "+S.sh+" goes to "+S.pl[S.t].n+"."}
else{stopT();S.dl=0;S.done=true;S.last=-1;S.run=0;S.res.push(0);S.msg="Nobody got that one";S.err="";if(S.solo)S.solo.miss++}
draw()}
function guess(skip){
const p=S.deck[S.i],me=S.pl[S.t];let pn=false;
if(!skip){const v=norm($("g").value);S.typed=v;if(!v){setErr("er","Type a name first");$("g").focus();return}
 const ms=matchPlayers(v);
 if(ms.length>1&&ms.indexOf(p)<0&&!S.sim){S.pickRaw=ms;S.pick=ms.map(asPick);draw();return}
 if(ms.indexOf(p)>=0){classicGoal();return}
 cue("miss");buzz(VIB.bad);S.fx="shake";if(S.pen){me.s=Math.max(0,me.s-1);pn=true}}
classicMiss(skip,pn)}

function next(){S.i++;if(S.i>=S.deck.length||(S.solo&&S.solo.miss>=3)){finish();return}S.sh=1;S.hl=false;S.cs=null;S.t0=0;S.dl=0;S.done=false;S.msg="";S.typed="";S.pick=null;S.pickRaw=null;S.err="";if(S.sim){S.gs=Array(S.pl.length).fill(null);S.pend=0;S.step="gate"}else S.t=(S.t+1)%S.pl.length;enter=true;draw()}
/* ---- Item 1: simultaneous guessing (Classic, pass-the-phone) ----
   Everyone sees the same clue and seals one guess per clue step. No turn order, no instant
   feedback, no per-player "skip": the group resolves together. Between players the screen is
   wiped and re-entered through a pass gate, so an earlier guess, the hint or the answer can
   never leak to the next player. */
const simPts=()=>Math.max(1,6-S.sh-(S.hl?1:0));
function simSeal(rec){ /* seal one player's guess for this step, then pass or resolve */
  S.gs[S.pend]=rec;S.pend++;stopT();
  if(S.pend<S.pl.length){S.step="gate";S.err="";S.hl=false;enter=true;draw();return}
  simResolve()}
function simStart(){S.step="input";S.err="";S.dl=0;enter=true;draw()}
function simLock(){const p=S.deck[S.i],raw=($("g").value||"").trim();
  if(!raw){setErr("er","Type a name first");$("g").focus();return}
  simSeal({t:raw.slice(0,40),ok:hit(norm(raw),p),hl:!!S.hl})}
function simPass(){simSeal(null)} /* "no guess" is per player and never advances the clue */
function simTimeout(){simSeal(null)}
function simResolve(){ /* the single, shared reveal for this clue step */
  const p=S.deck[S.i],sh=S.sh,solvers=[];
  S.gs.forEach((g,k)=>{if(!g)return;if(g.ok){const tot=Math.max(1,6-sh-(g.hl?1:0))+tier(p);S.pl[k].s+=tot;g.pts=tot;solvers.push(k)}else{g.pts=0;if(S.pen)S.pl[k].s=Math.max(0,S.pl[k].s-1)}});
  S.done=solvers.length>0||sh>=5;
  if(solvers.length){ /* one stats bump per solved round, exactly like the turn-based path */
    S.res.push(sh);S.msg=S.pl.filter((_,k)=>solvers.indexOf(k)>=0).map(x=>x.n).join(", ")+" solved it on clue "+sh;
    ST.solved++;bumpDist(S.mode,sh);ST.lg=ST.lg||{};ST.lg[p.lg]=(ST.lg[p.lg]||0)+1;
    const dc=Math.floor(+p.yr/10)*10;ST.era=ST.era||{};ST.era[dc]=(ST.era[dc]||0)+1;sv();achCheck();
    cue("goal",Math.max.apply(null,solvers.map(k=>S.gs[k].pts)));buzz(VIB.solve);S.fx="glow"}
  else{S.run=0;S.last=-1;S.msg="Nobody got that one";if(sh>=5)S.res.push(0)}
  S.step="reveal";enter=true;draw()}
function simAdvance(){ /* a shared action, only offered after everyone has resolved */
  if(S.done){next();return}
  S.sh++;S.gs=Array(S.pl.length).fill(null);S.pend=0;S.step="gate";S.hl=false;stopT();enter=true;draw()}
function simRender(){
  const p=S.deck[S.i],N=S.deck.length,cs=S.cs||(S.cs=clues(p)),tr=tier(p);
  if(!S.t0)S.t0=Date.now();
  const fresh=S.nk!==S.i+":"+S.sh;S.nk=S.i+":"+S.sh;
  const solved=S.gs.some(g=>g&&g.ok);
  let h='<div class="card play sim">'+chBanner()
   +'<div class="hd bug"><span class="rd">Round <b>'+(S.i+1)+'</b> / '+N+'</span><span class="badge'+(tr===2?" h":"")+'">'+TN[tr]+(tr?" +"+tr:"")+'</span><span class="wp">'+(S.done?"Round over":'Worth <b>'+simPts()+'</b> '+(simPts()===1?"pt":"pts"))+'</span>'+(!S.done&&S.step==="input"&&S.T?'<span id="tl" class="tn"></span>':"")+'</div>'
   +'<div class="dots">'+S.deck.map((_,k)=>'<i class="'+(k<S.i?"d":k===S.i?"c":"")+'"></i>').join("")+'</div><div class="stack">';
  const nPrev=(S.step==="reveal"||S.done)?S.sh:S.sh-1;
  for(let k=0;k<nPrev;k++)h+='<div class="cl tk'+(fresh&&k===nPrev-1?" dr":"")+'" style="--age:'+(nPrev-k)+'"><em>'+(k+1)+'</em><span>'+esc(cs[k])+'</span></div>';
  h+='<div class="cl slab'+(fresh?" nw":"")+'"><em class="cn">Clue '+S.sh+' of 5</em><span class="ct" data-fit>'+esc(cs[S.sh-1])+'</span></div></div>';
  if(!S.done&&S.step==="gate"){
    h+='<div class="simgate"><p class="who">Pass the phone to <b>'+esc(S.pl[S.pend].n)+'</b>. Nobody has seen anyone else\'s guess.</p><button class="btn" id="simg" type="button">'+esc(S.pl[S.pend].n)+' is ready</button></div>'}
  else if(!S.done&&S.step==="input"){
    if(S.hl)h+='<div class="cl hint"><em>?</em><span>First name starts with '+p.n[0]+', '+p.n.replace(/ /g,"").length+' letters in all</span></div>';
    h+='<p class="who">'+esc(S.pl[S.pend].n)+', type your sealed guess. Others cannot see it until the reveal.</p>'
     +'<input id="g" placeholder="Type a name" aria-label="Your sealed guess" autocomplete="off" autocapitalize="off"'+(S.ac?' list="dl"':"")+'>'
     +'<div class="err" aria-live="polite" id="er">'+esc(S.err)+'</div>'
     +'<div class="r"><button class="btn" id="gb" type="button">Lock in guess</button><button class="gh" id="sk" type="button">No guess</button>'+(S.hl?"":'<button class="gh" id="hl" type="button">Letter hint, -1 point</button>')+'</div>'
     +(S.T?'<div class="bar"><i id="tb"></i></div>':"")}
  else{
    h+='<div class="rev'+(solved?"":" miss")+'"><div class="rv-main"><small>'+esc(S.msg)+(S.done?"":". Next clue.")+'</small>'+(S.done?'<h2 data-fit>'+spl(p.n)+'</h2><p>'+esc(p.nat)+', '+esc(p.ft)+'</p>':"")+'</div></div>'
     +'<p class="who">Everyone\'s guesses for clue '+S.sh+'</p><div class="simrev">'
     +S.pl.map((x,k)=>{const g=S.gs[k];return '<div class="row"><span>'+esc(x.n)+'</span><b>'+(g?(g.ok?"✓ ":"✗ ")+(g.t?esc(g.t):"no guess"):"— no guess (timed out)")+'</b></div>'}).join("")
     +'</div>'+(S.done?pcard(p):"")
     +'<button class="btn" id="nx" type="button">'+(S.done?(S.i+1>=N?"See results":"Next player"):"Next clue")+'</button>'}
  h+='<div class="qrow"><button class="gh qt" type="button">Quit game</button></div>';
  if(S.teams)h+='<p class="who tmline">Team A <b>'+tm(0)+'</b> and Team B <b>'+tm(1)+'</b></p>';
  h+='<div class="chips strip">'+S.pl.map((x,k)=>'<span class="chip'+(!S.done&&S.step!=="reveal"&&k===S.pend?' on':'')+'">'+(S.teams?'<i class="tm">'+(k%2?"B":"A")+'</i>':'')+'<span class="nm">'+esc(x.n)+'</span> <b data-to="'+x.s+'" data-from="'+(S.pv&&S.pv[k]!=null?S.pv[k]:x.s)+'">'+x.s+'</b></span>').join("")+'</div></div>'+(S.ac?DL:"");
  $("app").innerHTML=h;
  say(S.done?S.msg+". The answer was "+p.n:S.step==="reveal"?"Reveal for clue "+S.sh+". "+S.msg:"Clue "+S.sh+". "+cs[S.sh-1]);
  if(!S.done&&S.step==="gate"){$("simg").onclick=simStart}
  else if(!S.done&&S.step==="input"){
    $("gb").onclick=simLock;$("sk").onclick=simPass;
    if($("hl"))$("hl").onclick=()=>{S.hl=true;draw()};
    $("g").onkeydown=e=>{setErr("er","");if(e.key==="Enter")simLock()};
    $("g").focus({preventScroll:true});runT(simTimeout)}
  else{$("nx").onclick=simAdvance}
  $("tg").onclick=()=>setTheme(document.documentElement.dataset.theme!=="light")}
function finish(){
S.ph="end";ST.g++;seed=null;rgClear();if(S.mode==="s"){const sc=S.pl[0].s;ST.sg=(ST.sg||0)+1;if(sc>(ST.sb||0)){ST.sb=sc;S.nb=1}}
if(S.mode==="d"){const k=S.dk||dkey(new Date());ST.daily[k]={s:S.pl[0].s,g:grid(S.res)};ST.ls=Math.max(ST.ls||0,streak())}
sv();enter=true;draw();if(Math.max(...S.pl.map(x=>x.s))>0)confetti()}
const HOWTXT=(function(){const p=document.querySelector("#howmain p");return p?p.textContent:""})();
const PTITLES={setup:"YouKnowBall",play:"Play — YouKnowBall",st:"Stats — YouKnowBall",ol:"Online room — YouKnowBall",wd:"Wordle — YouKnowBall",grid:"Grid — YouKnowBall",kr:"Krillion — YouKnowBall",end:"Full time — YouKnowBall",dd:"Daily result — YouKnowBall",klog:"Dive logbook — YouKnowBall",how:"How to play — YouKnowBall"};
function post(){
document.querySelectorAll("#tabbar button").forEach(b=>{const on=b.dataset.t==="stats"?S.ph==="st":b.dataset.t==="how"?S.ph==="how":b.dataset.t==="play"&&S.ph!=="st"&&S.ph!=="how";if(on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
document.title=PTITLES[S.ph]||"YouKnowBall";
const c=$("app").firstElementChild;if(!c)return;
if(post.ph!==S.ph){post.ph=S.ph;try{scrollTo(0,0)}catch(e){}const hd=$("app").querySelector("h2,h3");if(hd){hd.setAttribute("tabindex","-1");const ae=document.activeElement;if(!ae||ae===document.body||!$("app").contains(ae))hd.focus({preventScroll:true})}}
if(enter){c.classList.add("ent");enter=false}
if(S.fx){c.classList.add(S.fx);S.fx=null}
$("app").querySelectorAll("b[data-to]").forEach(e=>tweenNum(e));
if(S.pl&&S.ph==="play")S.pv=S.pl.map(x=>x.s);fit()}
function draw(){draw0();post();if(S.ph==="dd"||(S.ph==="end"&&S.mode==="d")){const k=S.dk||dkey(new Date()),d=ST.daily[k];if(d)addShot(dailyImg(d,k))}}
function draw0(){
 if(S.ph==="klog"){stopT();krLogRender();return}
if(S.ph==="setup"){setup();return}
if(S.ph==="ol"){olRender();return}
if(S.ph==="wd"){stopT();wordleRender();return}
if(S.ph==="grid"){stopT();gridRender();return}
if(S.ph==="kr"){krRender();return}
stopT();
if(S.ph==="how"){$("app").innerHTML='<div class="card narrow"><details class="how" id="howbox" open><summary>How to play</summary><p>'+esc(HOWTXT)+'</p></details><button class="btn" id="hkb" type="button">Back</button></div>';$("hkb").onclick=restoreBack;return}
if(S.ph==="st"){
$("app").innerHTML='<div class="card narrow"><h3>Your stats on this device</h3><div class="stat"><div><b>'+ST.g+'</b><span>Games played</span></div><div><b>'+ST.solved+'</b><span>Players solved</span></div><div><b>'+ST.best+'</b><span>Best streak in a game</span></div><div><b>'+(ST.fast?(ST.fast/1000).toFixed(1)+"s":"None yet")+'</b><span>Fastest solve</span></div><div><b>'+streak()+'</b><span>Daily streak</span></div><div><b>'+dailyCount()+'</b><span>Dailies played</span></div></div>'+distHtml()+achList()+aboutData()+'<button class="btn" id="psh" type="button" style="width:100%;margin:4px 0 12px">Share profile card</button><button class="gh" id="bk" type="button">Back</button></div>';
$("psh").onclick=()=>shareProfile($("psh"));$("bk").onclick=restoreBack;return}
if(S.ph==="dd"||(S.ph==="end"&&S.mode==="d")){
const k=S.dk||dkey(new Date()),d=ST.daily[k],t="YouKnowBall daily "+k+"\n"+d.g+"\nScore "+d.s+"\n"+location.origin+location.pathname+"?d="+k;
$("app").innerHTML='<div class="card narrow"><h3>'+(S.ph==="dd"?"You already played today":"Daily complete")+'</h3><div class="grid">'+d.g+'</div><div class="row"><span>Score</span><b>'+d.s+'</b></div><p class="who">Daily streak: <b>'+streak()+'</b>. New players tomorrow.</p><div class="r"><button class="btn" id="cp" type="button">Share result</button><button class="gh" id="sc" type="button">Back</button></div></div>';
$("cp").onclick=()=>share(t,$("cp"));$("sc").onclick=()=>{S={ph:"setup"};enter=true;draw()};return}
if(S.ph==="end"){
const L=S.pl.slice().sort((a,b)=>b.s-a.s),a=tm(0),b=tm(1);
const w=S.teams?(a===b?"The teams tie.":"<b>Team "+(a>b?"A":"B")+"</b> wins."):(()=>{const x=L.filter(y=>y.s===L[0].s).map(y=>esc(y.n)).join(" and ");return L.length>1?(x.includes(" and ")?x+" share the win.":"<b>"+x+"</b> takes it."):(S.mode==="s"?(S.nb?"Run over. New personal best!":"Run over. Personal best "+(ST.sb||0)):(CH?"Challenge finished.":"Game finished."))})();
$("app").innerHTML='<div class="card narrow end">'+chBanner()+'<h3>Full time</h3>'+(S.teams?'<div class="stat"><div><b>'+a+'</b><span>Team A</span></div><div><b>'+b+'</b><span>Team B</span></div></div>':"")+L.map((x,k)=>'<div class="row'+(k?"":" top1")+'" style="animation-delay:'+k*40+'ms"><span><i class="rk">'+(k+1)+'</i>'+esc(x.n)+'</span><b data-to="'+x.s+'" data-from="0">'+x.s+'</b></div>').join("")+'<div class="grid" aria-label="Round results">'+grid(S.res)+'</div><p class="who">'+w+'</p><div class="r"><button class="btn" id="ag" type="button">Play again</button><button class="gh" id="cp" type="button">Share results</button><button class="gh" id="chf" type="button">Challenge a friend</button><button class="gh" id="sc" type="button">Settings</button></div></div>';
$("ag").onclick=()=>start(S.mode);$("sc").onclick=()=>{S={ph:"setup"};enter=true;draw()};
const lab=S.mode==="p"?"Career path":S.mode==="s"?"Solo":"Classic";
const solved=S.res.filter(x=>x>0).length,top=Math.max(...S.pl.map(x=>x.s));
const stxt="YouKnowBall ⚽ "+(S.teams?lab+" — Team A "+a+" – "+b+" Team B":lab+" — solved "+solved+"/"+S.res.length+" · top "+top+" pts")+"\n"+grid(S.res)+"\n"+rematchLink(S.mode);
$("cp").onclick=()=>share(stxt,$("cp"));$("chf").onclick=()=>challenge($("chf"));return}
if(S.sim){simRender();return}
const p=S.deck[S.i],N=S.deck.length,cs=S.cs||(S.cs=clues(p)),tr=tier(p);
if(!S.t0)S.t0=Date.now();if(S.T&&!S.dl&&!S.done)S.dl=Date.now()+S.T*1000;
const fresh=S.nk!==S.i+":"+S.sh;S.nk=S.i+":"+S.sh;
const sk=S.last===S.t&&S.run>0?S.run:0,skNew=sk&&S.sk!==sk;S.sk=sk;
const nPrev=S.done?S.sh:S.sh-1;
let h='<div class="card play'+(sk?" has-streak":"")+'">'+chBanner()+''
+'<div class="hd bug"><span class="rd">Round <b>'+(S.i+1)+'</b>'+(S.solo&&S.solo.endless?'':' / '+N)+'</span><span class="badge'+(tr===2?" h":"")+'">'+(S.mode==="p"?"Career":TN[tr]+(tr?" +"+tr:""))+'</span>'+(S.solo?'<span class="stk">Strikes <b>'+S.solo.miss+'</b>/3</span>':'')+'<span class="wp">'+(S.done?"Round over":"Worth <b>"+pts()+'</b> '+(pts()===1?"pt":"pts"))+'</span>'+(!S.done&&S.T?'<span id="tl" class="tn">'+S.T+'s</span>':'')+'</div>';
if(sk)h+='<div class="streak'+(skNew?" in":"")+'"><b>'+sk+'</b><span>Streak</span></div>';
h+='<div class="dots">'+S.deck.map((_,k)=>'<i class="'+(k<S.i?"d":k===S.i?"c":"")+'"></i>').join("")+'</div><div class="stack">';
for(let k=0;k<nPrev;k++)h+='<div class="cl tk'+(fresh&&!S.done&&k===nPrev-1?" dr":"")+'" style="--age:'+(nPrev-k)+'"><em>'+(k+1)+'</em><span>'+esc(cs[k])+'</span></div>';
if(!S.done)h+='<div class="cl slab'+(fresh?" nw":"")+'"><em class="cn">Clue '+S.sh+' of 5</em><span class="ct" data-fit>'+esc(cs[S.sh-1])+'</span></div>';
h+='</div>';
if(S.hl&&!S.done)h+='<div class="cl hint"><em>?</em><span>First name starts with '+p.n[0]+', '+p.n.replace(/ /g,"").length+' letters in all</span></div>';
if(!S.done&&S.T)h+='<div class="bar"><i id="tb"></i></div>';
if(S.done){const mm=/scored (\d+)/.exec(S.msg);h+='<div class="rev'+(mm?"":" miss")+'"><div class="rv-main"><small>'+esc(S.msg)+'</small><h2 data-fit>'+spl(p.n)+'</h2><p>'+esc(p.nat)+', '+esc(p.ft)+'</p></div><div class="pts">'+(mm?'<span>+</span><b data-to="'+mm[1]+'" data-from="0">'+mm[1]+'</b>':'<b>0</b>')+'<em>pts</em></div></div>'+pcard(p)+reportBtn(S.mode==="d"?"Daily":rgLab(S.mode),p.n,S.typed)+'<button class="btn" id="nx" type="button">'+(S.i+1>=N?"See results":"Next player")+'</button>'}
else{h+='<p class="who">'+(S.pl[S.t].n==="You"?"<b>Your</b> turn":"<b>"+esc(S.pl[S.t].n)+"</b>'s turn")+'</p><input id="g" placeholder="Type a name" aria-label="Your guess" autocomplete="off" autocapitalize="off"'+(S.ac?' list="dl"':"")+'><div class="err" aria-live="polite" id="er">'+esc(S.err)+'</div>'+(S.pick?pickHtml(S.pick):"")+'<div class="r"><button class="btn" id="gb" type="button">Guess</button><button class="gh" id="sk" type="button">'+(S.sh<5?"Skip to next clue":"Give up")+'</button>'+(S.hl?"":'<button class="gh" id="hl" type="button">Letter hint, -1 point</button>')+'</div>'}
h+='<div class="qrow"><button class="gh qt" type="button">Quit game</button></div>';
if(S.teams)h+='<p class="who tmline">Team A <b>'+tm(0)+'</b> and Team B <b>'+tm(1)+'</b></p>';
h+='<div class="chips strip">'+S.pl.map((x,k)=>'<span class="chip'+(!S.done&&k===S.t?' on':'')+'">'+(S.teams?'<i class="tm">'+(k%2?"B":"A")+'</i>':'')+'<span class="nm">'+esc(x.n)+'</span> <b data-to="'+x.s+'" data-from="'+(S.pv&&S.pv[k]!=null?S.pv[k]:x.s)+'">'+x.s+'</b></span>').join("")+'</div></div>'+(S.ac?DL:"");
$("app").innerHTML=h;
rgSave();
say(S.done?S.msg+". The answer was "+p.n:"Clue "+S.sh+". "+cs[S.sh-1]);
if(S.pick)wirePicks(i=>{const chosen=S.pickRaw[i];S.pick=null;S.pickRaw=null;if(chosen===S.deck[S.i])classicGoal();else{const pn=!!S.pen;if(pn)S.pl[S.t].s=Math.max(0,S.pl[S.t].s-1);classicMiss(false,pn);if(!S.done){S.err="That is "+chosen.n+", not this round's player. "+S.err;draw()}}});
if(S.done){$("nx").onclick=next}else{$("gb").onclick=()=>guess(false);$("sk").onclick=()=>guess(true);if($("hl"))$("hl").onclick=()=>{S.hl=true;draw()};$("g").onkeydown=e=>{setErr("er","");if(e.key==="Enter")guess(false)};$("g").focus({preventScroll:true});runT()}}
$("tg").onclick=()=>setTheme(document.documentElement.dataset.theme!=="light");

let RM=null,R=null,OL=null,HS=null,olCounted="";
let RSRC="",invDone=false;
/* a per-tab player id: PeerJS hands out a new peer id on every reconnect, so room scores
   key off this instead, letting a dropped player rejoin by code and resume their score.
   sessionStorage keeps it stable across a reload in the same tab but not across tabs. */
const PID=(()=>{try{let x=sessionStorage.getItem("ykbpid");if(!x){x=Date.now().toString(36)+Math.random().toString(36).slice(2,8);sessionStorage.setItem("ykbpid",x)}return x}catch(e){return Date.now().toString(36)+Math.random().toString(36).slice(2,8)}})();
const pKey=p=>String((p&&p.presence&&p.presence.pid)||(p&&p.pid)||(p&&p.peer)||"");
const myKey=()=>PID;
function invGo(){if(!invOk||!RM||!$("jc")||invDone)return;invDone=true;$("jc").value=INV;if(cfg.on)setTimeout(()=>$("jn").click(),500);else $("on").focus()}
function peerRoom(){const NS="ykbx-";return{join:(name,host)=>new Promise((res,rej)=>{
if(!window.Peer){rej({code:"unavailable"});return}
let pr,mem={},myid="",hs=[],tmr=null,conns=[],hc=null,done=false,locked=false;
const view=()=>Object.keys(mem).map(id=>({peer:id,by:null,isMe:id===myid,sameTab:id===myid,kind:"viewer",guest:false,presence:mem[id],updatedAt:Date.now()}));
const fire=()=>{clearTimeout(tmr);tmr=setTimeout(()=>{const v=view();hs.forEach(f=>f({peers:v,joined:[],left:[],updated:[]}))},20)};
const bcast=()=>{/* never re-broadcast a player's sealed guess (presence.g): the host keeps it in mem
  to resolve the step, but other clients must not receive it before the reveal. */
 const out={};Object.keys(mem).forEach(id=>{const p=Object.assign({},mem[id]);delete p.g;out[id]=p});
 conns.forEach(c=>{try{c.send({t:"s",m:out})}catch(e){}});fire()};
const api={name,emit:async()=>{},on:()=>()=>{},peers:view,lock:v=>{locked=!!v},
presence:async q=>{const c=JSON.parse(JSON.stringify(q));mem[myid]=Object.assign(mem[myid]||{},c);if(host)bcast();else{fire();try{hc.send({t:"p",p:c})}catch(e){}}},
onPeers:f=>{hs.push(f);setTimeout(()=>f({peers:view(),joined:[],left:[],updated:[]}),0);return()=>{hs=hs.filter(x=>x!==f)}},
connected:()=>true,onConnection:()=>()=>{},leave:async()=>{try{pr.destroy()}catch(e){}}};
const ice=window.GTP_ICE?{config:{iceServers:window.GTP_ICE}}:{};
if(host){pr=new Peer(NS+name,ice);
pr.on("open",id=>{myid=id;mem[id]={};done=true;res(api)});
setTimeout(()=>{if(!done)rej({code:"upstream_error"})},20000);
pr.on("error",e=>{if(!done)rej({code:e.type==="unavailable-id"?"limit_reached":"upstream_error"})});
pr.on("open",()=>olStatus(""));
pr.on("disconnected",()=>{olStatus("Lost signal, reconnecting...");try{pr.reconnect()}catch(e){}});
pr.on("connection",c=>{/* a started room still accepts connections so a dropped player can rejoin and resume; only the 8-player cap rejects. */if(Object.keys(mem).length>=8){c.on("open",()=>{try{c.send({t:"x",m:"This room is full (8 players max)."})}catch(e){}setTimeout(()=>{try{c.close()}catch(e){}},400)});return}conns.push(c);c.on("open",()=>{mem[c.peer]=mem[c.peer]||{};bcast()});c.on("data",d=>{if(d&&d.t==="p"){mem[c.peer]=Object.assign(mem[c.peer]||{},d.p);bcast()}});const gone=()=>{conns=conns.filter(x=>x!==c);delete mem[c.peer];bcast()};c.on("close",gone);c.on("error",gone)})}
else{pr=new Peer(undefined,ice);
pr.on("open",id=>{myid=id;mem[id]={};hc=pr.connect(NS+name,{reliable:true});hc.on("open",()=>{done=true;res(api)});hc.on("data",d=>{if(d&&d.t==="s"){mem=d.m;fire()}if(d&&d.t==="x"){if(OL)OL.gone=1;olFail(d.m)}});hc.on("close",()=>{mem={};fire();olRetry()});setTimeout(()=>{if(!done)rej({code:"not_found"})},15000)});
pr.on("error",e=>{if(!done)rej({code:e.type==="peer-unavailable"?"not_found":"upstream_error"})})}
})}}
(async()=>{try{RM=window.claude?await window.claude.use("room"):null;RSRC=RM?"claude":""}catch(e){RM=null}if(S.ph==="setup"){setup();setTimeout(invGo,0)}})();
const CODE="abcdefghjkmnpqrstuvwxyz23456789",genCode=()=>Array.from({length:6},()=>CODE[Math.floor(Math.random()*CODE.length)]).join("");
const NOROOM="Online play is not available right now. Check your connection and reload.";
function olLoad(){
 const p=RM?Promise.resolve(true):peerReady().then(ok=>{if(ok&&!RM){RM=peerRoom();RSRC="peer"}return !!RM});
 if(RSRC!=="claude")qrReady();
 return p.then(ok=>{
  if(S.ph==="setup"&&cfg.mode==="o"){
   const e=$("er");
   if(e){if(ok&&e.textContent===NOROOM)e.textContent="";if(!ok&&!e.textContent)e.textContent=NOROOM}
  }
  if(ok)invGo();
  return ok
 })
}
function olSetup(h){
h+='<h3>Your name</h3><input id="on" maxlength="14" autocomplete="off" placeholder="Name" aria-label="Your name" value="'+esc(cfg.on||"")+'"><div class="r" style="margin-top:12px">'+opt("rd","Rounds",[[5,"5"],[10,"10"],[15,"15"]],[5,10,15].includes(cfg.R)?cfg.R:10)+opt("sp","New clue every",[[10,"10 seconds"],[15,"15 seconds"],[20,"20 seconds"]],cfg.sp||15)+opt("og","Guessing",[["live","Live race"],["sim","Simultaneous"]],cfg.og||"live")+poolCtl(cfg.pool)+'<div style="flex:1 1 100%"><label class="lab" for="ors">Room seed, optional</label><input id="ors" maxlength="10" placeholder="Empty = random" style="margin-top:6px" autocomplete="off" aria-label="Room seed, optional" value="'+esc(cfg.rs||"")+'"></div>'+poolExtra(cfg.pool)+'</div><div class="opts"><label><input type="checkbox" id="o_otm"'+(cfg.otm?" checked":"")+'>Teams, A vs B</label><label><input type="checkbox" id="o_pen"'+(cfg.pen?" checked":"")+'>Wrong guess costs 1</label><label><input type="checkbox" id="o_snd"'+(cfg.snd?" checked":"")+'>Sound effects</label><label><input type="checkbox" id="o_hap"'+(cfg.hap?" checked":"")+'>Vibration</label></div><div class="step"><i>03</i>Open the room</div><button class="btn" id="hs" type="button" style="width:100%">Host a room</button><h3 style="margin:22px 0 10px">Or join a friend</h3><div class="r"><input id="jc" maxlength="6" autocomplete="off" autocapitalize="off" placeholder="Room code" aria-label="Room code"><button class="gh" id="jn" type="button" style="flex:0 0 auto">Join room</button></div><div class="err" aria-live="polite" id="er"></div><p class="who" style="font-size:13px">'+(RSRC==="claude"?"Everyone playing must open this page while signed in to claude.ai with access to it. People on a public link can not join a room.":"Share the code with friends anywhere. Everyone opens this page and taps Join room.")+'</p></div>';
$("app").innerHTML=h;
 wireHub();
document.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>{cfg.mode=b.dataset.m;save();enter=true;setup();post()});
document.querySelectorAll(".opts input").forEach(i=>i.onchange=()=>{cfg[i.id.slice(2)]=i.checked;save()});
const go=async host=>{const nm=$("on").value.trim(),code=host?genCode():$("jc").value.trim().toLowerCase();if(!nm){setErr("er","Add your name first");return}if(!host&&!/^[a-z0-9]{6}$/.test(code)){setErr("er","Enter the 6 character room code");return}if(!RM){if(!await olLoad()){setErr("er",NOROOM);return}if(S.ph!=="setup"||!$("on"))return}setErr("er","");cfg.on=nm;if(host){cfg.R=+$("rd").value;cfg.sp=+$("sp").value;cfg.og=$("og").value;cfg.otm=$("o_otm").checked;cfg.pool=$("pl").value;if($("ors"))cfg.rs=$("ors").value.trim().toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,10)}save();olStart(host,nm,code)};
$("hs").onclick=()=>go(true);$("jn").onclick=()=>go(false);$("on").onkeydown=e=>{if(e.key==="Enter"&&$("jc").value.trim())$("jn").click()};olLoad().catch(()=>{})}
const olCard=(h,c)=>{$("app").innerHTML='<div class="card '+(c||"narrow")+'">'+h+'<p id="ost" class="who ost" role="status" aria-live="polite"></p></div>';post()};
const oclHtml=(cl,fin)=>cl.map((c,i)=>!fin&&i===cl.length-1?'<div class="cl slab nw"><em class="cn">Clue '+(i+1)+' of 5</em><span class="ct" data-fit>'+esc(c)+'</span></div>':'<div class="cl tk'+(!fin&&i===cl.length-2?" dr":"")+'" style="--age:'+((fin?cl.length:cl.length-1)-i)+'"><em>'+(i+1)+'</em><span>'+esc(c)+'</span></div>').join("");
/* room settings, shown in the lobby before the host starts (identical for every player) */
const osetHtml=s=>{const t=(s&&s.set)||{},r=Number(t.r),sp=Number(t.sp);return '<p class="who oset" role="note">Room settings: <b>'+(isFinite(r)&&r>0?r:"")+'</b> rounds · new clue every <b>'+(isFinite(sp)&&sp>0?sp:"")+'s</b> · Teams <b>'+(t.teams?"on":"off")+'</b> · Guessing <b>'+(t.gmode==="sim"?"Simultaneous":"Live race")+'</b> · Wrong guess <b>'+(t.pen?"costs 1":"free")+'</b></p>'};
/* Client-side join QR (Item 3): the vendored MIT qrcode-generator (js/qrcode.js, global
   `qrcode`) is loaded on demand and renders the invite link to an inline SVG. If the library
   is missing or throws, qrSvg returns null and the lobby keeps just the code + copy link. */
function qrSvg(text){
 try{ if(typeof qrcode!=="function"||!text)return null;
  const q=qrcode(0,"M");q.addData(text);q.make();
  return q.createSvgTag({cellSize:4,margin:4,scalable:true,alt:"QR code for the room invite link",title:"Room invite"});
 }catch(e){return null}
}
function olQr(iu){const e=$("oqr");if(!e)return;const svg=qrSvg(iu);e.innerHTML=svg?'<p class="who">Scan to join</p>'+svg:"";e.hidden=!svg}
function olStatus(m){const e=$("ost");if(e)e.textContent=m||""}
let rejoins=0,WL=null;
function olRetry(){if(!OL||OL.host||OL.gone||OL.hgone||S.ph!=="ol")return;rejoins++;if(rejoins>3){olHostEnd("Lost the connection to the host.");return}olStatus("Connection lost. Rejoining ("+rejoins+"/3)...");const n=OL.nm,c=OL.code;setTimeout(()=>{if(OL&&!OL.host&&!OL.gone&&S.ph==="ol")olStart(false,n,c)},2000)}
async function keepAwake(){try{if("wakeLock" in navigator&&OL&&OL.host)WL=await navigator.wakeLock.request("screen")}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&OL&&OL.host)keepAwake()});
function olFail(m){if(OL)clearInterval(OL.iv);olCard('<h3>'+esc(m)+'</h3><button class="gh" id="lv" type="button">Back</button>');$("lv").onclick=olLeave}
/* the host left (or the link to it folded): keep the last scores on screen instead of a bare error */
function olHostEnd(m){if(!OL)return;const H=OL.H;clearInterval(OL.iv);OL.un.forEach(u=>{try{u()}catch(e){}});OL.hgone=1;
 const sc=(H&&H.sc?H.sc.slice():[]).sort((a,b)=>b[1]-a[1]);
 olCard('<h3>Host left</h3><p class="who">'+esc(m)+' The scores below are the last seen.</p>'+(sc.length?sc.map((x,k)=>'<div class="row'+(k?"":" top1")+'"><span><i class="rk">'+(k+1)+'</i>'+esc(x[0])+(x[2]===me()?" (you)":"")+'</span><b>'+x[1]+'</b></div>').join(""):"")+'<div class="r"><button class="gh" id="lv" type="button">Back</button></div>');
 const e=$("lv");if(e)e.onclick=olLeave}
function olLeave(){const wasHost=!!(OL&&OL.host);
 if(OL){clearInterval(OL.iv);OL.un.forEach(u=>{try{u()}catch(e){}})}
 const fin=()=>{try{R&&R.leave()}catch(e){}R=null;OL=null;HS=null;hubOpen=true;S={ph:"setup"};enter=true;draw()};
 if(wasHost&&R){try{R.presence({bye:1})}catch(e){}setTimeout(fin,400)}else fin()}
const me=()=>myKey(); /* the local player is identified by the stable per-tab id, not the transient peer id */
async function olStart(host,nm,code,retry){
OL={host,nm,code,k:0,un:[],sig:"",H:null,ps:[],last:"",hold:null,hgone:0};S={ph:"ol"};enter=true;
olCard('<h3>Connecting</h3><p class="who">Opening room '+esc(code.toUpperCase())+'</p>');
try{R=await RM.join("ykb-"+code,host);await R.presence({nm,at:Date.now(),pid:PID});if(!host)rejoins=0}catch(e){const c=e&&e.code;if(host&&c==="limit_reached"&&!retry){olStart(host,nm,genCode(),1);return}olFail(c==="not_found"?"No room with that code. Check it and try again.":"Could not open the room ("+(c||"error")+").");return}
if(host){keepAwake();HS={ph:"lobby",r:0,N:cfg.R,sh:0,clues:[],tl:0,res:null,sc:{},fb:{},subs:{},deck:[],idx:-1,ans:null,k:{},T:cfg.sp||15,at:Date.now(),gmode:cfg.og||"live",set:{r:cfg.R,sp:cfg.sp||15,teams:!!cfg.otm,gmode:cfg.og||"live",pen:!!cfg.pen}};OL.iv=setInterval(hostTick,1000)}
OL.un.push(R.onPeers(ch=>{if(!OL)return;OL.ps=ch.peers;
 if(!OL.host&&ch.peers.some(p=>p.presence&&p.presence.bye)){olHostEnd("The host left the room.");return}
 if(OL.host)hostSync();else{const h=ch.peers.filter(p=>p.kind==="viewer"&&!p.isMe&&p.presence.h).sort((a,b)=>a.presence.h.at-b.presence.h.at)[0];OL.H=h?h.presence.h:null}olRender()},e=>olFail("Connection lost ("+e.code+").")))}
const snap=()=>{const act=Object.keys(HS.sc).filter(id=>HS.sc[id].active);/* an unsolved clue keeps the answer private (it is not the round's end yet) */const res=HS.res?((HS.gmode==="sim"&&!HS.res.solved&&HS.res.sh<5)?Object.assign({},HS.res,{n:"",nat:"",ft:""}):HS.res):null;return {ph:HS.ph,r:HS.r,N:HS.N,sh:HS.sh,cl:HS.clues.slice(0,HS.sh),tl:HS.tl,T:HS.T,w:Math.max(1,6-HS.sh),res,sc:Object.entries(HS.sc).map(([id,x])=>[x.nm,x.s,id,x.tm]),fb:HS.fb,at:HS.at,gmode:HS.gmode,set:HS.set,nsub:act.filter(id=>HS.subs[id]).length,nact:act.length}};
function hostPub(){const j=JSON.stringify(snap());if(j===OL.last)return;OL.last=j;R.presence({h:JSON.parse(j)}).catch(()=>{})}
function hostSync(){
Object.keys(HS.sc).forEach(id=>{HS.sc[id].active=false});
HS.syncing=true; /* collect presence first: hostSub must not resolve mid-loop while
  players later in the list are still marked inactive (that ended 3+ player steps early). */
try{
OL.ps.filter(p=>p.kind==="viewer"&&p.presence.nm).forEach(p=>{
 const id=pKey(p);const nm=String(p.presence.nm).slice(0,14);
 if(!HS.sc[id])HS.sc[id]={nm,s:0,tm:null};
 HS.sc[id].nm=nm;HS.sc[id].active=true;
 const g=p.presence.g;
 if(!p.isMe&&g&&g.r===HS.r){
   if(HS.gmode==="sim"){if(g.sh===HS.sh)hostSub(id,g.t,g.k)}
   else if(g.k>(HS.k[id]||0)){HS.k[id]=g.k;hostGuess(id,g.t)}
 }});
}finally{HS.syncing=false}
hostPub();if(HS.gmode==="sim")maybeResolve()}
function hostGuess(id,text){
if(HS.ph!=="play"||HS.res||!HS.sc[id])return;const v=norm(String(text).slice(0,40));if(!v)return;const a=HS.ans;
if(hit(v,a)){const pts=Math.max(1,6-HS.sh)+tier(a);HS.sc[id].s+=pts;HS.res={n:a.n,nat:a.nat,ft:a.ft,by:HS.sc[id].nm,pts};HS.tl=5;HS.fb[id]=HS.k[id]+":1"}
else{if(HS.set.pen)HS.sc[id].s=Math.max(0,HS.sc[id].s-1);HS.fb[id]=HS.k[id]+":0"}
hostPub();olRender()}
/* simultaneous, host-authoritative: guests' sealed guesses are held in HS.subs (never published),
   the step resolves once — when every active player has submitted, or the timer runs out — and
   only then does HS.res carry anyone's guess to the other clients. */
function hostSub(id,text,k){
 if(!HS||HS.ph!=="play"||HS.gmode!=="sim"||HS.res)return;
 const cur=HS.subs[id];if(cur&&+cur.k&&+k&&+k<+cur.k)return; /* changed guess / duplicate re-send: keep the latest */
 HS.subs[id]={t:String(text||"").slice(0,40),k:+k||0};
 maybeResolve();hostPub();olRender()}
function maybeResolve(){
 if(!HS||HS.ph!=="play"||HS.gmode!=="sim"||HS.res||HS.syncing)return;
 const ids=Object.keys(HS.sc).filter(id=>HS.sc[id].active);
 if(ids.length&&ids.every(id=>HS.subs[id]))hostResolve()}
function hostResolve(){
 const a=HS.ans;if(!a)return;const all=[];let solved=false;
 Object.keys(HS.sc).forEach(id=>{
   const rec=HS.sc[id],sub=HS.subs[id];
   if(!rec.active&&!sub)return; /* players who left without locking in are not in this step */
   const t=sub?sub.t:"";
   let ok=false,pts=0;
   if(t&&hit(norm(t),a)){ok=true;pts=Math.max(1,6-HS.sh)+tier(a);rec.s+=pts;solved=true}
   else if(t&&HS.set.pen)rec.s=Math.max(0,rec.s-1);
   all.push({id:id,nm:rec.nm,t:t,ok:ok,pts:pts,tm:rec.tm});});
 const first=all.filter(x=>x.ok)[0];
 HS.res={n:a.n,nat:a.nat,ft:a.ft,solved:solved,all:all,sh:HS.sh,by:first?first.nm:"",pts:first?first.pts:0};
 HS.tl=5;HS.subs={};
 hostPub();olRender()}
function hostNext(){HS.idx++;if(HS.idx>=HS.deck.length){HS.ph="end";return}const a=HS.deck[HS.idx];HS.ans=a;HS.r=HS.idx+1;HS.clues=clues(a);HS.sh=1;HS.tl=HS.T;HS.res=null;HS.fb={};HS.subs={}}
function hostTick(){if(!HS||!OL||S.ph!=="ol")return;if(HS.ph==="play"){HS.tl--;if(HS.tl<=0){if(HS.gmode==="sim"){if(HS.res){if(HS.res.solved)hostNext();else if(HS.sh<5){HS.sh++;HS.tl=HS.T;HS.res=null;HS.subs={}}else hostNext()}else hostResolve()}else{if(HS.res)hostNext();else if(HS.sh<5){HS.sh++;HS.tl=HS.T}else{HS.res={n:HS.ans.n,nat:HS.ans.nat,ft:HS.ans.ft,by:"",pts:0};HS.tl=5}}}}hostPub();olRender()}
function hostStart(){const pool=P.filter(x=>inPool(x,cfg.pool));if(!pool.length){olStatus("No players match "+POOLNAME(cfg.pool)+". Pick another filter (or Everyone).");return}
 seed=cfg.rs?hs("kr"+cfg.rs):null;HS.deck=shuf(pool).slice(0,Math.min(HS.N,pool.length));seed=null;
 HS.N=HS.deck.length;HS.idx=-1;HS.gmode=cfg.og||"live";HS.set={r:HS.N,sp:HS.T,teams:!!cfg.otm,gmode:HS.gmode,pen:!!cfg.pen};OL.ec=0;
 Object.keys(HS.sc).sort().forEach((id,k)=>{HS.sc[id].s=0;HS.sc[id].tm=cfg.otm?k%2:null});
 HS.subs={};HS.ph="play";HS.at=Date.now();hostNext();hostPub();olRender();try{R.lock(true)}catch(e){}}
function olRender(){
if(!OL||!R||OL.gone||OL.hgone||S.ph!=="ol")return;const s=OL.host?snap():OL.H;
if(!s){olCard('<h3>Waiting for the host</h3><p class="who">Room '+esc(OL.code.toUpperCase())+'. If the host left, start a new room.</p><button class="gh" id="lv" type="button">Leave</button>');$("lv").onclick=olLeave;OL.sig="w";return}
const sim=s.ph==="play"&&s.gmode==="sim";
const sig=s.ph+":"+(s.ph==="play"?(s.r+(sim?":"+s.sh:"")):"");
if(sig!==OL.sig){OL.sig=sig;OL.nc=0;OL.rv=0;OL.cf=0;OL.fk=0;OL.simc=0;OL.hold=null;olBuild(s)}
olUpd(s)}
function olBuild(s){
const lv='<button class="gh" id="lv" type="button">Leave room</button>';
if(s.ph==="lobby"){const iu=location.origin+location.pathname+"?room="+OL.code;olCard('<h3>Room code</h3><div class="code" data-fit>'+esc(OL.code.toUpperCase())+'</div><p class="who" style="margin-top:0">Friends open this page, tap Online, and join with this code.</p>'+osetHtml(s)+'<div class="chips" id="opl"></div>'+(RSRC==="peer"?'<button class="gh" id="inv" type="button" style="margin-bottom:14px">Copy invite link</button><div class="oqr" id="oqr"></div>':"")+(OL.host?'<div class="r"><button class="btn" id="st2" type="button">Start game</button>'+lv+'</div>':'<p class="who">Waiting for the host to start.</p>'+lv));$("lv").onclick=olLeave;if(OL.host)$("st2").onclick=hostStart;if($("inv"))$("inv").onclick=()=>{if(navigator.share)navigator.share({title:"YouKnowBall",text:"Join my room",url:iu}).catch(()=>{});else cp($("inv"),iu)};if($("oqr")){const oc=OL.code;olQr(iu);qrReady().then(ok=>{if(ok&&OL&&OL.code===oc&&$("oqr")&&$("oqr").hidden)olQr(iu)})}return}
if(s.ph==="end"){if(OL&&!OL.ec){OL.ec=1;ST.g=(ST.g||0)+1;sv()}const teams=!!(s.set&&s.set.teams),L=s.sc.slice().sort((a,b)=>b[1]-a[1]);let ta=0,tb=0;if(teams)L.forEach(x=>{if(x[3]===0)ta+=x[1];else if(x[3]===1)tb+=x[1]});olCard('<h3>Full time</h3>'+L.map((x,k)=>'<div class="row'+(k?"":" top1")+'" style="animation-delay:'+k*40+'ms"><span><i class="rk">'+(k+1)+'</i>'+esc(x[0])+(x[2]===me()?" (you)":"")+'</span><b data-to="'+x[1]+'" data-from="0">'+x[1]+'</b></div>').join("")+(teams?'<p class="who">Team A <b>'+ta+'</b> and Team B <b>'+tb+'</b>'+(ta===tb?" \u2014 the teams tie.":". Team "+(ta>tb?"A":"B")+" wins.")+'</p>':"")+'<p class="who"><b>'+esc(L.length&&L[0][1]>0?L[0][0]:"Nobody")+'</b> takes it.</p><div class="r">'+(OL.host?'<button class="btn" id="ag2" type="button">Back to lobby</button>':"")+lv+'</div>');if(L.length&&L[0][1]>0)confetti();$("lv").onclick=olLeave;if(OL.host)$("ag2").onclick=()=>{HS.ph="lobby";hostPub();olRender();try{R.lock(false)}catch(e){}};return}
const sim=s.gmode==="sim";
olCard('<div class="hd bug"><span class="rd">Round <b id="orn"></b></span><span class="wp">Worth <b id="ow"></b></span>'+(sim?'<span class="osub" id="osub" role="status"></span>':"")+'<span id="ot" class="tn"></span></div><div class="stack" id="ocl"></div><div class="bar"><i id="otb"></i></div><div id="orv"></div><input id="og" aria-label="Your guess" placeholder="Type a name" autocomplete="off" autocapitalize="off"><div class="err" id="ofb"></div><div class="r"><button class="btn" id="ogb" type="button">'+(sim?"Lock in guess":"Guess")+'</button>'+lv+'</div><div class="strip" id="obw"><span class="strip-l">Live scores</span><div id="obd"></div></div>',"play olp");
$("lv").onclick=olLeave;$("ogb").onclick=olGuess;$("og").onkeydown=e=>{if(e.key==="Enter")olGuess()};if(!sim||!OL.hold)$("og").focus({preventScroll:true})}
function olGuess(){
if(!OL)return;const v=$("og").value.trim();if(!v)return;const s=OL.host?snap():OL.H;if(!s||s.res)return;
if(s.gmode==="sim"&&OL.hold)return; /* one sealed guess per clue step, until the reveal */
OL.k=Date.now();
if(s.gmode==="sim"){OL.hold=v.slice(0,40);$("og").value="";$("ofb").textContent="Locked in. Waiting for the others...";
 if(OL.host)hostSub(me(),v,OL.k);else R.presence({g:{r:s.r,sh:s.sh,t:v.slice(0,40),k:OL.k}}).catch(()=>{});
 if($("og")){$("og").disabled=true;$("ogb").disabled=true}
 return}
$("og").value="";$("ofb").textContent="Checking";
if(OL.host){HS.k[me()]=OL.k;hostGuess(me(),v)}else R.presence({g:{r:s.r,sh:s.sh,t:v.slice(0,40),k:OL.k}}).catch(()=>{})}
function olUpd(s){
if(s.ph==="lobby"){$("opl").innerHTML=s.sc.map(r=>'<span class="chip">'+(r[3]!=null?'<i class="tm">'+(r[3]?"B":"A")+'</i>':'')+esc(r[0])+(r[2]===me()?" (you)":"")+'</span>').join("");return}
if(s.ph!=="play")return;
const sim=s.gmode==="sim";
$("orn").textContent=s.r+" of "+s.N;$("ow").textContent=s.w+(s.w===1?" point":" points");$("ot").textContent=s.tl+"s";
if($("osub"))$("osub").textContent=s.nsub+"/"+s.nact+" locked in";
const bar=$("otb");bar.style.width=Math.max(0,s.tl/(s.res?5:s.T)*100)+"%";bar.parentNode.classList.toggle("lo",!s.res&&s.tl<=5);$("ot").classList.toggle("lo",!s.res&&s.tl<=5);
if(OL.nc!==s.cl.length){OL.nc=s.cl.length;say("Clue "+s.cl.length+". "+s.cl[s.cl.length-1]);$("ocl").innerHTML=oclHtml(s.cl,!!s.res);fit()}
if(s.res&&!OL.rv){OL.rv=1;const rp=P.find(x=>x.n===s.res.n);
 if(sim){const ok=s.res.all.filter(x=>x.ok),show=s.res.solved||s.res.sh>=5;
  say(ok.length?ok.map(x=>x.nm).join(", ")+" scored. The answer was "+s.res.n:"Nobody got it. Next clue.");
  $("ocl").innerHTML=oclHtml(s.cl,true);
  $("orv").innerHTML='<div class="rev'+(s.res.solved?"":" miss")+'"><div class="rv-main"><small>'+(ok.length?esc(ok.map(x=>x.nm).join(", "))+" solved clue "+s.res.sh:"Nobody got that one"+(s.res.sh<5?". Next clue.":""))+'</small>'+(show?'<h2 data-fit>'+spl(s.res.n)+'</h2><p>'+esc(s.res.nat)+', '+esc(s.res.ft)+'</p>':"")+'</div></div>'
   +'<p class="who">Everyone\'s guesses for clue '+s.res.sh+'</p><div class="simrev">'+s.res.all.map(x=>'<div class="row"><span>'+(x.tm!=null?'<i class="tm">'+(x.tm?"B":"A")+'</i>':'')+esc(x.nm)+(x.id===me()?" (you)":"")+'</span><b>'+(x.ok?"\u2713 ":"\u2717 ")+(x.t?esc(x.t):"no guess")+'</b></div>').join("")+'</div>'+(show&&rp?pcard(rp):"")}
 else{$("orv").innerHTML='<div class="rev'+(s.res.by?"":" miss")+'"><div class="rv-main"><small>'+(s.res.by?esc(s.res.by)+" scored "+s.res.pts:"Nobody got that one")+'</small><h2 data-fit>'+spl(s.res.n)+'</h2><p>'+esc(s.res.nat)+', '+esc(s.res.ft)+'</p></div><div class="pts">'+(s.res.by?'<span>+</span><b>'+s.res.pts+'</b>':'<b>0</b>')+'<em>pts</em></div></div>'+(rp?pcard(rp):"")}
 fit();$("og").disabled=true;$("ogb").disabled=true}
if(sim&&!s.res&&OL.hold&&$("ofb")){$("ofb").textContent='Locked in "'+OL.hold+'". Waiting for the others...';$("og").disabled=true;$("ogb").disabled=true}
if(!sim){const f=s.fb[me()];if(f){const q=f.split(":");if(+q[0]===OL.k){$("ofb").textContent=q[1]==="1"?"Correct":"Not quite";if(q[1]==="1"&&!OL.cf){OL.cf=1;const ck=s.at+":"+s.r;if(olCounted!==ck){olCounted=ck;bumpDist("o",s.cl.length)}beep(660,.15);buzz(VIB.solve);confetti();pulse("glow")}else if(q[1]==="0"&&OL.fk!==q[0]){OL.fk=q[0];cue("miss");buzz(VIB.bad);pulse("shake")}}}}
if(sim&&s.res&&!OL.simc){OL.simc=1;const mine=s.res.all.filter(x=>x.id===me())[0];
 if(mine&&mine.ok){const ck=s.at+":"+s.r;if(olCounted!==ck){olCounted=ck;bumpDist("o",s.res.sh)}beep(660,.15);buzz(VIB.solve);confetti();pulse("glow")}else if(mine&&mine.t){cue("miss");buzz(VIB.bad);pulse("shake")}}
flipList($("obd"),s.sc.slice().sort((a,b)=>b[1]-a[1]).map(x=>'<div class="row" data-k="'+esc(String(x[2]))+'"><span>'+(x[3]!=null?'<i class="tm">'+(x[3]?"B":"A")+'</i>':'')+esc(x[0])+(x[2]===me()?" (you)":"")+'</span><b data-to="'+x[1]+'">'+x[1]+'</b></div>').join(""))}

/* ---- Krillion (single device): seven open-answer prompts, fixed rarity tiers ----
   Daily draws the same seven prompts for everyone from a dated seed; Practice draws a
   fresh set and skips recently seen prompts. Answers come from the dated CC0 bank in
   js/krillion-data.js. Current-club facts are never read from that bank. */
const KPREVIEW=3,KANSWER=25,KMAX=700,KTL=["Tap-in","Close finish","Free kick","Panenka","Screamer","One in a krillion"];
let kriv=null,krReel=null,krReelTm=null,krReelFocus=false;
const krStop=()=>{clearInterval(kriv);kriv=null};
/* Full-screen finish reels: five shots plus Miss; Tap-in is shared by the 10 and 15 point tiers. */
const KREEL={10:"tap-in",15:"tap-in",30:"off-the-post",60:"screamer",85:"panenka",100:"top-bins"};
const krReelName=last=>"youknowball-"+(last&&last.ok?(KREEL[last.pts]||"tap-in"):"miss");
const krReelAllowed=()=>!cfg.low&&!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
function krSave(){try{const K=S&&S.kr;if(K&&K.phase!=="done"&&K.phase!=="all"){ST.rgk={v:1,kr:K}}else if(ST.rgk){ST.rgk=null}sv()}catch(e){}}
function krReelStop(){if(krReelTm){clearTimeout(krReelTm);krReelTm=null}const v=$("kvid");if(v){try{v.pause()}catch(e){}}}
function krReelSet(last){
 const ok=!!(last&&last.ok),t=ok?KD.tiers.indexOf(last.pts):-1;
 krReel={ok,pts:ok?last.pts:0,name:ok?(KFIN[t]||"FINISH"):"MISS",file:krReelName(last)};
 krReelFocus=false;
}
function krReelDone(){
 if(!krReel)return;
 krReelStop();krReel=null;krReelFocus=true;krRender();
}
const krMeter=pts=>{const i=KD?KD.tiers.indexOf(pts):-1;return '<span class="kmeter">'+KD.tiers.map((t,k)=>'<i'+(k<=i?' class="on"':"")+'></i>').join("")+'</span>'};
/* The persistent pitch: one SVG scene behind every Krillion screen. */
const KFIN=["TAP-IN","TAP-IN","OFF THE POST","SCREAMER","PANENKA","TOP BINS"];
const KTAG=["BALL IN","SQUARED","ARM'S OUT","TOP CORNER","UNDER THE KEEPER","NO LOOK"];
function krScene(){
 return '<div class="kstage" aria-hidden="true"><div class="kcrowd"></div><div class="kflood"></div>'
  +'<svg class="kscene" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice">'
  +'<rect class="kturf" x="0" y="0" width="400" height="200"/>'
  +'<path class="kplines" d="M0 150H400M40 200L120 104M360 200L280 104M120 104H280M200 104V200"/>'
  +'<g class="kgoal"><rect x="128" y="40" width="144" height="64"/><path class="knet" d="M128 52h144M128 64h144M128 76h144M128 88h144M144 40v64M160 40v64M176 40v64M192 40v64M208 40v64M224 40v64M240 40v64M256 40v64"/></g>'
  +'<g class="kkeeper"><rect class="kk-body" x="194" y="66" width="14" height="24" rx="2"/><circle class="kk-head" cx="201" cy="62" r="6"/><rect class="kk-arm" x="180" y="68" width="14" height="6"/><rect class="kk-arm" x="208" y="68" width="14" height="6"/><rect class="kk-leg" x="194" y="88" width="5" height="14"/><rect class="kk-leg" x="203" y="88" width="5" height="14"/></g>'
  +'<g class="kstriker"><rect class="ks-body" x="188" y="132" width="24" height="30" rx="2"/><circle class="ks-head" cx="200" cy="125" r="8"/><rect class="ks-arm" x="180" y="134" width="8" height="22"/><rect class="ks-arm" x="212" y="134" width="8" height="22"/><rect class="ks-leg" x="190" y="160" width="8" height="26"/><rect class="ks-leg" x="202" y="160" width="8" height="26"/></g>'
  +'<path class="kshot-trail" d="M200 158 Q258 18 272 34"/>'
  +'<circle class="kball" cx="200" cy="158" r="7"/><path class="kballmark" d="M197 155l6 0-2 5-4 0z"/>'
  +'<g class="kburst"><path d="M270 60l14-18M270 60l20-3M270 60l9 15M270 60l-3-20"/></g>'
  +'</svg></div>';
}
function krReelRender(){
 krReelStop();
 const r=krReel,base="media/krillion/"+r.file,V=VQ,sayTxt=r.ok?r.name+" finish. "+r.pts+" points.":"Miss. 0 points.";
 const label=r.ok?r.name+" finish, "+r.pts+" points":"Miss, 0 points";
 $("app").innerHTML='<div class="kreel" role="dialog" aria-modal="true" aria-label="'+esc(label)+'">'
  +'<video id="kvid" class="kreel-v" muted playsinline preload="auto" autoplay aria-hidden="true">'
  +'<source src="'+base+'.webm'+V+'" type="video/webm"><source src="'+base+'.mp4'+V+'" type="video/mp4"></video>'
  +'<div class="kreel-top" aria-hidden="true"><span class="kreel-brand">Krillion finish</span><strong class="kreel-finish"><b>'+esc(r.name)+'</b><i>'+(r.ok?"+"+r.pts:"0")+'</i></strong></div>'
  +'<div class="kreel-foot"><button class="kreel-skip" id="kskip" type="button">Skip finish</button><p class="kreel-hint">Tap anywhere, Enter or Space to skip</p></div></div>';
 const el=document.querySelector(".kreel"),v=$("kvid");
 el.onclick=krReelDone;
 v.onloadeddata=()=>{if(!krReel)return;v.classList.add("on");const p=v.play();if(p&&p.catch)p.catch(()=>krReelDone())};
 v.onended=krReelDone;v.onerror=krReelDone;
 v.querySelectorAll("source").forEach(s=>s.addEventListener("error",()=>setTimeout(()=>{if(krReel&&v.networkState===3)krReelDone()},0)));
 krReelTm=setTimeout(krReelDone,8000);
 say(sayTxt);
 $("kskip").focus({preventScroll:true});
}
function krHud(K){const done=K.ans.length;return '<div class="khud"><span><small>GOALS</small><b>'+K.ans.filter(a=>a.ok).length+'</b></span><span class="kprog"><small>PROMPT '+(K.i+1)+' OF 7</small><i>'+Array.from({length:7},(_,k)=>'<em class="'+(k<done?"on":"")+'"></em>').join("")+'</i></span><span><small>SCORE</small><b>'+K.total+'</b></span></div>'}
function krScope(p){return "Wikidata snapshot "+KD.snapshot+" · senior club career · fixed editorial tiers"}
const KODDS=[3,8,20,60,250,1000];
function krOdds(pts){return KODDS[KD.tiers.indexOf(pts)]||20}
function krRarity(pts,p){const i=KD.tiers.indexOf(pts),rarer=p.a.filter(a=>KD.tiers.indexOf(a[1])<i).length,total=p.a.length;return '<div class="krarity">'+krMeter(pts)+'<span>'+(rarer?("Rarer than "+rarer+" of "+total+" accepted answers"):"The most common answer in this bank")+' · '+KFIN[i]+'</span><span class="ksim">Model estimate: about 1 in '+krOdds(pts)+' would pick this tier (simulated, not survey data)</span></div>'}
function krPrompts(daily,dk){
 const seen=Array.isArray(ST.krseen)?ST.krseen.slice(-60):[];
 let pool=daily?KD.prompts:KD.prompts.filter(p=>seen.indexOf(p.id)<0);
 if(pool.length<14)pool=KD.prompts.slice();
 seed=daily?hs("kr"+dk+":"+(KD.snapshot||"")):null;
 const deck=shuf(pool).slice(0,7);
 seed=null;return deck;
}
function krStart(daily,dk){
 if(!KD){setErr("er","Krillion data is missing. Reload the page.");return}
 if(krReel){krReelStop();krReel=null}krReelFocus=false;
 const key=daily?(dk||dkey(new Date())):"";
 if(daily&&ST.kdaily&&ST.kdaily[key]){S={ph:"kr",kr:{daily:true,dk:key,phase:"done",saved:ST.kdaily[key]}};enter=true;draw();return}
 if(ST.rgk){
  if(!confirm("A Krillion dive is in progress. Start a new dive and discard the saved one?"))return;
  ST.rgk=null;sv()
 }
 clearInterval(kcdIv);
 const deck=krPrompts(daily,key);
 if(deck.length<7){setErr("er","Not enough Krillion prompts in the answer bank.");return}
 S={ph:"kr",kr:{daily,dk:key,deck,i:0,phase:"preview",tl:KPREVIEW,end:Date.now()+KPREVIEW*1000,tries:0,typed:"",picks:[],confirm:null,ans:[],total:0,msg:""}};
 krSave();enter=true;draw();krTimer();
}
function krTimer(){
 krStop();
 const K=S&&S.kr;
 if(!K||K.phase==="done"||K.phase==="result"||K.phase==="all")return;
 if(!Number.isFinite(K.end))K.end=Date.now()+Math.max(0,K.tl)*1000;
 kriv=setInterval(()=>{
  const K=S&&S.kr;
  if(!K||!S||S.ph!=="kr"||K.phase==="done"||K.phase==="result"||K.phase==="all"){krStop();return}
  K.tl=Math.max(0,(K.end-Date.now())/1000);
  const b=$("ktb"),l=$("kt");
  if(b)b.style.width=Math.max(0,K.tl/(K.phase==="preview"?KPREVIEW:KANSWER)*100)+"%";
  if(l)l.textContent=Math.ceil(K.tl)+"s";
  if(K.tl<=0){krStop();
   if(K.phase==="preview"){K.phase="answer";K.tl=KANSWER;K.end=Date.now()+KANSWER*1000;K.tries=0;K.typed="";krSave();krRender();krTimer()}
   else krResolve(-1,"Time's up")}
 },100);
}
const SHORT={
 "manchester united":["man utd","man united","manchester utd","utd","mun","man u","mufc","red devils"],
 "manchester city":["man city","mancity","mcfc","cityzens"],
 "real madrid":["real","rm","madrid","realmadrid","real madrid cf","los blancos","merengues"],
 "barcelona":["barca","fcb","fc barcelona","blaugrana","blaugranes","culers"],
 "atletico madrid":["atletico","atleti","atletico de madrid","colchoneros","madrid"],
 "chelsea":["cfc","chelsea fc","blues"],
 "arsenal":["afc","gunners","arsenal fc"],
 "liverpool":["lfc","liverpool fc","merseysiders","merseyside reds","reds"],
 "tottenham hotspur":["spurs","tottenham","thfc","coys","lilywhites"],
 "juventus":["juve","uve","juventus fc","bianconeri","old lady","vecchia signora"],
 "ac milan":["milan","acm","rossoneri"],
 "inter milan":["inter","internazionale","nerazzurri","fc inter","internazionale milano","inter milano"],
 "as roma":["roma","giallorossi","la lupa"],
 "ssc napoli":["napoli","partenopei"],
 "ss lazio":["lazio","biancocelesti","lazio roma"],
 "acf fiorentina":["fiorentina","ac fiorentina","viola","la viola"],
 "parma calcio 1913":["parma","parma calcio","parma fc","parma football club"],
 "genoa cfc":["genoa","grifone"],
 "u sampdoria":["samp","sampdoria","la samp"],
 "udinese calcio":["udinese","le zebrette"],
 "bologna 1909":["bologna","bologna fc"],
 "como 1907":["como","calcio como","como fc"],
 "bayern munich":["bayern","bayern munchen","fc bayern","fcb","bavarians"],
 "borussia dortmund":["dortmund","bvb","bvb 09","die borussen"],
 "bayer 04 leverkusen":["bayer leverkusen","leverkusen","bayer","werkself","die werkself","bayer 04","b04"],
 "schalke 04":["schalke","s04","fc schalke 04","die knappen"],
 "borussia monchengladbach":["gladbach","monchengladbach","borussia mg","die fohlen"],
 "vfb stuttgart":["stuttgart","vfb","die schwaben"],
 "vfl wolfsburg":["wolfsburg","vfl"],
 "sv werder bremen":["bremen","werder","werder bremen"],
 "hamburger sv":["hamburg","hsv","hamburger"],
 "eintracht frankfurt":["eintracht","frankfurt","sge"],
 "1 kaiserslautern":["kaiserslautern","fc kaiserslautern","fck"],
 "1 koln":["koln","fc koln","cologne"],
 "freiburg":["sc freiburg"],
 "hertha bsc":["hertha","hertha berlin","alte dame"],
 "tsg 1899 hoffenheim":["hoffenheim","tsg hoffenheim","tsg 1899 hoffenheim"],
 "1 fsv mainz 05":["mainz","mainz 05","fsv mainz 05"],
 "karlsruher":["karlsruhe","karlsruher sc"],
 "ajax":["afc ajax","ajax amsterdam","de godenzonen","amsterdam"],
 "psv eindhoven":["psv","philips","boeren"],
 "feyenoord rotterdam":["feyenoord","rotterdam"],
 "az alkmaar":["az","alkmaar"],
 "heerenveen":["sc heerenveen"],
 "groningen":["fc groningen"],
 "sbv vitesse":["vitesse","vitesse arnhem","vitesse arnheim"],
 "sparta rotterdam":["sparta","sparta r dam"],
 "brugge k v":["brugge","club brugge","club brugge kv"],
 "r s anderlecht":["anderlecht","rsc anderlecht"],
 "standard liege":["liege","standard de liege","standard luttich"],
 "k r genk":["genk","krc genk","racing genk"],
 "paris saint germain":["psg","paris","paris sg","paris st germain","parisians","les parisiens"],
 "as monaco":["monaco","asm","monaco fc"],
 "olympique marseille":["marseille","om","olympique de marseille","les phoceens"],
 "olympique lyonnais":["lyon","olympique lyon","ol","les gones"],
 "lille osc":["lille","losc","losc lille"],
 "ogc nice":["nice","les aiglons"],
 "stade rennais":["rennes","stade rennes","srfc"],
 "nantes":["fc nantes"],
 "girondins bordeaux":["bordeaux","girondins","girondins de bordeaux","girondins bordeaux"],
 "as saint etienne":["saint etienne","st etienne","asse","les verts"],
 "metz":["fc metz"],
 "aj auxerre":["auxerre","aja"],
 "le havre ac":["le havre","havre ac"],
 "montpellier herault sport":["montpellier","montpellier hsc","mhsc","montpellier herault"],
 "nimes olympique":["nimes","nimes olympique"],
 "stade brestois 29":["brest","stade brestois","brestois"],
 "en avant guingamp":["guingamp","eag"],
 "r lens":["lens","rc lens","r c lens"],
 "celtic":["celtic fc","bhoys","hoops","glasgow celtic"],
 "rangers":["rangers fc","gers","glasgow rangers"],
 "hibernian":["hibs","hibernian fc"],
 "porto":["fc porto","dragoes","dragons","futebol clube do porto","fcp"],
 "s l benfica":["benfica","sl benfica","benfica lisbon","aguias"],
 "sporting cp":["sporting","sporting lisbon","sporting portugal","sporting clube de portugal","leoes"],
 "s braga":["braga","sc braga"],
 "galatasaray s k":["galatasaray","galatasaray sk","gala","cimbom","aslanlar"],
 "fenerbahce istanbul":["fenerbahce","fener","fenerbahce sk","sari kanaryalar"],
 "besiktas j k":["besiktas","besiktas jk","bjk","kara kartallar","kartallar"],
 "istanbul basaksehir k":["basaksehir","ibfk","istanbul basaksehir","istanbul basaksehir fk"],
 "trabzonspor":["trabzon","trabzonspor"],
 "atletico river plate":["river plate","river","millonario","millonarios","club atletico river plate"],
 "atletico independiente":["independiente","ca independiente","club atletico independiente"],
 "atletico velez sarsfield":["velez","velez sarsfield","velez sarfield"],
 "estudiantes la plata":["estudiantes","estudiantes de la plata","pincharrata"],
 "atletico penarol":["penarol","club atletico penarol"],
 "social y deportivo colo colo":["colo colo","colo-colo","csd colo colo","el cacique"],
 "newell s old boys":["newells","newells old boys","newell s old boys","nob"],
 "clube regatas do flamengo":["flamengo","mengao","mengo","fla","flamengo rj","clube de regatas do flamengo","cr flamengo"],
 "fluminense":["flu","tricolor carioca","fluminense fc"],
 "clube atletico mineiro":["atletico mineiro","atletico mg","galo","cam"],
 "cruzeiro e":["cruzeiro","cruzeiro ec","raposa","raposas"],
 "s corinthians paulista":["corinthians","sport club corinthians paulista","sccp","timao","corinthians paulista"],
 "sao paulo":["sao paulo fc","spfc","tricolor paulista","sao paulo futebol clube"],
 "santos":["santos fc","peixe","alvinegro praiano"],
 "sociedade esportiva palmeiras":["palmeiras","se palmeiras","verdao"],
 "gremio fbpa":["gremio","tricolor gaucho","imortal"],
 "cr vasco da gama":["vasco","vasco da gama","vasco da gama rj","gigante da colina","cr vasco"],
 "botafogo r":["botafogo","botafogo fr","glorioso","fogao"],
 "s internacional":["internacional","sc internacional","inter de porto alegre","colorado"],
 "fortaleza e":["fortaleza","fortaleza ec"],
 "athletico paranaense":["athletico","athletico paranaense","atletico paranaense","furacao"],
 "la galaxy":["galaxy","la galaxy fc"],
 "inter miami":["miami","inter miami cf","herons"],
 "red bull new york":["new york red bulls","ny red bulls","rbny","red bulls"],
 "d united":["dc united","d c united","washington dc"],
 "al nassr":["nassr","al nassr fc"],
 "al hilal sfc":["al hilal","hilal"],
 "al ittihad":["ittihad","al ittihad fc"],
 "al ahli":["al ahli","al ahli fc","al ahli jeddah"],
 "al sadd sports":["al sadd","al sadd sc","al sadd sports club"],
 "vissel kobe":["kobe","vissel"],
 "shakhtar donetsk":["shakhtar","shakhtar donetsk","donetsk"],
 "dynamo kyiv":["dynamo kiev","dynamo kyiv","dinamo kyiv","dynamo"],
 "gnk dinamo zagreb":["dinamo zagreb","dinamo","gnk dinamo"],
 "hnk hajduk split":["hajduk","hajduk split"],
 "fk crvena zvezda":["crvena zvezda","red star","red star belgrade","zvezda"],
 "fk suduva":["suduva"],
 "malmo ff":["malmo","malmo ff"],
 "br ndby if":["brondby","brondby if"],
 "molde fk":["molde"],
 "lech poznan":["lech","lech poznan","poznan"],
 "gornik zabrze":["gornik","gornik zabrze","zabrze"],
 "spartak moscow":["spartak","spartak moskva","spartak moscow"],
 "pfc cska moscow":["cska moscow","cska moskva","pfc cska moscow"],
 "pfc cska sofia":["cska sofia","pfc cska sofia"],
 "zenit saint petersburg":["zenit","zenit st petersburg","zenit saint petersburg"],
 "dinamo moscow":["dinamo moscow","dynamo moscow"],
 "kairat":["fc kairat","kairat almaty"],
 "pyunik":["fc pyunik","pyunik yerevan"],
 "kuban krasnodar":["kuban","kuban krasnodar"],
 "anzhi makhachkala":["anzhi","anzhi makhachkala"],
 "neftchi baku pfc":["neftchi","neftchi baku","neftci baku"],
 "aek athens":["aek","aek athens","aek athens fc"],
 "olympiacos":["olympiakos","olympiacos fc","oly","thrylos"],
 "red bull salzburg":["salzburg","rb salzburg","fc red bull salzburg"],
 "lask linz":["lask","linz"],
 "basel":["fc basel"],
 "ac sparta prague":["sparta prague","sparta praha","ac sparta"],
 "real sociedad":["sociedad","la real","txuri urdin","txuriurdin","real sociedad de futbol"],
 "sevilla":["sevilla fc","fc sevilla","nervionenses","palanganas"],
 "valencia":["valencia cf","valencia club de futbol","los che"],
 "villarreal":["villarreal cf","yellow submarine","submarino amarillo","villarreal club de futbol"],
 "real zaragoza":["zaragoza","real saragossa"],
 "real valladolid":["valladolid","real valladolid cf"],
 "malaga":["malaga cf","fc malaga","malaga club de futbol"],
 "getafe":["getafe cf","getafe club de futbol"],
 "rayo vallecano":["rayo","vallecano"],
 "levante ud":["levante","granotes"],
 "cd leganes":["leganes"],
 "sd eibar":["eibar"],
 "rcd mallorca":["mallorca","real mallorca"],
 "rc celta vigo":["celta","celta vigo","rc celta","celeste","celestes"],
 "deportivo a coruna":["deportivo","deportivo la coruna","depor","superdepor"],
 "rcd espanyol barcelona":["espanyol","espanol","rcd espanyol","espanyol de barcelona","periquitos"],
 "leeds united":["leeds","lufc","whites"],
 "newcastle united":["newcastle","toon","magpies","geordies","nufc"],
 "west ham united":["west ham","hammers","irons"],
 "aston villa":["villa","villans","avfc"],
 "everton":["efc","everton fc","toffees"],
 "leicester city":["leicester","foxes","lcfc"],
 "southampton":["saints","soton"],
 "crystal palace":["palace","cpfc","glaziers"],
 "wolverhampton wanderers":["wolves","wolverhampton","wwfc"],
 "nottingham forest":["forest","nffc","tricky trees"],
 "west bromwich albion":["west brom","west bromwich","wba","baggies"],
 "derby county":["derby","rams"],
 "fulham":["fulham fc","ffc","cottagers"],
 "brentford":["brentford fc","bees"],
 "bournemouth":["afc bournemouth","cherries"],
 "watford":["watford fc","hornets"],
 "norwich city":["norwich","canaries"],
 "ipswich town":["ipswich","tractor boys"],
 "coventry city":["coventry","sky blues"],
 "birmingham city":["birmingham","bcfc"],
 "stoke city":["stoke","scfc","potters"],
 "bolton wanderers":["bolton","bwfc","trotters"],
 "blackburn rovers":["blackburn","rovers"],
 "middlesbrough":["boro","middlesbrough fc"],
 "queens park rangers":["qpr","queens park rangers"],
 "cardiff city":["cardiff","cardiff city fc","bluebirds"],
 "preston north end":["preston","preston north end"],
 "millwall":["millwall fc"],
 "wigan athletic":["wigan"],
 "sheffield united":["sheffield utd","blades"]
};
function krIndex(p){
 const m=new Map(),add=(k,i)=>{if(!k)return;const v=m.get(k);if(v){if(v.indexOf(i)<0)v.push(i)}else m.set(k,[i])};
 /* "Chelsea" must match "Chelsea F.C.", "Real Madrid" must match "Real Madrid Club de Fútbol". */
 const stop=new Set(["f","c","fc","afc","cf","sc","club","de","futbol","football","association","the"]);
 const core=k=>k.split(" ").filter(w=>!stop.has(w)).join(" ")||k;
 p.a.forEach((a,i)=>{
  const keys=[knorm(a[0]),...String(a[2]||"").split("|").map(knorm).filter(Boolean)];
  keys.forEach(k=>{if(!k)return;add(k,i);const c=core(k);if(c){add(c,i);(SHORT[c]||[]).forEach(s=>add(knorm(s),i))}})});
 return m;
}
function krExact(p,typed){
 const q=knorm(typed);if(!q)return -1;
 const idx=krIndex(p),one=v=>(v&&v.length===1)?v[0]:-1;
 if(idx.has(q))return one(idx.get(q));
 const words=q.split(" "),rev=words.slice().reverse().join(" ");
 if(idx.has(rev))return one(idx.get(rev)); /* "Bellingham Jude" */
 const last=words[words.length-1],first=words[0];
 if(words.length>1&&idx.has(last))return one(idx.get(last)); /* unambiguous surname */
 if(words.length>1&&first.length>=4&&idx.has(first))return one(idx.get(first));
 return -1;
}
function krMatchAll(p,typed){
 const q=knorm(typed);if(!q)return [];
 const idx=krIndex(p);
 const exact=krExact(p,typed);if(exact>=0)return [exact];
 const direct=idx.get(q);if(direct&&direct.length>1)return direct.slice(); /* shared nickname: let the player choose */
 const words=q.split(" "),rev=words.slice().reverse().join(" "),near=[],add=i=>{if(near.indexOf(i)<0)near.push(i)};
 const cand=new Set([q]);if(words.length>1)cand.add(rev);swaps(q).forEach(x=>cand.add(x));
 for(const k of idx.keys()){
  const lim=k.length>=9?2:k.length>=5?1:0;
  if(!lim||Math.abs(k.length-q.length)>lim)continue;
  for(const c of cand){if(lev(c,k)<=lim){idx.get(k).forEach(add);break}}
 }
 /* A typed prefix ("chel") suggests the full answer and still needs confirm. */
 if(!near.length&&q.length>=3){
  const pre=new Set();[...idx.keys()].filter(k=>k.indexOf(q)===0).forEach(k=>idx.get(k).forEach(i=>pre.add(i)));
  if(pre.size===1)add([...pre][0]);
 }
 return near;
}
function krMatch(p,typed){const m=krMatchAll(p,typed);return m.length===1?m[0]:-1}
function krShoot(){
 const K=S&&S.kr;if(!K||K.phase!=="answer")return;
 const el=$("kg"),v=(el&&el.value||"").trim();
 if(!v){setErr("ke","Type an answer first");el&&el.focus();return}
  const hits=krMatchAll(K.deck[K.i],v);
  if(!hits.length){K.confirm=null;K.tries++;setErr("ke","No match — try another name ("+K.tries+" tries).");cue("miss");buzz(VIB.bad);if(el){el.value=v;el.select()}return}
  if(hits.length>1){K.confirm=null;K.picks=hits;K.typed=v;setErr("ke","Several answers fit — choose one below.");krRender();return}
  if(krExact(K.deck[K.i],v)!==hits[0]){K.confirm={i:hits[0],name:K.deck[K.i].a[hits[0]][0],typed:v};K.typed=v;setErr("ke","");krRender();return}
  K.picks=[];K.confirm=null;krResolve(hits[0],v);
}
function krPass(){const K=S&&S.kr;if(K&&K.phase==="answer")K.confirm=null;krResolve(-1,"")}
function krResolve(i,typed){
 const K=S.kr,p=K.deck[K.i];krStop();
 const a=i>=0?p.a[i]:null,pts=a?a[1]:0;
 K.ans.push({q:p.q,id:p.id,ok:!!a,pts,name:a?a[0]:"",typed:typed||""});
 K.total+=pts;K.seenId=p.id;K.phase="result";
 K.msg=a?"+"+pts+" points · "+(KTL[KD.tiers.indexOf(pts)]||""):"0 points";
  K.resultAt=Date.now();
 if(a){beep(660,.15);buzz(VIB.solve);ST.kb=Math.max(ST.kb||0,K.total);sv()}
 if(krReelAllowed())krReelSet(K.ans[K.ans.length-1]);else krReel=null;
 krSave();krRender();
}
function krNext(){
 const K=S&&S.kr;if(!K)return;
 krReelFocus=false;
 (ST.krseen=Array.isArray(ST.krseen)?ST.krseen:[]).push(K.seenId||K.deck[K.i].id);
 if(ST.krseen.length>80)ST.krseen=ST.krseen.slice(-80);sv();
 K.i++;K.typed="";K.tries=0;K.msg="";K.picks=[];K.confirm=null;
 if(K.i>=K.deck.length){krFinish();return}
 K.phase="preview";K.tl=KPREVIEW;K.end=Date.now()+KPREVIEW*1000;krSave();krRender();krTimer();
}
function krLogRender(){
 const L=Array.isArray(ST.klog)?ST.klog:[],card=$("app");
 card.innerHTML='<div class="card narrow"><h3>Dive logbook</h3>'+(L.length?L.map(r=>'<details class="lgdx"><summary><b>'+esc(r.d)+'</b> · '+r.s+'/700 · '+r.g.filter(x=>x>0).length+'/7 goals</summary><div class="kgrid mini">'+r.g.map((x,k)=>'<span class="ktile'+((x>0)?" on":"")+'"><i>'+(k+1)+'</i><b>'+x+'</b></span>').join('')+'</div>'+(r.a||[]).map(a=>'<div class="krow tier'+a.pts+'"><span>'+esc(a.q)+'</span><b class="pt'+a.pts+'">'+a.pts+'</b><small>'+esc(a.typed||"—")+' → '+esc(a.name||"—")+'</small></div>').join('')+'</details>').join(''):'<p class="who">No dives logged yet. Play a daily or practice dive.</p>')+'<button class="btn" id="klbk" type="button" style="margin-top:16px">Back</button></div>';
 $("klbk").onclick=()=>{S={ph:"setup"};enter=true;draw()};
 post();
}

function krFinish(){
 krStop();
 const K=S.kr,saved={s:K.total,g:K.ans.map(a=>a.pts),log:K.ans.map(a=>({q:a.q,id:a.id,pts:a.pts}))};
  (ST.klog=Array.isArray(ST.klog)?ST.klog:[]).unshift({d:K.daily?K.dk:"practice",t:Date.now(),s:K.total,g:saved.g,a:K.ans.map(a=>({q:a.q,typed:a.typed,name:a.name,pts:a.pts}))});if(ST.klog.length>30)ST.klog.length=30;
 if(K.daily){ST.kdaily=ST.kdaily||{};ST.kdaily[K.dk]=saved}
 ST.kg=(ST.kg||0)+1;ST.g=(ST.g||0)+1;ST.kb=Math.max(ST.kb||0,K.total);if(ST.rgk)ST.rgk=null;sv();
 K.phase="done";K.saved=saved;krRender();
}
function krSetup(h){
 h+='<div class="stat" style="margin-top:0"><div><b>'+(ST.kb||0)+'</b><span>Best dive</span></div><div><b>'+(ST.kg||0)+'</b><span>Dives played</span></div></div>'
  +'<p class="who">Seven prompts. Read the scope, type one answer, and go rarer for bigger points — up to 100 per prompt, 700 total. Wrong tries are free while the clock runs; the first match locks that prompt.</p>'
+(showHub()?'':'<button class="btn" id="kd" type="button" style="width:100%">Play today\'s dive</button>')
+(showHub()?'':'<button class="gh" id="kp" type="button" style="width:100%;margin-top:8px">Practice dive</button>')
  +'<div class="opts" style="margin-top:14px"><label><input type="checkbox" id="o_snd"'+(cfg.snd?" checked":"")+'>Sound effects</label><label><input type="checkbox" id="o_hap"'+(cfg.hap?" checked":"")+'>Vibration</label></div>'
  +(!KD?'<p class="err" aria-live="polite">Krillion data is missing. Reload the page.</p>':"")+'</div>';
 $("app").innerHTML=h;
 wireHub();
 document.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>{cfg.mode=b.dataset.m;save();enter=true;setup();post()});
 document.querySelectorAll(".opts input").forEach(i=>i.onchange=()=>{cfg[i.id.slice(2)]=i.checked;save()});
 if($("kd"))$("kd").onclick=()=>krStart(true);if($("kp"))$("kp").onclick=()=>krStart(false);
}
let kcdIv=null;
function krClock(){const n=new Date(),m=new Date(n);m.setHours(24,0,0,0);const s=Math.max(0,Math.floor((m-n)/1000));return String(Math.floor(s/3600)).padStart(2,"0")+":"+String(Math.floor(s/60)%60).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
function krStoryImg(total,g){return cardImg("Krillion "+total,"7 prompts · "+g.filter(x=>x>0).length+" scored",x=>{
 x.fillStyle=CPAL.accent;x.font="700 46px "+CFONT;x.fillText("TOP BINZ FINISHES",70,420);
 g.forEach((v,k)=>{x.fillStyle=v>=85?CPAL.accent:v>=30?CPAL.accentSoft:CPAL.soft;x.fillRect(70+k*130,470,110,110);x.fillStyle=v>=85?CPAL.okInk:CPAL.ink;x.font="800 52px "+CFONT;x.fillText(String(v),84+k*130,542)});
 x.fillStyle=CPAL.mut;x.font="400 32px "+CFONT;x.fillText("Fixed editorial tiers — not player statistics",70,660)})}
function krFull(K){
 const g=K.saved?K.saved.g:[],total=(K.saved&&typeof K.saved.s==="number")?K.saved.s:(K.total||0),log=(K.saved&&K.saved.log)||K.ans||[];
 const best=Math.max.apply(null,g.concat([0])),bi=g.indexOf(best),scored=g.filter(x=>x>0).length;
 const badges=[];
 if(g.indexOf(100)>=0)badges.push("WORLDIE");
 if(scored===7)badges.push("PERFECT DIVE");
 let run=0;log.forEach(a=>{run=a.pts>0?run+1:0;if(run>=3&&badges.indexOf("HAT-TRICK")<0)badges.push("HAT-TRICK")});
 if(log.length&&log[0].pts>0)badges.push("FIRST TOUCH");
 if(g.indexOf(85)>=0)badges.push("DEEP CUT");
 const verdict=total>=500?"WORLD-CLASS DIVE":total>=300?"SOLID STRIKE":total>=100?"FINDING YOUR RANGE":"STILL WARMING UP";
 const legend=[["100","TOP BINS"],["85","PANENKA"],["60","SCREAMER"],["30","OFF THE POST"],["10-15","TAP-IN"],["0","MISS"]];
 const others=log.map((a,k)=>{const p=KD.prompts.find(x=>x.id===a.id),tier=KD.tiers.indexOf(a.pts),tot=p?p.a.length:0,n=p?Math.max(1,Math.round(tot*(1-tier/6))):1;return '<div class="krow"><span>'+(k+1)+'. '+esc(a.q)+'</span><b>'+a.pts+'</b><small>'+n+' of '+tot+' other accepted answers (modelled estimate) · '+(p?p.a.slice(0,4).map(x=>esc(x[0])).join(" · "):"")+'</small></div>'}).join("");
 return '<div class="card narrow end ksheet"><p class="kscheme">STRIKE #'+(ST.kg||1)+' SCHEME · SQUAD PLAYER</p>'
  +'<div class="ktotal">'+total+'<small>/ 700</small></div>'
  +'<div class="kgrid">'+g.map((x,k)=>'<span class="ktile'+(x>=85?" rare":x>=30?" mid":"")+'"><i>'+(k+1)+'</i><b>'+x+'</b></span>').join("")+'</div>'
  +'<p class="who">'+scored+' of 7 scored'+(bi>=0?' · hardest pick <b>'+best+'</b> on prompt '+(bi+1):"")+' · best dive <b>'+(ST.kb||0)+'</b></p>'
   +'<p class="kknow">YOUR BALL KNOWLEDGE IS <b>'+Math.round(total/700*100)+'%</b></p>'
  +(badges.length?'<div class="kbadges"><b>ACHIEVEMENTS</b><span>'+badges.map(x=>'<i>'+x+'</i>').join("")+'</span></div>':"")
  +'<div class="r"><button class="btn" id="ksh" type="button">Share score</button><button class="gh" id="kstory" type="button">Story card</button><button class="gh" id="klog2" type="button">Logbook</button><button class="gh" id="kagain" type="button">Play unlimited</button><button class="gh qt" type="button">Quit</button></div>'
  +(K.daily?'<div class="knextday"><b>DAY 2 TOMORROW</b><span id="kcd">'+krClock()+'</span><em>Be first tomorrow</em></div>':"")
  +'<h4>THE SHOTS · TOP BINZ FINISHES</h4><div class="klegend">'+legend.map(x=>'<span><b>'+x[0]+'</b>'+x[1]+'</span>').join("")+'</div>'
  +'<h4>THE VERDICT</h4><p class="who"><b>'+verdict+'</b></p>'
   +'<h4>YOUR BALL KNOWLEDGE</h4><div class="kknowbar" role="img" aria-label="'+(Math.round(total/700*100))+' percent of 700 points"><i style="width:'+Math.round(total/700*100)+'%"></i><b>'+Math.round(total/700*100)+'%</b></div><p class="who">Your score as a share of the 700 points available — not a comparison with other players.</p>'
   +'<h4>YOUR SEVEN SHOTS</h4><div class="kspread">'+g.map((x,k)=>'<i style="height:'+Math.max(5,Math.round(x/100*44))+'px" title="prompt '+(k+1)+': '+x+'"></i>').join("")+'</div><p class="who">Your seven tier scores — fixed editorial tiers, not player percentages.</p>'
  +'<h4>ANSWER MIX · MODELLED ESTIMATE</h4><p class="who">Simulated from the tier table — not a player survey.</p><div class="klog">'+others+'</div></div>';
}
function krReplayRow(share){
 return '<div class="kthumb"><span>REPLAY</span><span class="kthumb-btns"><button class="gh" id="kreplay" type="button">Replay finish</button>'+(share?'<button class="gh" id="kmini" type="button">Share card</button>':"")+'</span></div>';
}
function krRender(){
 const K=S&&S.kr;if(!K)return;
 if(krReel&&K.phase!=="result"){krReelStop();krReel=null}
  if(K.phase==="done"){
   document.body.dataset.ktier="";delete document.body.dataset.kv;
   const g=(K.saved&&K.saved.g)||[],total=(K.saved&&typeof K.saved.s==="number")?K.saved.s:(K.total||0);
   const link=location.origin+location.pathname+(K.daily?"?m=k&d="+K.dk:"?m=k");
   const txt="YouKnowBall Krillion · "+(K.daily?"Daily "+K.dk:"Practice")+"\n"+total+"/700\n"+g.map(x=>x>=60?"▓":x>0?"▒":"░").join("")+"\n"+link;
   $("app").innerHTML=krScene()+'<div class="kwrap kdone">'+krFull(K)+'</div>';
   $("ksh").onclick=()=>share(txt,$("ksh"));
   $("kstory").onclick=()=>addShot(krStoryImg(total,g));
    $("klog2").onclick=()=>{clearInterval(kcdIv);S={ph:"klog"};enter=true;draw()};
   $("kagain").onclick=()=>krStart(false);
   clearInterval(kcdIv);kcdIv=setInterval(()=>{const e=$("kcd");if(e)e.textContent=krClock()},1000);
   say("Full time. "+total+" of 700 points.");return
  }
 if(krReel){
  document.body.dataset.ktier="";delete document.body.dataset.kv;
  krReelRender();return
 }
 const p=K.deck[K.i],result=K.phase==="result",last=result&&K.ans.length?K.ans[K.ans.length-1]:null;
 delete document.body.dataset.kv;
 document.body.dataset.ktier=(result&&last&&last.ok)?String(last.pts):"";
 const kden=K.phase==="preview"?KPREVIEW:KANSWER,kw=K.phase==="result"?0:Math.max(0,K.tl/kden*100);
 const tier=last&&last.ok?KD.tiers.indexOf(last.pts):-1;
 const topnav='<div class="ktopnav" role="group" aria-label="Krillion settings"><button class="gh" id="kstats" type="button">Stats</button><button class="gh" id="ktheme" type="button">Theme</button><button class="gh" id="kcb" type="button">CB '+(cfg.cb?"on":"off")+'</button><button class="gh" id="klow" type="button">FX '+(cfg.low?"low":"full")+'</button><button class="gh" id="ksnd" type="button">Sound '+(cfg.snd?"on":"off")+'</button></div>';
 let h=krScene()+'<div class="kwrap kgame">'+topnav+krHud(K)+'<div class="kboard'+(result?" res":"")+'"'+(result?' tabindex="-1"':"")+(tier>=0?' data-tier="'+last.pts+'"':"")+'>'
   +'<div class="kprompt">'+esc(p.q)+'</div><p class="kscope">'+esc(krScope(p))+'</p>';
 if(result){
  if(last.ok){
   h+='<div class="kbig"><b>'+KFIN[tier]+'</b><span>+'+last.pts+'</span><em>'+KTAG[tier]+'</em></div>'
    +'<div class="kans">'+esc(last.name)+'</div>'+krRarity(last.pts,p)
    +krReplayRow(true)
    +'<button class="gh kallbtn" id="kall" type="button">See all answers and points</button>'+'<a class="gh rpt" href="'+reportHref("Krillion",p.q,last.typed)+'">Answer should count?</a>'
    +'<button class="btn" id="knx" type="button">'+(K.i===6?"See full time":"Next prompt")+' &raquo;</button><p class="kenter">or press Enter</p>'
  }else{
   h+='<div class="kbig miss"><b>MISS</b><span>0</span><em>wrong answer</em></div>'
    +'<div class="kans">'+esc(last.typed||"no answer")+'</div><p class="who">A fitting answer: <b>'+esc(p.a[0][0])+'</b>.</p>'
    +krReplayRow(false)
    +'<button class="gh kallbtn" id="kall" type="button">See all answers and points</button>'+'<a class="gh rpt" href="'+reportHref("Krillion",p.q,last.typed)+'">Answer should count?</a>'
    +'<button class="btn" id="knx" type="button">'+(K.i===6?"See full time":"Next prompt")+' &raquo;</button><p class="kenter">or press Enter</p>'
  }
 }
 if(K.phase==="all"){
   h+='<div class="kall"><h4>'+esc(p.q)+'</h4><p class="who">Every accepted answer and its fixed tier score.</p>'+p.a.map(a=>'<div class="krow tier'+a[1]+'"><span>'+esc(a[0])+'</span><b class="pt'+a[1]+'">'+a[1]+'</b></div>').join('')+'</div><button class="btn" id="kback" type="button">Back to result</button>';
  }
if(K.phase==="preview")h+='<div class="krbar"><i id="ktb" style="width:'+kw+'%"></i></div><p class="who">Read the scope — the answer clock opens next.</p><button class="btn" id="kstart" type="button">Start answering</button>'
 if(K.phase==="answer")h+='<div class="krbar"><i id="ktb" style="width:'+kw+'%"></i></div>'
   +'<div class="kinput"><input id="kg" aria-label="Your answer" placeholder="type an answer..." autocomplete="off" autocapitalize="off" value="'+esc(K.typed)+'"><button class="btn" id="kgo" type="button">Shoot</button></div>'
    +'<div class="err" aria-live="polite" id="ke"></div>'
    +(K.picks&&K.picks.length>1?pickHtml(K.picks.map(i=>({n:K.deck[K.i].a[i][0],sub:K.deck[K.i].a[i][1]+" pts"}))):"")
    +(K.confirm?'<div class="kconfirm" role="group" aria-label="Confirm correction"><p class="who">Did you mean <b>'+esc(K.confirm.name)+'</b>?</p><button class="btn" id="ky" type="button">Yes, shoot</button><button class="gh" id="kn" type="button">No, try again</button></div>':"")
    +'<p class="ktip">TIP: any answer that fits scores. Rarer answers score more, common ones are tap-ins.</p>'
   +'<button class="gh idk" id="kpass" type="button">I don\'t know · Skip</button>'
 h+='<button class="gh qt kquit" type="button">Quit</button></div></div>';
 $("app").innerHTML=h;
 if($("kall"))$("kall").onclick=()=>{K.phase="all";krRender()};
 if($("kback"))$("kback").onclick=()=>{K.phase="result";krRender()};
 if(result){
 $("knx").onclick=krNext;
   if($("kreplay"))$("kreplay").onclick=()=>{const last=K.ans[K.ans.length-1];if(!last)return;krReelSet(last);krRender()};
   if($("kmini"))$("kmini").onclick=()=>addShot(krStoryImg(K.total,K.ans.map(a=>a.pts)));
   if(krReelFocus){document.body.dataset.kv="1";const bd=document.querySelector(".kboard.res");if(bd){try{bd.focus({preventScroll:true})}catch(e){bd.focus()}}krReelFocus=false}
  }else if(krReelFocus)krReelFocus=false;
  $("kstats").onclick=()=>{krStop();clearInterval(kcdIv);BACK=S;S={ph:"st"};enter=true;draw()};
  $("ktheme").onclick=()=>setTheme(document.documentElement.dataset.theme!=="light");
  $("ksnd").onclick=()=>{cfg.snd=!cfg.snd;save();$("ksnd").textContent="Sound "+(cfg.snd?"on":"off")};
   $("kcb").onclick=()=>{cfg.cb=!cfg.cb;save();applyOpts();$("kcb").textContent="CB "+(cfg.cb?"on":"off")};
   $("klow").onclick=()=>{cfg.low=!cfg.low;save();applyOpts();$("klow").textContent="FX "+(cfg.low?"low":"full")};
 if(K.phase==="preview")$("kstart").onclick=()=>{krStop();K.phase="answer";K.tl=KANSWER;K.end=Date.now()+KANSWER*1000;K.tries=0;K.typed="";krSave();krRender();krTimer()};
 if(K.phase==="answer"){
   wirePicks(i=>{const pick=K.picks?K.picks[i]:-1,typed=K.typed;K.picks=[];if(pick>=0)krResolve(pick,typed)});
   if($("ky"))$("ky").onclick=()=>{const c=K.confirm;K.confirm=null;krResolve(c.i,c.typed)};
   if($("kn"))$("kn").onclick=()=>{K.confirm=null;K.typed="";K.tries++;setErr("ke","No match — try another name ("+K.tries+" tries).");krRender()};
  $("kgo").onclick=krShoot;$("kpass").onclick=krPass;
  $("kg").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();e.stopPropagation();krShoot()}};$("kg").focus({preventScroll:true});
 }
 if(K.phase!=="result")say(p.q);
}
document.addEventListener("keydown",e=>{
 if(krReel){
  if(e.key==="Enter"||e.key===" "||e.key==="Spacebar"||e.key==="Escape"){e.preventDefault();if(!e.repeat)krReelDone()}
  return;
 }
 const K=S&&S.kr;if(e.key==="Enter"&&!e.repeat&&K&&K.phase==="result"&&Date.now()-(K.resultAt||0)>600&&!(e.target.closest&&e.target.closest("a,button,input,select,textarea"))){e.preventDefault();krNext()}});
function setup(){setup0();if(cfg.mode==="d"){dailyCal();addArchive()}}
function dailyCal(){const card=$("app").querySelector(".card");if(!card)return;const now=new Date(),y=now.getFullYear(),m=now.getMonth(),first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate(),today=now.getDate();
let cells="";for(let i=0;i<first;i++)cells+='<span class="cd"></span>';
for(let d=1;d<=days;d++){const k=dkey(new Date(y,m,d)),pl=ST.daily[k],cls=d===today?" today":"";
  if(pl)cells+='<span class="cd ok'+cls+'" title="Played, '+pl.s+' pts">'+d+'</span>';else if(d<today)cells+='<span class="cd no'+cls+'">'+d+'</span>';else cells+='<span class="cd'+cls+'">'+d+'</span>'}
const box=document.createElement("div");box.className="dcal";box.innerHTML='<h3 style="margin:26px 0 12px">'+now.toLocaleDateString(undefined,{month:"long",year:"numeric"})+'</h3><div class="cdh"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div><div class="cgrid">'+cells+'</div><p class="who">Daily streak: <b>'+streak()+'</b>. Green days are played.</p>';card.appendChild(box)}
const dailyCount=()=>{const s=new Set();[ST.daily,ST.wd,ST.kdaily].forEach(o=>Object.keys(o||{}).forEach(k=>s.add(k)));return s.size};
function streak(){const has=k=>!!((ST.daily&&ST.daily[k])||(ST.wd&&ST.wd[k])||(ST.kdaily&&ST.kdaily[k]));let d=new Date();if(!has(dkey(d)))d.setDate(d.getDate()-1);let n=0;while(has(dkey(d))){n++;d.setDate(d.getDate()-1)}return n}
/* guess distribution: rounds solved at clue 1..5, per clue-based mode. One increment per solved
   round (called once on the correct-guess path); a replay of a played Daily never reaches play,
   so it cannot double count. Online counts your own correct round only. */
const DMODES=[["c","Classic"],["p","Career path"],["d","Daily"],["s","Solo"],["o","Online"]];
const distRow=m=>Array.isArray(ST.dist&&ST.dist[m])&&ST.dist[m].length===5?ST.dist[m]:[0,0,0,0,0];
function bumpDist(m,sh){if(!DMODES.some(d=>d[0]===m))return;const a=(ST.dist=ST.dist||{})[m]||(ST.dist[m]=[0,0,0,0,0]);a[Math.min(5,Math.max(1,sh|0))-1]++;sv()}
function distHtml(){
 const rows=DMODES.map(d=>[d[1],distRow(d[0])]);
 if(!rows.some(r=>r[1].some(n=>n)))return"";
 const mx=Math.max(1,...rows.map(r=>Math.max(...r[1])));
 return '<h3>Solved at clue</h3><div class="dist">'+rows.map(r=>'<div class="drow"><span class="dlab">'+r[0]+'</span><div class="dbars" role="img" aria-label="'+r[0]+" solved at "+r[1].map((n,i)=>"clue "+(i+1)+": "+n).join(", ")+'">'+r[1].map((n,i)=>'<span class="dbar"><em>'+ (i+1) +'</em><span class="dtrk"><i style="--w:'+(n?Math.max(8,Math.round(n/mx*100)):0)+'%"></i></span><b>'+n+'</b></span>').join("")+'</div></div>').join("")+'</div>'}

/* Achievements: a small local set derived from the stats already held in the existing `ykbs`
   object (ST). No second store: `ST.ach` only remembers *when* a badge was earned, and `ST.lg` /
   `ST.era` add tiny per-league / per-era solve counts. Every badge carries a text label and a
   written requirement (or a written "Earned <date>"), so meaning never depends on colour alone. */
const ACH=[
 ["first","First solve","Solve your first player"],
 ["comeback","Five-clue comeback","Solve a round on clue 5 or later"],
 ["streak5","On a roll","Win 5 turns in a row in one game"],
 ["wordle1","Wordle in one","Crack a Wordle on the first guess"],
 ["solved100","Century","Solve 100 players"],
 ["lgPL","Premier League master","Solve 5 Premier League players"],
 ["lgLL","La Liga master","Solve 5 La Liga players"],
 ["lgSA","Serie A master","Solve 5 Serie A players"],
 ["lgBL","Bundesliga master","Solve 5 Bundesliga players"],
 ["lgL1","Ligue 1 master","Solve 5 Ligue 1 players"],
 ["lgOT","Other-league master","Solve 5 players from outside the big five"],
 ["era","All-era explorer","Solve a player from every era on the team sheet"]];
const LGM={lgPL:"PL",lgLL:"LL",lgSA:"SA",lgBL:"BL",lgL1:"L1",lgOT:"OT"};
const achOn=id=>!!(ST.ach&&ST.ach[id]);
function achEarned(id){if(id==="first")return (ST.solved||0)>=1;
 if(id==="comeback")return DMODES.some(d=>distRow(d[0])[4]>0);
 if(id==="streak5")return (ST.best||0)>=5;
 if(id==="wordle1")return ST.w1===1||Object.values(ST.wd||{}).some(w=>w&&w.w===1);
 if(id==="solved100")return (ST.solved||0)>=100;
 if(id==="era")return ERAS.every(e=>((ST.era||{})[+e[0].slice(2)]||0)>0);
 return ((ST.lg||{})[LGM[id]]||0)>=5}
function achCheck(){ST.ach=ST.ach||{};const got=[];
 ACH.forEach(a=>{if(!ST.ach[a[0]]&&achEarned(a[0])){ST.ach[a[0]]=Date.now();got.push(a)}});
 if(!got.length)return;
 sv();beep(990,.2);toast("Badge earned: "+got.map(a=>a[1]).join(", "))}
const achEarnedCount=()=>ACH.filter(a=>achOn(a[0])).length;
function achList(){return '<h3 style="margin:24px 0 10px">Badges</h3><p class="who" style="margin:0 0 10px">'+achEarnedCount()+' of '+ACH.length+' earned on this device.</p><ul class="ach">'+ACH.map(a=>'<li'+(achOn(a[0])?' class="on"':"")+'><b>'+esc(a[1])+'</b><span>'+(achOn(a[0])?"Earned "+new Date(ST.ach[a[0]]).toLocaleDateString():(a[2]))+'</span></li>').join("")+'</ul>'}
/* word-wrap for the canvas card (measureText-based, so it can never overflow) */
function wrapTxt(x,txt,maxw){const out=[];let cur="";txt.split(" ").forEach(w=>{const t=cur?cur+" "+w:w;if(cur&&x.measureText(t).width>maxw){out.push(cur);cur=w}else cur=t});if(cur)out.push(cur);return out}
const profileText=()=>"YouKnowBall ⚽ my profile\nPlayers solved "+(ST.solved||0)+" · Games played "+(ST.g||0)+" · Best streak "+(ST.best||0)+"\nBadges "+achEarnedCount()+"/"+ACH.length+": "+(ACH.filter(a=>achOn(a[0])).map(a=>a[1]).join(", ")||"none yet")+"\n"+location.origin+location.pathname;
function profileImg(){const earned=ACH.filter(a=>achOn(a[0]));
 return cardImg("Player profile",(ST.solved||0)+" players solved · "+(ST.g||0)+" games played",x=>{
  const rows=[["Games played",ST.g||0],["Players solved",ST.solved||0],["Best streak in a game",ST.best||0],["Fastest solve",ST.fast?(ST.fast/1000).toFixed(1)+"s":"—"],["Daily streak",streak()],["Dailies played",dailyCount()]];
  x.font="600 38px "+CFONT;
  rows.forEach((r,i)=>{const y=432+i*84;x.fillStyle=CPAL.mut;x.fillText(r[0],70,y);x.fillStyle=CPAL.ink;x.textAlign="right";x.fillText(String(r[1]),1010,y);x.textAlign="left"});
  x.fillStyle=CPAL.accent;x.font="800 48px "+CFONT;x.fillText("BADGES "+earned.length+"/"+ACH.length,70,1046);
  x.fillStyle=CPAL.ink;x.font="600 32px "+CFONT;
  let y=1112;wrapTxt(x,earned.map(a=>a[1]).join(" · ")||"None yet — play a game to earn one",940).forEach(ln=>{if(y>1260)return;x.fillText(ln,70,y);y+=48})})}
/* share the profile: the canvas card when the device can draw one, otherwise the text summary
   (the image path is the same one the Daily/Grid/Wordle result cards use, so it degrades the same way) */
function shareProfile(btn){const c=profileImg();
 if(!c){toast("This device can't draw the card — sharing your profile as text");share(profileText(),btn);return}
 addShot(c)}

/* honest note about where player information comes from and when it was last refreshed.
   Current clubs are a point-in-time snapshot, so the date is shown rather than implied. */
function aboutData(){if(!DATA_DATE)return"";
 return '<p class="aboutd">Player profiles (nationality, position, birth year, clubs) were last checked against '+
 '<a href="https://www.wikidata.org/" target="_blank" rel="noopener noreferrer">Wikidata<span class="sr"> (opens in a new tab)</span></a> on '+
 '<b>'+esc(DATA_DATE)+'</b>. Current clubs are a snapshot and can change; birth years are cross-checked against English Wikipedia.</p>'}

/* resume: a serializable snapshot of an in-progress Classic / Career / Solo game, kept in the
   existing stats object (ST.rg inside ykbs). Versioned, and anything incompatible is dropped
   without a crash. Online is deliberately not resumable: the host owns the room's state. */
function rgSave(){try{
 if(!S||S.ph!=="play"||S.sim||RGM.indexOf(S.mode)<0||!S.deck||!S.deck.length||!S.pl||!S.pl.length)return;
 ST.rg={v:RGV,m:S.mode,dk:S.dk||null,deck:S.deck.map(p=>p.n),i:S.i,sh:S.sh,t:S.t,done:!!S.done,msg:S.msg||"",
  names:S.pl.map(x=>x.n),pl:S.pl.map(x=>x.s),cs:S.cs||null,res:S.res.slice(),run:S.run,last:S.last,hl:!!S.hl,
  pen:!!S.pen,ac:!!S.ac,teams:!!S.teams,T:S.T||0,solo:S.solo?{miss:S.solo.miss,endless:!!S.solo.endless}:null,
  seed:typeof seed==="number"?seed:null,ch:CH?CH.code:null,el:S.t0?Date.now()-S.t0:0,dl:S.dl||0};
 sv()}catch(e){}}
function rgClear(){try{if(ST.rg){ST.rg=null;sv()}}catch(e){}}
function rgQuit(){if(S&&RGM.indexOf(S.mode)>=0)rgClear();wsClear();ggClear();if(ST.rgk){ST.rgk=null;sv()}} /* quitting a resumable game abandons it */
function rgGet(){try{const r=ST.rg;
 if(!r||typeof r!=="object"){rgClear();return null}
 const ok=r.v===RGV&&RGM.indexOf(r.m)>=0&&Array.isArray(r.deck)&&r.deck.length>0&&
  Array.isArray(r.names)&&r.names.length>0&&Array.isArray(r.pl)&&r.pl.length===r.names.length&&
  r.pl.every(n=>typeof n==="number"&&isFinite(n))&&Array.isArray(r.res)&&r.res.every(x=>typeof x==="number")&&
  (r.cs==null||(Array.isArray(r.cs)&&r.cs.length===5&&r.cs.every(x=>typeof x==="string")))&&
  (r.done===undefined||typeof r.done==="boolean")&&(r.msg===undefined||typeof r.msg==="string")&&
  (r.solo==null||(typeof r.solo==="object"&&Number.isInteger(r.solo.miss)))&&
  Number.isInteger(r.i)&&r.i>=0&&r.i<r.deck.length&&Number.isInteger(r.sh)&&r.sh>=1&&r.sh<=5&&Number.isInteger(r.t)&&r.t>=0&&r.t<r.names.length;
 if(!ok){rgClear();return null}
 const by={};P.forEach(p=>by[p.n]=p);
 if(!r.deck.every(n=>by[n])){rgClear();return null}
 return Object.assign({},r,{by:by});
 }catch(e){rgClear();return null}}
function wsSave(){try{if(WS&&!WS.done){ST.rgw={v:1,key:WS.key||null,t:WS.t.n,g:WS.g.map(r=>r.p.n),won:!!WS.won};sv()}else if(ST.rgw){ST.rgw=null;sv()}}catch(e){}}
function wsClear(){if(ST.rgw){ST.rgw=null;sv()}}
function ggSave(){try{if(GS&&!GS.done){ST.rgg={v:1,rows:GS.rows,cols:GS.cols,f:GS.f.map(x=>x?x.n:null),used:GS.used.slice(),miss:GS.miss,d:GS.d,max:GS.max,hint:!!GS.hint,hl:GS.hl,hm:GS.hm,pool:GS.pool||"x"};sv()}else if(ST.rgg){ST.rgg=null;sv()}}catch(e){}}
function ggClear(){if(ST.rgg){ST.rgg=null;sv()}}
function wsResume(){const r=ST.rgw,t=r&&r.v===1&&P.find(p=>p.n===r.t);if(!t){wsClear();enter=true;draw();return}
 WS={key:r.key,t,g:[],pick:null,pickRaw:null,done:false,won:!!r.won,res:null};
 if(r.g!=null&&!Array.isArray(r.g)){wsClear();enter=true;draw();return}
 for(const n of r.g||[]){const p=P.find(x=>x.n===n);if(!p||WS.g.length>=6){wsClear();enter=true;draw();return}WS.g.push({p,c:wcmp(p,t)})}
 S={ph:"wd"};enter=true;draw()}
function ggResume(){const r=ST.rgg,by={};P.forEach(p=>by[p.n]=p);
 const isStr=x=>typeof x==="string";
 if(!r||r.v!==1||!Array.isArray(r.rows)||r.rows.length!==3||!r.rows.every(isStr)||!Array.isArray(r.cols)||r.cols.length!==3||!r.cols.every(isStr)||!Array.isArray(r.f)||r.f.length!==9||!r.f.every(n=>n==null||by[n])||(r.used!=null&&(!Array.isArray(r.used)||!r.used.every(isStr)))){ggClear();enter=true;draw();return}
 GS={rows:r.rows,cols:r.cols,f:r.f.map(n=>n?by[n]:null),used:Array.isArray(r.used)?r.used:[],pick:null,pickRaw:null,miss:r.miss||0,done:false,msg:"",d:r.d||"m",max:r.max||3,hint:!!r.hint,hl:r.hl||0,hm:r.hm||0,pool:typeof r.pool==="string"?r.pool:"x"};
 S={ph:"grid"};enter=true;draw()}
function krResume(){const r=ST.rgk,K=r&&r.kr,ph=["preview","answer","result"];
 const ok=r&&r.v===1&&K&&typeof K==="object"&&Array.isArray(K.deck)&&K.deck.length===7&&
  K.deck.every(p=>p&&typeof p.id==="string"&&typeof p.q==="string"&&Array.isArray(p.a)&&p.a.length)&&
  Number.isInteger(K.i)&&K.i>=0&&K.i<7&&ph.includes(K.phase)&&Array.isArray(K.ans)&&K.ans.length===K.i+(K.phase==="result"?1:0)&&
  K.ans.every(a=>a&&typeof a==="object"&&typeof a.pts==="number")&&
  (!K.daily||K.dk===dkey(new Date()));
 if(!ok){if(ST.rgk){ST.rgk=null;sv()}enter=true;draw();return}
 if(!Array.isArray(K.picks))K.picks=[];K.tries=K.tries||0;K.typed=K.typed||"";K.total=K.total||0;K.confirm=null;
 if(["preview","answer"].includes(K.phase)){
  if(!Number.isFinite(K.end))K.end=Date.now()+Math.max(0,+K.tl||0)*1000;
  K.tl=Math.max(0,(K.end-Date.now())/1000);
 }
 if(K.phase==="answer"&&K.tl<=0){K.tl=0;S={ph:"kr",kr:K};enter=true;draw();krResolve(-1,"Time's up");return}
 let dirty=false;
 if(K.phase==="preview"&&K.tl<=0){K.phase="answer";K.tl=KANSWER;K.end=Date.now()+KANSWER*1000;K.tries=0;K.typed="";dirty=true}
 S={ph:"kr",kr:K};enter=true;draw();if(dirty)krSave();if(["preview","answer"].includes(K.phase))krTimer()}
function rgBanner(){const parts=[],r=rgGet();
 if(r){const top=Math.max.apply(null,r.pl.concat([0]));
  parts.push('<section class="rgban" aria-label="Saved game"><span class="rg-t">Game in progress</span><b>'+esc(rgLab(r.m))+'</b><span class="rg-s">Round '+(r.i+1)+' of '+r.deck.length+' · '+(r.pl.length>1?"top ":"")+top+' pts</span><button class="btn" id="rgr" type="button">Resume</button><button class="gh" id="rgd" type="button">Discard</button></section>')}
 if(ST.rgw)parts.push('<section class="rgban" aria-label="Saved Wordle"><span class="rg-t">Game in progress</span><b>Wordle</b><span class="rg-s">'+(ST.rgw.key?"Daily "+esc(ST.rgw.key):"Random puzzle")+' · '+((ST.rgw.g||[]).length)+' guesses</span><button class="btn" id="rgrw" type="button">Resume</button><button class="gh" id="rgdw" type="button">Discard</button></section>');
 if(ST.rgg)parts.push('<section class="rgban" aria-label="Saved Grid"><span class="rg-t">Game in progress</span><b>Grid</b><span class="rg-s">'+(ST.rgg.f||[]).filter(Boolean).length+'/9 boxes</span><button class="btn" id="rgrg" type="button">Resume</button><button class="gh" id="rgdg" type="button">Discard</button></section>');
 const K=ST.rgk&&ST.rgk.v===1&&ST.rgk.kr;
 if(K&&typeof K==="object"&&Array.isArray(K.deck)&&K.deck.length===7&&Number.isInteger(K.i)&&K.i>=0&&K.i<7&&(!K.daily||K.dk===dkey(new Date())))parts.push('<section class="rgban" aria-label="Saved Krillion"><span class="rg-t">Game in progress</span><b>Krillion</b><span class="rg-s">'+(K.daily?"Daily "+esc(K.dk):"Practice")+' · prompt '+(K.i+1)+' of 7</span><button class="btn" id="rgrk" type="button">Resume</button><button class="gh" id="rgdk" type="button">Discard</button></section>');
 return parts.join("")}
/* Resume restarts the current round's countdown but keeps the elapsed time, so a paused round
   cannot set a fake "fastest solve". Rounds, scores, turn, clue index and the current round's
   five clues come from the snapshot; a seeded game also continues its own clue order. */
function rgResume(){const r=rgGet();if(!r){enter=true;draw();return}
 if(r.ch)CH={code:r.ch};
 seed=typeof r.seed==="number"?r.seed:null;
 S={ph:"play",mode:r.m,dk:r.dk,pl:r.names.map((n,k)=>({n:n,s:r.pl[k]})),deck:r.deck.map(n=>r.by[n]),
  i:r.i,sh:r.sh,t:r.t,done:!!r.done,msg:r.msg||"",err:"",last:typeof r.last==="number"?r.last:-1,hl:!!r.hl,
  cs:r.cs,res:r.res.slice(),run:r.run||0,t0:Date.now()-(r.el||0),pen:!!r.pen,ac:!!r.ac,teams:!!r.teams,
  T:r.T||0,dl:(r.T&&Number.isFinite(r.dl)&&r.dl>0)?r.dl:0,solo:r.solo||null};
 enter=true;draw()}
function rgDiscard(){rgClear();enter=true;draw()}
function addArchive(){const card=$("app").querySelector(".card");if(!card)return;const box=document.createElement("div");box.className="arch";box.innerHTML='<h3 style="margin:18px 0 8px">Previous days</h3><div class="chips" id="ar" style="margin:0"></div>';card.appendChild(box);const w=$("ar");for(let i=1;i<=7;i++){const d=new Date();d.setDate(d.getDate()-i);const k=dkey(d),done=ST.daily[k];const b=document.createElement("button");b.type="button";b.className="gh";b.textContent=d.toLocaleDateString(undefined,{month:"short",day:"numeric"})+(done?" ✓":"");b.onclick=()=>start("d",k);w.appendChild(b)}}
function wordleSetup(h){h+='<div class="step"><i>03</i>Kick off</div><div class="r"><button class="btn" id="go" type="button">Play today</button><button class="gh" id="rnd" type="button" style="flex:0 0 auto">Random puzzle</button></div><div class="arch" style="margin-top:6px"></div><div class="err" aria-live="polite" id="er"></div></div>';$("app").innerHTML=h;document.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>{cfg.mode=b.dataset.m;save();enter=true;setup();post()});$("go").onclick=()=>start("w");$("rnd").onclick=()=>start("w",null,true);const w=$("app").querySelector(".arch");for(let i=1;i<=7;i++){const d=new Date();d.setDate(d.getDate()-i);const k=dkey(d),b=document.createElement("button");b.type="button";b.className="gh";b.style.cssText="padding:8px 12px;font-size:14px;margin:4px 6px 4px 0";b.textContent=d.toLocaleDateString(undefined,{month:"short",day:"numeric"})+(ST.wd&&ST.wd[k]?" ✓":"");b.onclick=()=>start("w",k);w.appendChild(b)}}
let WS=null,GS=null;
const CPAL={bg:"#F3E7CF",ink:"#111A2C",mut:"#4F5A6E",accent:"#1B3BD6",accentSoft:"#DEE5FF",soft:"#FBF4E4",ok:"#0B6B45",okInk:"#FFFBF0",mid:"#F5B400",midInk:"#111A2C"};
const CFONT='"Bricolage Grotesque",system-ui,sans-serif';
function cardImg(title,sub,draw){const c=document.createElement("canvas");c.width=1080;c.height=1350;const x=c.getContext&&c.getContext("2d");if(!x)return null; /* canvas blocked: skip the share image */
  x.fillStyle=CPAL.bg;x.fillRect(0,0,1080,1350);x.fillStyle=CPAL.accent;x.fillRect(0,0,1080,18);
  x.fillStyle=CPAL.accent;x.font="700 34px "+CFONT;x.fillText("YOUKNOWBALL",70,140);
  x.fillStyle=CPAL.ink;x.font="800 62px "+CFONT;x.fillText(title,70,252);
  x.fillStyle=CPAL.mut;x.font="400 34px "+CFONT;x.fillText(sub,70,318);
  draw(x);x.fillStyle=CPAL.mut;x.font="700 28px "+CFONT;x.fillText("YouKnowBall",70,1316);return c}
function dailyImg(d,k){return cardImg("Daily "+k,"Score "+d.s+(d.g?"":""),x=>{x.fillStyle=CPAL.ink;x.font="600 38px "+CFONT;d.g.split("\n").slice(0,12).forEach((ln,i)=>x.fillText(ln,70,420+i*66))})}
function addShot(c){const card=$("app").querySelector(".card");if(!c||!card)return;const box=document.createElement("div");box.className="shot";const url=c.toDataURL("image/png");
  box.innerHTML='<p class="who">Your result card</p><img alt="Result card" src="'+url+'"><div class="r"><button class="gh" id="shr" type="button">Share</button></div>';card.appendChild(box);
  $("shr").onclick=()=>c.toBlob(b=>{const f=new File([b],"youknowball.png",{type:"image/png"});if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f],title:"YouKnowBall"}).catch(()=>{});else toast("Long-press the image to save it")})}
function wcmp(g,t){const sh=g.cl.split(", ").some(c=>t.cl.split(", ").includes(c));const d=(+t.yr)-(+g.yr),a=Math.abs(d);return[{l:LGL[g.lg]||g.lg,k:g.lg,s:g.lg===t.lg?"ok":"no"},{l:g.nat,s:g.nat===t.nat?"ok":"no"},{l:g.pos,s:g.pos===t.pos?"ok":"no"},{l:sh?"Shared club":"No club",s:sh?"ok":"no"},{l:g.yr+(d===0?"":d>0?" ↑":" ↓"),s:a===0?"ok":a<=3?"mid":"no"}]}
function wordleStart(dk,rand){ST.wd=ST.wd||{};wsClear();
 const key=rand?null:(dk||dkey(new Date()));
 /* seeded target: daily/archived = the date (offline-reproducible); a random puzzle while a challenge is armed = the challenge seed; else random */
 const sd=key?hs(String(key)+"w"):CH?hs(chSeedCode()):null;seed=sd;const tgt=shuf(P)[0];seed=null;
 const played=key&&ST.wd[key];WS={key,t:tgt,g:[],pick:null,pickRaw:null,done:!!played,won:!!(played&&played.w>0),res:played||null};S={ph:"wd"};if(!WS.done)wsSave();enter=true;draw()}
function wordlePlay(p){if(WS.g.some(r=>r.p===p)){setErr("er","You already tried them");return}WS.g.push({p,c:wcmp(p,WS.t)});if(p===WS.t){WS.won=true;WS.done=true;buzz(VIB.solve)}else if(WS.g.length>=6){WS.done=true}if(WS.done){wordleEnd()}else{wsSave();draw()}}
function wordleGuess(){const v=norm($("wg").value);if(!v){setErr("er","Type a player first");return}const ms=matchPlayers(v);if(!ms.length){setErr("er","Not in the player list");return}if(ms.length>1){WS.pickRaw=ms;WS.pick=ms.map(asPick);draw();return}wordlePlay(ms[0])}

function wordleRender(){if(WS.done){wordleEnd();return}const rows=WS.g.map((r,i)=>'<div class="wr'+(i===WS.g.length-1?" nw":"")+'"><span class="wn">'+esc(r.p.n)+'</span>'+r.c.map(x=>'<span class="wc '+x.s+'">'+(x.h||esc(String(x.l)))+'</span>').join("")+'</div>').join("")+Array(6-WS.g.length).fill('<div class="wr empty"><span class="wn"></span>'+'<span class="wc"></span>'.repeat(5)+'</div>').join("");const left=6-WS.g.length;$("app").innerHTML='<div class="card mid">'+chBanner()+'<div class="hd"><span>'+(WS.key?"Daily "+WS.key:"Random puzzle")+'</span><span>'+left+' tries left</span></div><div class="wh"><span></span><span>League</span><span>Nation</span><span>Position</span><span>Club</span><span>Born</span></div>'+rows+'<input id="wg" spellcheck="false" placeholder="Type a player" aria-label="Your guess" autocomplete="off" autocapitalize="off" style="margin-top:12px"><div class="err" aria-live="polite" id="er"></div>'+(WS.pick?pickHtml(WS.pick):"")+'<div class="r" style="margin-top:12px"><button class="btn" id="wgb" type="button">Guess</button><button class="gh" id="wgq" type="button">Give up</button><button class="gh qt" type="button">Quit</button></div></div>';post();$("wgb").onclick=wordleGuess;$("wgq").onclick=()=>{WS.done=true;wordleEnd()};$("wg").onkeydown=e=>{if(e.key==="Enter")wordleGuess()};$("wg").focus({preventScroll:true});wirePicks(i=>{const p=WS.pickRaw[i];WS.pick=null;WS.pickRaw=null;wordlePlay(p)});}
function wordleImg(){const cols={ok:CPAL.ok,mid:CPAL.mid,no:CPAL.soft},lab=["League","Nation","Position","Club","Born"];
  return cardImg(WS.key?"Daily "+WS.key:"Random puzzle",WS.won?"Got it in "+WS.g.length+(WS.g.length===1?" try":" tries"):"Out of tries",x=>{
    const top=400,cw=180,gap=12,left=70;lab.forEach((l,i)=>{x.fillStyle=CPAL.mut;x.font="700 26px "+CFONT;x.fillText(l.toUpperCase(),left+i*(cw+gap)+8,top)});
    for(let r=0;r<6;r++){const g=WS.g[r],y=top+44+r*136;
      if(g){x.fillStyle=CPAL.ink;x.font="700 34px "+CFONT;x.fillText(g.p.n.toUpperCase().slice(0,30),left,y)}
      for(let c=0;c<5;c++){const st=g?g.c[c].s:"",xx=left+c*(cw+gap),yy=y+20;x.fillStyle=g?cols[st]:CPAL.soft;x.fillRect(xx,yy,cw,76);
        if(g){x.fillStyle=st==="mid"?CPAL.midInk:st==="ok"?CPAL.okInk:CPAL.ink;x.font="700 26px "+CFONT;x.textAlign="center";x.fillText(String(g.c[c].k||g.c[c].l).slice(0,12),xx+cw/2,yy+48);x.textAlign="left"}}}})}
function wordleEnd(){wsClear();if(!WS.res&&!WS.counted){WS.counted=1;ST.g=(ST.g||0)+1}const t=WS.t,n=WS.res?WS.res.w:WS.g.length,won=WS.res?WS.res.w>0:WS.won;const grid=WS.res?WS.res.g:WS.g.map(r=>r.c.map(x=>x.s==="ok"?"🟩":x.s==="mid"?"🟨":"⬛").join("")).join("\n");if(won&&n===1)ST.w1=1;if(WS.key&&!WS.res){ST.wd=ST.wd||{};ST.wd[WS.key]={w:won?n:0,g:grid};ST.ls=Math.max(ST.ls||0,streak());sv()}achCheck()
$("app").innerHTML='<div class="card narrow"><div class="rev"><div class="rv-main"><small>'+(won?"Got it in "+n+(n===1?" try":" tries"):"Out of tries")+'</small><h2 data-fit>'+spl(t.n)+'</h2><p>'+esc(t.nat)+', '+esc(t.pos)+', '+esc(t.cl)+'</p></div></div>'+pcard(t)+'<pre class="gridp">'+esc(grid)+'</pre>'+reportBtn("Wordle","Who is this player?",WS.g.length?WS.g[WS.g.length-1].p.n:"")+'<div class="r"><button class="btn" id="cpw" type="button">Share result</button><button class="gh" id="bkw" type="button">Back</button></div></div>';addShot(wordleImg());post();$("cpw").onclick=()=>share("YouKnowBall ⚽ Wordle — "+(won?n:"X")+"/6 "+(WS.key?"daily "+WS.key:"random puzzle")+"\n"+grid+"\n"+(WS.key?location.origin+location.pathname+"?m=w&d="+WS.key:rematchLink("w")),$("cpw"));$("bkw").onclick=()=>{hubOpen=true;S={ph:"setup"};enter=true;draw()}}
const GDIFF={e:{minClub:15,min:3,one:0},m:{minClub:8,min:2,one:0},h:{minClub:4,min:1,one:3}},LOOSE={minClub:4,min:1,one:0};
function gridGen(d,pool){
  const lv=GDIFF[d]||GDIFF.m,cnt={},cc={};
  const inSet=P.filter(p=>inPool(p,pool||"x"));
  inSet.forEach(p=>p.cl.split(", ").forEach(c=>{cnt[c]=(cnt[c]||0)+1;cc[c+"|"+p.nat]=(cc[c+"|"+p.nat]||0)+1}));
  const nats=[...new Set(inSet.map(p=>p.nat))];
  const tryLv=l=>{const clubs=Object.keys(cnt).filter(c=>cnt[c]>=l.minClub);
    for(let k=0;k<3000;k++){const rows=shuf(clubs).slice(0,3);if(rows.length<3)return null;
      const ok=nats.filter(n=>rows.every(r=>(cc[r+"|"+n]||0)>=l.min));if(ok.length<3)continue;
      const cols=shuf(ok).slice(0,3);
      if(l.one){let ones=0;rows.forEach(r=>cols.forEach(c=>{if(cc[r+"|"+c]===1)ones++}));if(ones<l.one)continue}
      return{rows,cols}}return null};
  let g=tryLv(lv);if(g)return g;
  for(const l of d==="e"?[GDIFF.m,LOOSE]:[LOOSE]){g=tryLv(l);if(g){g.relaxed=true;return g}}
  return null}
function gridStart(){ggClear();seed=CH?hs(chSeedCode()):null;const g=gridGen(cfg.gd,cfg.pool);seed=null;if(!g){S={ph:"setup"};draw();setErr("er","No grid fits this difficulty and pool. Try Medium or Everyone.");return}GS={rows:g.rows,cols:g.cols,f:Array(9).fill(null),used:[],pick:null,pickRaw:null,miss:0,done:false,msg:g.relaxed?"Not enough players for that difficulty and pool, so this grid is a little easier.":"",d:cfg.gd||"m",max:cfg.gs||3,hint:!!cfg.gh,hl:({e:5,m:3,h:2})[cfg.gd||"m"],hm:0,pool:cfg.pool||"x"};S={ph:"grid"};enter=true;draw()}
function gridSetup(h){const d=cfg.gd||"m";
h+='<div class="r">'+opt("gd","Difficulty",[["e","Easy"],["m","Medium"],["h","Hard"]],d)+opt("gs","Strikes",[[3,"3 strikes"],[5,"5 strikes"],[99,"No strikes (practice)"]],cfg.gs||3)+opt("gp","Players",[["x","Everyone"],["0","Current stars"],["1","Legends"]],["x","0","1"].includes(cfg.pool)?cfg.pool:"x")+'</div><p class="who" id="gdesc">'+GDD[d]+'</p><div class="opts"><label><input type="checkbox" id="o_gh"'+(cfg.gh?" checked":"")+'>Show how many players fit each box</label><label><input type="checkbox" id="o_hap"'+(cfg.hap?" checked":"")+'>Vibration</label></div><div class="step"><i>03</i>Kick off</div><div class="r"><button class="btn" id="go" type="button">Start grid</button><button class="gh" id="gbst" type="button" style="flex:0 0 auto">Best: '+gbest(d)+'/9</button></div><div class="err" aria-live="polite" id="er"></div></div>';
$("app").innerHTML=h;
 wireHub();
document.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>{cfg.mode=b.dataset.m;save();enter=true;setup();post()});
$("gd").onchange=()=>{const v=$("gd").value;$("gdesc").textContent=GDD[v];$("gbst").textContent="Best: "+gbest(v)+"/9"};
$("go").onclick=()=>{cfg.gd=$("gd").value;cfg.gs=+$("gs").value;cfg.pool=$("gp").value;cfg.gh=$("o_gh").checked;if($("o_hap"))cfg.hap=$("o_hap").checked;save();start("g")}}

function gridRender(){if(GS.done){gridEnd();return}ggSave();const gpool=GS.pool||"x",fit=i=>P.filter(p=>inPool(p,gpool)&&p.cl.split(", ").includes(GS.rows[Math.floor(i/3)])&&p.nat===GS.cols[i%3]).length;const cell=i=>GS.f[i]?'<div class="gc on">'+esc(GS.f[i].n.split(" ").pop())+'</div>':'<div class="gc">'+(GS.hint?'<span>?</span><small>'+fit(i)+' fit</small>':'?')+'</div>';let rows='<div class="gh3"><span></span>'+GS.cols.map(c=>'<span class="gl" data-fit>'+esc(c)+'</span>').join("")+'</div>';for(let r=0;r<3;r++)rows+='<div class="gh3"><span class="gl" data-fit>'+esc(GS.rows[r])+'</span>'+[0,1,2].map(c=>cell(r*3+c)).join("")+'</div>';const n=GS.f.filter(Boolean).length;$("app").innerHTML='<div class="card mid">'+chBanner()+'<div class="hd"><span>Boxes <b>'+n+'</b>/9 <span class="badge'+(GS.d==="h"?" h":"")+'">'+GDN[GS.d||"m"]+'</span></span><span class="stk">'+(GS.max>=99?"Practice, no strikes":'<b>'+(GS.max-GS.miss)+'</b> strikes left')+'</span></div>'+rows+'<p class="who" style="font-size:13px">Name a player who fits a box. They fill the first open box they match.</p><input id="gq" placeholder="Type a player" aria-label="Your guess" autocomplete="off" autocapitalize="off" spellcheck="false" style="margin-top:12px"><div class="err'+(GS.hm?" okm":"")+'" aria-live="polite" id="er">'+esc(GS.msg||"")+'</div>'+(GS.pick?pickHtml(GS.pick):"")+'<div class="r" style="margin-top:12px"><button class="btn" id="gqb" type="button">Place</button><button class="gh" id="ghint" type="button"'+(GS.max<99&&GS.hl<=0?" disabled":"")+'>Hint ('+(GS.max>=99?"&infin;":GS.hl)+')</button><button class="gh" id="gnew" type="button">New grid</button><button class="gh qt" type="button">Quit</button></div></div>';post();$("gqb").onclick=gridGuess;$("gq").onkeydown=e=>{if(e.key==="Enter")gridGuess()};$("gnew").onclick=()=>gridStart();$("ghint").onclick=gridHint;$("gq").focus({preventScroll:true});wirePicks(i=>{const p=GS.pickRaw[i];GS.pick=null;GS.pickRaw=null;gridPlay(p)});}
function gridHint(){if(GS.max<99&&GS.hl<=0)return;
  const opts=[];for(let i=0;i<9;i++){if(GS.f[i])continue;const ps=P.filter(p=>inPool(p,GS.pool||"x")&&!GS.used.includes(p.n)&&p.cl.split(", ").includes(GS.rows[Math.floor(i/3)])&&p.nat===GS.cols[i%3]);if(ps.length)opts.push([i,ps])}
  GS.hm=1;
  if(!opts.length){GS.msg="No hint available: every player who fits an open box is already used.";draw();return}
  const[i,ps]=opts[Math.floor(Math.random()*opts.length)],p=ps[Math.floor(Math.random()*ps.length)];
  if(GS.max<99)GS.hl--;
  GS.msg="Hint: "+GS.rows[Math.floor(i/3)]+" + "+GS.cols[i%3]+" fits "+p.ini+" (surname has "+p.n.split(" ").pop().replace(/[^A-Za-z]/g,"").length+" letters)";draw()}
function gridGuess(){const v=norm($("gq").value);if(!v)return;GS.hm=0;const ms=matchPlayers(v);if(!ms.length){GS.msg="Not in the player list";draw();return}if(ms.length>1){GS.pickRaw=ms;GS.pick=ms.map(asPick);draw();return}gridPlay(ms[0])}
function gridPlay(p){if(!inPool(p,GS.pool||"x")){GS.msg=p.n+" is not in "+POOLNAME(GS.pool||"x")+". No strike.";draw();return}if(GS.used.includes(p.n)){GS.msg=p.n+" is already used";draw();return}const idx=GS.f.findIndex((x,i)=>!x&&p.cl.split(", ").includes(GS.rows[Math.floor(i/3)])&&p.nat===GS.cols[i%3]);if(idx<0&&GS.f.some((x,i)=>x&&p.cl.split(", ").includes(GS.rows[Math.floor(i/3)])&&p.nat===GS.cols[i%3])){GS.msg=p.n+" fits a box that is already filled. No strike.";draw();return}
GS.used.push(p.n);if(idx<0){S.fx="shake";buzz(VIB.bad);if(GS.max<99)GS.miss++;GS.msg="No open box fits "+p.n+(GS.max<99?". Strike "+GS.miss+"/"+GS.max:". No strikes in practice.");if(GS.max<99&&GS.miss>=GS.max){GS.done=true}draw();return}GS.f[idx]=p;buzz(VIB.good);GS.msg="";if(GS.f.every(Boolean))GS.done=true;draw()}
function gridImg(){return cardImg("Grid","Boxes "+GS.f.filter(Boolean).length+"/9 on "+GDN[GS.d||"m"],x=>{
  const top=400,cs=230,gap=14,left=330;GS.cols.forEach((c,i)=>{x.fillStyle=CPAL.mut;x.font="700 32px "+CFONT;x.textAlign="center";x.fillText(c.toUpperCase().slice(0,14),left+i*(cs+gap)+cs/2,top+30);x.textAlign="left"});
  for(let r=0;r<3;r++){const y=top+60+r*(cs+gap);x.fillStyle=CPAL.mut;x.font="700 32px "+CFONT;x.textAlign="right";x.fillText(GS.rows[r].replace(/^Borussia /,"").toUpperCase().slice(0,14),left-24,y+cs/2+14);x.textAlign="left";
    for(let c=0;c<3;c++){const i=r*3+c,p=GS.f[i];x.fillStyle=p?CPAL.ok:CPAL.soft;x.fillRect(left+c*(cs+gap),y,cs,cs);
      if(p){x.fillStyle=CPAL.okInk;x.font="700 30px "+CFONT;x.textAlign="center";x.fillText(p.n.split(" ").pop().toUpperCase().slice(0,12),left+c*(cs+gap)+cs/2,y+cs/2+16);x.textAlign="left"}}}})}
function gridEnd(){ggClear();const n=GS.f.filter(Boolean).length,d=GS.d||"m";
if(!GS.rec){GS.rec=1;ST.gg=(ST.gg||0)+1;ST.g=(ST.g||0)+1;if(GS.max<99){ST.gb=Math.max(ST.gb||0,n);ST.gbd=ST.gbd||{};ST.gbd[d]=Math.max(ST.gbd[d]||0,n)}sv()}
let ms="";GS.f.forEach((x,i)=>{if(x)return;const r=GS.rows[Math.floor(i/3)],c=GS.cols[i%3],a=P.filter(p=>inPool(p,GS.pool||"x")&&p.cl.split(", ").includes(r)&&p.nat===c).slice(0,3).map(p=>p.n);ms+='<div class="row"><span>'+esc(r)+' + '+esc(c)+'</span><b class="ans">'+esc(a.join(", "))+'</b></div>'});
$("app").innerHTML='<div class="card narrow"><h3>Grid finished</h3><div class="stat"><div><b>'+n+'/9</b><span>Boxes filled</span></div><div><b>'+(GS.max<99?gbest(d)+"/9":"-")+'</b><span>'+(GS.max<99?"Best on "+GDN[d]:"Practice run")+'</span></div></div>'+(ms?'<p class="who">Boxes you missed, and who fits</p>'+ms:"")+reportBtn("Grid",GS.rows.join(" / ")+" x "+GS.cols.join(" / "),GS.used[GS.used.length-1]||"")+'<div class="r"><button class="btn" id="gan" type="button">New grid</button><button class="gh" id="gsh" type="button">Share result</button><button class="gh" id="gbk" type="button">Back</button></div></div>';addShot(gridImg());post();$("gan").onclick=()=>gridStart();$("gsh").onclick=()=>share("YouKnowBall ⚽ Grid — "+n+"/9 boxes on "+GDN[d]+"\n"+rematchLink("g"),$("gsh"));$("gbk").onclick=()=>{hubOpen=true;S={ph:"setup"};enter=true;draw()}}

let BACK=null;
function stopAll(){clearInterval(homeIv);stopT();krStop();clearInterval(kcdIv)}
function restoreBack(){if(BACK){S=BACK;BACK=null;enter=true;draw();if(S.ph==="kr"&&S.kr&&["preview","answer"].includes(S.kr.phase))krTimer()}else{S={ph:"setup"};enter=true;draw()}}
function openTab(t){
 clearInterval(homeIv);
 if(OL||R){olLeave();return}
 stopT();krStop();clearInterval(kcdIv);
 if(t==="stats"||t==="how"){if(S.ph!=="st"&&S.ph!=="how"&&S.ph!=="setup")BACK=S;S={ph:t==="stats"?"st":"how"};enter=true;draw();return}
 CH=null;BACK=null;hubOpen=true;enter=true;S={ph:"setup"};draw();
}
document.querySelectorAll("#tabbar button").forEach(b=>b.onclick=()=>openTab(b.dataset.t));

/* Build badge: read ?v= from app.js itself so the number always matches the served build. */
(function(){const e=$("ver");if(!e)return;const s=Array.from(document.querySelectorAll("script[src]")).find(x=>/app\.js/.test(x.src));const vm=s&&/(?:^|[?&])v=(\d+)/.exec(s.src);if(vm)e.textContent="v"+vm[1]})();
setup();post();
/* open a challenge or a dated daily straight from the link; no params = the normal home screen.
   A challenge that is already in progress is NOT restarted: Home shows the Resume banner instead. */
const rgs=rgGet();
if(CH){if(!rgs||rgs.ch!==SEEDQ){if(cfg.mode==="w")start("w",null,true);else start(cfg.mode)}}
else if(DAILYOK){if(MODEQ==="w")start("w",DAILYQ);else if(MODEQ==="k")krStart(true,DAILYQ);else start("d",DAILYQ)}
/* clear the challenge from anywhere without touching the params in history */
document.addEventListener("click",e=>{
 if(!e.target.closest)return;
 if(e.target.closest("#brand")){openTab("play");return}
 if(e.target.closest("#rgr")){rgResume();return}
 if(e.target.closest("#rgd")){rgDiscard();return}
 if(e.target.closest("#rgrw")){wsResume();return}
 if(e.target.closest("#rgdw")){wsClear();enter=true;draw();return}
 if(e.target.closest("#rgrg")){ggResume();return}
 if(e.target.closest("#rgdg")){ggClear();enter=true;draw();return}
 if(e.target.closest("#rgrk")){krResume();return}
 if(e.target.closest("#rgdk")){if(ST.rgk){ST.rgk=null;sv()}enter=true;draw();return}
 if(e.target.closest("#pclr")){cfg.pool="x";save();enter=true;S={ph:"setup"};draw();return}
 if(e.target.closest("#hmback")){CH=null;hubOpen=true;enter=true;S={ph:"setup"};draw();return}
 if(!e.target.closest("#cown"))return;
 CH=null;enter=true;S={ph:"setup"};draw();
});
(function(){const el=$("intro");if(!el)return;
if(matchMedia("(prefers-reduced-motion: reduce)").matches||CH||DAILYOK||MODEOPEN||invOk||rgs||(function(){try{return sessionStorage.getItem("ykbintro")}catch(e){return 1}})()){el.remove();return}
try{sessionStorage.setItem("ykbintro","1")}catch(e){}
$("it").innerHTML=spl("YouKnowBall",650);$("ik").textContent=P.length+" players on the team sheet";
let gone=false;const go=()=>{if(gone)return;gone=true;el.classList.add("out");setTimeout(()=>el.remove(),340)};
el.addEventListener("click",go);addEventListener("keydown",go,{once:true});setTimeout(go,2100)})();