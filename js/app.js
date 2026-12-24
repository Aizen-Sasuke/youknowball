/* YouKnowBall — startup bootstrap, version badge, deep links & global listeners. */
$("tg").onclick=()=>setTheme(document.documentElement.dataset.theme!=="light");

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
/* open a challenge or a dated daily straight from the link; no params = the normal home screen.
   A challenge that is already in progress is NOT restarted: Home shows the Resume banner instead. */
const rgs=rgGet();
if(CH){if(!rgs||rgs.ch!==SEEDQ){if(cfg.mode==="w")start("w",null,true);else start(cfg.mode)}}
else if(DAILYOK){if(MODEQ==="w")start("w",DAILYQ);else if(MODEQ==="k")runLazy("kr",()=>krStart(true,DAILYQ),true);else start("d",DAILYQ)}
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
