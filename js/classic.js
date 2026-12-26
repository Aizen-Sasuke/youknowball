/* YouKnowBall — Classic, Career path, Solo, Daily & Simultaneous pass-the-phone modes. */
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
function start(mode,dk,rand){
if(mode==="w"){runLazy("wg",()=>wordleStart(dk,rand),true);return}if(mode==="g"){runLazy("wg",()=>gridStart(),true);return}
const key=dk||dkey(new Date());let pool,names,R=cfg.R,pen=cfg.pen,ac=cfg.ac,teams=cfg.teams,T=cfg.T;
if(mode==="d"){if(ST.daily[key]){S={ph:"dd",dk:key};draw();return}seed=hs(key);pool=P;names=["You"];R=5;pen=true;ac=false;teams=false;T=0}
else{seed=CH?hs(chSeedCode()):null;pool=P.filter(p=>inPool(p,cfg.pool)&&(mode!=="p"||p.cl.split(", ").length>=4));names=mode==="s"?["You"]:cfg.names;if(mode==="s"){R=cfg.sr||10;pen=false;ac=false;teams=false}}
S={ph:"play",mode,dk:key,pl:names.map(n=>({n,s:0})),deck:shuf(pool).slice(0,Math.min(R,pool.length)),i:0,sh:1,t:0,done:false,msg:"",err:"",last:-1,hl:false,cs:null,res:[],run:0,t0:0,dl:0,pen,ac,teams,T,solo:mode==="s"?{miss:0,endless:R>=99}:null};if(mode==="c"&&cfg.gmo==="sim"){S.sim=true;S.gs=Array(S.pl.length).fill(null);S.pend=0;S.step="gate"}enter=true;
if(!S.deck.length){/* never let an empty pool start a round; go back and say why */
S={ph:"setup"};enter=true;draw();setErr("er","No players match "+POOLNAME(cfg.pool)+(mode==="p"?" with a career path of 4+ clubs":"")+". Pick another filter (or Everyone).");return}
draw();if(mode!=="w"&&mode!=="g")cue("whistle")}
function classicGoal(){
const p=S.deck[S.i],me=S.pl[S.t];stopT();const q=pts(),b=S.last===S.t?1:0,tb=tier(p),tot=q+b+tb;me.s+=tot;S.last=S.t;S.run++;S.done=true;S.res.push(S.sh);S.msg=me.n+" scored "+tot+" ("+q+(b?", +1 streak":"")+(tb?", +"+tb+" "+TN[tb].toLowerCase()+" bonus":"")+")";S.err="";ST.solved++;bumpDist(S.mode,S.sh);ST.lg=ST.lg||{};ST.lg[p.lg]=(ST.lg[p.lg]||0)+1;{const dc=Math.floor(+p.yr/10)*10;ST.era=ST.era||{};ST.era[dc]=(ST.era[dc]||0)+1}const ms=Date.now()-S.t0;if(!ST.fast||ms<ST.fast)ST.fast=ms;ST.best=Math.max(ST.best,S.run);albumUnlock(p);questBump("solve",1);if(tb===2)questBump("legend",1);sv();achCheck();if(typeof trCheck==="function")trCheck();if(S.run>=3)cue("cheer",q);else cue("goal",q);buzz(VIB.solve);confetti();S.fx="glow";draw();const anchor=$("app").querySelector(".pts")||$("app");if(typeof burst==="function")burst(anchor,16);if(typeof fxEdge==="function")fxEdge(S.run>=3?"rare":"goal");if(typeof fxCallout==="function")fxCallout(S.run>=2?"COMBO ×"+S.run:"+"+tot+" PTS",anchor,S.run>=2?"rare":"goal")}
function classicMiss(skip,pn){
const me=S.pl[S.t];
if(S.sh<5){S.sh++;S.t=(S.t+1)%S.pl.length;S.dl=0;S.err=(skip?"Skipped. ":"Not quite"+(pn?", minus 1. ":". "))+"Clue "+S.sh+" goes to "+S.pl[S.t].n+"."}
else{stopT();S.dl=0;S.done=true;S.last=-1;S.run=0;S.res.push(0);S.msg="Nobody got that one";S.err="";if(S.solo)S.solo.miss++;if(typeof fxEdge==="function")fxEdge("miss")}
draw()}
function guess(skip){
const p=S.deck[S.i],me=S.pl[S.t];let pn=false;
if(!skip){const v=norm($("g").value);S.typed=v;if(!v){setErr("er","Type a name first");$("g").focus();return}
 const ms=matchPlayers(v);
 if(ms.length>1&&ms.indexOf(p)<0&&!S.sim){S.pickRaw=ms;S.pick=ms.map(asPick);draw();return}
 if(ms.indexOf(p)>=0){classicGoal();return}
 cue("miss");buzz(VIB.bad);if(typeof fxEdge==="function")fxEdge("miss");S.fx="shake";if(S.pen){me.s=Math.max(0,me.s-1);pn=true}}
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
    const dc=Math.floor(+p.yr/10)*10;ST.era=ST.era||{};ST.era[dc]=(ST.era[dc]||0)+1;albumUnlock(p);questBump("solve",1);if(tier(p)===2)questBump("legend",1);sv();achCheck();if(typeof trCheck==="function")trCheck();
    cue("goal",Math.max.apply(null,solvers.map(k=>S.gs[k].pts)));buzz(VIB.solve);S.fx="glow"}
  else{S.run=0;S.last=-1;S.msg="Nobody got that one";if(sh>=5)S.res.push(0)}
  S.step="reveal";enter=true;draw();if(solvers.length){const anchor=$("app").querySelector(".rev")||$("app");if(typeof burst==="function")burst(anchor,16);if(typeof fxEdge==="function")fxEdge("goal");if(typeof fxCallout==="function")fxCallout("+"+Math.max.apply(null,solvers.map(k=>S.gs[k].pts))+" PTS",anchor,"goal")}else if(typeof fxEdge==="function")fxEdge("miss")}
function simAdvance(){ /* a shared action, only offered after everyone has resolved */
  if(S.done){next();return}
  S.sh++;S.gs=Array(S.pl.length).fill(null);S.pend=0;S.step="gate";S.hl=false;stopT();enter=true;draw()}
function simRender(){
  const p=S.deck[S.i],N=S.deck.length,cs=S.cs||(S.cs=clues(p)),tr=tier(p);
  if(!S.t0)S.t0=Date.now();
  const fresh=S.nk!==S.i+":"+S.sh;S.nk=S.i+":"+S.sh;
  const solved=S.gs.some(g=>g&&g.ok);
  let h='<div class="card play sim hud-corners kstyle">'+chBanner()
   +'<div class="hd bug"><span class="rd">Round <b>'+(S.i+1)+'</b> / '+N+'</span><span class="badge'+(tr===2?" h":"")+'">'+TN[tr]+(tr?" +"+tr:"")+'</span><span class="wp">'+(S.done?"Round over":'Worth <b>'+simPts()+'</b> '+(simPts()===1?"pt":"pts"))+'</span>'+(!S.done&&S.step==="input"&&S.T?'<span id="tl" class="tn"></span>':"")+'</div>'
   +'<div class="khead"><div class="khead-k"><span>Simultaneous &middot; Clue '+S.sh+' of 5</span><em class="'+(S.done?(solved?"ok":"miss"):S.step==="reveal"?"ok":"live")+'">'+(S.done?(solved?"Solved":"Round over"):S.step==="reveal"?"Reveal":S.step==="gate"?"Pass phone":"Sealed guess")+'</em></div></div>'
   +'<div class="dots">'+S.deck.map((_,k)=>'<i class="'+(k<S.i?"d":k===S.i?"c":"")+'"></i>').join("")+'</div><div class="stack">';
  const nPrev=(S.step==="reveal"||S.done)?S.sh:S.sh-1;
  for(let k=0;k<nPrev;k++)h+='<div class="cl tk'+(fresh&&k===nPrev-1?" dr":"")+'" style="--age:'+(nPrev-k)+'"><em>'+(k+1)+'</em><span>'+esc(cs[k])+'</span></div>';
  h+='<div class="cl slab'+(fresh?" nw":"")+'"><em class="cn">Clue '+S.sh+' of 5</em><span class="ct" data-fit>'+esc(cs[S.sh-1])+'</span></div></div>';
  if(!S.done&&S.step==="gate"){
    h+='<div class="simgate"><p class="who">Pass the phone to <b>'+esc(S.pl[S.pend].n)+'</b>. Nobody has seen anyone else\'s guess.</p><button class="btn" id="simg" type="button">'+esc(S.pl[S.pend].n)+' is ready</button></div>'}
  else if(!S.done&&S.step==="input"){
    if(S.hl)h+='<div class="cl hint"><em>?</em><span>First name starts with '+p.n[0]+', '+p.n.replace(/ /g,"").length+' letters in all</span></div>';
    h+='<p class="who">'+esc(S.pl[S.pend].n)+', type your sealed guess. Others cannot see it until the reveal.</p>'
     +inWrapHtml("g",'placeholder="Type a name" aria-label="Your sealed guess"')
     +'<div class="sugg" id="gsugg" role="listbox" aria-label="Player suggestions" hidden></div>'
     +'<div class="err" aria-live="polite" id="er">'+esc(S.err)+'</div>'
     +'<div class="play-acts"><button class="btn" id="gb" type="button">Lock in guess</button><div class="'+(S.hl?"":"btn-grid cols2")+'"><button class="gh" id="sk" type="button" style="width:100%">No guess</button>'+(S.hl?"":'<button class="gh" id="hl" type="button">Letter hint (-1 pt)</button>')+'</div></div>'
     +(S.T?'<div class="bar"><i id="tb"></i></div>':"")}
  else{
    h+='<div class="rev'+(solved?"":" miss")+'"><div class="rv-main"><small>'+esc(S.msg)+(S.done?"":". Next clue.")+'</small>'+(S.done?'<h2 data-fit>'+spl(p.n)+'</h2><p>'+esc(p.nat)+', '+esc(p.ft)+'</p>':"")+'</div></div>'
     +'<p class="who">Everyone\'s guesses for clue '+S.sh+'</p><div class="simrev">'
     +S.pl.map((x,k)=>{const g=S.gs[k];return '<div class="row"><span>'+esc(x.n)+'</span><b>'+(g?(g.ok?"✓ ":"✗ ")+(g.t?esc(g.t):"no guess"):"— no guess (timed out)")+'</b></div>'}).join("")
     +'</div>'+(S.done?pcard(p):"")
     +'<div class="kacts"><button class="btn" id="nx" type="button">'+(S.done?(S.i+1>=N?"See results":"Next player"):"Next clue")+'</button></div>'}
  if(S.teams)h+='<p class="who tmline">Team A <b>'+tm(0)+'</b> and Team B <b>'+tm(1)+'</b></p>';
  h+='<div class="chips strip">'+S.pl.map((x,k)=>'<span class="chip'+(!S.done&&S.step!=="reveal"&&k===S.pend?' on':'')+'">'+(S.teams?'<i class="tm">'+(k%2?"B":"A")+'</i>':'')+'<span class="nm">'+esc(x.n)+'</span> <b data-to="'+x.s+'" data-from="'+(S.pv&&S.pv[k]!=null?S.pv[k]:x.s)+'">'+x.s+'</b></span>').join("")+'</div><div class="kfoot-row"><button class="gh qt" type="button">Quit game</button></div></div>'+(S.ac?DL:"");
  $("app").innerHTML=h;
  say(S.done?S.msg+". The answer was "+p.n:S.step==="reveal"?"Reveal for clue "+S.sh+". "+S.msg:"Clue "+S.sh+". "+cs[S.sh-1]);
  if(!S.done&&S.step==="gate"){$("simg").onclick=simStart}
  else if(!S.done&&S.step==="input"){
    $("gb").onclick=simLock;$("sk").onclick=simPass;
    if($("hl"))$("hl").onclick=()=>{S.hl=true;draw()};
    wireClear("g",()=>setErr("er",""));
    wireSuggest("g","gsugg",()=>simLock());
    $("g").onkeydown=e=>{setErr("er","");if(e.key==="Enter")simLock()};
    $("g").focus({preventScroll:true});runT(simTimeout)}
  else{$("nx").onclick=simAdvance}}
function finish(){
S.ph="end";ST.g++;seed=null;rgClear();let bOpt=null;if(S.mode==="s"){const sc=S.pl[0].s;ST.sg=(ST.sg||0)+1;if(sc>(ST.sb||0)){ST.sb=sc;S.nb=1}bOpt={board:"solo-best",score:ST.sb||0}}
if(S.mode==="d"){const k=S.dk||dkey(new Date());ST.daily[k]={s:S.pl[0].s,g:grid(S.res)};ST.ls=Math.max(ST.ls||0,streak())}
onModeDone(bOpt);if(Math.max(...S.pl.map(x=>x.s))>0)cue("cheer",20);else cue("finish");enter=true;draw();if(Math.max(...S.pl.map(x=>x.s))>0)confetti()}
