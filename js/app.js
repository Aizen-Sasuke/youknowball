/* YouKnowBall — startup bootstrap, version badge, PWA install/offline/update UX, deep links & global listeners. */
$("tg").onclick=()=>setTheme(document.documentElement.dataset.theme!=="light");

/* PWA Install prompt & platform detection */
const YKB_PWA=(()=>{
 let deferred=null,installed=false;
 const ua=(typeof navigator!=="undefined"&&navigator.userAgent||"").toLowerCase();
 const isIOS=/iphone|ipad|ipod/.test(ua);
 const checkStandalone=()=>{try{return matchMedia("(display-mode: standalone)").matches||navigator.standalone===true}catch(e){return false}};
 installed=checkStandalone();
 addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;window.dispatchEvent(new CustomEvent("ykb-pwa-change"))});
 addEventListener("appinstalled",()=>{installed=true;deferred=null;window.dispatchEvent(new CustomEvent("ykb-pwa-change"));toast("YouKnowBall installed!")});
 async function install(){
  if(!deferred)return false;
  deferred.prompt();
  const r=await deferred.userChoice;
  if(r&&r.outcome==="accepted"){installed=true;deferred=null;window.dispatchEvent(new CustomEvent("ykb-pwa-change"));return true}
  return false;
 }
 function openIOSGuide(){
  if($("iosguide"))return;
  const ov=document.createElement("div");ov.id="iosguide";ov.className="sh-ov";ov.setAttribute("role","dialog");ov.setAttribute("aria-modal","true");ov.setAttribute("aria-label","Install on iPhone or iPad");
  ov.innerHTML='<div class="sh-sheet card"><div class="sh-hd"><h3>Install YouKnowBall</h3><button type="button" class="gh" id="ioscls" aria-label="Close guide">&times;</button></div><ol class="ios-steps"><li>Tap the <b>Share</b> icon in Safari\'s toolbar.</li><li>Scroll down and tap <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b> to launch full-screen offline.</li></ol><button type="button" class="btn" id="iosok" style="width:100%">Got it</button></div>';
  document.body.appendChild(ov);
  const close=()=>ov.remove();
  $("ioscls").onclick=close;$("iosok").onclick=close;ov.onclick=e=>{if(e.target===ov)close()};
 }
 return{install,openIOSGuide,isInstalled:()=>installed,isInstallable:()=>!!deferred,isIOS:()=>isIOS&&!installed};
})();
window.YKB_PWA=YKB_PWA;

/* Non-intrusive offline / online indicator */
(function(){
 const el=$("netstat");if(!el)return;
 let tm=null;
 const show=(msg,tone,autoHide)=>{
  clearTimeout(tm);
  el.textContent=msg;el.dataset.tone=tone||"warn";el.hidden=false;
  if(autoHide)tm=setTimeout(()=>{el.hidden=true},3200);
 };
 if(typeof navigator!=="undefined"&&navigator.onLine===false)show("Offline mode — cached games ready","warn",false);
 addEventListener("offline",()=>show("Offline mode — cached games ready","warn",false));
 addEventListener("online",()=>{show("Back online","ok",true);if(typeof cloudSyncSoft==="function")cloudSyncSoft()});
})();

/* Safe non-disruptive service worker update toast */
addEventListener("ykb-sw-update",()=>{
 if($("swupd"))return;
 const bar=document.createElement("div");bar.id="swupd";bar.className="swupd";bar.setAttribute("role","status");
 bar.innerHTML='<span>A new version of YouKnowBall is ready.</span><button type="button" class="btn" id="swreload">Refresh</button><button type="button" class="gh" id="swdismiss" aria-label="Dismiss update">&times;</button>';
 document.body.appendChild(bar);
 $("swreload").onclick=()=>location.reload();
 $("swdismiss").onclick=()=>bar.remove();
});

document.addEventListener("keydown",e=>{
 if(typeof krReel!=="undefined"&&krReel){
  if(e.key==="Enter"||e.key===" "||e.key==="Spacebar"||e.key==="Escape"){e.preventDefault();if(!e.repeat&&typeof krReelDone==="function")krReelDone()}
  return;
 }
 const K=S&&S.kr;if(e.key==="Enter"&&!e.repeat&&K&&K.phase==="result"&&Date.now()-(K.resultAt||0)>600&&!(e.target.closest&&e.target.closest("a,button,input,select,textarea"))&&typeof krNext==="function"){e.preventDefault();krNext()}});
document.querySelectorAll("#tabbar button").forEach(b=>b.onclick=()=>openTab(b.dataset.t));

/* Build badge: read ?v= from app.js itself so the number always matches the served build. */
(function(){const e=$("ver");if(!e)return;const s=Array.from(document.querySelectorAll("script[src]")).find(x=>/app\.js/.test(x.src));const vm=s&&/(?:^|[?&])v=(\d+)/.exec(s.src);if(vm)e.textContent="v"+vm[1]})();
setup();post();
if(window.claude||invOk){modeReady("ol").then(async ok=>{if(!ok)return;try{RM=window.claude?await window.claude.use("room"):null;RSRC=RM?"claude":""}catch(e){RM=null}if(S.ph==="setup"){if(RM)setup();setTimeout(invGo,0)}})}
/* open a challenge, league invite, or a dated daily straight from the link; no params = the normal home screen. */
const rgs=rgGet();
if(typeof LEAGUEOK!=="undefined"&&LEAGUEOK){
 runLazy("so",()=>{if(typeof lgState!=="undefined")lgState.joinPrefill=LEAGUEQ;S={ph:"lg"};enter=true;draw()},true);
}else if(CH){
 if(cfg.mode==="f")runLazy("ar",()=>drfStart(CH.code),true);
 else if(cfg.mode==="n")runLazy("pz",()=>cnStart(false,CH.code),true);
 else if(cfg.mode==="t")runLazy("pz",()=>tlStart(false,CH.code),true);
 else if(!rgs||rgs.ch!==SEEDQ){if(cfg.mode==="w")start("w",null,true);else start(cfg.mode)}
}else if(DAILYOK){
 if(MODEQ==="w")start("w",DAILYQ);
 else if(MODEQ==="k")runLazy("kr",()=>krStart(true,DAILYQ),true);
 else if(MODEQ==="u")runLazy("ar",()=>gntStart(DAILYQ),true);
 else if(MODEQ==="n")runLazy("pz",()=>cnStart(true,DAILYQ),true);
 else if(MODEQ==="t")runLazy("pz",()=>tlStart(true,DAILYQ),true);
 else start("d",DAILYQ);
}else if(MODEOPEN&&MODEQ==="u"){
 runLazy("ar",()=>gntStart(),true);
}else if(MODEOPEN&&MODEQ==="f"){
 runLazy("ar",()=>drfStart(),true);
}else if(MODEOPEN&&MODEQ==="n"){
 runLazy("pz",()=>cnStart(true),true);
}else if(MODEOPEN&&MODEQ==="t"){
 runLazy("pz",()=>tlStart(true),true);
}
/* clear the challenge from anywhere without touching the params in history */
document.addEventListener("click",e=>{
 if(!e.target.closest)return;
 if(e.target.closest("#brand")){openTab("play");return}
 if(e.target.closest("#rgr")){rgResume();return}
 if(e.target.closest("#rgd")){rgDiscard();return}
 if(e.target.closest("#rgrw")){runLazy("wg",wsResume,true);return}
 if(e.target.closest("#rgdw")){wsClear();enter=true;draw();return}
 if(e.target.closest("#rgrg")){runLazy("wg",ggResume,true);return}
 if(e.target.closest("#rgdg")){ggClear();enter=true;draw();return}
 if(e.target.closest("#rgrk")){runLazy("kr",krResume,true);return}
 if(e.target.closest("#rgdk")){if(ST.rgk){ST.rgk=null;sv()}enter=true;draw();return}
 if(e.target.closest("#rgrgnt")){runLazy("ar",()=>gntResume(),true);return}
 if(e.target.closest("#rgdgnt")){if(ST.rggnt){ST.rggnt=null;sv()}enter=true;draw();return}
 if(e.target.closest("#rgrdrf")){runLazy("ar",()=>drfResume(),true);return}
 if(e.target.closest("#rgddrf")){if(ST.rgdrf){ST.rgdrf=null;sv()}enter=true;draw();return}
 if(e.target.closest("#rgrmx")){runLazy("ex",()=>mxResume(),true);return}
 if(e.target.closest("#rgdmx")){if(ST.rgmx){ST.rgmx=null;sv()}enter=true;draw();return}
 if(e.target.closest("#rgrcn")){runLazy("pz",()=>cnResume(),true);return}
 if(e.target.closest("#rgdcn")){if(ST.rgcn){ST.rgcn=null;sv()}enter=true;draw();return}
 if(e.target.closest("#rgrtl")){runLazy("pz",()=>tlResume(),true);return}
 if(e.target.closest("#rgdtl")){if(ST.rgtl){ST.rgtl=null;sv()}enter=true;draw();return}
 if(e.target.closest("#pclr")){cfg.pool="x";save();enter=true;S={ph:"setup"};draw();return}
 if(e.target.closest("#hmback")){CH=null;hubOpen=true;enter=true;S={ph:"setup"};draw();return}
 if(!e.target.closest("#cown"))return;
 CH=null;enter=true;S={ph:"setup"};draw();
});
(function(){const el=$("intro");if(!el)return;
if(matchMedia("(prefers-reduced-motion: reduce)").matches||CH||DAILYOK||MODEOPEN||invOk||(typeof LEAGUEOK!=="undefined"&&LEAGUEOK)||rgs||(function(){try{return sessionStorage.getItem("ykbintro")}catch(e){return 1}})()){el.remove();return}
try{sessionStorage.setItem("ykbintro","1")}catch(e){}
$("it").innerHTML=spl("YouKnowBall",650);$("ik").textContent=P.length+" players on the team sheet";
let gone=false;const go=()=>{if(gone)return;gone=true;el.classList.add("out");setTimeout(()=>el.remove(),340)};
el.addEventListener("click",go);addEventListener("keydown",go,{once:true});setTimeout(go,2100)})();
