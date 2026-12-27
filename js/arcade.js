/* YouKnowBall v68 — Arcade Module: Daily Gauntlet, Draft Squad Builder (4-3-3 factual chemistry) & Trophy Cabinet with Unlockable Card Backs. */

const CARDBACKS = [
  { id: "classic", name: "Classic Pitch", req: 0, desc: "Default matchday arena trim", bg: "#0B162C", bg2: "#13264A", accent: "#FFD040", ink: "#F5F2E8", mut: "#A3B6D6", border: "rgba(255,208,64,.42)" },
  { id: "obsidian", name: "Floodlight Obsidian", req: 3, desc: "Unlock at 3 trophies", bg: "#070A12", bg2: "#111A2B", accent: "#32E3A0", ink: "#F3F8FF", mut: "#95AAC8", border: "rgba(50,227,160,.45)" },
  { id: "goldboot", name: "Golden Boot", req: 7, desc: "Unlock at 7 trophies", bg: "#1B1508", bg2: "#2F2410", accent: "#F8C84A", ink: "#FFF8E7", mut: "#D6C18E", border: "rgba(248,200,74,.55)" },
  { id: "terracotta", name: "Retro Terracotta", req: 12, desc: "Unlock at 12 trophies", bg: "#2B1410", bg2: "#442019", accent: "#FF8B63", ink: "#FFF3EC", mut: "#E0B4A4", border: "rgba(255,139,99,.5)" },
  { id: "holo", name: "Holographic Legend", req: 18, desc: "Unlock at 18 trophies", bg: "#11183A", bg2: "#2A1F4D", accent: "#7CEBFF", ink: "#F7FBFF", mut: "#B8C7F0", border: "rgba(124,235,255,.55)" },
];

function activeCardBack(id) {
  const want = id || (typeof cfg !== "undefined" && cfg && cfg.cbk) || ST.cbk || "classic";
  const found = CARDBACKS.find(c => c.id === want);
  if (found && trCount() >= found.req) return found;
  return CARDBACKS[0];
}

const TROPHIES = [
  { id: "t_first", cat: "Quiz", xp: 40, name: "First Kick", desc: "Solve your first player", test: () => (ST.solved || 0) >= 1 },
  { id: "t_s10", cat: "Quiz", xp: 60, name: "Match Sharp", desc: "Solve 10 players", test: () => (ST.solved || 0) >= 10 },
  { id: "t_s50", cat: "Quiz", xp: 90, name: "Starter XI", desc: "Solve 50 players", test: () => (ST.solved || 0) >= 50 },
  { id: "t_s100", cat: "Quiz", xp: 140, name: "Centurion", desc: "Solve 100 players", test: () => (ST.solved || 0) >= 100 },
  { id: "t_str5", cat: "Quiz", xp: 75, name: "Five Alive", desc: "Hit a 5 solve streak", test: () => (ST.best || 0) >= 5 },
  { id: "t_solo15", cat: "Quiz", xp: 85, name: "Solo Specialist", desc: "Score 15+ in Solo mode", test: () => (ST.sb || 0) >= 15 },
  { id: "t_kr250", cat: "Quiz", xp: 80, name: "Rare Hunter", desc: "Score 250+ in Krillion", test: () => (ST.kb || 0) >= 250 },
  { id: "t_kr500", cat: "Quiz", xp: 140, name: "Worldie Diver", desc: "Score 500+ in Krillion", test: () => (ST.kb || 0) >= 500 },
  { id: "t_grid9", cat: "Quiz", xp: 120, name: "Grid Immortal", desc: "Fill all 9 boxes in Grid", test: () => (ST.gb || 0) >= 9 || Object.values(ST.gbd || {}).some(v => v >= 9) },
  { id: "t_hol6", cat: "Quiz", xp: 80, name: "Stat Reader", desc: "Reach a 6 streak in Higher-Lower", test: () => (ST.hlb || 0) >= 6 },
  { id: "t_br80", cat: "Quiz", xp: 85, name: "Blind Genius", desc: "Score 80+ in Blind Rank", test: () => (ST.brb || 0) >= 80 },
  { id: "t_mx3", cat: "Quiz", xp: 80, name: "Tactical Mind", desc: "Complete 3 Missing XIs", test: () => (ST.mxg || 0) >= 3 },
  { id: "t_al25", cat: "Collector", xp: 60, name: "Sticker Rookie", desc: "Unlock 25 Album players", test: () => albumCount() >= 25 },
  { id: "t_al75", cat: "Collector", xp: 90, name: "Binder Builder", desc: "Unlock 75 Album players", test: () => albumCount() >= 75 },
  { id: "t_al150", cat: "Collector", xp: 130, name: "Half Roster", desc: "Unlock 150 Album players", test: () => albumCount() >= 150 },
  { id: "t_al300", cat: "Collector", xp: 200, name: "Grand Archivist", desc: "Unlock 300 Album players", test: () => albumCount() >= 300 },
  { id: "t_glb5", cat: "Collector", xp: 85, name: "Global Game", desc: "Unlock 5 players from global leagues", test: () => Object.keys(ST.album || {}).filter(n => { const p = P.find(x => x.n === n); return p && p.lg === "OT"; }).length >= 5 },
  { id: "t_leg10", cat: "Collector", xp: 95, name: "Hall of Fame", desc: "Unlock 10 Legend tier players", test: () => Object.keys(ST.album || {}).filter(n => { const p = P.find(x => x.n === n); return p && tier(p) === 2; }).length >= 10 },
  { id: "t_gnt1", cat: "Gauntlet", xp: 70, name: "Gauntlet Cleared", desc: "Finish a Daily Gauntlet", test: () => Object.keys(ST.gnt || {}).length >= 1 },
  { id: "t_gnt350", cat: "Gauntlet", xp: 110, name: "Medley Master", desc: "Score 350+ in Daily Gauntlet", test: () => (ST.gntb || 0) >= 350 },
  { id: "t_gnt450", cat: "Gauntlet", xp: 180, name: "Five-Tool Legend", desc: "Score 450+ in Daily Gauntlet", test: () => (ST.gntb || 0) >= 450 },
  { id: "t_str3", cat: "Gauntlet", xp: 70, name: "Three-Day Form", desc: "Reach a 3-day daily streak", test: () => streak() >= 3 || (ST.ls || 0) >= 3 },
  { id: "t_str7", cat: "Gauntlet", xp: 130, name: "Iron Week", desc: "Reach a 7-day daily streak", test: () => streak() >= 7 || (ST.ls || 0) >= 7 },
  { id: "t_drf1", cat: "Draft", xp: 60, name: "First Gaffer", desc: "Finish a 4-3-3 Draft Squad", test: () => (ST.drf || 0) >= 1 },
  { id: "t_drf70", cat: "Draft", xp: 100, name: "Chemistry Lab", desc: "Hit 70+ chemistry in Draft", test: () => (ST.drfb || 0) >= 70 },
  { id: "t_drf90", cat: "Draft", xp: 160, name: "Invincible XI", desc: "Hit 90+ chemistry in Draft", test: () => (ST.drfb || 0) >= 90 },
  { id: "t_soc1", cat: "Social", xp: 60, name: "League Boss", desc: "Join or create a Friend League", test: () => Array.isArray(ST.lgs) && ST.lgs.length >= 1 },
  { id: "t_shr1", cat: "Social", xp: 50, name: "Match Reporter", desc: "Generate a Shareable Match Card", test: () => (ST.shc || 0) >= 1 },
  { id: "t_cn1", cat: "Quiz", xp: 75, name: "Connector", desc: "Clear a Connect 4×4 board", test: () => (ST.cnw || 0) >= 1 },
  { id: "t_cn90", cat: "Quiz", xp: 120, name: "Sharp Eye", desc: "Score 90+ in Connect 4×4", test: () => (ST.cnb || 0) >= 90 },
  { id: "t_tl1", cat: "Quiz", xp: 95, name: "Career Historian", desc: "Score 300+ in Club Timeline", test: () => (ST.tlb || 0) >= 300 },
  { id: "t_cmp1", cat: "Social", xp: 65, name: "Pundit's Eye", desc: "Compare 2 players in Album or win an H2H challenge", test: () => (ST.cmpc || 0) >= 1 || (ST.h2h || 0) >= 1 },
];

function trCount() {
  if (!ST.tr || typeof ST.tr !== "object") return 0;
  return TROPHIES.filter(t => !!ST.tr[t.id]).length;
}

function trCheck() {
  if (!ST.tr || typeof ST.tr !== "object" || Array.isArray(ST.tr)) ST.tr = {};
  const newly = [];
  TROPHIES.forEach(t => {
    if (!ST.tr[t.id] && t.test()) {
      ST.tr[t.id] = Date.now();
      ST.qxp = (ST.qxp || 0) + t.xp;
      newly.push(t);
    }
  });
  if (newly.length) {
    sv();
    cue("trophy");
    toast("Trophy unlocked: " + newly[0].name + (newly.length > 1 ? " (+" + (newly.length - 1) + " more)" : "") + " · +" + newly.reduce((a, x) => a + x.xp, 0) + " XP");
  }
  return newly;
}

let trState = { cat: "All" };
function trRender() {
  trCheck();
  const cnt = trCount(), tot = TROPHIES.length, pct = Math.round(cnt / tot * 100);
  const cats = ["All", "Quiz", "Collector", "Gauntlet", "Draft", "Social"];
  const list = TROPHIES.filter(t => trState.cat === "All" || t.cat === trState.cat);
  const curBack = activeCardBack();
  const cbHtml = CARDBACKS.map(cb => {
    const unlocked = cnt >= cb.req;
    const active = curBack.id === cb.id;
    return '<button type="button" class="cbk-card' + (unlocked ? " on" : " off") + (active ? " active" : "") + '" data-cbk="' + esc(cb.id) + '" ' + (unlocked ? "" : "disabled") + ' style="--cb-bg:' + cb.bg + ';--cb-bg2:' + cb.bg2 + ';--cb-acc:' + cb.accent + ';--cb-ink:' + cb.ink + '">'
      + '<span class="cbk-swatch" aria-hidden="true"></span>'
      + '<b>' + esc(cb.name) + '</b>'
      + '<small>' + (unlocked ? (active ? "Selected" : "Tap to equip") : esc(cb.desc)) + '</small></button>';
  }).join("");
  const gridHtml = list.map(t => {
    const on = !!ST.tr[t.id];
    return '<div class="tr-card' + (on ? " on" : " off") + '">'
      + '<span class="tr-ico" aria-hidden="true">' + (on ? "★" : "○") + '</span>'
      + '<div class="tr-body"><b>' + esc(t.name) + '</b><span>' + esc(t.desc) + '</span>'
      + '<small>' + esc(t.cat) + ' · +' + t.xp + ' XP' + (on ? " · Earned " + new Date(ST.tr[t.id]).toLocaleDateString() : "") + '</small></div></div>';
  }).join("");
  $("app").innerHTML = '<div class="card mid hud-corners kstyle">'
    + '<div class="khead"><div class="khead-k"><span>Trophy Cabinet</span><em class="live">' + cnt + ' / ' + tot + ' (' + pct + '%)</em></div><div class="kprompt">Awards &amp; Card Backs</div></div>'
    + '<div class="rk-bar album-bar"><i style="width:' + pct + '%"></i></div>'
    + '<div class="tr-sec"><h4>Card Back Themes</h4><p class="who">Used on Shareable Match Cards and Squad Cards.</p><div class="cbk-grid">' + cbHtml + '</div></div>'
    + '<div class="lb-tabs">' + cats.map(c => '<button type="button" class="gh' + (trState.cat === c ? " on" : "") + '" data-tcat="' + c + '">' + c + '</button>').join("") + '</div>'
    + '<div class="tr-grid">' + gridHtml + '</div>'
    + '<div class="kfoot-row"><button class="gh" id="trbk" type="button">&larr; Matchday home</button></div></div>';
  document.querySelectorAll(".cbk-card.on").forEach(b => b.onclick = () => {
    cfg.cbk = b.dataset.cbk;
    ST.cbk = b.dataset.cbk;
    save(); sv(); cue("flip");
    toast("Card back equipped: " + activeCardBack().name);
    trRender();
  });
  document.querySelectorAll("[data-tcat]").forEach(b => b.onclick = () => { trState.cat = b.dataset.tcat; trRender(); });
  $("trbk").onclick = () => { hubOpen = true; S = { ph: "setup" }; enter = true; draw(); };
}

/* ============================================================
   DAILY GAUNTLET (u) — 5-stage deterministic medley (500 pts)
   ============================================================ */
let GNT = null;
const clubsOf = p => String(p.cl || "").split(",").map(s => s.trim()).filter(Boolean);
const posGroup = pos => {
  const s = String(pos || "").toLowerCase();
  if (/goalkeeper|\bgk\b/.test(s)) return "GK";
  if (/defender|back|\bcb\b|\blb\b|\brb\b/.test(s)) return "DEF";
  if (/midfielder|\bcm\b|\bcdm\b|\bcam\b/.test(s)) return "MID";
  return "FWD";
};

function gntSeedBuild(dayKey) {
  const dk = dayKey || dkey(new Date());
  const prev = seed;
  seed = hs("ykb-gnt:" + dk);
  const deck = shuf(P.slice());
  // Stage 1: Clue Sprint player
  const s1Player = deck[0];
  const s1Clues = [
    s1Player.nat + " · " + s1Player.pos + " · Born " + s1Player.yr,
    "Clubs: " + s1Player.cl,
    s1Player.fl + ": " + s1Player.ft,
  ];
  // Stage 2: 4-choice Career Match
  const s2Player = deck[1];
  const s2Distractors = deck.filter(p => p.n !== s2Player.n && p.pos !== s2Player.pos || p.nat !== s2Player.nat).slice(2, 5);
  const s2Opts = shuf([s2Player, ...s2Distractors]).map(p => p.n);
  // Stage 3: Higher-or-Lower Trio (3 factual comparisons)
  const s3Pairs = [];
  for (let i = 0; i < 3; i++) {
    const a = deck[10 + i * 2], b = deck[11 + i * 2];
    const metric = i === 1 ? "clubs" : "yr";
    s3Pairs.push({ a, b, metric, va: metric === "clubs" ? clubsOf(a).length : +a.yr, vb: metric === "clubs" ? clubsOf(b).length : +b.yr });
  }
  // Stage 4: Blind Rank Trio by club count (factual)
  const s4Players = deck.slice(20, 23);
  // Stage 5: Club Link — name any player who played for the target club
  const clubMap = {};
  P.forEach(p => clubsOf(p).forEach(cl => {
    const k = knorm(cl);
    if (!k) return;
    if (!clubMap[k]) clubMap[k] = { label: cl, players: [] };
    clubMap[k].players.push(p);
  }));
  const goodClubs = Object.values(clubMap).filter(c => c.players.length >= 6);
  const s5Club = shuf(goodClubs)[0] || { label: "Barcelona", players: P.filter(p => /barcelona/i.test(p.cl)) };
  seed = prev;
  return {
    dk, stage: 0, scores: [0, 0, 0, 0, 0], total: 0, done: false,
    s1: { p: s1Player, clues: s1Clues, step: 0, err: "", pick: null, pickRaw: null, resolved: false },
    s2: { p: s2Player, opts: s2Opts, picked: "", resolved: false },
    s3: { idx: 0, pairs: s3Pairs, hits: 0, last: null },
    s4: { idx: 0, players: s4Players, slots: [null, null, null], resolved: false },
    s5: { club: s5Club.label, valid: s5Club.players.map(p => p.n), hint: false, err: "", typed: "", pick: null, pickRaw: null, ans: "", resolved: false },
  };
}

function gntSetup(h) {
  const dk = dkey(new Date()), rec = ST.gnt && ST.gnt[dk];
  h += '<div class="stat cols2" style="margin-top:0"><div><b>' + (ST.gntb || 0) + '/500</b><span>Gauntlet best</span></div><div><b>' + Object.keys(ST.gnt || {}).length + '</b><span>Gauntlets played</span></div></div>'
    + '<p class="who">Five rapid stages, one global daily seed: Clue Sprint, Career Match, Higher-or-Lower Trio, Blind Rank Trio, and Club Link.</p>'
    + (rec ? '<div class="kphase-note">Today\'s Gauntlet complete: <b>' + rec.s + '/500 pts</b></div>' : '')
    + '<div class="btn-grid cols2"><button class="btn" id="gntgo" type="button">' + (rec ? "Replay today's Gauntlet" : "Start Daily Gauntlet") + '</button><button class="gh" id="gntlb" type="button">Leaderboard</button></div></div>';
  $("app").innerHTML = h;
  wireHub();
  $("gntgo").onclick = () => gntStart(dk);
  $("gntlb").onclick = () => { lbState.board = "gauntlet-" + dk; lbState.rows = null; lbState.err = ""; S = { ph: "lb" }; enter = true; draw(); };
}

function gntSave() {
  try {
    if (!GNT || GNT.done) { if (ST.rggnt) { ST.rggnt = null; sv(); } return; }
    ST.rggnt = {
      v: 1, dk: GNT.dk, stage: GNT.stage, scores: GNT.scores.slice(),
      s1: { step: GNT.s1.step, resolved: !!GNT.s1.resolved },
      s2: { picked: GNT.s2.picked || "", resolved: !!GNT.s2.resolved },
      s3: { idx: GNT.s3.idx, hits: GNT.s3.hits },
      s4: { idx: GNT.s4.idx, slots: GNT.s4.slots.map(p => p ? p.n : null), resolved: !!GNT.s4.resolved },
      s5: { hint: !!GNT.s5.hint, resolved: !!GNT.s5.resolved, ans: GNT.s5.ans || "" },
    };
    sv();
  } catch (e) {}
}
function gntClear() { try { if (ST.rggnt) { ST.rggnt = null; sv(); } } catch (e) {} }
function gntResume() {
  const r = ST.rggnt;
  if (!r || r.v !== 1 || typeof r.dk !== "string" || !Array.isArray(r.scores) || r.scores.length !== 5 || !Number.isInteger(r.stage) || r.stage < 0 || r.stage > 4) {
    gntClear(); enter = true; draw(); return;
  }
  const built = gntSeedBuild(r.dk);
  const by = {}; P.forEach(p => by[p.n] = p);
  built.stage = r.stage;
  built.scores = r.scores.map(x => Number.isFinite(+x) ? +x : 0);
  if (r.s1) { built.s1.step = Math.min(2, Math.max(0, +r.s1.step || 0)); built.s1.resolved = !!r.s1.resolved; }
  if (r.s2) { built.s2.picked = typeof r.s2.picked === "string" ? r.s2.picked : ""; built.s2.resolved = !!r.s2.resolved; }
  if (r.s3) { built.s3.idx = Math.min(3, Math.max(0, +r.s3.idx || 0)); built.s3.hits = Math.min(3, Math.max(0, +r.s3.hits || 0)); }
  if (r.s4 && Array.isArray(r.s4.slots) && r.s4.slots.length === 3) {
    built.s4.idx = Math.min(3, Math.max(0, +r.s4.idx || 0));
    built.s4.slots = r.s4.slots.map(n => n && by[n] ? by[n] : null);
    built.s4.resolved = !!r.s4.resolved;
  }
  if (r.s5) { built.s5.hint = !!r.s5.hint; built.s5.resolved = !!r.s5.resolved; built.s5.ans = typeof r.s5.ans === "string" ? r.s5.ans : ""; }
  GNT = built;
  S = { ph: "gnt" };
  enter = true;
  draw();
}

function gntStart(dayKey) {
  GNT = gntSeedBuild(dayKey || dkey(new Date()));
  gntSave();
  S = { ph: "gnt" };
  enter = true;
  cue("whistle");
  draw();
}

function gntFinish() {
  GNT.done = true;
  GNT.total = GNT.scores.reduce((a, b) => a + b, 0);
  ST.gnt = ST.gnt || {};
  const prev = ST.gnt[GNT.dk];
  if (!prev || GNT.total > (prev.s || 0)) {
    ST.gnt[GNT.dk] = { s: GNT.total, g: GNT.scores.slice(), t: Date.now() };
  }
  ST.gntb = Math.max(ST.gntb || 0, GNT.total);
  ST.g = (ST.g || 0) + 1;
  gntClear();
  onModeDone({ board: "gauntlet-" + GNT.dk, score: GNT.total, leagueDelta: { gauntlet: GNT.total } });
  cue(GNT.total >= 350 ? "cheer" : "finish", 30);
  if (GNT.total >= 350) buzz(VIB.combo);
  gntRender();
  const anchor = $("app").querySelector(".kres-hero") || $("app");
  if (typeof fxEdge === "function") fxEdge(GNT.total >= 400 ? "rare" : GNT.total >= 250 ? "goal" : "miss");
  if (GNT.total >= 250) {
    if (typeof burst === "function") burst(anchor, GNT.total >= 400 ? 24 : 16);
    if (typeof fxCallout === "function") fxCallout(GNT.total >= 400 ? "GAUNTLET KING!" : "GAUNTLET DONE!", anchor, GNT.total >= 400 ? "rare" : "goal");
  }
}

function gntRender() {
  if (!GNT) { gntStart(); return; }
  const sum = GNT.scores.reduce((a, b) => a + b, 0);
  const stageNames = ["Clue Sprint", "Career Match", "Higher-Lower", "Blind Rank", "Club Link"];
  const prog = '<div class="gnt-steps" role="list" aria-label="Gauntlet stages">'
    + stageNames.map((nm, i) => '<div role="listitem" class="gnt-st' + (GNT.done || i < GNT.stage ? " done" : i === GNT.stage ? " cur" : "") + '"><b>' + (i + 1) + '</b><span>' + nm + '</span><em>' + ((GNT.done || i < GNT.stage) ? GNT.scores[i] : "—") + '</em></div>').join("")
    + '</div>';
  let body = "";

  if (GNT.done) {
    const grade = GNT.total >= 450 ? "World-class medley" : GNT.total >= 350 ? "Champions League form" : GNT.total >= 220 ? "Solid shift" : "Pre-season warm-up";
    body = '<div class="kres-hero ok"><span class="kpts"><b>' + GNT.total + '</b><em>/ 500</em></span><p>' + grade + ' · Daily ' + esc(GNT.dk) + '</p></div>'
      + '<div class="gnt-sum">' + stageNames.map((nm, i) => '<div class="gnt-srow"><span>Stage ' + (i + 1) + ' · ' + nm + '</span><b>' + GNT.scores[i] + ' / 100</b></div>').join("") + '</div>'
      + '<div class="btn-grid cols2" style="margin-top:12px">'
      + '<button class="btn" id="gntsh" type="button">Share Match Card</button>'
      + '<button class="gh" id="gntch" type="button">Challenge a friend</button>'
      + '<button class="gh" id="gntlb" type="button">Leaderboard</button>'
      + '<button class="gh" id="gntbk" type="button">Matchday home</button></div>';
  } else if (GNT.stage === 0) {
    const s = GNT.s1;
    const pts = s.step === 0 ? 100 : s.step === 1 ? 70 : 40;
    body = '<div class="kphase-note">Stage 1 · Guess from up to 3 clues · Worth <b>' + (s.resolved ? GNT.scores[0] : pts) + ' pts</b></div>'
      + '<div class="stack">' + s.clues.slice(0, s.step + 1).map((c, idx) => '<div class="cl ' + (idx === s.step ? "slab" : "tk") + '"><em class="cn">Clue ' + (idx + 1) + '</em><span class="ct">' + esc(c) + '</span></div>').join("") + '</div>'
      + (s.resolved
        ? '<div class="kres-hero ' + (GNT.scores[0] > 0 ? "ok" : "miss") + '"><b>' + esc(s.p.n) + '</b><p>+' + GNT.scores[0] + ' pts</p></div>' + pcard(s.p) + '<div class="kacts"><button class="btn" id="gntnx" type="button">Next stage &rarr;</button></div>'
        : inWrapHtml("gnt1", 'placeholder="Type player name" aria-label="Stage 1 guess"') + '<div class="sugg" id="gnt1_sugg" role="listbox" hidden></div><div class="err">' + esc(s.err) + '</div>' + (s.pick ? pickHtml(s.pick) : "")
          + '<div class="kacts"><button class="btn" id="gnt1g" type="button">Guess</button><button class="gh" id="gnt1sk" type="button">' + (s.step < 2 ? "Reveal next clue" : "Skip stage") + '</button></div>');
  } else if (GNT.stage === 1) {
    const s = GNT.s2;
    body = '<div class="kphase-note">Stage 2 · Which player matches this career? · Worth <b>100 pts</b></div>'
      + '<div class="cl slab"><em class="cn">' + esc(s.p.nat) + ' · ' + esc(s.p.pos) + ' · Born ' + esc(s.p.yr) + '</em><span class="ct">' + esc(s.p.cl) + '</span></div>'
      + '<div class="gnt-opts">' + s.opts.map(nm => {
        const cls = s.resolved ? (nm === s.p.n ? " ok" : nm === s.picked ? " miss" : "") : "";
        return '<button type="button" class="gh gnt-opt' + cls + '" data-gn="' + esc(nm) + '" ' + (s.resolved ? "disabled" : "") + '>' + esc(nm) + '</button>';
      }).join("") + '</div>'
      + (s.resolved ? '<div class="kacts"><button class="btn" id="gntnx" type="button">Next stage &rarr;</button></div>' : "");
  } else if (GNT.stage === 2) {
    const s = GNT.s3, pair = s.pairs[Math.min(s.idx, s.pairs.length - 1)];
    const label = pair.metric === "clubs" ? "listed clubs" : "birth year (younger = higher)";
    body = '<div class="kphase-note">Stage 3 · Higher-or-Lower Trio (' + Math.min(s.idx + 1, 3) + '/3) · Comparing <b>' + label + '</b></div>'
      + (s.idx >= 3
        ? '<div class="kres-hero ok"><b>' + s.hits + ' / 3 right</b><p>+' + GNT.scores[2] + ' pts</p></div><div class="kacts"><button class="btn" id="gntnx" type="button">Next stage &rarr;</button></div>'
        : '<div class="vs-wrap"><div class="vs-card"><small>' + esc(pair.a.nat) + '</small><b>' + esc(pair.a.n) + '</b><strong>' + pair.va + '</strong></div>'
          + '<span class="vs-badge">VS</span>'
          + '<div class="vs-card"><small>' + esc(pair.b.nat) + '</small><b>' + esc(pair.b.n) + '</b><strong>?</strong></div></div>'
          + '<div class="btn-grid cols2" style="margin-top:12px"><button class="btn" id="gnt3hi" type="button">' + (pair.metric === "clubs" ? "More / Same clubs" : "Younger / Same year") + '</button><button class="gh" id="gnt3lo" type="button">' + (pair.metric === "clubs" ? "Fewer clubs" : "Older year") + '</button></div>');
  } else if (GNT.stage === 3) {
    const s = GNT.s4, cur = s.players[s.idx];
    const order = s.players.slice().sort((a, b) => clubsOf(b).length - clubsOf(a).length);
    const slotHtml = [0, 1, 2].map(i => {
      const p = s.slots[i];
      return p
        ? '<div class="br-slot filled"><span>#' + (i + 1) + '</span><b>' + esc(p.n) + '</b><small>' + (s.resolved ? clubsOf(p).length + " clubs" : "Locked") + '</small></div>'
        : '<button type="button" class="br-slot open" data-g4="' + i + '" ' + (s.resolved ? "disabled" : "") + '><span>#' + (i + 1) + '</span><b>Lock here</b></button>';
    }).join("");
    body = '<div class="kphase-note">Stage 4 · Blind Rank by <b>listed clubs</b> (#1 = most)</div>'
      + (!s.resolved && cur ? '<div class="cl slab"><em class="cn">Player ' + (s.idx + 1) + ' of 3</em><span class="ct">' + esc(cur.n) + '</span><small>' + esc(cur.nat) + ' · ' + esc(cur.pos) + '</small></div>' : '')
      + '<div class="br-list">' + slotHtml + '</div>'
      + (s.resolved ? '<p class="who" style="text-align:center">Actual order: <b>' + order.map(p => esc(p.n) + " (" + clubsOf(p).length + ")").join(" &gt; ") + '</b> · <b>+' + GNT.scores[3] + ' pts</b></p><div class="kacts"><button class="btn" id="gntnx" type="button">Final stage &rarr;</button></div>' : "");
  } else if (GNT.stage === 4) {
    const s = GNT.s5;
    body = '<div class="kphase-note">Stage 5 · Name any footballer who played for <b>' + esc(s.club) + '</b> · Worth ' + (s.hint ? 80 : 100) + ' pts</div>'
      + (s.hint && !s.resolved ? '<p class="who" style="text-align:center">Hint: includes <b>' + esc(s.valid[0].split(" ")[0]) + '…</b> (' + s.valid.length + ' valid answers)</p>' : '')
      + (s.resolved
        ? '<div class="kres-hero ' + (GNT.scores[4] > 0 ? "ok" : "miss") + '"><b>' + (GNT.scores[4] > 0 ? esc(s.ans) : "Missed") + '</b><p>+' + GNT.scores[4] + ' pts · Examples: ' + esc(s.valid.slice(0, 3).join(", ")) + '</p></div><div class="kacts"><button class="btn" id="gntfin" type="button">See Gauntlet report</button></div>'
        : inWrapHtml("gnt5", 'placeholder="Type any player for ' + esc(s.club) + '" aria-label="Club link answer"') + '<div class="sugg" id="gnt5_sugg" role="listbox" hidden></div><div class="err">' + esc(s.err) + '</div>' + (s.pick ? pickHtml(s.pick) : "")
          + '<div class="kacts"><button class="btn" id="gnt5g" type="button">Submit</button><div class="btn-grid cols2"><button class="gh" id="gnt5h" type="button"' + (s.hint ? " disabled" : "") + '>Hint (-20 pts)</button><button class="gh" id="gnt5sk" type="button">Skip stage</button></div></div>');
  }

  $("app").innerHTML = '<div class="card mid hud-corners kstyle">'
    + '<div class="khead"><div class="khead-k"><span>Daily Gauntlet · ' + esc(GNT.dk) + '</span><em class="live">' + sum + ' / 500</em></div><div class="kprompt">' + (GNT.done ? "Full Time Report" : stageNames[GNT.stage]) + '</div></div>'
    + prog + body
    + (!GNT.done ? '<div class="kfoot-row"><button class="gh qt" id="gntqt" type="button">Quit Gauntlet</button></div>' : '')
    + '</div>';

  if (!GNT.done) gntSave();
  if ($("gntqt")) $("gntqt").onclick = () => { gntClear(); hubOpen = true; S = { ph: "setup" }; enter = true; draw(); };
  if ($("gntnx")) $("gntnx").onclick = () => { GNT.stage++; cue("flip"); gntRender(); };
  if ($("gntfin")) $("gntfin").onclick = () => gntFinish();
  if ($("gntbk")) $("gntbk").onclick = () => { hubOpen = true; S = { ph: "setup" }; enter = true; draw(); };
  if ($("gntlb")) $("gntlb").onclick = () => { lbState.board = "gauntlet-" + GNT.dk; lbState.rows = null; lbState.err = ""; S = { ph: "lb" }; enter = true; draw(); };
  if ($("gntch")) $("gntch").onclick = () => {
    const u = location.origin + location.pathname + "?m=u&d=" + encodeURIComponent(GNT.dk);
    if (typeof share === "function") share("Can you beat my " + GNT.total + "/500 Daily Gauntlet on YouKnowBall (" + GNT.dk + ")?\n" + u, $("gntch"));
  };
  if ($("gntsh")) $("gntsh").onclick = () => runLazy("so", () => openShareModal({
    title: "Daily Gauntlet",
    sub: GNT.dk + " · Global Seed",
    score: GNT.total + " / 500",
    daily: true,
    badge: "DAILY GAUNTLET",
    visual: { type: "gauntlet", scores: GNT.scores.slice(), labels: stageNames },
    rows: stageNames.map((nm, i) => [nm, GNT.scores[i] + " / 100"]),
    emojiLine: GNT.scores.map(sc => sc >= 80 ? "🟨" : sc >= 50 ? "🟩" : sc > 0 ? "🟦" : "⬛").join(""),
    cta: location.origin + location.pathname + "?m=u&d=" + GNT.dk,
  }), false);

  // Wire stage handlers
  const gntHitFx = (txt, rare) => {
    const anchor = $("app").querySelector(".kres-hero,.gnt-card,.khead") || $("app");
    if (typeof burst === "function") burst(anchor, rare ? 20 : 14);
    if (typeof fxEdge === "function") fxEdge(rare ? "rare" : "goal");
    if (typeof fxCallout === "function") fxCallout(txt, anchor, rare ? "rare" : "goal");
  };
  const gntMissFx = () => { buzz(VIB.bad); if (typeof fxEdge === "function") fxEdge("miss"); };
  if (!GNT.done && GNT.stage === 0 && !GNT.s1.resolved) {
    const s = GNT.s1;
    const resolveHit = () => { s.resolved = true; GNT.scores[0] = s.step === 0 ? 100 : s.step === 1 ? 70 : 40; albumUnlock(s.p); questBump("solve", 1); if (tier(s.p) === 2) questBump("legend", 1); cue("cheer", 40); buzz(VIB.solve); gntRender(); gntHitFx("+" + GNT.scores[0] + " PTS", GNT.scores[0] >= 100); };
    const doGuess = () => {
      const inp = $("gnt1"); const v = norm(inp ? inp.value : "");
      if (!v) return;
      const ms = matchPlayers(v);
      if (!ms.length) { s.err = "No player matches that name."; cue("reject"); gntMissFx(); gntRender(); return; }
      if (ms.length > 1) { s.pickRaw = ms; s.pick = ms.map(asPick); s.err = ambMsg(ms); gntRender(); return; }
      if (ms[0].n === s.p.n) resolveHit();
      else { cue("miss"); gntMissFx(); s.err = "Not " + ms[0].n + "."; if (s.step < 2) s.step++; else s.resolved = true; gntRender(); }
    };
    $("gnt1g").onclick = doGuess;
    $("gnt1sk").onclick = () => { if (s.step < 2) { s.step++; s.err = ""; cue("flip"); } else { s.resolved = true; cue("miss"); gntMissFx(); } gntRender(); };
    wireClear("gnt1", () => {});
    wireSuggest("gnt1", "gnt1_sugg", doGuess);
    $("gnt1").onkeydown = e => { if (e.key === "Enter") doGuess(); };
    if (s.pick) wirePicks(i => { const ch = s.pickRaw[i]; s.pick = null; s.pickRaw = null; if (ch && ch.n === s.p.n) resolveHit(); else { cue("miss"); gntMissFx(); s.err = "Not " + (ch ? ch.n : "that player") + "."; if (s.step < 2) s.step++; else s.resolved = true; gntRender(); } });
  }
  if (!GNT.done && GNT.stage === 1 && !GNT.s2.resolved) {
    document.querySelectorAll("[data-gn]").forEach(b => b.onclick = () => {
      GNT.s2.picked = b.dataset.gn; GNT.s2.resolved = true;
      const ok = b.dataset.gn === GNT.s2.p.n;
      if (ok) { GNT.scores[1] = 100; albumUnlock(GNT.s2.p); questBump("solve", 1); cue("cheer", 50); buzz(VIB.solve); }
      else { cue("miss"); gntMissFx(); }
      gntRender();
      if (ok) gntHitFx("+100 PTS", true);
    });
  }
  if (!GNT.done && GNT.stage === 2 && GNT.s3.idx < 3) {
    const pickDir = dir => {
      const s = GNT.s3, pair = s.pairs[s.idx];
      const ok = dir === "hi" ? pair.vb >= pair.va : pair.vb < pair.va;
      if (ok) { s.hits++; albumUnlock(pair.a); albumUnlock(pair.b); cue("combo", s.hits); buzz(VIB.good); } else { cue("miss"); gntMissFx(); }
      s.idx++;
      if (s.idx >= 3) GNT.scores[2] = s.hits === 3 ? 100 : s.hits === 2 ? 66 : s.hits === 1 ? 33 : 0;
      gntRender();
      if (ok) gntHitFx(s.hits >= 2 ? "STREAK ×" + s.hits : "+1 HIT", s.hits >= 3);
    };
    $("gnt3hi").onclick = () => pickDir("hi");
    $("gnt3lo").onclick = () => pickDir("lo");
  }
  if (!GNT.done && GNT.stage === 3 && !GNT.s4.resolved) {
    document.querySelectorAll("[data-g4]").forEach(b => b.onclick = () => {
      const slot = +b.dataset.g4, s = GNT.s4;
      if (s.slots[slot]) return;
      s.slots[slot] = s.players[s.idx++];
      cue("lock"); buzz(VIB.good);
      if (s.idx >= 3) {
        s.resolved = true;
        const vals = s.slots.map(p => clubsOf(p).length);
        let pairOk = 0;
        if (vals[0] >= vals[1]) pairOk++;
        if (vals[1] >= vals[2]) pairOk++;
        if (vals[0] >= vals[2]) pairOk++;
        GNT.scores[3] = Math.round(pairOk / 3 * 100);
        s.players.forEach(p => albumUnlock(p));
        cue("cheer", 30); buzz(VIB.solve);
      }
      gntRender();
      if (s.resolved) gntHitFx("+" + GNT.scores[3] + " PTS", GNT.scores[3] >= 100);
    });
  }
  if (!GNT.done && GNT.stage === 4 && !GNT.s5.resolved) {
    const s = GNT.s5;
    const checkPlayer = ch => {
      if (!ch) return;
      let hit = false;
      if (s.valid.includes(ch.n)) {
        hit = true;
        s.resolved = true; s.ans = ch.n;
        GNT.scores[4] = s.hint ? 80 : 100;
        albumUnlock(ch);
        if (tier(ch) === 2) questBump("legend", 1);
        cue("cheer", 60); buzz(VIB.solve);
      } else {
        cue("clang"); gntMissFx();
        s.err = ch.n + " is not listed under " + s.club + ".";
      }
      gntRender();
      if (hit) gntHitFx("+" + GNT.scores[4] + " PTS", GNT.scores[4] >= 100);
    };
    const doSub = () => {
      const inp = $("gnt5"); const v = norm(inp ? inp.value : "");
      if (!v) return;
      const ms = matchPlayers(v);
      if (!ms.length) { s.err = "No player matches that name."; cue("reject"); gntMissFx(); gntRender(); return; }
      if (ms.length > 1) { s.pickRaw = ms; s.pick = ms.map(asPick); s.err = ambMsg(ms); gntRender(); return; }
      checkPlayer(ms[0]);
    };
    $("gnt5g").onclick = doSub;
    $("gnt5h").onclick = () => { s.hint = true; cue("flip"); gntRender(); };
    $("gnt5sk").onclick = () => { s.resolved = true; cue("miss"); gntMissFx(); gntRender(); };
    wireClear("gnt5", () => {});
    wireSuggest("gnt5", "gnt5_sugg", doSub);
    $("gnt5").onkeydown = e => { if (e.key === "Enter") doSub(); };
    if (s.pick) wirePicks(i => { const ch = s.pickRaw[i]; s.pick = null; s.pickRaw = null; checkPlayer(ch); });
  }
}

/* ============================================================
   DRAFT SQUAD BUILDER (f) — 4-3-3 factual chemistry showdown
   ============================================================ */
let DRF = null;
const DRF_SLOTS = [
  { id: 0, lbl: "GK", role: "GK", row: "gk" },
  { id: 1, lbl: "LB", role: "DEF", row: "def" },
  { id: 2, lbl: "CB", role: "DEF", row: "def" },
  { id: 3, lbl: "CB", role: "DEF", row: "def" },
  { id: 4, lbl: "RB", role: "DEF", row: "def" },
  { id: 5, lbl: "CM", role: "MID", row: "mid" },
  { id: 6, lbl: "CM", role: "MID", row: "mid" },
  { id: 7, lbl: "CM", role: "MID", row: "mid" },
  { id: 8, lbl: "LW", role: "FWD", row: "fwd" },
  { id: 9, lbl: "ST", role: "FWD", row: "fwd" },
  { id: 10, lbl: "RW", role: "FWD", row: "fwd" },
];
const DRF_LINKS = [
  [0, 2], [0, 3],
  [1, 2], [2, 3], [3, 4],
  [1, 5], [2, 5], [3, 7], [4, 7], [2, 6], [3, 6],
  [5, 6], [6, 7],
  [5, 8], [6, 9], [7, 10],
  [8, 9], [9, 10],
];

function drfPairChem(a, b) {
  if (!a || !b) return { pts: 0, reasons: [] };
  const reasons = [];
  let pts = 0;
  if (a.nat === b.nat) { pts += 3; reasons.push(a.nat); }
  if (a.lg === b.lg && a.lg !== "OT") { pts += 2; reasons.push(LGL[a.lg] || a.lg); }
  const ca = new Set(clubsOf(a).map(knorm));
  const sharedClub = clubsOf(b).find(cl => ca.has(knorm(cl)));
  if (sharedClub) { pts += 2; reasons.push(sharedClub); }
  if (Math.floor(+a.yr / 10) === Math.floor(+b.yr / 10)) { pts += 1; reasons.push(Math.floor(+a.yr / 10) * 10 + "s"); }
  return { pts, reasons };
}

function drfChem(picks) {
  let linkPts = 0, fitPts = 0, activeLinks = 0;
  const details = [];
  DRF_SLOTS.forEach((sl, i) => {
    const p = picks[i];
    if (p && posGroup(p.pos) === sl.role) fitPts += 2;
  });
  DRF_LINKS.forEach(([i, j]) => {
    const a = picks[i], b = picks[j];
    if (!a || !b) return;
    const c = drfPairChem(a, b);
    if (c.pts > 0) {
      activeLinks++;
      linkPts += c.pts;
      details.push({ a: a.n, b: b.n, pts: c.pts, reasons: c.reasons });
    }
  });
  details.sort((x, y) => y.pts - x.pts);
  // 22 max fit + up to 78 from factual links (strong squads hit 70-100)
  const score = Math.min(100, fitPts + Math.round(linkPts * 1.45));
  return { score, fitPts, linkPts, activeLinks, details };
}

function drfOptionPreview(picks, slotIdx, candidate) {
  if (!candidate) return { delta: 0, tags: [] };
  const base = drfChem(picks);
  const trial = picks.slice();
  trial[slotIdx] = candidate;
  const next = drfChem(trial);
  const tags = [];
  if (posGroup(candidate.pos) === DRF_SLOTS[slotIdx].role) tags.push("+2 pos");
  DRF_LINKS.forEach(([i, j]) => {
    const otherIdx = i === slotIdx ? j : j === slotIdx ? i : -1;
    if (otherIdx < 0 || !picks[otherIdx]) return;
    const c = drfPairChem(candidate, picks[otherIdx]);
    if (c.pts > 0) tags.push("+" + c.pts + " " + c.reasons[0]);
  });
  return { delta: next.score - base.score, nextScore: next.score, tags: tags.slice(0, 3) };
}

function drfBestLinkIdx(picks, slotIdx, opts) {
  if (!Array.isArray(opts) || !opts.length) return -1;
  let bestIdx = 0, bestScore = -999;
  opts.forEach((p, i) => {
    const prev = drfOptionPreview(picks, slotIdx, p);
    if (prev.nextScore > bestScore) { bestScore = prev.nextScore; bestIdx = i; }
  });
  return bestIdx;
}

function drfBuild(seedCode) {
  const code = seedCode || genCode();
  const prev = seed;
  seed = hs("ykb-drf:" + code);
  const used = new Set();
  const choices = DRF_SLOTS.map(sl => {
    const fitPool = shuf(P.filter(p => posGroup(p.pos) === sl.role && !used.has(p.n)));
    const anyPool = shuf(P.filter(p => !used.has(p.n)));
    const opts = [];
    for (let i = 0; i < 3; i++) {
      const cand = (i < 2 && fitPool.length) ? fitPool.shift() : anyPool.find(x => !opts.includes(x) && !used.has(x.n));
      if (cand) { opts.push(cand); used.add(cand.n); }
    }
    return opts;
  });
  seed = prev;
  return { code, picks: Array(11).fill(null), choices, sel: 0, done: false };
}

function drfSetup(h) {
  h += '<div class="stat cols2" style="margin-top:0"><div><b>' + (ST.drfb || 0) + '/100</b><span>Best chemistry</span></div><div><b>' + (ST.drf || 0) + '</b><span>Drafts finished</span></div></div>'
    + '<p class="who">Build a 4-3-3 from three real players per slot. Score pure factual chemistry from shared nations, leagues, former clubs, birth decades, and natural positions.</p>'
    + '<div class="btn-grid cols2"><button class="btn" id="drfgo" type="button">' + (CH ? "Play challenge draft" : "Start 4-3-3 draft") + '</button><button class="gh" id="drflb" type="button">Leaderboard</button></div></div>';
  $("app").innerHTML = h;
  wireHub();
  $("drfgo").onclick = () => drfStart(CH ? CH.code : null);
  $("drflb").onclick = () => { lbState.board = "draft-best"; lbState.rows = null; lbState.err = ""; S = { ph: "lb" }; enter = true; draw(); };
}

function drfSave() {
  try {
    if (!DRF || DRF.done) { if (ST.rgdrf) { ST.rgdrf = null; sv(); } return; }
    ST.rgdrf = { v: 1, code: DRF.code, sel: DRF.sel, picks: DRF.picks.map(p => p ? p.n : null) };
    sv();
  } catch (e) {}
}
function drfClear() { try { if (ST.rgdrf) { ST.rgdrf = null; sv(); } } catch (e) {} }
function drfResume() {
  const r = ST.rgdrf;
  if (!r || r.v !== 1 || typeof r.code !== "string" || !Array.isArray(r.picks) || r.picks.length !== 11) {
    drfClear(); enter = true; draw(); return;
  }
  const built = drfBuild(r.code);
  const by = {}; P.forEach(p => by[p.n] = p);
  built.picks = r.picks.map(n => n && by[n] ? by[n] : null);
  built.sel = Math.min(10, Math.max(0, +r.sel || 0));
  DRF = built;
  S = { ph: "drf" };
  enter = true;
  draw();
}

function drfStart(seedCode) {
  DRF = drfBuild(seedCode || (CH ? CH.code : null));
  drfSave();
  S = { ph: "drf" };
  enter = true;
  cue("whistle");
  draw();
}

function drfFinish() {
  const ch = drfChem(DRF.picks);
  DRF.done = true;
  DRF.final = ch;
  ST.drf = (ST.drf || 0) + 1;
  ST.drfb = Math.max(ST.drfb || 0, ch.score);
  DRF.picks.forEach(p => { if (p) albumUnlock(p); });
  drfClear();
  onModeDone({ board: "draft-best", score: ch.score, leagueDelta: { draft: ch.score } });
  cue("finish");
  drfRender();
}

function drfRender() {
  if (!DRF) { drfStart(); return; }
  const filled = DRF.picks.filter(Boolean).length;
  const chem = drfChem(DRF.picks);
  const slotBtn = s => {
    const p = DRF.picks[s.id];
    const active = !DRF.done && DRF.sel === s.id;
    const fit = p && posGroup(p.pos) === s.role;
    return '<button type="button" class="mx-slot drf-slot' + (p ? " filled" : "") + (fit ? " fit" : "") + (active ? " active" : "") + '" data-dslot="' + s.id + '">'
      + '<i>' + s.lbl + '</i>'
      + '<b>' + (p ? esc(p.n.split(" ").pop()) : "Pick") + '</b>'
      + '<small>' + (p ? esc(p.nat.slice(0, 3).toUpperCase() + " · " + p.lg) : s.role) + '</small></button>';
  };
  const pitch = '<div class="mx-pitch drf-pitch" role="region" aria-label="4-3-3 Draft pitch">'
    + '<div class="mx-row">' + [8, 9, 10].map(i => slotBtn(DRF_SLOTS[i])).join("") + '</div>'
    + '<div class="mx-row">' + [5, 6, 7].map(i => slotBtn(DRF_SLOTS[i])).join("") + '</div>'
    + '<div class="mx-row">' + [1, 2, 3, 4].map(i => slotBtn(DRF_SLOTS[i])).join("") + '</div>'
    + '<div class="mx-row">' + slotBtn(DRF_SLOTS[0]) + '</div></div>';

  let dock = "";
  if (DRF.done) {
    const topLinks = chem.details.slice(0, 5).map(d => '<div class="drf-lrow"><span>' + esc(d.a) + ' + ' + esc(d.b) + '</span><small>' + esc(d.reasons.join(" · ")) + '</small><b>+' + d.pts + '</b></div>').join("");
    dock = '<div class="kres-hero ok"><span class="kpts"><b>' + chem.score + '</b><em>/ 100 CHEM</em></span><p>' + chem.activeLinks + ' real chemistry links · Position bonus +' + chem.fitPts + '</p></div>'
      + (topLinks ? '<div class="drf-links">' + topLinks + '</div>' : '')
      + '<div class="btn-grid cols2" style="margin-top:12px">'
      + '<button class="btn" id="drfsh" type="button">Share Squad Card</button>'
      + '<button class="gh" id="drfch" type="button">Rematch link</button>'
      + '<button class="gh" id="drfnew" type="button">New draft</button>'
      + '<button class="gh" id="drfbk" type="button">Matchday home</button></div>';
  } else {
    const sl = DRF_SLOTS[DRF.sel], opts = DRF.choices[DRF.sel] || [];
    const hintIdx = DRF.hintSlot === DRF.sel ? drfBestLinkIdx(DRF.picks, DRF.sel, opts) : -1;
    dock = '<div class="drf-dock"><div class="drf-dhd"><b>Slot: ' + sl.lbl + ' (' + sl.role + ')</b><div class="drf-dacts"><button type="button" class="gh drf-hintbtn" id="drfhint">' + (hintIdx >= 0 ? "Best link shown" : "Best link hint") + '</button><small>Seed ' + esc(DRF.code.toUpperCase()) + '</small></div></div>'
      + '<div class="drf-opts">' + opts.map((p, k) => {
        const picked = DRF.picks[DRF.sel] && DRF.picks[DRF.sel].n === p.n;
        const fit = posGroup(p.pos) === sl.role;
        const pv = drfOptionPreview(DRF.picks, DRF.sel, p);
        const isBest = hintIdx === k;
        return '<button type="button" class="drf-pick' + (picked ? " on" : "") + (isBest ? " best-hint" : "") + '" data-dpick="' + k + '">'
          + '<div class="drf-ptop"><b>' + esc(p.n) + (isBest ? ' <em class="drf-hmark">★ Best</em>' : '') + '</b><span class="' + (fit ? "fit-ok" : "fit-off") + '">' + esc(posGroup(p.pos)) + (fit ? " ✓" : "") + '</span></div>'
          + '<small>' + esc(p.nat) + ' · ' + esc(LGL[p.lg] || p.lg) + ' · ' + esc(p.yr) + '</small>'
          + '<em class="drf-clubs">' + esc(clubsOf(p).slice(0, 3).join(", ")) + '</em>'
          + (pv.tags.length ? '<div class="drf-tags">' + pv.tags.map(t => '<span>' + esc(t) + '</span>').join("") + '</div>' : '') + '</button>';
      }).join("") + '</div>'
      + (filled === 11 ? '<div class="kacts"><button class="btn" id="drffin" type="button">Lock in XI &amp; score</button></div>' : '')
      + '</div>';
  }

  $("app").innerHTML = '<div class="card mid hud-corners kstyle">'
    + '<div class="khead"><div class="khead-k"><span>Draft Squad · 4-3-3</span><em class="live">Chem ' + chem.score + '/100 · ' + filled + '/11</em></div><div class="kprompt">' + (DRF.done ? "Squad Locked" : "Build Chemistry") + '</div></div>'
    + '<div class="rk-bar album-bar"><i style="width:' + chem.score + '%"></i></div>'
    + pitch + dock
    + (!DRF.done ? '<div class="kfoot-row"><button class="gh qt" id="drfqt" type="button">Quit draft</button></div>' : '')
    + '</div>';

  if (!DRF.done) drfSave();
  if ($("drfqt")) $("drfqt").onclick = () => { drfClear(); hubOpen = true; S = { ph: "setup" }; enter = true; draw(); };
  if ($("drfhint")) $("drfhint").onclick = () => { DRF.hintSlot = DRF.sel; cue("flip"); drfRender(); };
  if ($("drffin")) $("drffin").onclick = () => drfFinish();
  if ($("drfnew")) $("drfnew").onclick = () => drfStart(null);
  if ($("drfbk")) $("drfbk").onclick = () => { hubOpen = true; S = { ph: "setup" }; enter = true; draw(); };
  if ($("drfch")) $("drfch").onclick = () => {
    const u = location.origin + location.pathname + "?m=f&seed=" + DRF.code;
    if (typeof share === "function") share("Beat my " + chem.score + "/100 4-3-3 Draft chemistry on the same pool (seed " + DRF.code.toUpperCase() + ")!\n" + u, $("drfch"));
  };
  if ($("drfsh")) $("drfsh").onclick = () => runLazy("so", () => openShareModal({
    title: "Draft Squad 4-3-3",
    sub: "Seed " + DRF.code.toUpperCase() + " · " + chem.activeLinks + " links",
    score: chem.score + " / 100",
    badge: chem.score >= 85 ? "SUPER SQUAD" : "4-3-3 DRAFT",
    visual: {
      type: "draft",
      slots: DRF_SLOTS.map((sl, i) => ({
        row: sl.role === "FWD" ? 0 : sl.role === "MID" ? 1 : sl.role === "DEF" ? 2 : 3,
        lab: sl.lbl,
        role: sl.role,
        filled: Boolean(DRF.picks[i]),
        name: DRF.picks[i] ? DRF.picks[i].n.split(" ").pop() : "",
      })),
    },
    rows: [
      ["FWD", [8, 9, 10].map(i => DRF.picks[i] ? DRF.picks[i].n.split(" ").pop() : "-").join(" · ")],
      ["MID", [5, 6, 7].map(i => DRF.picks[i] ? DRF.picks[i].n.split(" ").pop() : "-").join(" · ")],
      ["DEF", [1, 2, 3, 4].map(i => DRF.picks[i] ? DRF.picks[i].n.split(" ").pop() : "-").join(" · ")],
      ["GK", DRF.picks[0] ? DRF.picks[0].n : "-"],
    ],
    spoilerRows: [["Chemistry", chem.score + " / 100"], ["Active links", String(chem.activeLinks)], ["Seed", DRF.code.toUpperCase()]],
    cta: location.origin + location.pathname + "?m=f&seed=" + DRF.code,
  }), false);

  if (!DRF.done) {
    document.querySelectorAll("[data-dslot]").forEach(b => b.onclick = () => { DRF.sel = +b.dataset.dslot; DRF.hintSlot = -1; cue("flip"); drfRender(); });
    document.querySelectorAll("[data-dpick]").forEach(b => b.onclick = () => {
      const k = +b.dataset.dpick, p = (DRF.choices[DRF.sel] || [])[k];
      if (!p) return;
      const placed = DRF.sel;
      const before = drfChem(DRF.picks).activeLinks;
      DRF.picks[placed] = p;
      DRF.hintSlot = -1;
      const after = drfChem(DRF.picks).activeLinks;
      const gained = after - before;
      if (gained > 0) { cue("link"); buzz(VIB.solve); } else { cue("draft"); buzz(VIB.good); }
      const nextEmpty = DRF.picks.findIndex(x => !x);
      if (nextEmpty >= 0) DRF.sel = nextEmpty;
      drfRender();
      if (gained > 0) {
        const anchor = $("app").querySelector('.drf-slot[data-dslot="' + placed + '"]') || $("app");
        if (typeof burst === "function") burst(anchor, 12);
        if (typeof fxEdge === "function") fxEdge("rare");
        if (typeof fxCallout === "function") fxCallout("+" + gained + " LINK" + (gained > 1 ? "S!" : "!"), anchor, "rare");
      }
    });
  }
}
