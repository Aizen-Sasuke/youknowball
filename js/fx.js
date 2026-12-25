/* YouKnowBall v12 - presentation helpers only. No game logic in here. */
const RMQ=matchMedia("(prefers-reduced-motion: reduce)");

/* Shrink any [data-fit] element until it fits its slab (width, and height cap for live clues). */
function fit(){
  const vh=window.innerHeight||800;
  document.querySelectorAll("[data-fit]").forEach(el=>{
    el.style.fontSize="";
    if(!el.clientWidth&&!el.offsetWidth)return;
    const cap=el.classList.contains("ct")?Math.max(120,vh*.4):1e9;
    let fs=parseFloat(getComputedStyle(el).fontSize),n=0;
    const par=el.parentElement;
    const over=()=>el.scrollWidth>el.clientWidth+1||el.offsetWidth>par.clientWidth+1||el.scrollHeight>cap;
    while(over()&&fs>9&&n++<48){fs*=.94;el.style.fontSize=fs+"px"}
  });
}
addEventListener("resize",()=>{clearTimeout(fit.t);fit.t=setTimeout(fit,80)});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>fit());

/* Restart a one-shot state animation class on the current screen card (shake, glow). */
function pulse(cls){
  const c=document.querySelector("#app>.card");if(!c)return;
  c.classList.remove(cls);void c.offsetWidth;c.classList.add(cls);
}

/* Lightweight matchday spark burst on solves and wins. Respects reduced motion and FX low. */
function burst(el,n){
  if(RMQ.matches||(document.body&&document.body.dataset&&document.body.dataset.low==="1"))return;
  const host=document.body;if(!host||!document.createElement)return;
  let cx=(window.innerWidth||800)/2,cy=(window.innerHeight||600)*0.36;
  if(el&&el.getBoundingClientRect){const r=el.getBoundingClientRect();if(r.width||r.height){cx=r.left+r.width/2;cy=r.top+r.height/2}}
  const box=document.createElement("div");box.className="sparks";box.setAttribute("aria-hidden","true");
  box.style.left=cx+"px";box.style.top=cy+"px";
  const cols=["#FFC93C","#1B3BD6","#5BD3A0","#FF8B75","#FFF9EA"];
  const count=n||14;
  for(let i=0;i<count;i++){
    const a=(Math.PI*2*i/count)+((Math.random()-.5)*.45);
    const d=56+Math.random()*92;
    const p=document.createElement("i");
    p.style.setProperty("--dx",Math.round(Math.cos(a)*d)+"px");
    p.style.setProperty("--dy",Math.round(Math.sin(a)*d-18)+"px");
    p.style.setProperty("--rot",Math.round((Math.random()-.5)*220)+"deg");
    p.style.setProperty("--c",cols[i%cols.length]);
    p.style.animationDelay=(i*12)+"ms";
    box.appendChild(p);
  }
  host.appendChild(box);
  setTimeout(()=>{if(box.remove)box.remove()},820);
}

const fxOff=()=>RMQ.matches||!!(document.body&&document.body.dataset&&document.body.dataset.low==="1");

/* Floating arcade score/combo callout anchored above an element (compositor-only). */
function fxCallout(text,el,cls){
  if(fxOff()||!text||!document.body||!document.createElement)return;
  let cx=(window.innerWidth||800)/2,cy=(window.innerHeight||600)*0.34;
  if(el&&el.getBoundingClientRect){const r=el.getBoundingClientRect();if(r.width||r.height){cx=r.left+r.width/2;cy=Math.max(48,r.top+14)}}
  const node=document.createElement("div");
  node.className="callout"+(cls?" "+cls:"");
  node.setAttribute("aria-hidden","true");
  node.textContent=String(text);
  node.style.left=cx+"px";
  node.style.top=cy+"px";
  document.body.appendChild(node);
  setTimeout(()=>{if(node.remove)node.remove()},960);
}

/* Brief screen-edge vignette flash for goals, rare hits, and misses. */
let _edgeTm=null;
function fxEdge(kind){
  if(fxOff())return;
  const e=document.getElementById("fxedge");if(!e)return;
  e.classList.remove("goal","miss","rare");
  void e.offsetWidth;
  if(kind)e.classList.add(kind);
  clearTimeout(_edgeTm);
  _edgeTm=setTimeout(()=>{e.classList.remove("goal","miss","rare")},560);
}

/* Toggle screen-edge urgency pulse during final seconds of active countdowns. */
function fxUrgent(on){
  const e=document.getElementById("fxedge");if(!e)return;
  e.classList.toggle("urgent",!!on&&!fxOff());
}

/* Pointer-tracked 3D tilt + specular glare sheen for fine-pointer devices. */
const TILT_SEL=".cover,.hubmodes .seg button,.rank-card,.pcard,.rev,.tilt";
function initTilt(){
  if(initTilt._on||!window.matchMedia||!matchMedia("(hover: hover) and (pointer: fine)").matches)return;
  initTilt._on=true;
  let active=null,raf=0,lastEvt=null;
  const reset=el=>{
    if(!el)return;
    el.classList.remove("tilting");
    el.style.removeProperty("--rx");el.style.removeProperty("--ry");
    el.style.removeProperty("--gx");el.style.removeProperty("--gy");
  };
  document.addEventListener("pointermove",e=>{
    lastEvt=e;
    if(raf)return;
    raf=(typeof requestAnimationFrame==="function"?requestAnimationFrame:cb=>setTimeout(cb,16))(()=>{
      raf=0;
      const ev=lastEvt;if(!ev)return;
      if(fxOff()){reset(active);active=null;return}
      const el=ev.target&&ev.target.closest?ev.target.closest(TILT_SEL):null;
      if(el!==active){reset(active);active=el}
      if(!el||!el.getBoundingClientRect)return;
      const r=el.getBoundingClientRect();
      if(!r.width||!r.height)return;
      const px=Math.min(1,Math.max(0,(ev.clientX-r.left)/r.width));
      const py=Math.min(1,Math.max(0,(ev.clientY-r.top)/r.height));
      const amp=el.classList.contains("cover")||el.classList.contains("rev")||el.classList.contains("pcard")?4.5:7.5;
      el.classList.add("tilting");
      el.style.setProperty("--rx",((0.5-py)*amp).toFixed(2)+"deg");
      el.style.setProperty("--ry",((px-0.5)*amp).toFixed(2)+"deg");
      el.style.setProperty("--gx",(px*100).toFixed(1)+"%");
      el.style.setProperty("--gy",(py*100).toFixed(1)+"%");
    });
  },{passive:true});
  document.addEventListener("pointerleave",()=>{reset(active);active=null},{passive:true});
  window.addEventListener("blur",()=>{reset(active);active=null});
}
if(typeof document!=="undefined")initTilt();


/* Tween a number in the DOM from el.dataset.from to el.dataset.to (640→560ms cubic ease).
   Reused by post() for score pops and by flipList() for the live online scoreboard. */
function tweenNum(el){
  const to=+el.dataset.to,fr=+(el.dataset.from||0);
  if(!isFinite(to)||!isFinite(fr)||to===fr||typeof requestAnimationFrame!=="function"||RMQ.matches)return;
  el.textContent=fr;el.classList.add("pop");
  const t0=performance.now();
  (function f(t){const k=Math.min(1,(t-t0)/560);el.textContent=Math.round(fr+(to-fr)*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)})(t0);
}

/* FLIP: swap a list's markup, then glide keyed children from their old position.
   Skips the rebuild entirely when the markup is unchanged (e.g. online hostTick),
   and tweens any <b data-to> whose previous keyed value differs. */
function flipList(box,html){
  const first={},was={};
  [...box.children].forEach(k=>{if(!k.dataset.k)return;first[k.dataset.k]=k.getBoundingClientRect();const b=k.querySelector("b");if(b)was[k.dataset.k]=+b.textContent});
  if(box.dataset.fk===html)return;
  box.dataset.fk=html;
  box.innerHTML=html;
  if(RMQ.matches)return;
  [...box.children].forEach(k=>{
    if(k.dataset.k&&was[k.dataset.k]!=null&&!isNaN(was[k.dataset.k])){
      const b=k.querySelector("b[data-to]");if(b){b.dataset.from=was[k.dataset.k];tweenNum(b)}
    }
    const f=first[k.dataset.k];if(!f)return;
    const l=k.getBoundingClientRect(),dx=f.left-l.left,dy=f.top-l.top;
    if(!dx&&!dy)return;
    k.style.transition="none";k.style.transform="translate("+dx+"px,"+dy+"px)";
    void k.offsetWidth;
    k.style.transition="transform 280ms cubic-bezier(.16,1,.3,1)";k.style.transform="";
  });
}

/* Quit to the mode screen from any round. Two taps so it can't be hit by accident. */
document.addEventListener("click",e=>{
  const b=e.target.closest(".qt");if(!b)return;
  if(!b.classList.contains("arm")){
    b.dataset.t=b.textContent;b.textContent="Tap again to quit";b.classList.add("arm");
    clearTimeout(b._t);b._t=setTimeout(()=>{if(b.isConnected){b.textContent=b.dataset.t;b.classList.remove("arm")}},3000);return}
  stopT();if(typeof stopAll==="function")stopAll();rgQuit();S={ph:"setup"};enter=true;draw();
});

/* Visible error messages instead of silent failures. Progress is kept. */
function toast(m){let t=document.getElementById("toast");if(!t){t=document.createElement("div");t.id="toast";t.setAttribute("role","alert");t.onclick=()=>t.remove();document.body.appendChild(t)}t.textContent=m;clearTimeout(t._t);t._t=setTimeout(()=>t.remove(),5000)}
addEventListener("error",e=>{console.error(e.error||e.message);toast("Something went wrong: "+(e.message||"unknown error")+". Your progress is kept.")});
addEventListener("unhandledrejection",e=>{console.error(e.reason);toast("A network or peer error happened. Try again.")});
