/* YouKnowBall — PeerJS online rooms (host-authoritative live race & simultaneous). */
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
let pr,mem={},pidOwner={},myid="",hs=[],tmr=null,ct=null,conns=[],hc=null,done=false;
const cleanGuest=p=>{if(!p||typeof p!=="object"||Array.isArray(p))return null;const out={};
 if(typeof p.nm==="string")out.nm=p.nm.slice(0,14);
 if(typeof p.at==="number"&&isFinite(p.at))out.at=p.at;
 if(typeof p.pid==="string"&&/^[a-z0-9]{4,32}$/.test(p.pid))out.pid=p.pid;
 if(p.g&&typeof p.g==="object"&&!Array.isArray(p.g)){const g=p.g;
  if(Number.isInteger(g.r)&&Number.isInteger(g.sh)&&typeof g.t==="string"&&typeof g.k==="number"&&isFinite(g.k))
   out.g={r:g.r,sh:g.sh,t:g.t.slice(0,40),k:g.k}}
 return out};
const view=()=>Object.keys(mem).map(id=>({peer:id,by:null,isMe:id===myid,sameTab:id===myid,kind:"viewer",guest:false,presence:mem[id],updatedAt:Date.now()}));
const fire=()=>{clearTimeout(tmr);tmr=setTimeout(()=>{const v=view();hs.forEach(f=>f({peers:v,joined:[],left:[],updated:[]}))},20)};
const bcast=()=>{/* strip sealed guesses (g) and private reconnect tokens (pid) before broadcasting to peers */
 const out={};Object.keys(mem).forEach(id=>{const p=Object.assign({},mem[id]);delete p.g;delete p.pid;out[id]=p});
 conns.forEach(c=>{try{c.send({t:"s",m:out})}catch(e){}});fire()};
const api={name,emit:async()=>{},on:()=>()=>{},peers:view,lock:()=>{},
presence:async q=>{const c=JSON.parse(JSON.stringify(q));mem[myid]=Object.assign(mem[myid]||{},c);if(host)bcast();else{fire();try{hc.send({t:"p",p:c})}catch(e){}}},
onPeers:f=>{hs.push(f);setTimeout(()=>f({peers:view(),joined:[],left:[],updated:[]}),0);return()=>{hs=hs.filter(x=>x!==f)}},
connected:()=>true,onConnection:()=>()=>{},leave:async()=>{clearTimeout(tmr);clearTimeout(ct);try{pr.destroy()}catch(e){}}};
const ice=window.GTP_ICE?{config:{iceServers:window.GTP_ICE}}:{};
if(host){pr=new Peer(NS+name,ice);
pr.on("open",id=>{myid=id;mem[id]={};clearTimeout(ct);done=true;res(api)});
ct=setTimeout(()=>{if(!done)rej({code:"upstream_error"})},20000);
pr.on("error",e=>{if(!done){clearTimeout(ct);rej({code:e.type==="unavailable-id"?"limit_reached":"upstream_error"})}});
pr.on("open",()=>olStatus(""));
pr.on("disconnected",()=>{olStatus("Lost signal, reconnecting...");try{pr.reconnect()}catch(e){}});
pr.on("connection",c=>{/* a started room still accepts connections so a dropped player can rejoin and resume; only the 8-player cap rejects. */if(conns.length>=7||Object.keys(mem).length>=8){c.on("open",()=>{try{c.send({t:"x",m:"This room is full (8 players max)."})}catch(e){}setTimeout(()=>{try{c.close()}catch(e){}},400)});return}conns.push(c);c.on("open",()=>{mem[c.peer]=mem[c.peer]||{};bcast()});c.on("data",d=>{if(!d||d.t!=="p")return;const clean=cleanGuest(d.p);if(!clean)return;if(clean.pid){const cur=pidOwner[clean.pid];if(cur&&cur!==c.peer&&mem[cur])delete clean.pid;else pidOwner[clean.pid]=c.peer}mem[c.peer]=Object.assign(mem[c.peer]||{},clean);bcast()});const gone=()=>{conns=conns.filter(x=>x!==c);const old=mem[c.peer];if(old&&old.pid&&pidOwner[old.pid]===c.peer)delete pidOwner[old.pid];delete mem[c.peer];bcast()};c.on("close",gone);c.on("error",gone)})}
else{pr=new Peer(undefined,ice);
pr.on("open",id=>{myid=id;mem[id]={};hc=pr.connect(NS+name,{reliable:true});hc.on("open",()=>{clearTimeout(ct);done=true;res(api)});hc.on("data",d=>{if(d&&d.t==="s"&&d.m&&typeof d.m==="object"){mem=d.m;fire()}if(d&&d.t==="x"){if(OL)OL.gone=1;olFail(String(d.m||"Disconnected"))}});hc.on("close",()=>{mem={};fire();olRetry()});ct=setTimeout(()=>{if(!done)rej({code:"not_found"})},15000)});
pr.on("error",e=>{if(!done){clearTimeout(ct);rej({code:e.type==="peer-unavailable"?"not_found":"upstream_error"})}})}
})}}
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
h+='<div class="step"><i>01</i>Your name</div><input id="on" maxlength="14" autocomplete="off" placeholder="Name" aria-label="Your name" value="'+esc(cfg.on||"")+'"><div class="form-grid cols2" style="margin-top:12px">'+opt("rd","Rounds",[[5,"5"],[10,"10"],[15,"15"]],[5,10,15].includes(cfg.R)?cfg.R:10)+opt("sp","New clue / timer",[[10,"10 seconds"],[15,"15 seconds"],[20,"20 seconds"],[25,"25 seconds"]],cfg.sp||15)+opt("og","Room mode",[["live","Live race"],["sim","Simultaneous"],["kr","Krillion (7 prompts)"]],cfg.og||"live")+poolCtl(cfg.pool)+'</div><div style="margin-top:12px"><label class="lab" for="ors">Room seed, optional</label><input id="ors" maxlength="10" placeholder="Empty = random" autocomplete="off" aria-label="Room seed, optional" value="'+esc(cfg.rs||"")+'"></div>'+poolExtra(cfg.pool)+'<div class="opts"><label><input type="checkbox" id="o_otm"'+(cfg.otm?" checked":"")+'>Teams, A vs B</label><label><input type="checkbox" id="o_pen"'+(cfg.pen?" checked":"")+'>Wrong guess costs 1</label><label><input type="checkbox" id="o_snd"'+(cfg.snd?" checked":"")+'>Sound effects</label><label><input type="checkbox" id="o_hap"'+(cfg.hap?" checked":"")+'>Vibration</label></div><div class="step"><i>02</i>Open the room</div><button class="btn" id="hs" type="button" style="width:100%">Host a room</button><div class="step"><i>03</i>Or join a friend</div><div class="input-act"><input id="jc" maxlength="6" autocomplete="off" autocapitalize="off" placeholder="Room code" aria-label="Room code"><button class="gh" id="jn" type="button">Join room</button></div><div class="err" aria-live="polite" id="er"></div><p class="who" style="font-size:13px;margin-top:10px">'+(RSRC==="claude"?"Everyone playing must open this page while signed in to claude.ai with access to it. People on a public link can not join a room.":"Share the code with friends anywhere. Everyone opens this page and taps Join room.")+'</p></div>';
$("app").innerHTML=h;
 wireHub();
document.querySelectorAll(".opts input").forEach(i=>i.onchange=()=>{cfg[i.id.slice(2)]=i.checked;save()});
const go=async host=>{const nm=$("on").value.trim(),code=host?genCode():$("jc").value.trim().toLowerCase();if(!nm){setErr("er","Add your name first");return}if(!host&&!/^[a-z0-9]{6}$/.test(code)){setErr("er","Enter the 6 character room code");return}if(!RM){if(!await olLoad()){setErr("er",NOROOM);return}if(S.ph!=="setup"||!$("on"))return}setErr("er","");cfg.on=nm;if(host){cfg.R=+$("rd").value;cfg.sp=+$("sp").value;cfg.og=$("og").value;cfg.otm=$("o_otm").checked;cfg.pool=$("pl").value;if($("ors"))cfg.rs=$("ors").value.trim().toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,10)}save();olStart(host,nm,code)};
$("hs").onclick=()=>go(true);$("jn").onclick=()=>go(false);$("on").onkeydown=e=>{if(e.key==="Enter"&&$("jc").value.trim())$("jn").click()};olLoad().catch(()=>{})}
const olCard=(h,c)=>{$("app").innerHTML='<div class="card '+(c||"narrow")+'">'+h+'<p id="ost" class="who ost" role="status" aria-live="polite"></p></div>';post()};
const oclHtml=(cl,fin)=>cl.map((c,i)=>!fin&&i===cl.length-1?'<div class="cl slab nw"><em class="cn">Clue '+(i+1)+' of 5</em><span class="ct" data-fit>'+esc(c)+'</span></div>':'<div class="cl tk'+(!fin&&i===cl.length-2?" dr":"")+'" style="--age:'+((fin?cl.length:cl.length-1)-i)+'"><em>'+(i+1)+'</em><span>'+esc(c)+'</span></div>').join("");
/* room settings, shown in the lobby before the host starts (identical for every player) */
const osetHtml=s=>{const t=(s&&s.set)||{},r=Number(t.r),sp=Number(t.sp),gm=t.gmode==="kr"?"Krillion (7 prompts)":t.gmode==="sim"?"Simultaneous":"Live race";return '<p class="who oset" role="note">Room settings: <b>'+(isFinite(r)&&r>0?r:"")+'</b> '+(t.gmode==="kr"?"prompts":"rounds")+' · timer <b>'+(isFinite(sp)&&sp>0?sp:"")+'s</b> · Teams <b>'+(t.teams?"on":"off")+'</b> · Mode <b>'+gm+'</b>'+(t.gmode==="kr"?"":' · Wrong guess <b>'+(t.pen?"costs 1":"free")+'</b>')+'</p>'};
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
function olRetry(){if(!OL||OL.host||OL.gone||OL.hgone||OL.leaving||S.ph!=="ol")return;rejoins++;if(rejoins>3){olHostEnd("Lost the connection to the host.");return}olStatus("Connection lost. Rejoining ("+rejoins+"/3)...");const n=OL.nm,c=OL.code;clearTimeout(OL.retryTm);OL.retryTm=setTimeout(()=>{if(!OL||OL.host||OL.gone||OL.hgone||OL.leaving||S.ph!=="ol")return;OL.retryTm=null;clearInterval(OL.iv);OL.un.forEach(u=>{try{u()}catch(e){}});try{R&&R.leave()}catch(e){}R=null;olStart(false,n,c)},2000)}
async function keepAwake(){try{if("wakeLock" in navigator&&OL&&OL.host)WL=await navigator.wakeLock.request("screen")}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&OL&&OL.host)keepAwake()});
function olFail(m){if(OL){clearInterval(OL.iv);clearTimeout(OL.retryTm);OL.retryTm=null}olCard('<h3>'+esc(m)+'</h3><button class="gh" id="lv" type="button">Back</button>');$("lv").onclick=olLeave}
/* the host left (or the link to it folded): keep the last scores on screen instead of a bare error */
function olHostEnd(m){if(!OL)return;const cs=cleanSnap(OL.H);clearInterval(OL.iv);clearTimeout(OL.retryTm);OL.retryTm=null;OL.un.forEach(u=>{try{u()}catch(e){}});OL.hgone=1;
 const sc=(cs&&cs.sc?cs.sc.slice():[]).sort((a,b)=>b[1]-a[1]);
 olCard('<h3>Host left</h3><p class="who">'+esc(m)+' The scores below are the last seen.</p>'+(sc.length?sc.map((x,k)=>'<div class="row'+(k===0?" top1":k===1?" top2":k===2?" top3":"")+'"><span><i class="rk">'+(k+1)+'</i>'+esc(x[0])+(x[2]===me()?" (you)":"")+'</span><b>'+x[1]+'</b></div>').join(""):"")+'<div class="qrow" style="margin-top:14px"><button class="gh" id="lv" type="button" style="width:100%">Back</button></div>');
 const e=$("lv");if(e)e.onclick=olLeave}
function olLeave(){if(OL&&OL.leaving)return;if(typeof fxUrgent==="function")fxUrgent(false);const wasHost=!!(OL&&OL.host),cur=OL;
 if(cur){cur.leaving=true;clearInterval(cur.iv);clearTimeout(cur.retryTm);cur.retryTm=null;clearTimeout(cur.leaveTm);cur.leaveTm=null;cur.un.forEach(u=>{try{u()}catch(e){}})}
 if(WL){try{WL.release()}catch(e){}WL=null}
 const fin=()=>{if(cur){clearTimeout(cur.leaveTm);cur.leaveTm=null}try{R&&R.leave()}catch(e){}R=null;OL=null;HS=null;hubOpen=true;S={ph:"setup"};enter=true;draw()};
 if(wasHost&&R){try{R.presence({bye:1})}catch(e){}cur.leaveTm=setTimeout(fin,400)}else fin()}
const pubId=id=>"p"+hs("ykb-pub:"+String(id||"")).toString(36);
const me=()=>pubId(PID); /* public room key derived from PID so the private per-tab id never leaves the host */
function cleanSnap(raw){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
 if(!["lobby","play","end"].includes(raw.ph))return null;
 const num=(v,d=0,min=-1e9,max=1e9)=>{const n=Number(v);return Number.isFinite(n)?Math.min(max,Math.max(min,n)):d};
 const str=(v,max=160)=>typeof v==="string"?v.slice(0,max):"";
 const gmode=["sim","kr"].includes(raw.gmode)?raw.gmode:"live";
 const sc=Array.isArray(raw.sc)?raw.sc.slice(0,16).filter(x=>Array.isArray(x)&&x.length>=3).map(x=>[str(x[0],24),num(x[1],0,0,1e6),str(x[2],48),x[3]===0||x[3]===1?x[3]:null]):[];
 const cl=Array.isArray(raw.cl)?raw.cl.slice(0,5).map(x=>str(x,280)):[];
 const fb={};if(raw.fb&&typeof raw.fb==="object"&&!Array.isArray(raw.fb)){Object.keys(raw.fb).slice(0,16).forEach(k=>{if(!UNSAFE_KEYS.has(k)&&typeof raw.fb[k]==="string")fb[k.slice(0,48)]=raw.fb[k].slice(0,32)})}
 const st=raw.set&&typeof raw.set==="object"&&!Array.isArray(raw.set)?raw.set:{};
 const set={r:num(st.r,0,0,99),sp:num(st.sp,15,1,120),teams:!!st.teams,gmode:["sim","kr"].includes(st.gmode)?st.gmode:"live",pen:!!st.pen};
 const kr=raw.kr&&typeof raw.kr==="object"&&!Array.isArray(raw.kr)?{q:str(raw.kr.q,240),id:str(raw.kr.id,80),count:num(raw.kr.count,0,0,5000)}:null;
 let res=null;
 if(raw.res&&typeof raw.res==="object"&&!Array.isArray(raw.res)){
  const all=Array.isArray(raw.res.all)?raw.res.all.slice(0,16).filter(x=>x&&typeof x==="object"&&!Array.isArray(x)).map(x=>({id:str(x.id,48),nm:str(x.nm,24),t:str(x.t,64),ok:!!x.ok,pts:num(x.pts,0,0,100),tm:x.tm===0||x.tm===1?x.tm:null})):[];
  res={n:str(raw.res.n,80),nat:str(raw.res.nat,60),ft:str(raw.res.ft,280),by:str(raw.res.by,24),pts:num(raw.res.pts,0,0,100),solved:!!raw.res.solved,sh:Math.min(5,Math.max(1,Math.trunc(num(raw.res.sh,1,1,5)))),all};
 }
 return {ph:raw.ph,r:num(raw.r,0,0,99),N:num(raw.N,0,0,99),sh:Math.min(5,Math.max(0,Math.trunc(num(raw.sh,0,0,5)))),cl,tl:num(raw.tl,0,0,300),T:num(raw.T,15,1,120),w:num(raw.w,1,0,20),res,sc,fb,at:num(raw.at,0,0,1e15),gmode,set,kr,nsub:num(raw.nsub,0,0,16),nact:num(raw.nact,0,0,16)};
}
async function olStart(host,nm,code,retry){
if(OL){clearTimeout(OL.retryTm);clearTimeout(OL.leaveTm);clearInterval(OL.iv)}
OL={host,nm,code,k:0,un:[],sig:"",H:null,ps:[],last:"",hold:null,hgone:0,retryTm:null,leaveTm:null,leaving:false};S={ph:"ol"};enter=true;
olCard('<h3>Connecting</h3><p class="who">Opening room '+esc(code.toUpperCase())+'</p>');
try{R=await RM.join("ykb-"+code,host);await R.presence({nm,at:Date.now(),pid:PID});if(!host)rejoins=0}catch(e){const c=e&&e.code;if(host&&c==="limit_reached"&&!retry){olStart(host,nm,genCode(),1);return}olFail(c==="not_found"?"No room with that code. Check it and try again.":"Could not open the room ("+(c||"error")+").");return}
if(host){keepAwake();HS={ph:"lobby",r:0,N:cfg.R,sh:0,clues:[],tl:0,res:null,sc:{},fb:{},subs:{},deck:[],idx:-1,ans:null,k:{},T:cfg.sp||15,at:Date.now(),gmode:cfg.og||"live",set:{r:cfg.R,sp:cfg.sp||15,teams:!!cfg.otm,gmode:cfg.og||"live",pen:!!cfg.pen}};OL.iv=setInterval(hostTick,1000)}
OL.un.push(R.onPeers(ch=>{if(!OL)return;OL.ps=ch.peers;
 if(!OL.host&&ch.peers.some(p=>p.presence&&p.presence.bye)){olHostEnd("The host left the room.");return}
 if(OL.host)hostSync();else{const h=ch.peers.filter(p=>p.kind==="viewer"&&!p.isMe&&p.presence&&p.presence.h&&typeof p.presence.h==="object").sort((a,b)=>(Number(a.presence.h.at)||0)-(Number(b.presence.h.at)||0))[0];OL.H=h?cleanSnap(h.presence.h):null}olRender()},e=>olFail("Connection lost ("+e.code+").")))}
const snap=()=>{const act=Object.keys(HS.sc).filter(id=>HS.sc[id].active);/* an unsolved clue keeps the answer private (it is not the round's end yet) */let res=HS.res?((HS.gmode==="sim"&&!HS.res.solved&&HS.res.sh<5)?Object.assign({},HS.res,{n:"",nat:"",ft:""}):HS.res):null;if(res&&Array.isArray(res.all))res=Object.assign({},res,{all:res.all.map(x=>Object.assign({},x,{id:pubId(x.id)}))});const fb={};Object.entries(HS.fb).forEach(([id,v])=>{fb[pubId(id)]=v});const kr=(HS.gmode==="kr"&&HS.ans&&HS.ans.q)?{q:HS.ans.q,id:HS.ans.id,count:Array.isArray(HS.ans.a)?HS.ans.a.length:0}:null;return {ph:HS.ph,r:HS.r,N:HS.N,sh:HS.sh,cl:HS.clues.slice(0,HS.sh),tl:HS.tl,T:HS.T,w:Math.max(1,6-HS.sh),res,sc:Object.entries(HS.sc).map(([id,x])=>[x.nm,x.s,pubId(id),x.tm]),fb,at:HS.at,gmode:HS.gmode,set:HS.set,kr,nsub:act.filter(id=>HS.subs[id]).length,nact:act.length}};
function hostPub(){const j=JSON.stringify(snap());if(j===OL.last)return;OL.last=j;R.presence({h:JSON.parse(j)}).catch(()=>{})}
function hostSync(){
Object.keys(HS.sc).forEach(id=>{HS.sc[id].active=false});
HS.syncing=true; /* collect presence first: hostSub must not resolve mid-loop while
  players later in the list are still marked inactive (that ended 3+ player steps early). */
try{
OL.ps.filter(p=>p.kind==="viewer"&&p.presence&&p.presence.nm).forEach(p=>{
 const id=pKey(p);const nm=String(p.presence.nm).slice(0,14);
 if(!HS.sc[id])HS.sc[id]={nm,s:0,tm:null};
 HS.sc[id].nm=nm;HS.sc[id].active=true;
 const g=p.presence.g;
 if(!p.isMe&&g&&g.r===HS.r){
   if(HS.gmode==="sim"||HS.gmode==="kr"){if(HS.gmode==="kr"||g.sh===HS.sh)hostSub(id,g.t,g.k)}
   else if(g.k>(HS.k[id]||0)){HS.k[id]=g.k;hostGuess(id,g.t)}
 }});
}finally{HS.syncing=false}
hostPub();if(HS.gmode==="sim"||HS.gmode==="kr")maybeResolve()}
function hostGuess(id,text){
if(HS.ph!=="play"||HS.res||!HS.sc[id])return;const v=norm(String(text).slice(0,40));if(!v)return;const a=HS.ans;
if(hit(v,a)){const pts=Math.max(1,6-HS.sh)+tier(a);HS.sc[id].s+=pts;HS.res={n:a.n,nat:a.nat,ft:a.ft,by:HS.sc[id].nm,pts};HS.tl=5;HS.fb[id]=HS.k[id]+":1"}
else{if(HS.set.pen)HS.sc[id].s=Math.max(0,HS.sc[id].s-1);HS.fb[id]=HS.k[id]+":0"}
hostPub();olRender()}
/* simultaneous, host-authoritative: guests' sealed guesses are held in HS.subs (never published),
   the step resolves once — when every active player has submitted, or the timer runs out — and
   only then does HS.res carry anyone's guess to the other clients. */
function hostSub(id,text,k){
 if(!HS||HS.ph!=="play"||(HS.gmode!=="sim"&&HS.gmode!=="kr")||HS.res)return;
 const cur=HS.subs[id];if(cur&&+cur.k&&+k&&+k<+cur.k)return; /* changed guess / duplicate re-send: keep the latest */
 HS.subs[id]={t:String(text||"").slice(0,64),k:+k||0};
 maybeResolve();hostPub();olRender()}
function maybeResolve(){
 if(!HS||HS.ph!=="play"||(HS.gmode!=="sim"&&HS.gmode!=="kr")||HS.res||HS.syncing)return;
 const ids=Object.keys(HS.sc).filter(id=>HS.sc[id].active);
 if(ids.length&&ids.every(id=>HS.subs[id]))hostResolve()}
function hostResolve(){
 const a=HS.ans;if(!a)return;const all=[];let solved=false;
 if(HS.gmode==="kr"){
  Object.keys(HS.sc).forEach(id=>{
   const rec=HS.sc[id],sub=HS.subs[id];
   if(!rec.active&&!sub)return;
   const t=sub?sub.t:"";
   let ok=false,pts=0,matched="";
   if(t&&typeof krMatchAll==="function"){
    const hits=krMatchAll(a,t);
    if(hits&&hits.length){const best=hits.map(i=>a.a[i]).sort((x,y)=>y[1]-x[1])[0];if(best){ok=true;pts=best[1];matched=best[0];rec.s+=pts;solved=true}}
   }
   all.push({id:id,nm:rec.nm,t:ok?matched:t,ok:ok,pts:pts,tm:rec.tm});
  });
  const top=all.slice().sort((x,y)=>y.pts-x.pts)[0];
  const sample=Array.isArray(a.a)&&a.a.length?a.a.slice(0,4).map(x=>x[0]).join(" · "):"";
  HS.res={n:a.q,nat:(a.a?a.a.length:0)+" accepted answers",ft:sample,solved:solved,all:all,sh:1,by:top&&top.ok?top.nm:"",pts:top?top.pts:0};
  HS.tl=6;HS.subs={};hostPub();olRender();return;
 }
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
function hostNext(){HS.idx++;if(HS.idx>=HS.deck.length){HS.ph="end";return}const a=HS.deck[HS.idx];HS.ans=a;HS.r=HS.idx+1;HS.clues=HS.gmode==="kr"?[a.q]:clues(a);HS.sh=1;HS.tl=HS.T;HS.res=null;HS.fb={};HS.subs={}}
function hostTick(){if(!HS||!OL||S.ph!=="ol")return;if(HS.ph==="play"){HS.tl--;if(HS.tl<=0){if(HS.gmode==="kr"){if(HS.res)hostNext();else hostResolve()}else if(HS.gmode==="sim"){if(HS.res){if(HS.res.solved)hostNext();else if(HS.sh<5){HS.sh++;HS.tl=HS.T;HS.res=null;HS.subs={}}else hostNext()}else hostResolve()}else{if(HS.res)hostNext();else if(HS.sh<5){HS.sh++;HS.tl=HS.T}else{HS.res={n:HS.ans.n,nat:HS.ans.nat,ft:HS.ans.ft,by:"",pts:0};HS.tl=5}}}}hostPub();olRender()}
async function hostStart(){
 const gm=cfg.og||"live";
 if(gm==="kr"){
  olStatus("Loading Krillion prompts…");
  const ok=await modeReady("kr");
  if(!ok||!syncKD()){olStatus("Could not load Krillion bank.");return}
  seed=cfg.rs?hs("kr"+cfg.rs):null;HS.deck=shuf(KD.prompts).slice(0,7);seed=null;
  HS.N=HS.deck.length;HS.idx=-1;HS.gmode="kr";HS.T=Math.max(15,cfg.sp||25);
  HS.set={r:HS.N,sp:HS.T,teams:!!cfg.otm,gmode:"kr",pen:false};OL.ec=0;
  Object.keys(HS.sc).sort().forEach((id,k)=>{HS.sc[id].s=0;HS.sc[id].tm=cfg.otm?k%2:null});
  HS.subs={};HS.ph="play";HS.at=Date.now();cue("whistle");hostNext();hostPub();olRender();try{R.lock(true)}catch(e){}return;
 }
 const pool=P.filter(x=>inPool(x,cfg.pool));if(!pool.length){olStatus("No players match "+POOLNAME(cfg.pool)+". Pick another filter (or Everyone).");return}
 seed=cfg.rs?hs("kr"+cfg.rs):null;HS.deck=shuf(pool).slice(0,Math.min(HS.N,pool.length));seed=null;
 HS.N=HS.deck.length;HS.idx=-1;HS.gmode=gm;HS.set={r:HS.N,sp:HS.T,teams:!!cfg.otm,gmode:HS.gmode,pen:!!cfg.pen};OL.ec=0;
 Object.keys(HS.sc).sort().forEach((id,k)=>{HS.sc[id].s=0;HS.sc[id].tm=cfg.otm?k%2:null});
 HS.subs={};HS.ph="play";HS.at=Date.now();cue("whistle");hostNext();hostPub();olRender();try{R.lock(true)}catch(e){}}
function olRender(){
if(!OL||!R||OL.gone||OL.hgone||OL.leaving||S.ph!=="ol")return;const s=OL.host?snap():cleanSnap(OL.H);
if(!s){olCard('<h3>Waiting for the host</h3><p class="who">Room '+esc(OL.code.toUpperCase())+'. If the host left, start a new room.</p><button class="gh" id="lv" type="button">Leave</button>');$("lv").onclick=olLeave;OL.sig="w";return}
const sim=s.ph==="play"&&s.gmode==="sim";
const sig=s.ph+":"+(s.ph==="play"?(s.r+(sim?":"+s.sh:"")+":"+s.gmode):"");
if(sig!==OL.sig){OL.sig=sig;OL.nc=0;OL.rv=0;OL.cf=0;OL.fk=0;OL.simc=0;OL.hold=null;olBuild(s)}
olUpd(s)}
function olBuild(s){
const lv='<button class="gh" id="lv" type="button">Leave room</button>';
if(s.ph==="lobby"){const iu=location.origin+location.pathname+"?room="+OL.code;olCard('<h3>Room code</h3><div class="code" data-fit>'+esc(OL.code.toUpperCase())+'</div><p class="who" style="margin-top:0">Friends open this page, tap Online, and join with this code.</p>'+osetHtml(s)+'<div class="chips" id="opl"></div>'+(RSRC==="peer"?'<button class="gh" id="inv" type="button" style="width:100%;margin-bottom:14px">Copy invite link</button><div class="oqr" id="oqr"></div>':"")+(OL.host?'<div class="btn-grid cols2"><button class="btn" id="st2" type="button">Start game</button>'+lv+'</div>':'<p class="who">Waiting for the host to start.</p><div class="qrow" style="margin:8px 0 0">'+lv+'</div>'));$("lv").onclick=olLeave;if(OL.host)$("st2").onclick=hostStart;if($("inv"))$("inv").onclick=()=>{if(navigator.share)navigator.share({title:"YouKnowBall",text:"Join my room",url:iu}).catch(()=>{});else cp($("inv"),iu)};if($("oqr")){const oc=OL.code;olQr(iu);qrReady().then(ok=>{if(ok&&OL&&OL.code===oc&&$("oqr")&&$("oqr").hidden)olQr(iu)})}return}
if(s.ph==="end"){if(OL&&!OL.ec){OL.ec=1;ST.g=(ST.g||0)+1;sv();cue("cheer",25)}const teams=!!(s.set&&s.set.teams),L=s.sc.slice().sort((a,b)=>b[1]-a[1]);let ta=0,tb=0;if(teams)L.forEach(x=>{if(x[3]===0)ta+=x[1];else if(x[3]===1)tb+=x[1]});olCard('<div class="end-hero hud-corners"><span class="rk-trophy sm" aria-hidden="true"><img src="media/trophy-emblem.webp" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'fb\');this.remove()"></span><span class="mode-k">'+(s.gmode==="kr"?"Online Krillion":"Online room")+'</span><h3>Full time</h3></div>'+L.map((x,k)=>'<div class="row'+(k===0?" top1":k===1?" top2":k===2?" top3":"")+'" style="animation-delay:'+k*40+'ms"><span><i class="rk">'+(k+1)+'</i>'+esc(x[0])+(x[2]===me()?" (you)":"")+'</span><b data-to="'+x[1]+'" data-from="0">'+x[1]+'</b></div>').join("")+(teams?'<div class="stat cols2" style="margin-top:14px"><div><b>'+ta+'</b><span>Team A</span></div><div><b>'+tb+'</b><span>Team B</span></div></div>':"")+'<p class="who"><b>'+esc(L.length&&L[0][1]>0?L[0][0]:"Nobody")+'</b> takes it.</p>'+(OL.host?'<div class="btn-grid cols2"><button class="btn" id="ag2" type="button">Back to lobby</button>'+lv+'</div>':'<div class="qrow" style="margin:8px 0 0">'+lv+'</div>'),"narrow end");if(L.length&&L[0][1]>0)confetti();$("lv").onclick=olLeave;if(OL.host)$("ag2").onclick=()=>{HS.ph="lobby";hostPub();olRender();try{R.lock(false)}catch(e){}};return}
const sim=s.gmode==="sim",isKr=s.gmode==="kr";
olCard('<div class="hd bug"><span class="rd">'+(isKr?"Prompt":"Round")+' <b id="orn"></b></span><span class="wp">'+(isKr?'<b id="ow"></b>':'Worth <b id="ow"></b>')+'</span>'+(sim||isKr?'<span class="osub" id="osub" role="status"></span>':"")+'<span id="ot" class="tn"></span></div>'+(isKr?'<div class="khead"><div class="khead-k"><span>Online Krillion</span><em class="live">Rarer answers score more</em></div><div class="kprompt" id="okq"></div><p class="kscope" id="oksc"></p></div>':'<div class="stack" id="ocl"></div>')+'<div class="bar"><i id="otb"></i></div><div id="orv"></div><input id="og" aria-label="Your guess" placeholder="'+(isKr?"Type an answer...":"Type a name")+'" autocomplete="off" autocapitalize="off"><div class="err" id="ofb"></div><div class="btn-grid cols2" style="margin-top:12px"><button class="btn" id="ogb" type="button">'+(sim||isKr?"Lock in":"Guess")+'</button>'+lv+'</div><div class="strip" id="obw"><span class="strip-l">Live scores</span><div id="obd"></div></div>',"play olp hud-corners kstyle");
$("lv").onclick=olLeave;$("ogb").onclick=olGuess;$("og").onkeydown=e=>{if(e.key==="Enter")olGuess()};if((!sim&&!isKr)||!OL.hold)$("og").focus({preventScroll:true})}
function olGuess(){
if(!OL)return;const v=$("og").value.trim();if(!v)return;const s=OL.host?snap():OL.H;if(!s||s.res)return;
if((s.gmode==="sim"||s.gmode==="kr")&&OL.hold)return; /* one sealed guess per step, until the reveal */
OL.k=Date.now();
if(s.gmode==="sim"||s.gmode==="kr"){OL.hold=v.slice(0,64);$("og").value="";$("ofb").textContent="Locked in. Waiting for the others...";cue("lock");
 if(OL.host)hostSub(PID,v,OL.k);else R.presence({g:{r:s.r,sh:s.sh||1,t:v.slice(0,64),k:OL.k}}).catch(()=>{});
 if($("og")){$("og").disabled=true;$("ogb").disabled=true}
 return}
$("og").value="";$("ofb").textContent="Checking";
if(OL.host){HS.k[PID]=OL.k;hostGuess(PID,v)}else R.presence({g:{r:s.r,sh:s.sh,t:v.slice(0,40),k:OL.k}}).catch(()=>{})}
function olUpd(s){
if(s.ph==="lobby"){$("opl").innerHTML=s.sc.map(r=>'<span class="chip">'+(r[3]!=null?'<i class="tm">'+(r[3]?"B":"A")+'</i>':'')+esc(r[0])+(r[2]===me()?" (you)":"")+'</span>').join("");return}
if(s.ph!=="play")return;
const sim=s.gmode==="sim",isKr=s.gmode==="kr";
$("orn").textContent=s.r+" of "+s.N;$("ow").textContent=isKr?"Up to 100 pts":s.w+(s.w===1?" point":" points");$("ot").textContent=s.tl+"s";
if($("osub"))$("osub").textContent=s.nsub+"/"+s.nact+" locked in";
const bar=$("otb");bar.style.width=Math.max(0,s.tl/(s.res?(isKr?6:5):s.T)*100)+"%";bar.parentNode.classList.toggle("lo",!s.res&&s.tl<=5);$("ot").classList.toggle("lo",!s.res&&s.tl<=5);if(typeof fxUrgent==="function")fxUrgent(!s.res&&s.tl<=5&&s.tl>0);
if(isKr&&s.kr){if($("okq"))$("okq").textContent=s.kr.q;if($("oksc"))$("oksc").textContent=s.kr.count+" accepted answers in the bank"}
else if(!isKr&&OL.nc!==s.cl.length){OL.nc=s.cl.length;say("Clue "+s.cl.length+". "+s.cl[s.cl.length-1]);$("ocl").innerHTML=oclHtml(s.cl,!!s.res);fit()}
if(s.res&&!OL.rv){OL.rv=1;const rp=!isKr?P.find(x=>x.n===s.res.n):null;
 if(isKr){
  $("orv").innerHTML='<div class="rev'+(s.res.solved?"":" miss")+'"><div class="rv-main"><small>'+(s.res.by?esc(s.res.by)+" led with +"+s.res.pts:"Nobody scored on this prompt")+'</small><h2 data-fit>'+esc(s.res.nat||"Prompt reveal")+'</h2><p>Examples: '+esc(s.res.ft||"")+'</p></div></div>'
   +'<div class="simrev">'+s.res.all.map(x=>'<div class="row"><span>'+(x.tm!=null?'<i class="tm">'+(x.tm?"B":"A")+'</i>':'')+esc(x.nm)+(x.id===me()?" (you)":"")+'</span><b>'+(x.ok?"\u2713 +"+x.pts+" ":"\u2717 ")+(x.t?esc(x.t):"no guess")+'</b></div>').join("")+'</div>';
 }else if(sim){const ok=s.res.all.filter(x=>x.ok),show=s.res.solved||s.res.sh>=5;
  say(ok.length?ok.map(x=>x.nm).join(", ")+" scored. The answer was "+s.res.n:"Nobody got it. Next clue.");
  $("ocl").innerHTML=oclHtml(s.cl,true);
  $("orv").innerHTML='<div class="rev'+(s.res.solved?"":" miss")+'"><div class="rv-main"><small>'+(ok.length?esc(ok.map(x=>x.nm).join(", "))+" solved clue "+s.res.sh:"Nobody got that one"+(s.res.sh<5?". Next clue.":""))+'</small>'+(show?'<h2 data-fit>'+spl(s.res.n)+'</h2><p>'+esc(s.res.nat)+', '+esc(s.res.ft)+'</p>':"")+'</div></div>'
   +'<p class="who">Everyone\'s guesses for clue '+s.res.sh+'</p><div class="simrev">'+s.res.all.map(x=>'<div class="row"><span>'+(x.tm!=null?'<i class="tm">'+(x.tm?"B":"A")+'</i>':'')+esc(x.nm)+(x.id===me()?" (you)":"")+'</span><b>'+(x.ok?"\u2713 ":"\u2717 ")+(x.t?esc(x.t):"no guess")+'</b></div>').join("")+'</div>'+(show&&rp?pcard(rp):"")}
 else{$("orv").innerHTML='<div class="rev'+(s.res.by?"":" miss")+'"><div class="rv-main"><small>'+(s.res.by?esc(s.res.by)+" scored "+s.res.pts:"Nobody got that one")+'</small><h2 data-fit>'+spl(s.res.n)+'</h2><p>'+esc(s.res.nat)+', '+esc(s.res.ft)+'</p></div><div class="pts">'+(s.res.by?'<span>+</span><b>'+s.res.pts+'</b>':'<b>0</b>')+'<em>pts</em></div></div>'+(rp?pcard(rp):"")}
 fit();$("og").disabled=true;$("ogb").disabled=true}
if((sim||isKr)&&!s.res&&OL.hold&&$("ofb")){$("ofb").textContent='Locked in "'+OL.hold+'". Waiting for the others...';$("og").disabled=true;$("ogb").disabled=true}
if(!sim&&!isKr){const f=s.fb[me()];if(f){const q=f.split(":");if(+q[0]===OL.k){$("ofb").textContent=q[1]==="1"?"Correct":"Not quite";if(q[1]==="1"&&!OL.cf){OL.cf=1;const ck=s.at+":"+s.r;if(olCounted!==ck){olCounted=ck;bumpDist("o",s.cl.length)}cue("goal",15);buzz(VIB.solve);confetti();pulse("glow");if(typeof fxEdge==="function")fxEdge("goal");if(typeof fxCallout==="function")fxCallout("SCORE!",$("orv")||$("app"),"goal")}else if(q[1]==="0"&&OL.fk!==q[0]){OL.fk=q[0];cue("miss");buzz(VIB.bad);pulse("shake");if(typeof fxEdge==="function")fxEdge("miss")}}}}
if((sim||isKr)&&s.res&&!OL.simc){OL.simc=1;const mine=s.res.all.filter(x=>x.id===me())[0];
 if(mine&&mine.ok){const ck=s.at+":"+s.r;if(olCounted!==ck&&!isKr){olCounted=ck;bumpDist("o",s.res.sh)}if(mine.pts>=85)cue("cheer",mine.pts);else cue("goal",mine.pts);buzz(VIB.solve);confetti();pulse("glow");if(typeof fxEdge==="function")fxEdge(mine.pts>=85?"rare":"goal");if(typeof fxCallout==="function")fxCallout("+"+mine.pts+" PTS",$("orv")||$("app"),mine.pts>=85?"rare":"goal")}else if(mine&&mine.t){cue("clang");buzz(VIB.bad);pulse("shake");if(typeof fxEdge==="function")fxEdge("miss")}}
flipList($("obd"),s.sc.slice().sort((a,b)=>b[1]-a[1]).map(x=>'<div class="row" data-k="'+esc(String(x[2]))+'"><span>'+(x[3]!=null?'<i class="tm">'+(x[3]?"B":"A")+'</i>':'')+esc(x[0])+(x[2]===me()?" (you)":"")+'</span><b data-to="'+x[1]+'">'+x[1]+'</b></div>').join(""))}
