/* YouKnowBall — Krillion open-answer mode, prompt index & finish reels. */

/* ---- Krillion (single device): seven open-answer prompts, fixed rarity tiers ----
   Daily draws the same seven prompts for everyone from a dated seed; Practice draws a
   fresh set and skips recently seen prompts. Answers come from the dated CC0 bank in
   js/krillion-data.js. Current-club facts are never read from that bank. */
const KPREVIEW=3,KANSWER=25,KMAX=700,KTL=["Tap-in","Close finish","Free kick","Panenka","Screamer","One in a krillion"];
let kriv=null,krReel=null,krReelTm=null,krReelFocus=false;
const krStop=()=>{clearInterval(kriv);kriv=null;if(typeof fxUrgent==="function")fxUrgent(false)};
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
function krScene(){return '<div class="kstage" aria-hidden="true"><div class="kbeams"></div></div>';}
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
function krHud(K){const done=K.ans.length,showT=K.phase==="preview"||K.phase==="answer",secs=Math.max(0,Math.ceil(K.tl||0)),lo=showT&&K.phase==="answer"&&secs<=6;return '<div class="khud"><span class="kcell"><small>'+(showT?"CLOCK":"GOALS")+'</small>'+(showT?'<b id="kt" class="ktimer'+(lo?" lo":"")+'">'+secs+'s</b>':'<b>'+K.ans.filter(a=>a.ok).length+'</b>')+'</span><i class="ksep" aria-hidden="true"></i><span class="kcell kprog"><small>PROMPT '+(K.i+1)+' OF 7</small><i>'+Array.from({length:7},(_,k)=>'<em class="'+(k<done?"on":k===K.i?"cur":"")+'"></em>').join("")+'</i></span><i class="ksep" aria-hidden="true"></i><span class="kcell kscore"><small>SCORE</small><b>'+K.total+'</b></span></div>'}
function krScope(p){return "Wikidata snapshot "+KD.snapshot+" · senior club career · fixed editorial tiers"}
const KODDS=[3,8,20,60,250,1000];
function krOdds(pts){const i=KD.tiers.indexOf(pts);return i>=0&&KODDS[i]||20}
function krRarity(pts,p){const i=Math.max(0,KD.tiers.indexOf(pts)),rarer=p.a.filter(a=>KD.tiers.indexOf(a[1])<i).length,total=p.a.length;return '<div class="krarity">'+krMeter(pts)+'<span>'+(rarer?("Rarer than "+rarer+" of "+total+" accepted answers"):"The most common answer in this bank")+' · '+(KFIN[i]||"FINISH")+'</span><span class="ksim">Model estimate: about 1 in '+krOdds(pts)+' would pick this tier (simulated, not survey data)</span></div>'}
function krPrompts(daily,dk){
 const seen=Array.isArray(ST.krseen)?ST.krseen.slice(-60):[];
 let pool=daily?KD.prompts:KD.prompts.filter(p=>seen.indexOf(p.id)<0);
 if(pool.length<14)pool=KD.prompts.slice();
 seed=daily?hs("kr"+dk+":"+(KD.snapshot||"")):null;
 const deck=shuf(pool).slice(0,7);
 seed=null;return deck;
}
function krConflictRender(daily,dk){
 const K=ST.rgk&&ST.rgk.kr,kind=K&&K.daily?("Daily "+esc(K.dk||"")):"Practice dive",step=K&&Number.isInteger(K.i)?(K.i+1):1,sc=K&&typeof K.total==="number"?K.total:0;
 const nextLab=daily?"Start today's dive":"Start new practice";
 $("app").innerHTML='<div class="card narrow conflict-card"><div class="mode-hd"><i class="mi" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+(MODEICON.k||"")+'</svg></i><div><h3>Dive in progress</h3><p class="who">You have an unfinished Krillion dive saved on this device.</p></div></div>'
  +'<div class="stat cols3" style="margin:16px 0"><div><b>'+step+'/7</b><span>Prompt</span></div><div><b>'+sc+'</b><span>Score so far</span></div><div><b>'+(K&&K.daily?"Daily":"Practice")+'</b><span>Mode</span></div></div>'
  +'<p class="who">Resume <b>'+kind+'</b> where you left off, or replace it with a fresh dive.</p>'
  +'<div class="btn-grid cols2"><button class="btn" id="kcres" type="button">Resume saved dive</button><button class="gh danger" id="kcrep" type="button">Discard &amp; '+nextLab.toLowerCase()+'</button></div>'
  +'<div class="qrow" style="margin-top:10px;margin-bottom:0"><button class="gh qt" id="kchome" type="button">Back to home</button></div></div>';
 $("kcres").onclick=()=>krResume();
 $("kcrep").onclick=()=>{ST.rgk=null;sv();krStart(daily,dk)};
 $("kchome").onclick=()=>{hubOpen=true;S={ph:"setup"};enter=true;draw()};
 say("Dive in progress. Choose to resume your saved Krillion dive, discard and start a new one, or go back home.");
 post();
}
function krStart(daily,dk){
 if(!KD){setErr("er","Krillion data is missing. Reload the page.");return}
 if(krReel){krReelStop();krReel=null}krReelFocus=false;
 const key=daily?(dk||dkey(new Date())):"";
 if(daily&&ST.kdaily&&ST.kdaily[key]){S={ph:"kr",kr:{daily:true,dk:key,phase:"done",saved:ST.kdaily[key]}};enter=true;draw();return}
 if(ST.rgk&&ST.rgk.v===1&&ST.rgk.kr&&typeof ST.rgk.kr==="object"&&Array.isArray(ST.rgk.kr.deck)&&ST.rgk.kr.deck.length===7&&(!ST.rgk.kr.daily||ST.rgk.kr.dk===dkey(new Date()))){
  krConflictRender(daily,key);return;
 }
 if(ST.rgk){ST.rgk=null;sv()}
 clearInterval(kcdIv);
 const deck=krPrompts(daily,key);
 if(deck.length<7){setErr("er","Not enough Krillion prompts in the answer bank.");return}
 S={ph:"kr",kr:{daily,dk:key,deck,i:0,phase:"preview",tl:KPREVIEW,end:Date.now()+KPREVIEW*1000,tries:0,typed:"",picks:[],confirm:null,ans:[],total:0,msg:""}};
 krSave();cue("whistle");enter=true;draw();krTimer();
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
  if(b){b.style.width=Math.max(0,K.tl/(K.phase==="preview"?KPREVIEW:KANSWER)*100)+"%";if(b.parentNode&&b.parentNode.classList)b.parentNode.classList.toggle("lo",K.phase==="answer"&&K.tl<=6)}
  if(l){l.textContent=Math.ceil(K.tl)+"s";if(l.classList)l.classList.toggle("lo",K.phase==="answer"&&K.tl<=6)}
  if(typeof fxUrgent==="function")fxUrgent(K.phase==="answer"&&K.tl<=6&&K.tl>0);
  if(K.tl<=0){krStop();
   if(K.phase==="preview"){K.phase="answer";K.tl=KANSWER;K.end=Date.now()+KANSWER*1000;K.tries=0;K.typed="";krSave();krRender();krTimer()}
   else krResolve(-1,"Time's up")}
 },100);
}
const SHORT={
 "manchester united":["man utd","man united","manchester utd","utd","mun","man u","mufc","red devils","manchester"],
 "manchester city":["man city","mancity","mcfc","cityzens","manchester"],
 "real madrid":["real","rm","madrid","realmadrid","real madrid cf","los blancos","merengues"],
 "barcelona":["barca","fcb","fc barcelona","blaugrana","blaugranes","culers"],
 "atletico madrid":["atletico","atleti","atletico de madrid","colchoneros","madrid"],
 "chelsea":["cfc","chelsea fc","blues"],
 "arsenal":["afc","gunners","arsenal fc"],
 "liverpool":["lfc","liverpool fc","merseysiders","merseyside reds","reds"],
 "tottenham hotspur":["spurs","tottenham","thfc","coys","lilywhites"],
 "juventus":["juve","uve","juventus fc","bianconeri","old lady","vecchia signora"],
 "milan":["ac milan","acm","rossoneri"],
 "inter milan":["inter","internazionale","nerazzurri","fc inter","internazionale milano","inter milano","milan"],
 "roma":["as roma","giallorossi","la lupa"],
 "napoli":["ssc napoli","partenopei"],
 "lazio":["ss lazio","biancocelesti","lazio roma"],
 "fiorentina":["acf fiorentina","ac fiorentina","viola","la viola"],
 "parma":["parma calcio","parma fc","parma football club","parma calcio 1913"],
 "genoa cfc":["genoa","grifone"],
 "sampdoria":["samp","u sampdoria","la samp"],
 "udinese":["udinese calcio","le zebrette"],
 "bologna":["bologna fc","bologna 1909"],
 "como":["calcio como","como fc","como 1907"],
 "brescia":["brescia calcio"],
 "cagliari":["cagliari calcio"],
 "hellas verona":["verona"],
 "palermo":["palermo fc"],
 "venezia":["venezia fc","venice"],
 "bari":["ssc bari"],
 "monza":["ac monza"],
 "us livorno":["livorno","us livorno 1915"],
 "bayern munich":["bayern","bayern munchen","fc bayern","fcb","bavarians"],
 "borussia dortmund":["dortmund","bvb","bvb 09","die borussen"],
 "bayer 04 leverkusen":["bayer leverkusen","leverkusen","bayer","werkself","die werkself","bayer 04","b04"],
 "schalke 04":["schalke","s04","fc schalke 04","die knappen"],
 "borussia monchengladbach":["gladbach","monchengladbach","borussia mg","die fohlen"],
 "stuttgart":["vfb stuttgart","vfb","die schwaben"],
 "wolfsburg":["vfl wolfsburg","vfl"],
 "werder bremen":["bremen","werder","sv werder bremen"],
 "hamburger":["hamburg","hsv","hamburger sv"],
 "eintracht frankfurt":["eintracht","frankfurt","sge"],
 "kaiserslautern":["1 fc kaiserslautern","fc kaiserslautern","fck"],
 "koln":["1 fc koln","fc koln","cologne"],
 "union berlin":["1 fc union berlin","fc union berlin","eisern union"],
 "freiburg":["sc freiburg"],
 "hertha":["hertha bsc","hertha berlin","alte dame"],
 "hoffenheim":["tsg hoffenheim","tsg 1899 hoffenheim"],
 "mainz 05":["mainz","fsv mainz 05","1 fsv mainz 05"],
 "karlsruher":["karlsruhe","karlsruher sc"],
 "ajax":["afc ajax","ajax amsterdam","de godenzonen","amsterdam"],
 "psv eindhoven":["psv","philips","boeren"],
 "feyenoord rotterdam":["feyenoord","rotterdam"],
 "az alkmaar":["az","alkmaar"],
 "heerenveen":["sc heerenveen"],
 "groningen":["fc groningen"],
 "vitesse":["sbv vitesse","vitesse arnhem","vitesse arnheim"],
 "sparta rotterdam":["sparta","sparta r dam"],
 "brugge":["club brugge","club brugge kv"],
 "anderlecht":["rsc anderlecht"],
 "standard liege":["liege","standard de liege","standard luttich"],
 "genk":["krc genk","racing genk"],
 "paris saint germain":["psg","paris","paris sg","paris st germain","parisians","les parisiens"],
 "monaco":["as monaco","asm","monaco fc"],
 "olympique marseille":["marseille","om","olympique de marseille","les phoceens"],
 "olympique lyonnais":["lyon","olympique lyon","ol","les gones"],
 "lille":["lille osc","losc","losc lille"],
 "nice":["ogc nice","les aiglons"],
 "stade rennais":["rennes","stade rennes","srfc"],
 "nantes":["fc nantes"],
 "girondins bordeaux":["bordeaux","girondins","girondins de bordeaux"],
 "saint etienne":["st etienne","as saint etienne","as st etienne","asse","les verts"],
 "cannes":["as cannes"],
 "metz":["fc metz"],
 "auxerre":["aj auxerre","aja"],
 "le havre":["havre","havre ac","le havre ac"],
 "montpellier herault":["montpellier","montpellier hsc","mhsc"],
 "nimes olympique":["nimes"],
 "stade brestois 29":["brest","stade brestois","brestois"],
 "en avant guingamp":["guingamp","eag"],
 "lens":["rc lens","r c lens"],
 "celtic":["celtic fc","bhoys","hoops","glasgow celtic"],
 "rangers":["rangers fc","gers","glasgow rangers"],
 "hibernian":["hibs","hibernian fc"],
 "porto":["fc porto","dragoes","dragons","futebol clube do porto","fcp"],
 "benfica":["sl benfica","benfica lisbon","aguias"],
 "sporting":["sporting cp","sporting lisbon","sporting portugal","sporting clube de portugal","leoes"],
 "braga":["sc braga"],
 "maritimo":["cs maritimo","c s maritimo"],
 "galatasaray":["galatasaray sk","gala","cimbom","aslanlar"],
 "fenerbahce istanbul":["fenerbahce","fener","fenerbahce sk","sari kanaryalar"],
 "besiktas":["besiktas jk","bjk","kara kartallar","kartallar"],
 "istanbul basaksehir":["basaksehir","ibfk","istanbul basaksehir fk"],
 "trabzonspor":["trabzon"],
 "atletico river plate":["river plate","river","millonario","club atletico river plate"],
 "boca juniors":["boca","cabj","xeneizes"],
 "atletico independiente":["independiente","ca independiente","club atletico independiente"],
 "atletico velez sarsfield":["velez","velez sarsfield","velez sarfield"],
 "estudiantes la plata":["estudiantes","estudiantes de la plata","pincharrata"],
 "atletico penarol":["penarol","club atletico penarol"],
 "nacional":["club nacional","nacional montevideo"],
 "millonarios":["millonarios fc","los embajadores"],
 "social y deportivo colo colo":["colo colo","colo-colo","csd colo colo","el cacique"],
 "newell old boys":["newells","newells old boys","newell s old boys","nob"],
 "regatas flamengo":["flamengo","mengao","mengo","fla","flamengo rj","clube de regatas do flamengo","cr flamengo"],
 "fluminense":["flu","tricolor carioca","fluminense fc"],
 "atletico mineiro":["atletico mg","galo","cam","clube atletico mineiro"],
 "cruzeiro":["cruzeiro ec","raposa","raposas"],
 "corinthians paulista":["corinthians","sport club corinthians paulista","sccp","timao"],
 "sao paulo":["sao paulo fc","spfc","tricolor paulista","sao paulo futebol clube"],
 "santos":["santos fc","peixe","alvinegro praiano"],
 "sociedade esportiva palmeiras":["palmeiras","se palmeiras","verdao"],
 "gremio":["gremio fbpa","tricolor gaucho","imortal"],
 "vasco gama":["vasco","vasco da gama","vasco da gama rj","gigante da colina","cr vasco"],
 "botafogo":["botafogo fr","glorioso","fogao"],
 "internacional":["sc internacional","inter de porto alegre","colorado"],
 "fortaleza":["fortaleza ec"],
 "athletico paranaense":["athletico","atletico paranaense","furacao"],
 "la galaxy":["galaxy","la galaxy fc"],
 "los angeles":["lafc","los angeles fc","la fc"],
 "orlando city":["orlando","orlando city sc"],
 "new york cosmos":["cosmos","ny cosmos"],
 "inter miami":["miami","inter miami cf","herons"],
 "red bull new york":["new york red bulls","ny red bulls","rbny","red bulls"],
 "d united":["dc united","d c united","washington dc"],
 "al nassr":["nassr","al nassr fc"],
 "al hilal":["hilal","al hilal sfc"],
 "al ittihad":["ittihad","al ittihad fc"],
 "al ahli":["al ahli fc","al ahli jeddah"],
 "al sadd":["al sadd sc","al sadd sports club"],
 "vissel kobe":["kobe","vissel"],
 "shakhtar donetsk":["shakhtar","donetsk"],
 "dynamo kyiv":["dynamo kiev","dinamo kyiv","dynamo"],
 "dinamo zagreb":["gnk dinamo zagreb","dinamo","gnk dinamo"],
 "hajduk split":["hajduk","hnk hajduk split"],
 "crvena zvezda":["red star","red star belgrade","zvezda","fk crvena zvezda"],
 "suduva":["fk suduva"],
 "malmo":["malmo ff"],
 "brondby":["brondby if"],
 "molde":["molde fk"],
 "lech poznan":["lech","poznan"],
 "gornik zabrze":["gornik","zabrze"],
 "spartak moscow":["spartak","spartak moskva"],
 "cska moscow":["cska moskva","pfc cska moscow"],
 "cska sofia":["pfc cska sofia"],
 "zenit saint petersburg":["zenit","zenit st petersburg"],
 "dinamo moscow":["dynamo moscow"],
 "kairat":["fc kairat","kairat almaty"],
 "pyunik":["fc pyunik","pyunik yerevan"],
 "kuban krasnodar":["kuban"],
 "anzhi makhachkala":["anzhi"],
 "neftchi baku":["neftchi","neftci baku"],
 "aek athens":["aek","aek athens fc"],
 "olympiacos":["olympiakos","olympiacos fc","oly","thrylos"],
 "red bull salzburg":["salzburg","rb salzburg","fc red bull salzburg"],
 "lask linz":["lask","linz"],
 "basel":["fc basel"],
 "sparta prague":["ac sparta prague","sparta praha","ac sparta"],
 "real sociedad":["sociedad","la real","txuri urdin","txuriurdin","real sociedad de futbol"],
 "sevilla":["sevilla fc","fc sevilla","nervionenses","palanganas"],
 "valencia":["valencia cf","valencia club de futbol","los che"],
 "villarreal":["villarreal cf","yellow submarine","submarino amarillo","villarreal club de futbol"],
 "real zaragoza":["zaragoza","real saragossa"],
 "real valladolid":["valladolid","real valladolid cf"],
 "malaga":["malaga cf","fc malaga","malaga club de futbol"],
 "getafe":["getafe cf","getafe club de futbol"],
 "rayo vallecano":["rayo","vallecano"],
 "levante":["levante ud","granotes"],
 "leganes":["cd leganes"],
 "eibar":["sd eibar"],
 "mallorca":["rcd mallorca","real mallorca"],
 "celta vigo":["celta","rc celta","celeste","celestes"],
 "deportivo coruna":["deportivo","deportivo la coruna","depor","superdepor"],
 "espanyol barcelona":["espanyol","espanol","rcd espanyol","espanyol de barcelona","periquitos"],
 "sporting gijon":["gijon","sporting de gijon"],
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
 "queens park rangers":["qpr"],
 "cardiff city":["cardiff","cardiff city fc","bluebirds"],
 "preston north end":["preston"],
 "millwall":["millwall fc"],
 "wigan athletic":["wigan"],
 "sheffield united":["sheffield utd","blades"],
 "sunderland":["safc","black cats"],
 "swansea city":["swansea","swans"],
 "hull city":["hull","tigers"]
};
const KR_STOP=new Set(["f","c","fc","afc","cf","sc","sfc","club","clube","de","do","da","del","futbol","futebol","football","association","the","sport","sports","calcio","s","k","j","r","v","e","l","u","a","b","as","ac","acf","aj","ssc","ss","sv","vfb","vfl","fsv","tsg","bsc","hsc","fk","sk","jk","kv","ec","fr","cp","ff","if","sl","hnk","gnk","pfc","sbv","rsc","krc","ogc","osc","rc","rcd","cd","ud","sd","se","ca","cr","cs","csd","fbpa","1"]);
const krCore=k=>k.split(" ").filter(w=>!KR_STOP.has(w)&&!/^(18|19|20)\d\d$/.test(w)).join(" ")||k;
function krIndex(p){
 if(p._idx)return p._idx;
 const m=new Map(),add=(k,i)=>{if(!k)return;const v=m.get(k);if(v){if(v.indexOf(i)<0)v.push(i)}else m.set(k,[i])};
 /* Strip common club prefixes, legal suffixes, single-letter initials, and 4-digit founding years
    while keeping "d"/"la"/"los"/"le"/"les" so "D.C. United", "LA Galaxy", "Los Angeles FC" and
    "Le Havre AC" stay distinct from generic fragments. */
 p.a.forEach((a,i)=>{
  const keys=[knorm(a[0]),...String(a[2]||"").split("|").map(knorm).filter(Boolean)];
  keys.forEach(k=>{if(!k)return;add(k,i);const c=krCore(k);if(c){add(c,i);(SHORT[c]||[]).forEach(s=>add(knorm(s),i))}if(c!==k)(SHORT[k]||[]).forEach(s=>add(knorm(s),i))})});
 return p._idx=m;
}
/* Full-universe suggestion pool for Krillion: built once across ALL prompts of each type
   (plus the full P player roster). Never reads prompt.a, so dropdowns stay strictly spoiler-free. */
let _krPool=null;
function krPool(){
 if(_krPool)return _krPool;
 const clubs=new Map(),players=new Map();
 const put=(map,name,extras)=>{
  const label=String(name||"").trim();if(!label)return;
  const kn=knorm(label);if(!kn)return;
  let ent=map.get(kn);
  if(!ent){ent={label,kn,c:krCore(kn),words:kn.split(" "),keys:new Set([kn,krCore(kn)])};map.set(kn,ent)}
  (extras||[]).forEach(x=>{const k=knorm(x);if(k){ent.keys.add(k);const c=krCore(k);if(c)ent.keys.add(c)}});
 };
 if(KD&&Array.isArray(KD.prompts)){
  KD.prompts.forEach(pr=>{
   const isPlayer=pr.id.indexOf("pc-")===0,target=isPlayer?players:clubs;
   pr.a.forEach(a=>{
    const kn=knorm(a[0]),c=krCore(kn);
    const al=String(a[2]||"").split("|").filter(Boolean);
    const sh=isPlayer?[]:[...(SHORT[c]||[]),...(c!==kn?(SHORT[kn]||[]):[])];
    put(target,a[0],al.concat(sh));
   });
  });
 }
 if(typeof P!=="undefined"&&Array.isArray(P)){
  P.forEach(p=>put(players,p.n,(p.a||[]).concat(Object.keys(NICK||{}).filter(k=>NICK[k]===p.n))));
 }
 const fin=map=>[...map.values()].map(e=>({label:e.label,kn:e.kn,c:e.c,words:e.words,keys:[...e.keys]}));
 return _krPool={clubs:fin(clubs),players:fin(players)};
}
function findKrillionSuggest(prompt,raw,limit){
 const q=knorm(raw);if(q.length<2)return[];
 const isPlayer=!!(prompt&&prompt.id&&prompt.id.indexOf("pc-")===0);
 const pool=krPool(),list=isPlayer?pool.players:pool.clubs,lim=limit||6,sub=isPlayer?"Player":"Club";
 const scored=[];
 for(let i=0;i<list.length;i++){
  const e=list[i];let r=-1;
  if(e.kn.indexOf(q)===0||e.c.indexOf(q)===0)r=0;
  else if(e.words.some(w=>w.indexOf(q)===0))r=1;
  else if(e.keys.some(k=>k.indexOf(q)===0))r=2;
  else if(e.kn.indexOf(q)>=0||e.keys.some(k=>k.indexOf(q)>=0))r=3;
  if(r>=0)scored.push([r,e.label]);
 }
 scored.sort((a,b)=>a[0]-b[0]||a[1].localeCompare(b[1]));
 return scored.slice(0,lim).map(x=>({label:x[1],value:x[1],sub}));
}
function krExact(p,typed,idx){
 const q=knorm(typed);if(!q)return -1;
 idx=idx||krIndex(p);const one=v=>(v&&v.length===1)?v[0]:-1;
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
 const exact=krExact(p,typed,idx);if(exact>=0)return [exact];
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
function krShoot(){
 const K=S&&S.kr;if(!K||K.phase!=="answer")return;
 const el=$("kg"),v=(el&&el.value||"").trim().slice(0,MAX_IN);
 if(!v){setErr("ke","Type an answer first");el&&el.focus();return}
  const prompt=K.deck[K.i],hits=krMatchAll(prompt,v);
  if(!hits.length){K.confirm=null;K.tries++;setErr("ke","No match — try another name ("+K.tries+" tries).");cue("miss");buzz(VIB.bad);if(typeof fxEdge==="function")fxEdge("miss");if(el){el.value=v;el.select()}return}
  if(hits.length>1){K.confirm=null;K.picks=hits;K.typed=v;setErr("ke","Several answers fit — choose one below.");krRender();return}
  if(krExact(prompt,v,krIndex(prompt))!==hits[0]){K.confirm={i:hits[0],name:prompt.a[hits[0]][0],typed:v};K.typed=v;setErr("ke","");krRender();return}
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
 if(a){if(pts>=85)cue("cheer",pts);else cue("goal",pts);buzz(VIB.solve);ST.kb=Math.max(ST.kb||0,K.total);if(p.id.indexOf("pc-")===0){const mp=P.find(x=>x.n===a[0]);if(mp){albumUnlock(mp);if(tier(mp)===2)questBump("legend",1)}}sv();if(pts>=60)K.burst=pts;if(typeof fxEdge==="function")fxEdge(pts>=85?"rare":"goal");K.callout=pts>=100?"WORLDIE! +100":pts>=85?"PANENKA! +85":"+"+pts+" PTS"}else{cue("clang");if(typeof fxEdge==="function")fxEdge("miss")}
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
 const avg=L.length?Math.round(L.reduce((a,r)=>a+(+r.s||0),0)/L.length):0;
 const best=L.length?Math.max(ST.kb||0,...L.map(r=>+r.s||0)):(ST.kb||0);
 const kpi=L.length?'<div class="stat cols3"><div><b>'+L.length+'</b><span>Dives logged</span></div><div><b>'+avg+'</b><span>Average score</span></div><div><b>'+best+'</b><span>Best dive</span></div></div>':"";
 const items=L.length?L.map(r=>{
  const isDaily=r.d&&r.d!=="practice",goals=(r.g||[]).filter(x=>x>0).length;
  return '<details class="lgdx"><summary><span class="lgdx-meta"><span class="lgdx-tag'+(isDaily?" daily":"")+'">'+(isDaily?esc(r.d):"Practice")+'</span><small>'+goals+'/7 goals</small></span><b class="lgdx-sc">'+r.s+'<small>/700</small></b></summary><div class="kgrid mini">'+(r.g||[]).map((x,k)=>'<span class="ktile'+((x>0)?" on":"")+'"><i>'+(k+1)+'</i><b>'+x+'</b></span>').join('')+'</div><div class="lgdx-rows">'+(r.a||[]).map(a=>'<div class="krow tier'+a.pts+'"><span class="krow-q">'+esc(a.q)+'</span><b class="pt'+a.pts+'">'+a.pts+'</b><small>'+esc(a.typed||"—")+' → '+esc(a.name||"—")+'</small></div>').join('')+'</div></details>';
 }).join(""):'<div class="empty-box"><p class="who">No dives logged yet.</p><p class="who">Play a daily or practice Krillion dive to start building your matchday logbook.</p></div>';
 card.innerHTML='<div class="card mid"><div class="crest-hd" style="margin-top:0"><span class="crest-mini" aria-hidden="true"><img src="media/crest-emblem.webp" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'fb\');this.remove()"></span><h3>Dive logbook</h3></div>'+kpi+'<div class="lgdx-list">'+items+'</div><div class="btn-grid cols2" style="margin-top:18px"><button class="btn" id="klplay" type="button">Play practice dive</button><button class="gh" id="klbk" type="button">Back home</button></div></div>';
 $("klplay").onclick=()=>krStart(false);
 $("klbk").onclick=()=>{hubOpen=true;S={ph:"setup"};enter=true;draw()};
 post();
}

function krFinish(){
 krStop();
 const K=S.kr,saved={s:K.total,g:K.ans.map(a=>a.pts),log:K.ans.map(a=>({q:a.q,id:a.id,pts:a.pts}))};
  (ST.klog=Array.isArray(ST.klog)?ST.klog:[]).unshift({d:K.daily?K.dk:"practice",t:Date.now(),s:K.total,g:saved.g,a:K.ans.map(a=>({q:a.q,typed:a.typed,name:a.name,pts:a.pts}))});if(ST.klog.length>30)ST.klog.length=30;
 if(K.daily){ST.kdaily=ST.kdaily||{};ST.kdaily[K.dk]=saved}
 ST.kg=(ST.kg||0)+1;ST.g=(ST.g||0)+1;ST.kb=Math.max(ST.kb||0,K.total);questBump("kr",K.total,"max");if(K.daily&&K.dk)cloudPushScore("kr-"+K.dk,K.total);if(ST.rgk)ST.rgk=null;sv();if(typeof achCheck==="function")achCheck();cloudSyncSoft();
 K.phase="done";K.saved=saved;krRender();
}
function krSetup(h){
 h+='<div class="stat cols2" style="margin-top:0"><div><b>'+(ST.kb||0)+'</b><span>Best dive</span></div><div><b>'+(ST.kg||0)+'</b><span>Dives played</span></div></div>'
  +'<p class="who">Seven prompts. Read the scope, type one answer, and go rarer for bigger points — up to 100 per prompt, 700 total. Wrong tries are free while the clock runs; the first match locks that prompt.</p>'
  +'<div class="opts" style="margin-top:14px"><label><input type="checkbox" id="o_snd"'+(cfg.snd?" checked":"")+'>Sound effects</label><label><input type="checkbox" id="o_hap"'+(cfg.hap?" checked":"")+'>Vibration</label></div>'
  +'<div class="step"><i>02</i>Kick off</div>'
  +'<div class="btn-grid cols2"><button class="btn" id="kd" type="button">Play today\'s dive</button><button class="gh" id="kp" type="button">Practice dive</button></div>'
  +(!KD?'<p class="err" aria-live="polite">Krillion data is missing. Reload the page.</p>':"")+'</div>';
 $("app").innerHTML=h;
 wireHub();
 document.querySelectorAll(".opts input").forEach(i=>i.onchange=()=>{cfg[i.id.slice(2)]=i.checked;save()});
 if($("kd"))$("kd").onclick=()=>krStart(true);if($("kp"))$("kp").onclick=()=>krStart(false);
}
let kcdIv=null;
function krStoryImg(total,g){const C=getCpal();return cardImg("Krillion "+total,"7 prompts · "+g.filter(x=>x>0).length+" scored",x=>{
 x.fillStyle=C.accent;x.font="700 46px "+CFONT;x.fillText("TOP BINZ FINISHES",70,420);
 g.forEach((v,k)=>{x.fillStyle=v>=85?C.accent:v>=30?C.accentSoft:C.soft;x.fillRect(70+k*130,470,110,110);x.fillStyle=v>=85?C.okInk:C.ink;x.font="800 52px "+CFONT;x.fillText(String(v),84+k*130,542)});
 x.fillStyle=C.mut;x.font="400 32px "+CFONT;x.fillText("Fixed editorial tiers — not player statistics",70,660)})}
function krFull(K){
 const g=K.saved?K.saved.g:[],total=(K.saved&&typeof K.saved.s==="number")?K.saved.s:(K.total||0),log=(K.saved&&K.saved.log)||K.ans||[];
 const best=Math.max.apply(null,g.concat([0])),bi=g.indexOf(best),scored=g.filter(x=>x>0).length,pct=Math.round(total/700*100);
 const badges=[];
 if(g.indexOf(100)>=0)badges.push("WORLDIE");
 if(scored===7)badges.push("PERFECT DIVE");
 let run=0;log.forEach(a=>{run=a.pts>0?run+1:0;if(run>=3&&badges.indexOf("HAT-TRICK")<0)badges.push("HAT-TRICK")});
 if(log.length&&log[0].pts>0)badges.push("FIRST TOUCH");
 if(g.indexOf(85)>=0)badges.push("DEEP CUT");
 const verdict=total>=500?"WORLD-CLASS DIVE":total>=300?"SOLID STRIKE":total>=100?"FINDING YOUR RANGE":"STILL WARMING UP";
 const legend=[["100","Top bins"],["85","Panenka"],["60","Screamer"],["30","Off the post"],["10-15","Tap-in"],["0","Miss"]];
 const others=log.map((a,k)=>{const p=KD.prompts.find(x=>x.id===a.id),tier=Math.max(0,KD.tiers.indexOf(a.pts)),tot=p?p.a.length:0,n=p?Math.max(1,Math.round(tot*(1-tier/6))):1;return '<div class="krow tier'+a.pts+'"><span>'+(k+1)+'. '+esc(a.q)+'</span><b class="pt'+a.pts+'">'+a.pts+'</b><small>'+n+' of '+tot+' other accepted answers (estimate) · '+(p?p.a.slice(0,4).map(x=>esc(x[0])).join(" · "):"")+'</small></div>'}).join("");
 return '<div class="card mid end ksheet"><div class="ksheet-hero hud-corners"><span class="kcrest" aria-hidden="true"><img src="media/trophy-emblem.webp" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'fb\');this.remove()"></span><p class="kscheme">DIVE #'+(ST.kg||1)+' &middot; '+(K.daily?"DAILY":"PRACTICE")+' SUMMARY</p>'
  +'<div class="ktotal">'+total+'<small>/ 700</small></div><span class="ksheet-verdict">'+verdict+'</span></div>'
  +'<div class="kgrid">'+g.map((x,k)=>'<span class="ktile'+(x>=85?" rare":x>=30?" mid":"")+'"><i>'+(k+1)+'</i><b>'+x+'</b></span>').join("")+'</div>'
  +'<div class="stat cols3" style="margin:12px 0 14px"><div><b>'+scored+'/7</b><span>Scored</span></div><div><b>'+best+'</b><span>Hardest pick'+(bi>=0?' (#'+(bi+1)+')':'')+'</span></div><div><b>'+(ST.kb||0)+'</b><span>Personal best</span></div></div>'
  +(badges.length?'<div class="kbadges"><b>ROUND HONOURS</b><span>'+badges.map(x=>'<i>'+x+'</i>').join("")+'</span></div>':"")
  +'<div class="btn-grid cols2" style="margin:16px 0 10px"><button class="btn" id="kagain" type="button">Play unlimited</button><button class="gh" id="ksh" type="button">Share Match Card</button><button class="gh" id="kstory" type="button">Quick text</button><button class="gh" id="klog2" type="button">Dive logbook</button></div>'
  +(K.daily?'<div class="knextday"><b>NEXT DIVE TOMORROW</b><span id="kcd">'+krClock()+'</span><em>Dive #'+(krDay()+1)+'</em></div>':"")
  +'<div class="ksheet-cols">'
  +'<section class="ksheet-box"><h4>Ball knowledge</h4><div class="kknowbar" role="img" aria-label="'+pct+' percent of 700 points"><i style="width:'+pct+'%"></i><b>'+pct+'%</b></div><p class="who">Share of the 700 points available — fixed editorial tiers.</p></section>'
  +'<section class="ksheet-box"><h4>Your seven shots</h4><div class="kspread">'+g.map((x,k)=>'<i style="height:'+Math.max(5,Math.round(x/100*44))+'px" title="prompt '+(k+1)+': '+x+'"></i>').join("")+'</div><p class="who">Peak height marks 100-point rare answers.</p></section>'
  +'</div>'
  +'<section class="ksheet-box" style="margin-top:12px"><h4>Shot legend</h4><div class="klegend cols3">'+legend.map(x=>'<span><b>'+x[0]+'</b>'+x[1]+'</span>').join("")+'</div></section>'
  +'<section class="ksheet-box" style="margin-top:12px"><h4>Answer mix</h4><div class="klog">'+others+'</div></section>'
  +'<div class="qrow" style="margin:14px 0 0"><button class="gh qt" type="button">Back home</button></div></div>';
}
function krReplayRow(share){
 return '<div class="kthumb'+(share?"":" solo")+'"><span>REPLAY</span><span class="kthumb-btns"><button class="gh" id="kreplay" type="button">Replay finish</button>'+(share?'<button class="gh" id="kmini" type="button">Share card</button>':"")+'</span></div>';
}
function krRender(){
 const K=S&&S.kr;if(!K)return;
 if(krReel&&K.phase!=="result"){krReelStop();krReel=null}
  if(K.phase==="done"){
   document.body.dataset.ktier="";delete document.body.dataset.kv;
   const g=(K.saved&&K.saved.g)||[],total=(K.saved&&typeof K.saved.s==="number")?K.saved.s:(K.total||0);
   const log=(K.saved&&K.saved.log)||K.ans||[];
   const link=location.origin+location.pathname+(K.daily?"?m=k&d="+K.dk:"?m=k");
   const bars=g.map(x=>x>=85?"🟨":x>=60?"🟩":x>0?"🟦":"⬛").join("");
   const txt="YouKnowBall Krillion · "+(K.daily?"Daily "+K.dk:"Practice")+"\n"+total+"/700\n"+bars+"\n"+link;
   const scored=g.filter(x=>x>0).length,best=Math.max.apply(null,g.concat([0]));
   const krSpec=()=>({title:"Krillion",sub:(K.daily?"Daily "+K.dk:"Practice Dive"),score:total+" / 700",daily:Boolean(K.daily),badge:total>=500?"WORLD-CLASS":K.daily?"DAILY DIVE":"PRACTICE",visual:{type:"krillion",shots:g},rows:[["Scored",scored+" / 7 prompts"],["Hardest pick",best+" pts"],["Personal best",(ST.kb||0)+" / 700"],["Top answer",log.reduce((a,b)=>(b.pts>(a.pts||0)?b:a),{name:"—",pts:-1}).name||"—"]],spoilerRows:[["Scored",scored+" / 7 prompts"],["Hardest pick",best+" pts"],["Personal best",(ST.kb||0)+" / 700"]],emojiLine:bars,cta:link});
   $("app").innerHTML=krScene()+'<div class="kwrap kdone">'+krFull(K)+'</div>';
   $("ksh").onclick=()=>runLazy("so",()=>openShareModal(krSpec()),false);
   $("kstory").onclick=()=>share(txt,$("kstory"));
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
 const tier=last&&last.ok?Math.max(0,KD.tiers.indexOf(last.pts)):-1;
 const isLight=document.documentElement.dataset.theme!=="dark";
 const phaseLabel=K.phase==="preview"?"Get ready":K.phase==="answer"?"Answer live":K.phase==="all"?"All answers":(last&&last.ok?"Scored":"Missed");
 const topnav='<div class="ktopnav" role="group" aria-label="Krillion settings"><button class="gh" id="kstats" type="button">Stats</button><button class="gh" id="ktheme" type="button" aria-pressed="'+String(!isLight)+'" aria-label="'+(isLight?"Switch to dark theme":"Switch to light theme")+'">'+(isLight?"Dark":"Light")+'</button><button class="gh" id="kcb" type="button" aria-pressed="'+String(!!cfg.cb)+'">CB '+(cfg.cb?"on":"off")+'</button><button class="gh" id="klow" type="button" aria-pressed="'+String(!!cfg.low)+'">FX '+(cfg.low?"low":"full")+'</button><button class="gh" id="ksnd" type="button" aria-pressed="'+String(!!cfg.snd)+'">Sound '+(cfg.snd?"on":"off")+'</button></div>';
 const nextBtn='<button class="btn" id="knx" type="button">'+(K.i===6?"See full time":"Next prompt")+' &raquo;</button><p class="kenter">or press Enter</p>';
 const subActs='<div class="ksub-acts btn-grid cols2"><button class="gh kallbtn" id="kall" type="button">See all answers</button><a class="gh rpt" href="'+reportHref("Krillion",p.q,last?last.typed:"")+'">Report answer</a></div>';
 let h=krScene()+'<div class="kwrap kgame">'+topnav+krHud(K)+'<div class="kboard hud-corners'+(result?" res":"")+(K.phase==="all"?" allview":"")+'"'+(result?' tabindex="-1"':"")+(tier>=0?' data-tier="'+last.pts+'"':"")+'>'
   +'<div class="khead"><div class="khead-k"><span>'+(K.daily?"Daily dive":"Practice")+' &middot; Prompt '+(K.i+1)+' of 7</span><em'+(K.phase==="answer"?' class="live"':result&&last&&!last.ok?' class="miss"':result&&last&&last.ok?' class="ok"':"")+'>'+phaseLabel+'</em></div>'
   +'<div class="kprompt">'+esc(p.q)+'</div><p class="kscope">'+esc(krScope(p))+'</p></div>';
 if(result){
  if(last.ok){
   h+='<div class="kres-hero ok'+(last.pts>=85?" rare":last.pts>=60?" high":"")+'">'
    +(last.pts>=60?'<div class="kcrest-row"><span class="kcrest" aria-hidden="true"><img src="media/crest-emblem.webp" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'fb\');this.remove()"></span><div class="kbig"><b>'+(KFIN[tier]||"FINISH")+'</b><span>+'+last.pts+'</span><em>'+(KTAG[tier]||"")+'</em></div></div>':'<div class="kbig"><b>'+(KFIN[tier]||"FINISH")+'</b><span>+'+last.pts+'</span><em>'+(KTAG[tier]||"")+'</em></div>')
    +'</div>'
    +'<div class="kans-box"><span class="kans-lbl">Accepted answer</span><div class="kans">'+esc(last.name)+'</div></div>'
    +'<div class="krarity-box">'+krRarity(last.pts,p)+'</div>'
    +krReplayRow(true)
    +'<div class="kacts">'+nextBtn+'</div>'
    +subActs;
  }else{
   h+='<div class="kres-hero miss"><div class="kbig miss"><b>MISS</b><span>0</span><em>wrong answer</em></div></div>'
    +'<div class="kans-box miss"><span class="kans-lbl">Your answer</span><div class="kans">'+esc(last.typed||"No answer")+'</div></div>'
    +'<div class="kmiss-hint"><span>A fitting answer</span><b>'+esc(p.a[0][0])+'</b></div>'
    +krReplayRow(false)
    +'<div class="kacts">'+nextBtn+'</div>'
    +subActs;
  }
 }
 if(K.phase==="all"){
   h+='<div class="kall"><div class="kall-hd"><div><h4>All accepted answers</h4><p class="who">Fixed tier scores from the snapshot bank.</p></div><span class="kall-cnt">'+p.a.length+'</span></div><div class="kall-list">'+p.a.map(a=>'<div class="krow tier'+a[1]+'"><span>'+esc(a[0])+'</span><b class="pt'+a[1]+'">'+a[1]+'</b></div>').join('')+'</div></div>'
    +'<div class="kacts"><button class="btn" id="kback" type="button">Back to result</button></div>';
  }
 if(K.phase==="preview")h+='<div class="krbar"><i id="ktb" style="width:'+kw+'%"></i></div><p class="kphase-note">Read the scope &mdash; the answer clock opens next.</p><div class="kacts"><button class="btn" id="kstart" type="button">Start answering</button></div>';
 if(K.phase==="answer")h+='<div class="krbar"><i id="ktb" style="width:'+kw+'%"></i></div>'
   +'<div class="kinput-wrap"><div class="kinput">'+inWrapHtml("kg",'aria-label="Your answer" placeholder="Type an answer..." value="'+esc(K.typed)+'"')+'<button class="btn" id="kgo" type="button">Shoot</button></div>'
    +'<div class="sugg" id="ksugg" role="listbox" aria-label="Suggestions" hidden></div>'
    +'<div class="err" aria-live="polite" id="ke"></div></div>'
    +(K.picks&&K.picks.length>1?pickHtml(K.picks.map(i=>({n:K.deck[K.i].a[i][0],sub:K.deck[K.i].a[i][1]+" pts"}))):"")
    +(K.confirm?'<div class="kconfirm" role="group" aria-label="Confirm correction"><p class="who">Did you mean <b>'+esc(K.confirm.name)+'</b>?</p><div class="btn-grid cols2"><button class="btn" id="ky" type="button">Yes, shoot</button><button class="gh" id="kn" type="button">No, try again</button></div></div>':"")
    +'<p class="ktip"><b>Tip:</b> suggestions cover the whole bank, not just this prompt. Rarer answers score more.</p>'
    +'<div class="kacts"><button class="gh idk" id="kpass" type="button">I don\'t know &middot; Skip</button></div>';
 h+='<div class="kfoot-row"><button class="gh qt kquit" type="button">Quit</button></div></div></div>';
 $("app").innerHTML=h;
 if($("kall"))$("kall").onclick=()=>{K.phase="all";krRender()};
 if($("kback"))$("kback").onclick=()=>{K.phase="result";krRender()};
 if(result){
 $("knx").onclick=krNext;
   if($("kreplay"))$("kreplay").onclick=()=>{const last=K.ans[K.ans.length-1];if(!last)return;krReelSet(last);krRender()};
   if($("kmini"))$("kmini").onclick=()=>runLazy("so",()=>openShareModal({title:"Krillion",sub:(K.daily?"Daily "+K.dk:"Practice Dive")+" · In Progress",score:K.total+" / 700",daily:Boolean(K.daily),badge:"LIVE DIVE",visual:{type:"krillion",shots:K.ans.map(a=>a.pts)},rows:[["Prompts played",K.ans.length+" / 7"],["Personal best",(ST.kb||0)+" / 700"]],cta:location.origin+location.pathname+(K.daily?"?m=k&d="+K.dk:"?m=k")}),false);
   if(K.burst){const pts=K.burst;K.burst=0;if(typeof burst==="function")setTimeout(()=>burst(document.querySelector(".kboard .kbig")||document.querySelector(".kboard"),pts>=85?20:14),40)}
   if(K.callout){const txt=K.callout,rare=last&&last.pts>=85;K.callout="";if(typeof fxCallout==="function")setTimeout(()=>fxCallout(txt,document.querySelector(".kboard .kbig")||document.querySelector(".kboard"),rare?"rare":"goal"),60)}
   if(krReelFocus){document.body.dataset.kv="1";const bd=document.querySelector(".kboard.res");if(bd){try{bd.focus({preventScroll:true})}catch(e){bd.focus()}}krReelFocus=false}
  }else if(krReelFocus)krReelFocus=false;
  $("kstats").onclick=()=>{krStop();clearInterval(kcdIv);BACK=S;S={ph:"st"};enter=true;draw()};
  $("ktheme").onclick=()=>setTheme(document.documentElement.dataset.theme!=="light");
  $("ksnd").onclick=()=>{cfg.snd=!cfg.snd;save();$("ksnd").textContent="Sound "+(cfg.snd?"on":"off");$("ksnd").setAttribute("aria-pressed",String(!!cfg.snd))};
   $("kcb").onclick=()=>{cfg.cb=!cfg.cb;save();applyOpts();$("kcb").textContent="CB "+(cfg.cb?"on":"off");$("kcb").setAttribute("aria-pressed",String(!!cfg.cb))};
   $("klow").onclick=()=>{cfg.low=!cfg.low;save();applyOpts();$("klow").textContent="FX "+(cfg.low?"low":"full");$("klow").setAttribute("aria-pressed",String(!!cfg.low))};
 if(K.phase==="preview")$("kstart").onclick=()=>{krStop();K.phase="answer";K.tl=KANSWER;K.end=Date.now()+KANSWER*1000;K.tries=0;K.typed="";krSave();krRender();krTimer()};
 if(K.phase==="answer"){
   wirePicks(i=>{const pick=K.picks?K.picks[i]:-1,typed=K.typed;K.picks=[];if(pick>=0)krResolve(pick,typed)});
   if($("ky"))$("ky").onclick=()=>{const c=K.confirm;K.confirm=null;krResolve(c.i,c.typed)};
   if($("kn"))$("kn").onclick=()=>{K.confirm=null;K.typed="";K.tries++;setErr("ke","No match — try another name ("+K.tries+" tries).");krRender()};
  $("kgo").onclick=krShoot;$("kpass").onclick=krPass;
  wireClear("kg",()=>{K.typed="";setErr("ke","")});
  wireSuggest("kg","ksugg",()=>krShoot(),raw=>findKrillionSuggest(p,raw,6));
  $("kg").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();e.stopPropagation();krShoot()}};$("kg").focus({preventScroll:true});
 }
 if(K.phase!=="result")say(p.q);
}
