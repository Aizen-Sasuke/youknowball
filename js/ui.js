/* YouKnowBall — shared UI chrome, hub, stats, badges, resume snapshots & share cards. */
/* player card: shown under the reveal (and on the Wordle result) for the round's answer.
   Built only from fields the deck already carries, so it can never disagree with the clues. */
function pcClubList(p){return String(p&&p.cl||"").split(",").map(s=>s.trim()).filter(Boolean)}
function pcInitials(name){const ws=String(name||"").replace(/[^A-Za-z0-9 ]/g," ").split(/\s+/).filter(w=>w&&!/^(fc|ac|as|cf|sc|ssc|ogc|rc|de|do|da|the|la|el|cd|sd|ud|fk|sk|jk|fr)$/i.test(w));if(ws.length>=2)return (ws[0][0]+ws[1][0]).toUpperCase();if(ws.length===1)return ws[0].slice(0,2).toUpperCase();return String(name||"FC").slice(0,2).toUpperCase()}
function pcSharedTeammates(p,limit){
 const myClubs=new Set(pcClubList(p).map(knorm).filter(Boolean));
 if(!myClubs.size)return[];
 const out=[];
 for(let i=0;i<P.length;i++){
  const q=P[i];if(q.n===p.n)continue;
  const qClubs=pcClubList(q).filter(cl=>myClubs.has(knorm(cl)));
  if(!qClubs.length)continue;
  const sameNat=q.nat===p.nat;
  if(qClubs.length>=2||(sameNat&&qClubs.length>=1)){
   out.push({p:q,shared:qClubs,score:qClubs.length*3+(sameNat?2:0)});
  }
 }
 out.sort((a,b)=>b.score-a.score||a.p.n.localeCompare(b.p.n));
 return out.slice(0,limit||4);
}
function pcard(p){const tr=tier(p),lg=p.comp||(LGL[p.lg]||p.lg),stars=tr?"★".repeat(tr):"",cur=curOf(p.n);
 const clubs=pcClubList(p);
 const crestSrc=(cur&&cur!=="Retired"&&!/^Free Agent|^In memoriam/i.test(cur))?cur:(clubs[clubs.length-1]||clubs[0]||lg);
 const crestCls="lg-"+(["PL","LL","SA","BL","L1"].includes(p.lg)?p.lg:"OT");
 const crestInit=pcInitials(p.n);
 const crestTip=crestSrc?("Club: "+crestSrc):lg;
 const careerStrip=clubs.length?'<div class="pc-career" aria-label="Career path">'+clubs.map((cl,i)=>'<span class="pc-cnode'+(i===clubs.length-1?" cur":"")+'">'+esc(cl)+'</span>').join('<i class="pc-carr" aria-hidden="true">→</i>')+'</div>':"";
 const mates=pcSharedTeammates(p,4);
 const matesHtml=mates.length?'<div class="pc-mates"><span class="pc-mlab">Shared clubs with</span><div class="pc-mlist">'+mates.map(m=>{const un=!!(ST.album&&ST.album[m.p.n]);return un?'<button type="button" class="pc-mate on" data-pcmate="'+esc(m.p.n)+'"><b>'+esc(m.p.n)+'</b><small>'+esc(m.shared.slice(0,2).join(", "))+'</small></button>':'<span class="pc-mate"><b>'+esc(m.p.n)+'</b><small>'+esc(m.shared.slice(0,2).join(", "))+'</small></span>'}).join("")+'</div></div>':"";
 return '<section class="pcard" aria-label="Player card: '+esc(p.n)+'">'
 +'<div class="pc-h"><span class="pc-crest '+crestCls+'" aria-hidden="true" title="'+esc(crestTip)+'">'+esc(crestInit)+'</span><div class="pc-htxt"><h4>'+esc(p.n)+'</h4><small class="pc-sub">'+esc(p.nat)+' · '+esc(p.pos)+' · '+esc(p.yr)+'</small></div><span class="pc-t'+(tr===2?" leg":"")+'" aria-label="Tier: '+TIERTXT[tr]+(tr?" ("+tr+(tr===1?" star":" stars")+")":"")+'"><b aria-hidden="true">'+stars+'</b>'+TN[tr]+'</span></div>'
 +careerStrip
 +'<dl class="pc-l">'
 +'<div><dt>Nationality</dt><dd>'+esc(p.nat)+'</dd></div>'
 +'<div><dt>Position</dt><dd>'+esc(p.pos)+'</dd></div>'
 +'<div><dt>Born</dt><dd>'+esc(p.yr)+'</dd></div>'
 +(cur?'<div><dt>'+(cur==="Retired"||/^Free Agent|^In memoriam/i.test(cur)?"Status":"Current club")+'</dt><dd>'+esc(cur)+'</dd></div>':'')
 +'<div><dt>League</dt><dd>'+esc(lg)+'</dd></div>'
 +'<div class="wide"><dt>Clubs</dt><dd>'+esc(p.cl)+'</dd></div>'
 +'<div class="wide"><dt>'+esc(p.fl||"Fact")+'</dt><dd>'+esc(p.ft)+'</dd></div>'
 +'</dl>'
 +matesHtml
 +'<a class="pc-a" href="https://en.wikipedia.org/wiki/Special:Search?search='+encodeURIComponent(p.n+" footballer")+'" target="_blank" rel="noopener noreferrer">Learn more about '+esc(p.n)+'<span class="sr"> (opens in a new tab)</span></a>'
 +'</section>'}
/* challenge helpers: the armed challenge drives the PRNG; a link reproduces the same round set */
const chSeedCode=()=>"YKBCH"+CH.code;
function chBanner(){if(!CH)return"";return '<div class="chban" role="note"><span>You are playing a challenge</span><b>Seed '+esc(CH.code.toUpperCase())+'</b><button class="gh" type="button" id="cown">Create your own</button></div>'}
function chLink(code,mm){mm=mm||cfg.mode;const q=new URLSearchParams();
 q.set("seed",code);q.set("m",mm);
 if(mm==="s")q.set("j",String(cfg.sr||10));else if(mm==="c"||mm==="p")q.set("r",String(cfg.R));
 if(mm==="g")q.set("gd",cfg.gd||"m");
 if(mm!=="w"&&mm!=="f"&&mm!=="u"&&mm!=="n"&&mm!=="t")q.set("p",cfg.pool);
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
function opt(id,l,v,c){return'<div><label class="lab" for="'+esc(id)+'">'+esc(l)+'</label><select id="'+esc(id)+'">'+v.map(o=>'<option value="'+esc(o[0])+'"'+(String(o[0])===String(c)?" selected":"")+'>'+esc(o[1])+'</option>').join("")+'</select></div>'}
/* the "Players" picker: one native <select> with grouped league/nation/era options, so it stays
   keyboard-reachable and uses the phone's own picker. A non-default filter shows a bar with the
   match count and a Clear action (the guard for thin pools — never a crash or a silent short deck). */
const poolOpt=k=>o=>'<option value="'+o[0]+'"'+(String(o[0])===String(k)?" selected":"")+'>'+o[1]+'</option>';
function poolCtl(cur){return '<div><label class="lab" for="pl">Players</label><select id="pl">'
 +[["x","Everyone"],["0","Current stars"],["1","Legends"]].map(poolOpt(cur)).join("")
 +'<optgroup label="League">'+LGO.map(poolOpt(cur)).join("")+'</optgroup>'
 +(typeof COMPS!=="undefined"&&COMPS.length?'<optgroup label="Competition">'+COMPS.map(poolOpt(cur)).join("")+'</optgroup>':"")
 +'<optgroup label="Nation">'+NATIONS.map(poolOpt(cur)).join("")+'</optgroup>'
 +'<optgroup label="Era">'+ERAS.map(poolOpt(cur)).join("")+'</optgroup></select></div>'}
function poolExtra(cur){if(cur==="x")return"";const n=P.filter(p=>inPool(p,cur)).length,thin=n<3;
 return '<div class="poolbar'+(thin?" thin":"")+'" role="status"><span class="poollab">Filter: <b>'+esc(POOLNAME(cur))+'</b> · '+n+' player'+(n===1?"":"s")+(thin?" — short round set":"")+'</span><button class="gh" id="pclr" type="button">Clear filter</button></div>'}
const MODES=[["c","Classic","Pass the phone","01"],["s","Solo","You against the clock","02"],["w","Wordle","Six tries, colour clues","03"],["g","Grid","3×3 club and nation","04"],["p","Career path","Clubs unlock one by one","05"],["d","Classic daily","Five players, one try","06"],["k","Krillion","Practice & replay","07"],["h","Higher-Lower","Clubs & birth year streak","08"],["b","Blind Rank","Lock 5 players blind","09"],["x","Missing XI","Rebuild a 4-3-3 pitch","10"],["u","Daily Gauntlet","5-stage global medley","11"],["f","Draft 4-3-3","Factual chemistry XI","12"],["n","Connect 4×4","4 hidden player groups","13"],["t","Club Timeline","Guess the career arc","14"],["o","Online","Race friends & Krillion","15"]];
let homeIv=null,hubOpen=!(MODEOPEN||DAILYOK||SEEDOK||invOk);
const showHub=()=>hubOpen&&!CH;
const krDay=()=>{const d=new Date();return (Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(d.getFullYear(),0,1))/864e5+1};
const krStreak=()=>{let n=0,d=new Date();if(!ST.kdaily||!ST.kdaily[dkey(d)])d.setDate(d.getDate()-1);while(ST.kdaily&&ST.kdaily[dkey(d)]){n++;d.setDate(d.getDate()-1)}return n};
function krClock(){const n=new Date(),m=new Date(n);m.setHours(24,0,0,0);const s=Math.max(0,Math.floor((m-n)/1000));return String(Math.floor(s/3600)).padStart(2,"0")+":"+String(Math.floor(s/60)%60).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
const MODEICON={
 c:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
 s:'<circle cx="12" cy="13" r="7"/><path d="M12 9v4l2.5 2M9.5 2h5M18.5 4.5L20 6"/>',
 w:'<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
 g:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
 p:'<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18h5a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h8"/>',
 d:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 14h.01M12 17h.01"/>',
 k:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"/>',
 h:'<path d="M7 17V7M7 7l-3 3M7 7l3 3M17 7v10M17 17l-3-3M17 17l3-3"/>',
 b:'<path d="M4 6h16M4 12h16M4 18h10"/><circle cx="18" cy="18" r="2.2"/>',
 x:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M3 12h18"/><circle cx="12" cy="12" r="3"/>',
 u:'<path d="M13 2L4 14h7l-1 8 10-12h-7l1-8z"/>',
 f:'<path d="M12 3l8 3.5v6c0 4.6-3.2 7.8-8 9.5-4.8-1.7-8-4.9-8-9.5v-6L12 3z"/><path d="M8.5 12.2l2.3 2.3 4.7-4.8"/>',
 n:'<rect x="3" y="3" width="4" height="4" rx="1"/><rect x="10" y="3" width="4" height="4" rx="1"/><rect x="17" y="3" width="4" height="4" rx="1"/><rect x="3" y="10" width="4" height="4" rx="1"/><rect x="10" y="10" width="4" height="4" rx="1"/><rect x="17" y="10" width="4" height="4" rx="1"/><rect x="3" y="17" width="4" height="4" rx="1"/><rect x="10" y="17" width="4" height="4" rx="1"/><rect x="17" y="17" width="4" height="4" rx="1"/>',
 t:'<path d="M4 12h16"/><circle cx="6" cy="12" r="2.3"/><circle cx="12" cy="12" r="2.3"/><circle cx="18" cy="12" r="2.3"/><path d="M12 5v4M12 15v4"/>',
 o:'<circle cx="8" cy="8" r="3"/><path d="M2.5 20a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.5"/><path d="M14.5 20a4.5 4.5 0 0 1 7 0"/>'};
function modeHd(m,title,desc){const info=MODES.find(a=>a[0]===m)||MODES[0];
 return '<div class="mode-hd"><i class="mi" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+(MODEICON[m]||"")+'</svg></i><div class="mode-hd-in"><span class="mode-k">Mode '+esc(info[3])+'</span><h3>'+esc(title||info[1])+'</h3><p class="who mdesc">'+esc(desc)+'</p></div></div>'}
const RANKS=[
 [0,"Sunday League"],
 [250,"Academy"],
 [700,"First Team"],
 [1400,"Captain"],
 [2500,"World Class"],
 [4200,"Legend"]
];
const safeTrCount=()=>typeof trCount==="function"?trCount():Object.keys(ST.tr||{}).length;
function pwaInstallBtnHtml(id){
 const pwa=(typeof window!=="undefined"&&window.YKB_PWA)||null;
 if(!pwa||pwa.isInstalled())return"";
 if(pwa.isInstallable())return '<button class="gh" id="'+(id||"pwainst")+'" type="button" data-pwa="install">Install app</button>';
 if(pwa.isIOS())return '<button class="gh" id="'+(id||"pwainst")+'" type="button" data-pwa="ios">Add to Home Screen</button>';
 return"";
}
function wirePwaInstall(){
 const pwa=(typeof window!=="undefined"&&window.YKB_PWA)||null;
 if(!pwa)return;
 document.querySelectorAll("[data-pwa]").forEach(b=>b.onclick=()=>{
  if(b.dataset.pwa==="install")pwa.install();
  else pwa.openIOSGuide();
 });
}
function rankInfo(){
 const trN=safeTrCount();
 const xp=(ST.solved||0)*25+(ST.g||0)*15+dailyCount()*40+Math.round((ST.kb||0)/2)+(ST.gb||0)*20+(ST.best||0)*20+achEarnedCount()*50+(ST.qxp||0)+(ST.hlb||0)*15+(ST.brb||0)+(ST.mxg||0)*40+albumCount()*5+Math.round((ST.gntb||0)*0.3)+(ST.drfb||0)*2+(ST.cnb||0)+(Math.round((ST.tlb||0)*0.25))+(ST.h2h||0)*60+trN*35;
 let idx=0;for(let i=0;i<RANKS.length;i++)if(xp>=RANKS[i][0])idx=i;
 const cur=RANKS[idx][0],nextObj=RANKS[idx+1]||null,next=nextObj?nextObj[0]:cur;
 const max=!nextObj,pct=max?100:Math.min(100,Math.max(0,Math.round((xp-cur)/(next-cur)*100)));
 return {lvl:idx+1,title:RANKS[idx][1],xp,next,nextTitle:nextObj?nextObj[1]:"Max tier",pct,rem:max?0:Math.max(0,next-xp),max};
}
function questsStripHtml(key){
 const qs=dailyQuests(key),done=qs.filter(q=>q.done).length;
 return '<section class="quests-card hud-corners" aria-label="Daily quests"><div class="qc-hd"><h3>Daily quests</h3><span class="badge'+(done===qs.length?" ok":"")+'">'+done+'/'+qs.length+' done</span></div><div class="q-list">'
  +qs.map(q=>{const pct=Math.round(q.cur/q.goal*100);return '<div class="q-item'+(q.done?" done":"")+'"><div class="q-top"><span>'+esc(q.label)+'</span><b>+'+q.xp+' XP</b></div><div class="q-bar"><i style="width:'+pct+'%"></i></div><small>'+(q.done?"Completed":q.cur+" / "+q.goal)+'</small></div>'}).join("")
  +'</div></section>';
}
function hubHtml(){const key=dkey(new Date()),done=!!(ST.kdaily&&ST.kdaily[key]),dc=!!(ST.daily&&ST.daily[key]),dw=!!(ST.wd&&ST.wd[key]),dg=!!(ST.gnt&&ST.gnt[key]),gd=dg?ST.gnt[key]:null,s=krStreak(),allDone=allDailiesToday(key)+(dg?1:0),rk=rankInfo(),trN=safeTrCount();
 const u=(typeof YKBCloud==="object"&&YKBCloud&&YKBCloud.getUser)?YKBCloud.getUser():null;
 const inst=pwaInstallBtnHtml("hinst");
 const dchk=(ok,lb)=>'<span class="dchip'+(ok?" ok":"")+'" aria-label="'+lb+(ok?" complete":" not yet played")+'"><i aria-hidden="true">'+(ok?"✓":"○")+'</i><b>'+lb+'</b></span>';
 return '<div class="hub">'+rgBanner()
  +'<section class="cover hud-corners" aria-labelledby="covertitle"><div class="cover-art" aria-hidden="true"><img src="media/hero-tactical.webp" alt="" referrerpolicy="no-referrer" onerror="this.remove()"></div><div class="covermain">'
  +'<div class="covertop"><span class="hubday">Krillion daily &middot; Dive #'+krDay()+'</span><span class="hubstreak">'+(s?'<b>'+s+'</b> day streak':'Start a streak today')+'</span></div>'
  +'<h2 id="covertitle">'+(done?"Today's dive is in the bag":"Today's Krillion dive")+'</h2>'
  +'<p class="who">Seven prompts, 25 seconds each. Rarer answers score more.</p>'
  +'<div class="hubdailies" role="status" aria-label="Today\'s dailies: '+allDone+' of 4 done">'+dchk(done,"Krillion")+dchk(dc,"Classic")+dchk(dw,"Wordle")+dchk(dg,"Gauntlet")+'<span class="dcount">'+allDone+'/4 today</span></div>'
  +'<p class="hubcd">Resets in <b id="hcd">'+krClock()+'</b></p>'
  +'<div class="r"><button class="btn" id="hgo" type="button">'+(done?'See Krillion result':'Play Krillion dive')+'</button>'+(done?'<button class="gh" id="hprac" type="button">Practice dive</button>':'')+'<button class="gh" id="hlog" type="button">Dive logbook</button></div>'
  +'</div><div class="coverstub" aria-hidden="true"><span class="stubk">7</span><span class="stubw">prompts</span><span class="stubsub">700 pts</span></div></section>'
  +'<div class="hub-strip">'
  +'<button class="gnt-slim tilt" id="hgnt" type="button" aria-label="Open Daily Gauntlet">'
  +'<span class="gnt-slim-k">Daily Gauntlet</span>'
  +'<b>'+(dg?(gd.s||0)+'/500 today':'Play 5-stage medley')+'</b>'
  +'<small>Best <strong>'+(ST.gntb||0)+'</strong>/500 &middot; '+(dg?'Completed':'Global seed')+'</small></button>'
  +'<button class="rankbar tilt" id="hrank" type="button" aria-label="Open stats for '+esc(rk.title)+' rank, '+rk.xp+' XP">'
  +'<span class="rk-emb" aria-hidden="true"><img src="media/trophy-emblem.webp" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'fb\');this.remove()"></span>'
  +'<span class="rk-meta"><small>Tier '+rk.lvl+' &middot; Ball knowledge</small><b>'+esc(rk.title)+'</b></span>'
  +'<span class="rk-meter"><i style="width:'+rk.pct+'%"></i></span>'
  +'<span class="rk-xp"><b>'+rk.xp+'</b> XP</span></button>'
  +'</div>'
  +'<div class="hub-links btn-grid cols3"><button class="gh" id="htrophy" type="button">Trophies <b>'+trN+'/'+TR_TOTAL+'</b></button><button class="gh" id="hlb" type="button">Leaderboards</button><button class="gh" id="hsync" type="button">'+(u?'Synced':'Cloud Sync')+'</button></div>'
  +(inst?'<div class="hub-inst">'+inst+'</div>':'')
  +questsStripHtml(key)
  +(cfg.onb?'':'<div class="onb"><div class="onbtop"><h3>Start here</h3><span class="onbmark">New</span></div><ol><li>Type any answer that fits the prompt.</li><li>The rarer the answer, the better the finish and the more points.</li><li>Play Daily Gauntlet, Krillion dives, or build a 4-3-3 Draft Squad for factual chemistry.</li></ol><div class="onbfoot"><button class="gh" id="ongot" type="button">Got it</button></div></div>')
  +'<div class="hubmodes"><div class="modeshead"><h3>More ways to play</h3><p>Pick a game and set up your matchday.</p></div><div class="seg">'+MODES.map((a,i)=>'<button type="button" data-m="'+a[0]+'" style="--i:'+i+'"><i class="mi" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+(MODEICON[a[0]]||"")+'</svg></i><b>'+a[1]+'</b><small>'+a[2]+'</small></button>').join('')+'</div></div></div>'}

function wireHub(){
 if($("hgo"))$("hgo").onclick=()=>runLazy("kr",()=>krStart(true),true);
 if($("hprac"))$("hprac").onclick=()=>runLazy("kr",()=>krStart(false),true);
 if($("hlog"))$("hlog").onclick=()=>{clearInterval(homeIv);S={ph:"klog"};enter=true;draw()};
 if($("hgnt"))$("hgnt").onclick=()=>runLazy("ar",()=>gntStart(),true);
 if($("htrophy"))$("htrophy").onclick=()=>{clearInterval(homeIv);S={ph:"tr"};enter=true;draw()};
 if($("hlb"))$("hlb").onclick=()=>{clearInterval(homeIv);S={ph:"lb"};enter=true;draw()};
 if($("hsync"))$("hsync").onclick=()=>runLazy("cl",()=>{if(YKBCloud.getUser()){YKBCloud.syncProfile(false).then(()=>{if(S.ph==="setup"&&showHub())setup()})}else{YKBCloud.signIn().then(()=>{if(S.ph==="setup"&&showHub())setup()})}},false);
 if($("hrank"))$("hrank").onclick=()=>openTab("stats");
 if($("ongot"))$("ongot").onclick=()=>{cfg.onb=1;save();setup();post()};
 wirePwaInstall();
 document.querySelectorAll(".hubmodes .seg button").forEach(b=>b.onclick=()=>{hubOpen=false;cfg.mode=b.dataset.m;save();enter=true;S={ph:"setup"};setup();post();try{window.scrollTo(0,0)}catch(e){}});
 if($("hcd")){clearInterval(homeIv);homeIv=setInterval(()=>{const e=$("hcd");if(e)e.textContent=krClock()},1000)}
}

function setup0(){
 stopT();clearInterval(homeIv);homeIv=null;const m=cfg.mode;
 if(showHub()){$("app").innerHTML=hubHtml();wireHub();post();return}
 const back='<button class="gh hback" id="hmback" type="button">&larr; Matchday home</button>';
 const desc=({c:"Five clues in a random order. Fewer clues, more points.",p:"Clubs unlock one by one. Name the player before the career ends.",d:"Same five players for everyone today. One try, no restarts.",w:"Find the mystery player in six tries. Each guess colors league, nation, position, club and birth year.",g:"Fill the 3 by 3 board. Name a player who fits a club row and a nation column.",s:"Just you against the clock. Three misses ends an endless run. Beat your personal best.",k:"Seven open answers. A rarer correct answer scores more — up to 100 points each, 700 total.",h:"Compare two players on factual club counts or birth year. Keep your streak alive.",b:"Five players arrive one by one. Lock each into #1 to #5 without peeking ahead.",x:"Rebuild a 4-3-3 tactical pitch from the verified player roster.",u:"Five rapid stages in one global daily seed: clue sprint, career match, Higher-Lower, Blind Rank, and club link.",f:"Draft an 11-player 4-3-3 squad from seeded picks and maximize factual nation, league, club, and era chemistry.",n:"Group 16 players into 4 strictly exclusive hidden connections. Four mistakes max.",t:"Identify 5 footballers from their chronological club timelines. Fewer hints score more.",o:"Race your friends live in Classic, Simultaneous, or 7-prompt Krillion rooms."})[m];
 let h=chBanner()+'<div class="card setup">'+back+rgBanner()+modeHd(m,(MODES.find(a=>a[0]===m)||MODES[0])[1],desc);
if(m==="o"){runLazy("ol",()=>olSetup(h),true);return}
if(m==="k"){runLazy("kr",()=>krSetup(h),true);return}
if(m==="s"){soloSetup(h);return}
if(m==="w"){runLazy("wg",()=>wordleSetup(h),true);return}
if(m==="g"){runLazy("wg",()=>gridSetup(h),true);return}
if(m==="h"){runLazy("ex",()=>hlSetup(h),true);return}
if(m==="b"){runLazy("ex",()=>brSetup(h),true);return}
if(m==="x"){runLazy("ex",()=>mxSetup(h),true);return}
if(m==="u"){runLazy("ar",()=>gntSetup(h),true);return}
if(m==="f"){runLazy("ar",()=>drfSetup(h),true);return}
if(m==="n"){runLazy("pz",()=>cnSetup(h),true);return}
if(m==="t"){runLazy("pz",()=>tlSetup(h),true);return}
if(m!=="d")h+='<div class="step"><i>01</i>Who is playing</div><label class="sr" for="nm">Player name</label><div class="input-act"><input id="nm" placeholder="Add a name" maxlength="14" autocomplete="off"><button class="gh" id="ad" type="button">Add</button></div><div class="chips" id="ch"></div><div class="form-grid '+(m==="c"?"cols2":"cols3")+'">'+opt("rd","Rounds",[[5,"5"],[10,"10"],[15,"15"],[20,"20"],[99,"All"]],cfg.R)+opt("tm","Turn timer",[[0,"Off"],[15,"15 seconds"],[20,"20 seconds"],[30,"30 seconds"]],cfg.T)+(m==="c"?opt("gmo","Guessing",[["turns","Take turns"],["sim","Simultaneous"]],cfg.gmo||"turns"):"")+poolCtl(cfg.pool)+'</div>'+poolExtra(cfg.pool);
h+='<div class="opts">'+(m!=="d"?[["teams","Teams, A vs B"],["pen","Wrong guess costs 1"],["ac","Easy mode, name hints"]]:[]).concat([["snd","Sound effects"],["hap","Vibration"]]).map(a=>'<label><input type="checkbox" id="o_'+a[0]+'"'+(cfg[a[0]]?" checked":"")+'>'+a[1]+'</label>').join("")+'</div><div class="err" aria-live="polite" id="er"></div><div class="step"><i>'+(m==="d"?"01":"02")+'</i>Kick off</div><div class="btn-grid cols2"><button class="btn" id="go" type="button">'+(m==="d"?"Play today's challenge":"Kick off")+'</button><button class="gh" id="st" type="button">Stats</button></div></div>';
$("app").innerHTML=h;
 wireHub();
document.querySelectorAll(".opts input").forEach(i=>i.onchange=()=>{cfg[i.id.slice(2)]=i.checked;save()});
$("st").onclick=()=>openTab("stats");
let add=()=>{};
if(m!=="d"){chips();add=()=>{const v=$("nm").value.trim();if(!v)return;if(cfg.names.length>=8){setErr("er","Eight players max");return}if(cfg.names.some(n=>n.toLowerCase()===v.toLowerCase())){setErr("er","That name is taken");return}cfg.names.push(v);$("nm").value="";setErr("er","");chips()};$("ad").onclick=add;$("nm").onkeydown=e=>{if(e.key==="Enter")add()}}
$("go").onclick=()=>{if(m==="d"){start("d");return}const v=$("nm").value.trim();if(v)add();if(!cfg.names.length){setErr("er","Add at least one player");return}if(cfg.teams&&cfg.names.length<2){setErr("er","Teams need at least two players");return}cfg.R=+$("rd").value;cfg.T=+$("tm").value;if($("gmo"))cfg.gmo=$("gmo").value;cfg.pool=$("pl").value;save();start(m)}}
function soloSetup(h){
const sb=ST.sb||0,sg=ST.sg||0;
h+='<div class="stat cols2" style="margin-top:0"><div><b>'+sb+'</b><span>Personal best</span></div><div><b>'+sg+'</b><span>Solo runs</span></div></div><div class="form-grid cols3">'+opt("sr","Run length",[[10,"10 rounds"],[20,"20 rounds"],[99,"Endless, 3 strikes"]],cfg.sr||10)+opt("tm","Turn timer",[[0,"Off"],[15,"15 seconds"],[20,"20 seconds"],[30,"30 seconds"]],cfg.T)+poolCtl(cfg.pool)+'</div>'+poolExtra(cfg.pool)+'<div class="opts"><label><input type="checkbox" id="o_snd"'+(cfg.snd?" checked":"")+'>Sound effects</label><label><input type="checkbox" id="o_hap"'+(cfg.hap?" checked":"")+'>Vibration</label></div><div class="step"><i>02</i>Kick off</div><div class="btn-grid cols2"><button class="btn" id="go" type="button">Start solo run</button><button class="gh" id="st" type="button">Stats</button></div></div>';
$("app").innerHTML=h;
 wireHub();
$("st").onclick=()=>openTab("stats");
document.querySelectorAll(".opts input").forEach(i=>i.onchange=()=>{cfg[i.id.slice(2)]=i.checked;save()});
$("go").onclick=()=>{cfg.sr=+$("sr").value;cfg.T=+$("tm").value;cfg.pool=$("pl").value;save();start("s")}}
function chips(){$("ch").innerHTML=cfg.names.map((n,k)=>'<span class="chip">'+esc(n)+'<button type="button" data-k="'+k+'" aria-label="Remove '+esc(n)+'">&times;</button></span>').join("");$("ch").querySelectorAll("button").forEach(b=>b.onclick=()=>{cfg.names.splice(+b.dataset.k,1);chips()})}
const HOWTXT=(function(){const p=document.querySelector("#howmain p");return p?p.textContent:""})();
const PTITLES={setup:"YouKnowBall",play:"Play — YouKnowBall",st:"Stats — YouKnowBall",ol:"Online room — YouKnowBall",wd:"Wordle — YouKnowBall",grid:"Grid — YouKnowBall",kr:"Krillion — YouKnowBall",hl:"Higher-or-Lower — YouKnowBall",br:"Blind Rank — YouKnowBall",mx:"Missing XI — YouKnowBall",gnt:"Daily Gauntlet — YouKnowBall",drf:"Draft 4-3-3 — YouKnowBall",cn:"Connect 4×4 — YouKnowBall",tl:"Club Timeline — YouKnowBall",tr:"Trophy Cabinet — YouKnowBall",lg:"Friend Leagues — YouKnowBall",album:"Player Album — YouKnowBall",lb:"Leaderboards — YouKnowBall",end:"Full time — YouKnowBall",dd:"Daily result — YouKnowBall",klog:"Dive logbook — YouKnowBall",how:"How to play — YouKnowBall"};
function post(){
if(runLazy.busy)return;
post.n=(post.n||0)+1;
document.querySelectorAll("#tabbar button").forEach(b=>{const t=b.dataset.t,on=t==="social"?S.ph==="lg":t==="album"?S.ph==="album":t==="stats"?["st","tr","lb"].includes(S.ph):t==="play"&&!["lg","album","st","tr","lb"].includes(S.ph);if(on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
document.title=PTITLES[S.ph]||"YouKnowBall";
const c=$("app").firstElementChild;if(!c)return;
if(post.ph!==S.ph){post.ph=S.ph;if(typeof fxUrgent==="function"&&!["play","kr","ol","hl","br","mx","gnt","drf","cn","tl"].includes(S.ph))fxUrgent(false);try{scrollTo(0,0)}catch(e){}const hd=$("app").querySelector("h2,h3");if(hd){hd.setAttribute("tabindex","-1");const ae=document.activeElement;if(!ae||ae===document.body||!$("app").contains(ae))hd.focus({preventScroll:true})}}
if(enter){c.classList.add("ent");enter=false}
if(S.fx){c.classList.add(S.fx);S.fx=null}
$("app").querySelectorAll("b[data-to]").forEach(e=>tweenNum(e));
if(S.pl&&S.ph==="play")S.pv=S.pl.map(x=>x.s);fit()}
function acctBarHtml(){
 const u=(typeof YKBCloud==="object"&&YKBCloud&&YKBCloud.getUser)?YKBCloud.getUser():null;
 return '<div class="acct-bar"><div class="acct-info"><b>'+(u?esc(u.displayName||"Signed in"):"Guest (local only)")+'</b><small>'+(u?"Cloud sync & global leaderboards active":"Sign in with Google to back up progress & post scores")+'</small></div><div class="acct-acts">'+(u?'<button class="gh" id="acsync" type="button">Sync now</button><button class="gh" id="acout" type="button">Sign out</button>':'<button class="btn" id="acin" type="button">Sign in with Google</button>')+'</div></div>';
}
function wireAcctBar(onDone){
 if($("acin"))$("acin").onclick=()=>runLazy("cl",()=>{YKBCloud.signIn().then(()=>onDone&&onDone())},false);
 if($("acsync"))$("acsync").onclick=()=>runLazy("cl",()=>{YKBCloud.syncProfile(false).then(()=>onDone&&onDone())},false);
 if($("acout"))$("acout").onclick=()=>runLazy("cl",()=>{YKBCloud.signOut().then(()=>onDone&&onDone())},false);
}
let albumState={flt:"all",q:"",open:null,cmpMode:false,cmp:[]},albumTm=null;
function rivalryCompare(a,b){
 if(!a||!b)return null;
 const ca=pcClubList(a),cb=pcClubList(b);
 const caKeys=new Set(ca.map(knorm).filter(Boolean));
 const sharedClubs=cb.filter(cl=>caKeys.has(knorm(cl)));
 const sameNat=a.nat===b.nat;
 const sameLeague=a.lg===b.lg&&a.lg!=="OT";
 const yrGap=Math.abs((+a.yr||0)-(+b.yr||0));
 const sameDec=Math.floor(+a.yr/10)===Math.floor(+b.yr/10);
 const chemScore=Math.min(10,(sameNat?3:0)+(sameLeague?2:0)+Math.min(4,sharedClubs.length*2)+(sameDec?1:0));
 return {sharedClubs,sameNat,sameLeague,yrGap,sameDec,clubsA:ca.length,clubsB:cb.length,chemScore};
}
function albumCompareCardHtml(a,b){
 const cmp=rivalryCompare(a,b);if(!cmp)return"";
 return '<section class="al-cmp" aria-label="Player comparison: '+esc(a.n)+' vs '+esc(b.n)+'">'
  +'<div class="al-cmp-hd"><span class="mode-k">Rivalry &amp; Chemistry Compare</span><b class="al-cmp-sc">'+cmp.chemScore+' / 10 CHEM</b></div>'
  +'<div class="al-cmp-vs">'
  +'<div><span class="pc-crest lg-'+esc(["PL","LL","SA","BL","L1"].includes(a.lg)?a.lg:"OT")+'" aria-hidden="true">'+esc(pcInitials(a.n))+'</span><b>'+esc(a.n)+'</b><small>'+esc(a.nat)+' · '+esc(a.yr)+'</small></div>'
  +'<em class="vs-badge" aria-hidden="true">VS</em>'
  +'<div><span class="pc-crest lg-'+esc(["PL","LL","SA","BL","L1"].includes(b.lg)?b.lg:"OT")+'" aria-hidden="true">'+esc(pcInitials(b.n))+'</span><b>'+esc(b.n)+'</b><small>'+esc(b.nat)+' · '+esc(b.yr)+'</small></div>'
  +'</div>'
  +'<div class="al-cmp-rows">'
  +'<div><span>League</span><b>'+esc(LGL[a.lg]||a.lg)+'</b><em>'+(cmp.sameLeague?"Match +2":"Split")+'</em><b>'+esc(LGL[b.lg]||b.lg)+'</b></div>'
  +'<div><span>Nation</span><b>'+esc(a.nat)+'</b><em>'+(cmp.sameNat?"Match +3":"Split")+'</em><b>'+esc(b.nat)+'</b></div>'
  +'<div><span>Listed clubs</span><b>'+cmp.clubsA+'</b><em>'+cmp.yrGap+' yr gap</em><b>'+cmp.clubsB+'</b></div>'
  +'<div><span>Mutual clubs</span><b class="wide">'+esc(cmp.sharedClubs.length?cmp.sharedClubs.join(", "):"None listed")+'</b></div>'
  +'</div>'
  +'<button class="gh" id="alcmpclr" type="button" style="width:100%;margin-top:10px">Clear comparison</button></section>';
}
function albumFilter(){
 const flt=albumState.flt,q=norm(albumState.q||"");
 return P.filter(p=>{
  const has=!!(ST.album&&ST.album[p.n]);
  if(flt==="on"&&!has)return false;
  if(flt==="off"&&has)return false;
  if(flt==="leg"&&tier(p)!==2)return false;
  if(["PL","LL","SA","BL","L1","OT"].includes(flt)&&p.lg!==flt)return false;
  if(q&&!norm(p.n).includes(q)&&!norm(p.nat).includes(q)&&!norm(p.cl).includes(q)&&!norm(p.comp||"").includes(q))return false;
  return true;
 });
}
function albumCardsHtml(list){
 if(!list.length)return '<div class="empty-box"><p class="who">No players match that filter.</p></div>';
 return list.map(p=>{
  const has=!!(ST.album&&ST.album[p.n]),tr=tier(p),lbl=p.comp||(LGL[p.lg]||p.lg);
  const picked=albumState.cmpMode&&albumState.cmp.includes(p.n);
  if(has)return '<button type="button" class="al-card on'+(tr===2?" leg":"")+(picked?" cmp-on":"")+'" data-pn="'+esc(p.n)+'"><i>'+esc(p.pos.split(" ").pop().slice(0,3).toUpperCase())+'</i><b>'+esc(p.n)+'</b><small>'+esc(lbl)+(tr===2?" · ★ Legend":"")+(picked?" · Selected":"")+'</small></button>';
  return '<div class="al-card off" aria-label="Locked player"><i>?</i><b>Locked</b><small>'+esc(p.pos.split(" ").pop())+' · '+esc(lbl)+'</small></div>';
 }).join("");
}
function albumWireCards(){
 document.querySelectorAll(".al-card.on").forEach(b=>b.onclick=()=>{
  const nm=b.dataset.pn;
  if(albumState.cmpMode){
   const i=albumState.cmp.indexOf(nm);
   if(i>=0)albumState.cmp.splice(i,1);
   else if(albumState.cmp.length<2)albumState.cmp.push(nm);
   else albumState.cmp=[albumState.cmp[1],nm];
   if(albumState.cmp.length===2){ST.cmpc=(ST.cmpc||0)+1;sv();if(typeof trCheck==="function")trCheck();cue("link")}
   else cue("flip");
   albumRender();try{scrollTo(0,0)}catch(e){}
   return;
  }
  albumState.open=nm;albumRender();try{scrollTo(0,0)}catch(e){}
 });
}
function albumFilterGrid(){
 const g=document.querySelector(".album-grid");
 if(!g){albumRender();return}
 g.innerHTML=albumCardsHtml(albumFilter());
 albumWireCards();
}
function albumRender(){
 const flt=albumState.flt;
 const total=P.length,unlockedN=albumCount(),pct=Math.round(unlockedN/total*100);
 const list=albumFilter();
 const tabs=[["all","All"],["on","Unlocked"],["off","Locked"],["leg","Legends"],["PL","PL"],["LL","La Liga"],["SA","Serie A"],["BL","Bundesliga"],["L1","Ligue 1"],["OT","Global"]];
 const sel=albumState.open&&P.find(p=>p.n===albumState.open);
 const cmpA=albumState.cmp.length>=1&&P.find(p=>p.n===albumState.cmp[0]);
 const cmpB=albumState.cmp.length===2&&P.find(p=>p.n===albumState.cmp[1]);
 const cmpBox=albumState.cmpMode?(cmpA&&cmpB?albumCompareCardHtml(cmpA,cmpB):'<div class="kphase-note">Compare mode: pick '+(2-albumState.cmp.length)+' more unlocked player'+(albumState.cmp.length===1?"":"s")+(cmpA?' (Selected: <b>'+esc(cmpA.n)+'</b>)':"")+'</div>'):"";
 $("app").innerHTML='<div class="card mid hud-corners kstyle">'
  +'<div class="khead"><div class="khead-k"><span>Sticker Album</span><em class="live">'+unlockedN+' / '+total+' ('+pct+'%)</em></div><div class="kprompt-row"><div class="kprompt">Player Collection</div><button type="button" class="gh'+(albumState.cmpMode?" on":"")+'" id="alcmptog">'+(albumState.cmpMode?"Done comparing":"Compare 2")+'</button></div></div>'
  +'<div class="rk-bar album-bar"><i style="width:'+pct+'%"></i></div>'
  +cmpBox
  +(sel&&!albumState.cmpMode?'<div class="al-detail">'+pcard(sel)+'<button class="gh" id="alclose" type="button" style="width:100%">Close card</button></div>':"")
  +'<div class="lb-tabs album-tabs">'+tabs.map(t=>'<button type="button" class="gh'+(flt===t[0]?" on":"")+'" data-flt="'+t[0]+'">'+t[1]+'</button>').join("")+'</div>'
  +'<input id="alsearch" type="search" placeholder="Search unlocked name, club, league or nation..." value="'+esc(albumState.q||"")+'" aria-label="Search album">'
  +'<div class="album-grid">'+albumCardsHtml(list)+'</div>'
  +'<div class="kfoot-row"><button class="gh" id="albk" type="button">&larr; Matchday home</button></div></div>';
 document.querySelectorAll(".album-tabs button").forEach(b=>b.onclick=()=>{albumState.flt=b.dataset.flt;albumState.open=null;albumRender()});
 document.querySelectorAll("[data-pcmate]").forEach(b=>b.onclick=()=>{albumState.open=b.dataset.pcmate;albumRender();try{scrollTo(0,0)}catch(e){}});
 if($("alcmptog"))$("alcmptog").onclick=()=>{albumState.cmpMode=!albumState.cmpMode;if(!albumState.cmpMode)albumState.cmp=[];else albumState.open=null;albumRender()};
 if($("alcmpclr"))$("alcmpclr").onclick=()=>{albumState.cmp=[];albumRender()};
 albumWireCards();
 if($("alclose"))$("alclose").onclick=()=>{albumState.open=null;albumRender()};
 if($("alsearch"))$("alsearch").oninput=e=>{albumState.q=e.target.value;clearTimeout(albumTm);albumTm=setTimeout(albumFilterGrid,120)};
 $("albk").onclick=()=>{hubOpen=true;S={ph:"setup"};enter=true;draw()};
}
let lbState={board:null,rows:null,loading:false,err:""};
function lbBoards(){const tk=dkey(new Date());return [["kr-"+tk,"Daily Krillion"],["gauntlet-"+tk,"Daily Gauntlet"],["connect-"+tk,"Connect 4×4"],["timeline-"+tk,"Club Timeline"],["draft-best","Draft 4-3-3"],["solo-best","Solo Best"],["hol-best","Higher-Lower"],["br-best","Blind Rank"],["grid-best","Grid Best"]]}
function lbRender(){
 const boards=lbBoards();
 if(!lbState.board||!boards.some(b=>b[0]===lbState.board))lbState.board=boards[0][0];
 const cur=boards.find(b=>b[0]===lbState.board)||boards[0];
 const rowsHtml=lbState.loading?'<p class="who" style="text-align:center">Loading global standings…</p>'
  :lbState.err?'<div class="empty-box"><p class="who">'+esc(lbState.err)+'</p></div>'
  :(lbState.rows&&lbState.rows.length)?'<div class="lb-list">'+lbState.rows.map((r,i)=>'<div class="lb-row'+(i===0?" top1":i===1?" top2":i===2?" top3":"")+'"><span class="lb-rk">'+(i+1)+'</span><div class="lb-nm"><b>'+esc(r.displayName||"Manager")+'</b><small>'+esc(r.rankTitle||"Sunday League")+'</small></div><strong class="lb-sc">'+Number(r.score||0)+'</strong></div>').join("")+'</div>'
  :'<div class="empty-box"><p class="who">No scores posted yet on <b>'+esc(cur[1])+'</b>. Sign in and play to claim #1!</p></div>';
 $("app").innerHTML='<div class="card mid hud-corners kstyle">'
  +'<div class="khead"><div class="khead-k"><span>Global Standings</span><em class="live">'+esc(cur[1])+'</em></div><div class="kprompt">Leaderboards</div></div>'
  +acctBarHtml()
  +'<div class="lb-tabs">'+boards.map(b=>'<button type="button" class="gh'+(b[0]===cur[0]?" on":"")+'" data-b="'+esc(b[0])+'">'+esc(b[1])+'</button>').join("")+'</div>'
  +rowsHtml
  +'<div class="btn-grid cols2" style="margin-top:12px"><button class="gh" id="lbref" type="button">Refresh</button><button class="gh" id="lbbk" type="button">&larr; Matchday home</button></div></div>';
 wireAcctBar(()=>lbLoad(lbState.board));
 document.querySelectorAll(".lb-tabs button").forEach(b=>b.onclick=()=>lbLoad(b.dataset.b));
 $("lbref").onclick=()=>lbLoad(lbState.board);
 $("lbbk").onclick=()=>{hubOpen=true;S={ph:"setup"};enter=true;draw()};
 if(lbState.rows===null&&!lbState.loading&&!lbState.err)lbLoad(lbState.board);
}
function lbLoad(boardId){
 lbState.board=boardId;lbState.loading=true;lbState.err="";lbRender();
 runLazy("cl",()=>{
  YKBCloud.fetchBoard(boardId).then(res=>{
   if(S.ph!=="lb"||lbState.board!==boardId)return;
   lbState.loading=false;
   if(res&&res.ok){lbState.rows=res.rows||[];lbState.err=""}
   else{lbState.rows=[];lbState.err=(res&&res.err)||"Could not load leaderboard."}
   lbRender();
  });
 },false);
}
function draw(){draw0();post();if(S.ph==="dd"||(S.ph==="end"&&S.mode==="d")){const k=S.dk||dkey(new Date()),d=ST.daily[k];if(d)addShot(dailyImg(d,k))}}
function draw0(){
 if(S.ph==="klog"){runLazy("kr",()=>{stopT();krLogRender()},true);return}
if(S.ph==="setup"){setup();return}
if(S.ph==="ol"){runLazy("ol",()=>olRender(),true);return}
if(S.ph==="wd"){runLazy("wg",()=>{stopT();wordleRender()},true);return}
if(S.ph==="grid"){runLazy("wg",()=>{stopT();gridRender()},true);return}
if(S.ph==="kr"){runLazy("kr",()=>krRender(),true);return}
if(S.ph==="hl"){runLazy("ex",()=>{stopT();hlRender()},true);return}
if(S.ph==="br"){runLazy("ex",()=>{stopT();brRender()},true);return}
if(S.ph==="mx"){runLazy("ex",()=>{stopT();mxRender()},true);return}
if(S.ph==="gnt"){runLazy("ar",()=>{stopT();gntRender()},true);return}
if(S.ph==="drf"){runLazy("ar",()=>{stopT();drfRender()},true);return}
if(S.ph==="cn"){runLazy("pz",()=>{stopT();cnRender()},true);return}
if(S.ph==="tl"){runLazy("pz",()=>{stopT();tlRender()},true);return}
if(S.ph==="tr"){runLazy("ar",()=>{stopT();trRender()},true);return}
if(S.ph==="lg"){runLazy("so",()=>{stopT();lgRender()},true);return}
if(S.ph==="album"){stopT();albumRender();return}
if(S.ph==="lb"){stopT();lbRender();return}
stopT();
if(S.ph==="how"){$("app").innerHTML='<div class="card narrow"><details class="how" id="howbox" open><summary>How to play</summary><p>'+esc(HOWTXT)+'</p></details><button class="btn" id="hkb" type="button">Back</button></div>';$("hkb").onclick=restoreBack;return}
if(S.ph==="st"){
if(typeof trCheck==="function")trCheck();
const ka=krAvg(),gbs=gbest("e")+'/9 · '+gbest("m")+'/9 · '+gbest("h")+'/9',rk=rankInfo(),trN=safeTrCount(),inst=pwaInstallBtnHtml("stinst");
$("app").innerHTML='<div class="card narrow"><section class="rank-card hud-corners tilt" aria-label="Rank tier: '+esc(rk.title)+'"><span class="rk-trophy" aria-hidden="true"><img src="media/trophy-emblem.webp" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'fb\');this.remove()"></span><div class="rk-info"><span class="mode-k">Tier '+rk.lvl+' of '+RANKS.length+'</span><h3>'+esc(rk.title)+'</h3><div class="rk-bar" role="img" aria-label="'+rk.pct+' percent to '+esc(rk.nextTitle)+'"><i style="width:'+rk.pct+'%"></i></div><p class="who">'+(rk.max?'Maximum rank unlocked &middot; <b>'+rk.xp+' XP</b>':'<b>'+rk.xp+'</b> / '+rk.next+' XP &middot; '+rk.rem+' XP to <b>'+esc(rk.nextTitle)+'</b>')+'</p></div></section>'+acctBarHtml()+'<h3>Your stats on this device</h3><div class="stat cols3"><div><b>'+ST.g+'</b><span>Games played</span></div><div><b>'+ST.solved+'</b><span>Players solved</span></div><div><b>'+ST.best+'</b><span>Best streak</span></div><div><b>'+(ST.fast?(ST.fast/1000).toFixed(1)+"s":"None yet")+'</b><span>Fastest solve</span></div><div><b>'+streak()+'</b><span>Daily streak</span></div><div><b>'+albumCount()+'/'+P.length+'</b><span>Album stickers</span></div></div><div class="crest-hd"><span class="crest-mini" aria-hidden="true"><img src="media/crest-emblem.webp" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'fb\');this.remove()"></span><h3>Personal bests</h3></div><div class="stat cols2"><div><b>'+(ST.gntb||0)+'/500</b><span>Gauntlet best</span></div><div><b>'+(ST.drfb||0)+'/100</b><span>Draft 4-3-3</span></div><div><b>'+(ST.cnb||0)+'/100</b><span>Connect 4×4</span></div><div><b>'+(ST.tlb||0)+'/500</b><span>Club Timeline</span></div><div><b>'+(ST.sb||0)+'</b><span>Solo best</span></div><div><b>'+(ST.kb||0)+'</b><span>Krillion best</span></div><div><b>'+(ka?ka+"/700":"None yet")+'</b><span>Krillion avg</span></div><div><b class="stat-compact">'+gbs+'</b><span>Grid best (E · M · H)</span></div><div><b>'+(ST.hlb||0)+'</b><span>Higher-Lower</span></div><div><b>'+(ST.brb||0)+'/100</b><span>Blind Rank</span></div><div><b>'+(ST.mxg||0)+'</b><span>Missing XIs</span></div><div><b>'+trN+'/'+TR_TOTAL+'</b><span>Trophies</span></div></div><div class="btn-grid cols2" style="margin:12px 0 6px"><button class="gh" id="sttr" type="button">Trophy Cabinet</button><button class="gh" id="stlg" type="button">Friend Leagues</button></div>'+distHtml()+achList()+aboutData()+'<div class="btn-grid cols2" style="margin-top:8px"><button class="btn" id="psh" type="button">Share profile card</button>'+(inst||'<button class="gh" id="bk" type="button">Back</button>')+'</div>'+(inst?'<button class="gh" id="bk" type="button" style="width:100%;margin-top:8px">Back</button>':"")+'</div>';
wireAcctBar(()=>draw());wirePwaInstall();$("sttr").onclick=()=>{S={ph:"tr"};enter=true;draw()};$("stlg").onclick=()=>{S={ph:"lg"};enter=true;draw()};$("psh").onclick=()=>shareProfile($("psh"));$("bk").onclick=restoreBack;return}
if(S.ph==="dd"||(S.ph==="end"&&S.mode==="d")){
const k=S.dk||dkey(new Date()),d=ST.daily[k],t="YouKnowBall daily "+k+"\n"+d.g+"\nScore "+d.s+"\n"+location.origin+location.pathname+"?d="+k;
$("app").innerHTML='<div class="card narrow end"><div class="end-hero hud-corners"><span class="rk-trophy sm" aria-hidden="true"><img src="media/trophy-emblem.webp" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'fb\');this.remove()"></span><span class="mode-k">Daily '+esc(k)+'</span><h3>'+(S.ph==="dd"?"Already played today":"Daily complete")+'</h3><div class="end-score"><b>'+esc(d.s)+'</b><span>points</span></div></div><div class="grid" aria-label="Round results">'+esc(d.g)+'</div><p class="who" style="text-align:center">Daily streak: <b>'+streak()+'</b>. New players tomorrow.</p><div class="btn-grid cols2"><button class="btn" id="shmc" type="button">Share card</button><button class="gh" id="cp" type="button">Share text</button></div><button class="gh" id="sc" type="button" style="width:100%;margin-top:8px">Back</button></div>';
$("shmc").onclick=()=>runLazy("so",()=>openShareModal({title:"Daily Classic",score:String(d.s)+" PTS",sub:"Daily "+k,badge:"DAILY "+k,daily:true,visual:{type:"clues",res:Array.isArray(S.res)&&S.res.length?S.res.slice():[...String(d.g||"")].map(ch=>ch==="🟩"?1:ch==="🟨"?3:ch==="🟧"?5:ch==="⬛"?0:-1).filter(n=>n>=0)},rows:[["Score",String(d.s)+" pts"],["Streak",streak()+" days"]],emojiLine:d.g,cta:location.origin+location.pathname+"?d="+k}),false);
$("cp").onclick=()=>share(t,$("cp"));$("sc").onclick=()=>{S={ph:"setup"};enter=true;draw()};return}
if(S.ph==="end"){
const L=S.pl.slice().sort((a,b)=>b.s-a.s),a=tm(0),b=tm(1);
const w=S.teams?(a===b?"The teams tie.":"<b>Team "+(a>b?"A":"B")+"</b> wins."):(()=>{const x=L.filter(y=>y.s===L[0].s).map(y=>esc(y.n)).join(" and ");return L.length>1?(x.includes(" and ")?x+" share the win.":"<b>"+x+"</b> takes it."):(S.mode==="s"?(S.nb?"Run over. New personal best!":"Run over. Personal best "+(ST.sb||0)):(CH?"Challenge finished.":"Game finished."))})();
const lab=S.mode==="p"?"Career path":S.mode==="s"?"Solo":"Classic";
const solved=S.res.filter(x=>x>0).length,top=Math.max(...S.pl.map(x=>x.s));
const stxt="YouKnowBall ⚽ "+(S.teams?lab+" — Team A "+a+" – "+b+" Team B":lab+" — solved "+solved+"/"+S.res.length+" · top "+top+" pts")+"\n"+grid(S.res)+"\n"+rematchLink(S.mode);
$("app").innerHTML='<div class="card narrow end">'+chBanner()+'<div class="end-hero hud-corners"><span class="rk-trophy sm" aria-hidden="true"><img src="media/trophy-emblem.webp" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'fb\');this.remove()"></span><span class="mode-k">'+lab+'</span><h3>Full time</h3></div>'+(S.teams?'<div class="stat cols2"><div><b>'+a+'</b><span>Team A</span></div><div><b>'+b+'</b><span>Team B</span></div></div>':"")+L.map((x,k)=>'<div class="row'+(k===0?" top1":k===1?" top2":k===2?" top3":"")+'" style="animation-delay:'+k*40+'ms"><span><i class="rk">'+(k+1)+'</i>'+esc(x.n)+'</span><b data-to="'+x.s+'" data-from="0">'+x.s+'</b></div>').join("")+'<div class="grid" aria-label="Round results">'+grid(S.res)+'</div><p class="who">'+w+'</p><div class="btn-grid cols2"><button class="btn" id="ag" type="button">Play again</button><button class="gh" id="shmc" type="button">Share card</button><button class="gh" id="chf" type="button">Challenge a friend</button><button class="gh" id="sc" type="button">Settings</button></div></div>';
$("ag").onclick=()=>start(S.mode);$("sc").onclick=()=>{S={ph:"setup"};enter=true;draw()};
$("shmc").onclick=()=>runLazy("so",()=>openShareModal({title:lab,score:S.teams?a+" – "+b:String(top)+" PTS",sub:S.teams?"Team A vs Team B":solved+"/"+S.res.length+" solved",badge:"FULL TIME",visual:{type:"clues",res:S.res.slice()},rows:L.slice(0,4).map((x,i)=>["#"+(i+1)+" "+x.n,x.s+" pts"]),emojiLine:grid(S.res),cta:rematchLink(S.mode)}),false);
$("chf").onclick=()=>challenge($("chf"));return}
if(S.sim){simRender();return}
const p=S.deck[S.i],N=S.deck.length,cs=S.cs||(S.cs=clues(p)),tr=tier(p);
if(!S.t0)S.t0=Date.now();if(S.T&&!S.dl&&!S.done)S.dl=Date.now()+S.T*1000;
const fresh=S.nk!==S.i+":"+S.sh;S.nk=S.i+":"+S.sh;
const sk=S.last===S.t&&S.run>0?S.run:0,skNew=sk&&S.sk!==sk;S.sk=sk;
const nPrev=S.done?S.sh:S.sh-1;
let h='<div class="card play hud-corners kstyle'+(sk?" has-streak":"")+'">'+chBanner()+''
+'<div class="hd bug"><span class="rd">Round <b>'+(S.i+1)+'</b>'+(S.solo&&S.solo.endless?'':' / '+N)+'</span><span class="badge'+(tr===2?" h":"")+'">'+(S.mode==="p"?"Career":TN[tr]+(tr?" +"+tr:""))+'</span>'+(S.solo?'<span class="stk">Strikes <b>'+S.solo.miss+'</b>/3</span>':'')+'<span class="wp">'+(S.done?"Round over":"Worth <b>"+pts()+'</b> '+(pts()===1?"pt":"pts"))+'</span>'+(!S.done&&S.T?'<span id="tl" class="tn">'+S.T+'s</span>':'')+'</div>'
+'<div class="khead"><div class="khead-k"><span>'+(S.mode==="p"?"Career path":S.mode==="s"?"Solo run":S.mode==="d"?"Daily classic":"Classic")+' &middot; Clue '+S.sh+' of 5</span><em class="'+(S.done?"ok":"live")+'">'+(S.done?"Reveal":"Live clue")+'</em></div></div>';
if(sk)h+='<div class="streak'+(skNew?" in":"")+'"><b>'+sk+'</b><span>Streak</span></div>';
h+='<div class="dots">'+S.deck.map((_,k)=>'<i class="'+(k<S.i?"d":k===S.i?"c":"")+'"></i>').join("")+'</div><div class="stack">';
for(let k=0;k<nPrev;k++)h+='<div class="cl tk'+(fresh&&!S.done&&k===nPrev-1?" dr":"")+'" style="--age:'+(nPrev-k)+'"><em>'+(k+1)+'</em><span>'+esc(cs[k])+'</span></div>';
if(!S.done)h+='<div class="cl slab'+(fresh?" nw":"")+'"><em class="cn">Clue '+S.sh+' of 5</em><span class="ct" data-fit>'+esc(cs[S.sh-1])+'</span></div>';
h+='</div>';
if(S.hl&&!S.done)h+='<div class="cl hint"><em>?</em><span>First name starts with '+p.n[0]+', '+p.n.replace(/ /g,"").length+' letters in all</span></div>';
if(!S.done&&S.T)h+='<div class="bar"><i id="tb"></i></div>';
if(S.done){const mm=/scored (\d+)/.exec(S.msg);h+='<div class="rev'+(mm?"":" miss")+'"><div class="rv-main"><small>'+esc(S.msg)+'</small><h2 data-fit>'+spl(p.n)+'</h2><p>'+esc(p.nat)+', '+esc(p.ft)+'</p></div><div class="pts">'+(mm?'<span>+</span><b data-to="'+mm[1]+'" data-from="0">'+mm[1]+'</b>':'<b>0</b>')+'<em>pts</em></div></div>'+pcard(p)+reportBtn(S.mode==="d"?"Daily":rgLab(S.mode),p.n,S.typed)+'<div class="kacts"><button class="btn" id="nx" type="button">'+(S.i+1>=N?"See results":"Next player")+'</button></div>'}
else{h+='<p class="who">'+(S.pl[S.t].n==="You"?"<b>Your</b> turn":"<b>"+esc(S.pl[S.t].n)+"</b>'s turn")+'</p>'+inWrapHtml("g",'placeholder="Type a name" aria-label="Your guess"')+'<div class="sugg" id="gsugg" role="listbox" aria-label="Player suggestions" hidden></div><div class="err" aria-live="polite" id="er">'+esc(S.err)+'</div>'+(S.pick?pickHtml(S.pick):"")+'<div class="play-acts"><button class="btn" id="gb" type="button">Guess</button><div class="'+(S.hl?"":"btn-grid cols2")+'"><button class="gh" id="sk" type="button" style="width:100%">'+(S.sh<5?"Skip to next clue":"Give up")+'</button>'+(S.hl?"":'<button class="gh" id="hl" type="button">Letter hint (-1 pt)</button>')+'</div></div>'}
if(S.teams)h+='<p class="who tmline">Team A <b>'+tm(0)+'</b> and Team B <b>'+tm(1)+'</b></p>';
h+='<div class="chips strip">'+S.pl.map((x,k)=>'<span class="chip'+(!S.done&&k===S.t?' on':'')+'">'+(S.teams?'<i class="tm">'+(k%2?"B":"A")+'</i>':'')+'<span class="nm">'+esc(x.n)+'</span> <b data-to="'+x.s+'" data-from="'+(S.pv&&S.pv[k]!=null?S.pv[k]:x.s)+'">'+x.s+'</b></span>').join("")+'</div><div class="kfoot-row"><button class="gh qt" type="button">Quit game</button></div></div>';
$("app").innerHTML=h;
rgSave();
say(S.done?S.msg+". The answer was "+p.n:"Clue "+S.sh+". "+cs[S.sh-1]);
if(S.pick)wirePicks(i=>{const chosen=S.pickRaw[i];S.pick=null;S.pickRaw=null;if(chosen===S.deck[S.i])classicGoal();else{const pn=!!S.pen;if(pn)S.pl[S.t].s=Math.max(0,S.pl[S.t].s-1);classicMiss(false,pn);if(!S.done){S.err="That is "+chosen.n+", not this round's player. "+S.err;draw()}}});
if(S.done){$("nx").onclick=next}else{$("gb").onclick=()=>guess(false);$("sk").onclick=()=>guess(true);if($("hl"))$("hl").onclick=()=>{S.hl=true;draw()};wireClear("g",()=>setErr("er",""));wireSuggest("g","gsugg",()=>guess(false));$("g").onkeydown=e=>{setErr("er","");if(e.key==="Enter")guess(false)};$("g").focus({preventScroll:true});runT()}}
function setup(){setup0();if(cfg.mode==="d"){dailyCal();addArchive()}}
function dailyCal(){const card=$("app").querySelector(".card");if(!card)return;const now=new Date(),y=now.getFullYear(),m=now.getMonth(),first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate(),today=now.getDate();
let cells="",playedM=0;for(let i=0;i<first;i++)cells+='<span class="cd empty"></span>';
for(let d=1;d<=days;d++){const k=dkey(new Date(y,m,d)),pl=ST.daily[k],cls=d===today?" today":"";
  if(pl){playedM++;cells+='<span class="cd ok'+cls+'" title="Played, '+pl.s+' pts">'+d+'</span>'}else if(d<today)cells+='<span class="cd no'+cls+'">'+d+'</span>';else cells+='<span class="cd'+cls+'">'+d+'</span>'}
const box=document.createElement("div");box.className="dcal dcal-card";box.innerHTML='<div class="dcal-hd"><h3>'+now.toLocaleDateString(undefined,{month:"long",year:"numeric"})+'</h3><span class="badge">'+playedM+' played</span></div><div class="cdh"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div><div class="cgrid">'+cells+'</div><p class="who" style="margin:10px 0 0">Daily streak: <b>'+streak()+'</b>. Green days are played.</p>';card.appendChild(box)}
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
 ["era","All-era explorer","Solve a player from every era on the team sheet"],
 ["krworldie","Worldie","Score a 100-point Krillion answer"],
 ["krhat","Krillion hat-trick","Score 3 Krillion prompts in a row"],
 ["kr500","Consistent striker","Score 500 or more in a Krillion dive"],
 ["grid9","Grid master","Fill all 9 boxes on a Grid"],
 ["day3","Daily hat-trick","Finish all 3 dailies in one day"],
 ["streak7","Seven-day streak","Reach a 7-day daily streak"]];
const LGM={lgPL:"PL",lgLL:"LL",lgSA:"SA",lgBL:"BL",lgL1:"L1",lgOT:"OT"};
const krRuns=()=>[...(Array.isArray(ST.klog)?ST.klog:[]),...Object.values(ST.kdaily||{})];
const has3Run=g=>{let r=0;for(const x of (Array.isArray(g)?g:[])){r=x>0?r+1:0;if(r>=3)return true}return false};
const achOn=id=>!!(ST.ach&&ST.ach[id]);
function achEarned(id){if(id==="first")return (ST.solved||0)>=1;
 if(id==="comeback")return DMODES.some(d=>distRow(d[0])[4]>0);
 if(id==="streak5")return (ST.best||0)>=5;
 if(id==="wordle1")return ST.w1===1||Object.values(ST.wd||{}).some(w=>w&&w.w===1);
 if(id==="solved100")return (ST.solved||0)>=100;
 if(id==="era")return ERAS.every(e=>((ST.era||{})[+e[0].slice(2)]||0)>0);
 if(id==="krworldie")return krRuns().some(r=>r&&Array.isArray(r.g)&&r.g.indexOf(100)>=0);
 if(id==="krhat")return krRuns().some(r=>r&&has3Run(r.g));
 if(id==="kr500")return (ST.kb||0)>=500;
 if(id==="grid9")return (ST.gb||0)>=9||Object.values(ST.gbd||{}).some(v=>v>=9);
 if(id==="day3")return Object.keys(ST.daily||{}).some(k=>ST.wd&&ST.wd[k]&&ST.kdaily&&ST.kdaily[k]);
 if(id==="streak7")return streak()>=7||(ST.ls||0)>=7;
 return ((ST.lg||{})[LGM[id]]||0)>=5}
function achCheck(){ST.ach=ST.ach||{};const got=[];
 ACH.forEach(a=>{if(!ST.ach[a[0]]&&achEarned(a[0])){ST.ach[a[0]]=Date.now();got.push(a)}});
 if(!got.length)return;
 sv();cue("trophy");if(typeof buzz==="function"&&typeof VIB!=="undefined")buzz(VIB.combo);if(typeof fxCallout==="function")fxCallout("BADGE UNLOCKED!",$("app"),"rare");toast("Badge earned: "+got.map(a=>a[1]).join(", "))}
const achEarnedCount=()=>ACH.filter(a=>achOn(a[0])).length;
function achList(){const cnt=achEarnedCount(),pct=Math.round(cnt/ACH.length*100);return '<div class="ach-hd"><h3 style="margin:24px 0 10px">Badges</h3><span class="ach-cnt">'+cnt+' / '+ACH.length+'</span></div><div class="ach-prog" role="img" aria-label="'+cnt+' of '+ACH.length+' badges earned"><i style="width:'+pct+'%"></i></div><ul class="ach">'+ACH.map((a,i)=>'<li style="--i:'+i+'"'+(achOn(a[0])?' class="on"':"")+'><b>'+esc(a[1])+'</b><span>'+(achOn(a[0])?"Earned "+new Date(ST.ach[a[0]]).toLocaleDateString():(a[2]))+'</span></li>').join("")+'</ul>'}
/* word-wrap for the canvas card (measureText-based, so it can never overflow) */
function wrapTxt(x,txt,maxw){const out=[];let cur="";txt.split(" ").forEach(w=>{const t=cur?cur+" "+w:w;if(cur&&x.measureText(t).width>maxw){out.push(cur);cur=w}else cur=t});if(cur)out.push(cur);return out}
const profileText=()=>"YouKnowBall ⚽ my profile\nPlayers solved "+(ST.solved||0)+" · Games played "+(ST.g||0)+" · Best streak "+(ST.best||0)+"\nBadges "+achEarnedCount()+"/"+ACH.length+": "+(ACH.filter(a=>achOn(a[0])).map(a=>a[1]).join(", ")||"none yet")+"\n"+location.origin+location.pathname;
function profileImg(){const earned=ACH.filter(a=>achOn(a[0])),C=getCpal();
 return cardImg("Player profile",(ST.solved||0)+" players solved · "+(ST.g||0)+" games played",x=>{
  const rows=[["Games played",ST.g||0],["Players solved",ST.solved||0],["Best streak in a game",ST.best||0],["Fastest solve",ST.fast?(ST.fast/1000).toFixed(1)+"s":"—"],["Daily streak",streak()],["Dailies played",dailyCount()]];
  x.font="600 38px "+CFONT;
  rows.forEach((r,i)=>{const y=432+i*84;x.fillStyle=C.mut;x.fillText(r[0],70,y);x.fillStyle=C.ink;x.textAlign="right";x.fillText(String(r[1]),1010,y);x.textAlign="left"});
  x.fillStyle=C.accent;x.font="800 48px "+CFONT;x.fillText("BADGES "+earned.length+"/"+ACH.length,70,1046);
  x.fillStyle=C.ink;x.font="600 32px "+CFONT;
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
function rgQuit(){if(S&&RGM.indexOf(S.mode)>=0)rgClear();wsClear();ggClear();if(ST.rgk||ST.rggnt||ST.rgdrf||ST.rgmx||ST.rgcn||ST.rgtl){ST.rgk=null;ST.rggnt=null;ST.rgdrf=null;ST.rgmx=null;ST.rgcn=null;ST.rgtl=null;sv()}} /* quitting a resumable game abandons it */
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
function wsSave(){try{if(typeof WS==="undefined")return;if(WS&&!WS.done){ST.rgw={v:1,key:WS.key||null,t:WS.t.n,g:WS.g.map(r=>r.p.n),won:!!WS.won};sv()}else if(ST.rgw){ST.rgw=null;sv()}}catch(e){}}
function wsClear(){if(ST.rgw){ST.rgw=null;sv()}}
function ggSave(){try{if(typeof GS==="undefined")return;if(GS&&!GS.done){ST.rgg={v:1,rows:GS.rows,cols:GS.cols,f:GS.f.map(x=>x?x.n:null),used:GS.used.slice(),miss:GS.miss,d:GS.d,max:GS.max,hint:!!GS.hint,hl:GS.hl,hm:GS.hm,pool:GS.pool||"x"};sv()}else if(ST.rgg){ST.rgg=null;sv()}}catch(e){}}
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
 if(ST.rgw&&typeof ST.rgw==="object"&&ST.rgw.v===1&&typeof ST.rgw.t==="string")parts.push('<section class="rgban" aria-label="Saved Wordle"><span class="rg-t">Game in progress</span><b>Wordle</b><span class="rg-s">'+(typeof ST.rgw.key==="string"&&ST.rgw.key?"Daily "+esc(ST.rgw.key):"Random puzzle")+' · '+(Array.isArray(ST.rgw.g)?ST.rgw.g.length:0)+' guesses</span><button class="btn" id="rgrw" type="button">Resume</button><button class="gh" id="rgdw" type="button">Discard</button></section>');
 if(ST.rgg&&typeof ST.rgg==="object"&&ST.rgg.v===1&&Array.isArray(ST.rgg.f))parts.push('<section class="rgban" aria-label="Saved Grid"><span class="rg-t">Game in progress</span><b>Grid</b><span class="rg-s">'+ST.rgg.f.filter(Boolean).length+'/9 boxes</span><button class="btn" id="rgrg" type="button">Resume</button><button class="gh" id="rgdg" type="button">Discard</button></section>');
 const K=ST.rgk&&ST.rgk.v===1&&ST.rgk.kr;
 if(K&&typeof K==="object"&&Array.isArray(K.deck)&&K.deck.length===7&&Number.isInteger(K.i)&&K.i>=0&&K.i<7&&(!K.daily||K.dk===dkey(new Date())))parts.push('<section class="rgban" aria-label="Saved Krillion"><span class="rg-t">Game in progress</span><b>Krillion</b><span class="rg-s">'+(K.daily?"Daily "+esc(K.dk):"Practice")+' · prompt '+(K.i+1)+' of 7</span><button class="btn" id="rgrk" type="button">Resume</button><button class="gh" id="rgdk" type="button">Discard</button></section>');
 const GN=ST.rggnt&&ST.rggnt.v===1&&ST.rggnt;
 if(GN&&typeof GN.dk==="string"&&Array.isArray(GN.scores)&&GN.scores.length===5&&Number.isInteger(GN.stage)&&GN.stage>=0&&GN.stage<=4)parts.push('<section class="rgban" aria-label="Saved Daily Gauntlet"><span class="rg-t">Game in progress</span><b>Daily Gauntlet</b><span class="rg-s">'+esc(GN.dk)+' · Stage '+(GN.stage+1)+' of 5</span><button class="btn" id="rgrgnt" type="button">Resume</button><button class="gh" id="rgdgnt" type="button">Discard</button></section>');
 const DR=ST.rgdrf&&ST.rgdrf.v===1&&ST.rgdrf;
 if(DR&&typeof DR.code==="string"&&Array.isArray(DR.picks)&&DR.picks.length===11)parts.push('<section class="rgban" aria-label="Saved Draft Squad"><span class="rg-t">Game in progress</span><b>Draft 4-3-3</b><span class="rg-s">Seed '+esc(DR.code.toUpperCase())+' · '+DR.picks.filter(Boolean).length+'/11 picked</span><button class="btn" id="rgrdrf" type="button">Resume</button><button class="gh" id="rgddrf" type="button">Discard</button></section>');
 const MXS=ST.rgmx&&ST.rgmx.v===1&&ST.rgmx;
 if(MXS&&MXS.scope&&Array.isArray(MXS.slots)&&MXS.slots.length===11)parts.push('<section class="rgban" aria-label="Saved Missing XI"><span class="rg-t">Game in progress</span><b>Missing XI</b><span class="rg-s">'+esc(MXS.scope.name||"4-3-3")+' · '+MXS.slots.filter(s=>s&&s.filled).length+'/11 filled</span><button class="btn" id="rgrmx" type="button">Resume</button><button class="gh" id="rgdmx" type="button">Discard</button></section>');
 const CNS=ST.rgcn&&ST.rgcn.v===1&&ST.rgcn;
 if(CNS&&typeof CNS.seedKey==="string"&&Array.isArray(CNS.board)&&CNS.board.length===16)parts.push('<section class="rgban" aria-label="Saved Connect 4x4"><span class="rg-t">Game in progress</span><b>Connect 4×4</b><span class="rg-s">'+(CNS.daily?"Daily":"Practice")+' · '+(Array.isArray(CNS.solved)?CNS.solved.length:0)+'/4 groups</span><button class="btn" id="rgrcn" type="button">Resume</button><button class="gh" id="rgdcn" type="button">Discard</button></section>');
 const TLS=ST.rgtl&&ST.rgtl.v===1&&ST.rgtl;
 if(TLS&&Array.isArray(TLS.deck)&&TLS.deck.length===5)parts.push('<section class="rgban" aria-label="Saved Club Timeline"><span class="rg-t">Game in progress</span><b>Club Timeline</b><span class="rg-s">'+(TLS.daily?"Daily":"Practice")+' · Player '+(Math.min(4,+TLS.i||0)+1)+' of 5</span><button class="btn" id="rgrtl" type="button">Resume</button><button class="gh" id="rgdtl" type="button">Discard</button></section>');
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
function addArchive(){const card=$("app").querySelector(".card");if(!card)return;const box=document.createElement("div");box.className="arch";box.innerHTML='<h3 style="margin:20px 0 10px">Previous days</h3><div class="arch-grid" id="ar"></div>';card.appendChild(box);const w=$("ar");for(let i=1;i<=7;i++){const d=new Date();d.setDate(d.getDate()-i);const k=dkey(d),done=ST.daily[k];const b=document.createElement("button");b.type="button";b.className="gh"+(done?" done":"");b.textContent=d.toLocaleDateString(undefined,{month:"short",day:"numeric"})+(done?" ✓":"");b.onclick=()=>start("d",k);w.appendChild(b)}}
const CPAL={bg:"#F3E7CF",ink:"#111A2C",mut:"#4F5A6E",accent:"#1B3BD6",accentSoft:"#DEE5FF",soft:"#FBF4E4",ok:"#0B6B45",okInk:"#FFFBF0",mid:"#F5B400",midInk:"#111A2C"};
const CFONT='"Bricolage Grotesque",system-ui,sans-serif';
function cardImg(title,sub,draw){const C=getCpal(),c=document.createElement("canvas");c.width=1080;c.height=1350;const x=c.getContext&&c.getContext("2d");if(!x)return null; /* canvas blocked: skip the share image */
  x.fillStyle=C.bg;x.fillRect(0,0,1080,1350);x.fillStyle=C.accent;x.fillRect(0,0,1080,18);
  x.fillStyle=C.accent;x.font="700 34px "+CFONT;x.fillText("YOUKNOWBALL",70,140);
  x.fillStyle=C.ink;x.font="800 62px "+CFONT;x.fillText(title,70,252);
  x.fillStyle=C.mut;x.font="400 34px "+CFONT;x.fillText(sub,70,318);
  draw(x);x.fillStyle=C.mut;x.font="700 28px "+CFONT;x.fillText("YouKnowBall",70,1316);return c}
function dailyImg(d,k){const C=getCpal();return cardImg("Daily "+k,"Score "+d.s,x=>{x.fillStyle=C.ink;x.font="600 38px "+CFONT;d.g.split("\n").slice(0,12).forEach((ln,i)=>x.fillText(ln,70,420+i*66))})}
function addShot(c){const card=$("app").querySelector(".card");if(!c||!card)return;const box=document.createElement("div");box.className="shot";const url=c.toDataURL("image/png");
  box.innerHTML='<p class="who">Your result card</p><img alt="Result card" src="'+url+'"><div class="r"><button class="gh" id="shr" type="button">Share</button></div>';card.appendChild(box);
  $("shr").onclick=()=>c.toBlob(b=>{if(!b){toast("Long-press the image to save it");return}const f=new File([b],"youknowball.png",{type:"image/png"});if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f],title:"YouKnowBall"}).catch(()=>{});else toast("Long-press the image to save it")})}
let BACK=null;
function stopAll(){clearInterval(homeIv);stopT();if(typeof krStop==="function")krStop();if(typeof kcdIv!=="undefined")clearInterval(kcdIv);if(typeof fxUrgent==="function")fxUrgent(false)}
function restoreBack(){if(BACK){S=BACK;BACK=null;enter=true;draw();if(S.ph==="kr"&&S.kr&&["preview","answer"].includes(S.kr.phase)&&typeof krTimer==="function")krTimer()}else{S={ph:"setup"};enter=true;draw()}}
function openTab(t){
 clearInterval(homeIv);
 if((typeof OL!=="undefined"&&OL)||(typeof R!=="undefined"&&R)){olLeave();return}
 stopT();if(typeof krStop==="function")krStop();if(typeof kcdIv!=="undefined")clearInterval(kcdIv);if(typeof fxUrgent==="function")fxUrgent(false);
 if(t==="social"){if(!["lg","st","how","setup","album","tr","lb"].includes(S.ph))BACK=S;S={ph:"lg"};enter=true;draw();return}
 if(t==="album"){if(!["lg","st","how","setup","album","tr","lb"].includes(S.ph))BACK=S;S={ph:"album"};enter=true;draw();return}
 if(t==="stats"||t==="how"){if(!["st","how","setup","tr","lb","lg","album"].includes(S.ph))BACK=S;S={ph:t==="stats"?"st":"how"};enter=true;draw();return}
 CH=null;BACK=null;hubOpen=true;enter=true;S={ph:"setup"};draw();
}
