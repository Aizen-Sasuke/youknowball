/* YouKnowBall v69 — Puzzles Module: Daily Connect 4x4 (n) & Career Timeline Quiz (t).
   Every category and timeline is derived strictly from the verified 505-player men's roster (P).
   Connect 4x4 guarantees mathematical mutual exclusivity across all 4 groups (zero overlaps). */

const CN_TIERS = [
  { idx: 0, label: "Easy", sym: "◆", cls: "t0", sq: "🟩" },
  { idx: 1, label: "Medium", sym: "▲", cls: "t1", sq: "🟨" },
  { idx: 2, label: "Tricky", sym: "●", cls: "t2", sq: "🟦" },
  { idx: 3, label: "Expert", sym: "★", cls: "t3", sq: "🟪" },
];

const cnClubsOf = p => String(p && p.cl || "").split(",").map(s => s.trim()).filter(Boolean);
const cnClubSet = p => new Set(cnClubsOf(p).map(knorm));
const cnPosGrp = p => {
  const s = String(p && p.pos || "").toLowerCase();
  if (/goalkeeper|\bgk\b/.test(s)) return "GK";
  if (/defender|back|\bcb\b|\blb\b|\brb\b/.test(s)) return "DEF";
  if (/midfielder|\bcm\b|\bcdm\b|\bcam\b/.test(s)) return "MID";
  return "FWD";
};

function cnBuildCatalog() {
  const cats = [];
  // Clubs (6+ players so exclusivity backtracking succeeds smoothly)
  const clubMap = {};
  P.forEach(p => {
    cnClubsOf(p).forEach(cl => {
      const k = knorm(cl);
      if (!k) return;
      if (!clubMap[k]) clubMap[k] = { label: cl, key: k, members: [] };
      clubMap[k].members.push(p);
    });
  });
  Object.values(clubMap).forEach(c => {
    if (c.members.length >= 6 && c.label.length <= 22) {
      cats.push({
        id: "cl:" + c.key, kind: "club", label: "Played for " + c.label,
        diff: c.members.length >= 16 ? 0 : c.members.length >= 10 ? 1 : 2,
        test: p => cnClubSet(p).has(c.key),
        members: c.members,
      });
    }
  });
  // Nations (8+ players)
  const natMap = {};
  P.forEach(p => {
    if (!natMap[p.nat]) natMap[p.nat] = [];
    natMap[p.nat].push(p);
  });
  Object.entries(natMap).forEach(([nat, list]) => {
    if (list.length >= 8) {
      cats.push({
        id: "nat:" + knorm(nat), kind: "nat", label: nat + " internationals",
        diff: list.length >= 20 ? 0 : 1,
        test: p => p.nat === nat,
        members: list,
      });
    }
  });
  // Major Leagues
  ["PL", "LL", "SA", "BL", "L1"].forEach(lg => {
    const list = P.filter(p => p.lg === lg);
    if (list.length >= 12) {
      cats.push({
        id: "lg:" + lg, kind: "lg", label: (LGL[lg] || lg) + " stars",
        diff: 1,
        test: p => p.lg === lg,
        members: list,
      });
    }
  });
  // Extended competitions
  const compMap = {};
  P.forEach(p => {
    if (!p.comp) return;
    if (!compMap[p.comp]) compMap[p.comp] = [];
    compMap[p.comp].push(p);
  });
  Object.entries(compMap).forEach(([cp, list]) => {
    if (list.length >= 5) {
      cats.push({
        id: "comp:" + knorm(cp), kind: "comp", label: cp + " alum",
        diff: 3,
        test: p => p.comp === cp,
        members: list,
      });
    }
  });
  // Birth decades
  [1960, 1970, 1980, 1990, 2000].forEach(dec => {
    const list = P.filter(p => Math.floor(+p.yr / 10) * 10 === dec);
    if (list.length >= 10) {
      cats.push({
        id: "dec:" + dec, kind: "dec", label: "Born in the " + dec + "s",
        diff: 2,
        test: p => Math.floor(+p.yr / 10) * 10 === dec,
        members: list,
      });
    }
  });
  // Positions
  [["GK", "Goalkeepers", 0], ["DEF", "Defenders", 1], ["MID", "Midfielders", 2], ["FWD", "Forwards & wingers", 2]].forEach(([pg, lab, df]) => {
    const list = P.filter(p => cnPosGrp(p) === pg);
    if (list.length >= 12) {
      cats.push({
        id: "pos:" + pg, kind: "pos", label: lab,
        diff: df,
        test: p => cnPosGrp(p) === pg,
        members: list,
      });
    }
  });
  // Status / career stage
  const oneClub = P.filter(p => cnClubsOf(p).length <= 2);
  if (oneClub.length >= 10) {
    cats.push({ id: "st:loyal", kind: "stat", label: "1–2 listed clubs", diff: 3, test: p => cnClubsOf(p).length <= 2, members: oneClub });
  }
  const nomad = P.filter(p => cnClubsOf(p).length >= 6);
  if (nomad.length >= 10) {
    cats.push({ id: "st:nomad", kind: "stat", label: "6+ listed clubs", diff: 3, test: p => cnClubsOf(p).length >= 6, members: nomad });
  }
  return cats;
}

let _cnCatCache = null;
const cnCatalog = () => _cnCatCache || (_cnCatCache = cnBuildCatalog());

function cnPickGroups(seedKey) {
  const prev = seed;
  seed = hs("ykb-cn:" + seedKey);
  const allCats = cnCatalog();
  const clubs = shuf(allCats.filter(c => c.kind === "club"));
  const nats = shuf(allCats.filter(c => c.kind === "nat"));
  const others = shuf(allCats.filter(c => c.kind !== "club" && c.kind !== "nat"));
  const pool = [...clubs, ...nats, ...others];

  let picked = null;
  for (let attempt = 0; attempt < 260 && !picked; attempt++) {
    const c1 = clubs[attempt % clubs.length];
    const c2 = nats[attempt % nats.length];
    const c3 = clubs[(attempt * 7 + 13) % clubs.length];
    const c4 = others[attempt % others.length];
    const cand = [c1, c2, c3, c4];
    if (new Set(cand.map(x => x.id)).size !== 4) continue;
    // Also fallback if duplicate kind other than club
    const used = new Set();
    const groups = [];
    let ok = true;
    for (let i = 0; i < 4; i++) {
      const cat = cand[i];
      const othersC = cand.filter((_, j) => j !== i);
      const exclusive = shuf(cat.members.filter(p => !used.has(p.n) && othersC.every(o => !o.test(p))));
      if (exclusive.length < 4) { ok = false; break; }
      const chosen = exclusive.slice(0, 4);
      chosen.forEach(p => used.add(p.n));
      groups.push({ id: cat.id, label: cat.label, kind: cat.kind, diff: cat.diff, players: chosen.map(p => p.n) });
    }
    if (ok) picked = groups;
  }

  // Deterministic guaranteed fallback: 4 mutually exclusive position/club-free groups using distinct nations
  if (!picked) {
    const fb = shuf(pool.filter(c => c.kind === "nat")).slice(0, 4);
    const used = new Set();
    picked = fb.map(cat => {
      const ch = shuf(cat.members.filter(p => !used.has(p.n))).slice(0, 4);
      ch.forEach(p => used.add(p.n));
      return { id: cat.id, label: cat.label, kind: cat.kind, diff: cat.diff, players: ch.map(p => p.n) };
    });
  }

  // Assign unique tiers 0..3 sorted by inherent difficulty
  picked.sort((a, b) => a.diff - b.diff || (a.label > b.label ? 1 : -1));
  picked.forEach((g, idx) => { g.tier = idx; });

  const board = shuf(picked.flatMap(g => g.players));
  seed = prev;
  return { groups: picked, board };
}

/* ---------- Connect 4x4 State & Persistence ---------- */
let CN = null;

function cnSave() {
  try {
    if (!CN || CN.done) { if (ST.rgcn) { ST.rgcn = null; sv(); } return; }
    ST.rgcn = {
      v: 1,
      seedKey: CN.seedKey,
      daily: !!CN.daily,
      board: CN.board.slice(),
      solved: CN.solved.slice(),
      mistakes: CN.mistakes,
      history: CN.history.slice(),
      tries: (CN.tries || []).slice(),
    };
    sv();
  } catch (e) {}
}
function cnClear() { try { if (ST.rgcn) { ST.rgcn = null; sv(); } } catch (e) {} }
function cnResume() {
  const r = ST.rgcn;
  if (!r || r.v !== 1 || typeof r.seedKey !== "string" || !Array.isArray(r.board) || r.board.length !== 16) {
    cnClear(); enter = true; draw(); return;
  }
  const built = cnPickGroups(r.seedKey);
  CN = {
    seedKey: r.seedKey,
    daily: !!r.daily,
    groups: built.groups,
    board: r.board.slice(),
    sel: [],
    solved: Array.isArray(r.solved) ? r.solved.filter(i => Number.isInteger(i) && i >= 0 && i < 4) : [],
    mistakes: Math.min(4, Math.max(0, +r.mistakes || 0)),
    maxMistakes: 4,
    history: Array.isArray(r.history) ? r.history.slice() : [],
    tries: Array.isArray(r.tries) ? r.tries.slice() : [],
    msg: "",
    shake: false,
    done: false,
    won: false,
    counted: 0,
  };
  S = { ph: "cn" };
  enter = true;
  draw();
}

function cnSetup(h) {
  const dk = dkey(new Date()), rec = ST.cn && ST.cn[dk];
  h += '<div class="cn-hero-banner"><img src="media/connect-banner.webp" alt="" referrerpolicy="no-referrer" onerror="this.remove()"><div><span class="mode-k">Daily Puzzle</span><b>16 Players · 4 Groups</b><small>Zero ambiguous overlaps — every group is strictly exclusive.</small></div></div>'
    + '<div class="stat cols2" style="margin-top:12px"><div><b>' + (ST.cnb || 0) + '</b><span>Best score</span></div><div><b>' + Object.keys(ST.cn || {}).length + '</b><span>Dailies played</span></div></div>'
    + (rec ? '<div class="kphase-note">Today\'s Connect finished: <b>' + (rec.w ? "Cleared!" : "Revealed") + ' · ' + rec.s + '/100 pts</b></div>' : '')
    + '<div class="btn-grid cols2"><button class="btn" id="cngo" type="button">' + (rec ? "Replay daily Connect" : "Play daily Connect") + '</button><button class="gh" id="cnpr" type="button">Practice board</button></div>'
    + '<button class="gh" id="cnlb" type="button" style="width:100%;margin-top:8px">Leaderboard</button></div>';
  $("app").innerHTML = h;
  wireHub();
  $("cngo").onclick = () => cnStart(true, dk);
  $("cnpr").onclick = () => cnStart(false, CH ? CH.code : genCode());
  $("cnlb").onclick = () => { lbState.board = "connect-" + dk; lbState.rows = null; lbState.err = ""; S = { ph: "lb" }; enter = true; draw(); };
}

function cnStart(isDaily, seedKey) {
  const key = isDaily ? (seedKey || dkey(new Date())) : (seedKey || genCode());
  const built = cnPickGroups(isDaily ? "daily:" + key : "prac:" + key);
  CN = {
    seedKey: isDaily ? "daily:" + key : "prac:" + key,
    displayKey: key,
    daily: !!isDaily,
    groups: built.groups,
    board: built.board,
    sel: [],
    solved: [],
    mistakes: 0,
    maxMistakes: 4,
    history: [],
    tries: [],
    msg: "",
    shake: false,
    done: false,
    won: false,
    counted: 0,
  };
  cnSave();
  S = { ph: "cn" };
  enter = true;
  cue("whistle");
  draw();
}

function cnScore() {
  if (!CN) return 0;
  const groupPts = CN.solved.length * 20;
  const bonus = CN.won ? Math.max(0, (CN.maxMistakes - CN.mistakes) * 5) : 0;
  return Math.min(100, groupPts + bonus);
}

function cnFinish(won) {
  if (!CN) return;
  CN.done = true;
  CN.won = !!won;
  const sc = cnScore();
  CN.score = sc;
  CN.groups.forEach(g => g.players.forEach(n => albumUnlock(n)));
  cnClear();
  if (!CN.counted) {
    CN.counted = 1;
    ST.g = (ST.g || 0) + 1;
    if (won) { ST.cnw = (ST.cnw || 0) + 1; ST.solved = (ST.solved || 0) + 1; }
    ST.cnb = Math.max(ST.cnb || 0, sc);
    if (CN.daily) {
      const dk = CN.displayKey || CN.seedKey.replace(/^daily:/, "");
      ST.cn = ST.cn || {};
      const prev = ST.cn[dk];
      if (!prev || sc > (prev.s || 0)) ST.cn[dk] = { s: sc, w: won ? 1 : 0, m: CN.mistakes, t: Date.now() };
    }
    questBump("solve", won ? 2 : 0);
    onModeDone({ board: CN.daily ? "connect-" + (CN.displayKey || dkey(new Date())) : null, score: sc, leagueDelta: { connect: sc } });
  }
  if (won) cue("cheer", 35); else cue("finish");
  cnRender();
  const anchor = $("app").querySelector(".kres-hero") || $("app");
  if (typeof fxEdge === "function") fxEdge(won ? "rare" : "miss");
  if (won) {
    if (typeof burst === "function") burst(anchor, 22);
    if (typeof fxCallout === "function") fxCallout("BOARD CLEARED!", anchor, "rare");
  }
}

function cnSubmit() {
  if (!CN || CN.done || CN.sel.length !== 4) return;
  const sig = CN.sel.slice().sort().join("|");
  if (CN.tries.includes(sig)) {
    CN.msg = "Already guessed that exact group.";
    CN.shake = true;
    cue("reject");
    buzz(VIB.bad);
    if (typeof fxEdge === "function") fxEdge("miss");
    cnRender();
    return;
  }
  CN.tries.push(sig);
  const selSet = new Set(CN.sel);
  let matchIdx = -1;
  let bestOverlap = 0;
  CN.groups.forEach((g, idx) => {
    if (CN.solved.includes(idx)) return;
    const ov = g.players.filter(n => selSet.has(n)).length;
    if (ov === 4) matchIdx = idx;
    if (ov > bestOverlap) bestOverlap = ov;
  });
  // Record emoji row
  const row = CN.sel.map(n => {
    const g = CN.groups.find(x => x.players.includes(n));
    return CN_TIERS[g ? g.tier : 0].sq;
  }).join("");
  CN.history.push(row);

  if (matchIdx >= 0) {
    CN.solved.push(matchIdx);
    CN.groups[matchIdx].players.forEach(n => albumUnlock(n));
    CN.sel = [];
    CN.shake = false;
    CN.msg = "Locked: " + CN.groups[matchIdx].label;
    cue("group");
    buzz(VIB.solve);
    if (CN.solved.length === 4) {
      cnFinish(true);
      return;
    }
    cnSave();
    cnRender();
    const bars = $("app").querySelectorAll(".cn-solved");
    const anchor = bars.length ? bars[bars.length - 1] : $("app");
    if (typeof burst === "function") burst(anchor, 16);
    if (typeof fxEdge === "function") fxEdge("goal");
    if (typeof fxCallout === "function") fxCallout("GROUP SOLVED!", anchor, "goal");
  } else {
    CN.mistakes++;
    CN.shake = true;
    CN.msg = bestOverlap === 3 ? "One away! 3 of 4 belong together." : "Not a matching group.";
    cue("clang");
    buzz(VIB.bad);
    if (CN.mistakes >= CN.maxMistakes) {
      CN.solved = [0, 1, 2, 3];
      cnFinish(false);
      return;
    }
    cnSave();
    cnRender();
    if (typeof fxEdge === "function") fxEdge("miss");
    if (typeof fxCallout === "function") fxCallout(bestOverlap === 3 ? "ONE AWAY!" : "NO MATCH", $("app").querySelector(".cn-grid") || $("app"), "miss");
  }
}

function cnRender() {
  if (!CN) { cnStart(true, dkey(new Date())); return; }
  const solvedNames = new Set(CN.solved.flatMap(i => CN.groups[i].players));
  const remBoard = CN.board.filter(n => !solvedNames.has(n));
  const solvedHtml = CN.solved.map(i => {
    const g = CN.groups[i], tr = CN_TIERS[g.tier] || CN_TIERS[0];
    return '<div class="cn-solved ' + tr.cls + '"><div class="cn-st"><span>' + tr.sym + ' ' + tr.label + '</span><b>' + esc(g.label) + '</b></div><small>' + esc(g.players.join(" · ")) + '</small></div>';
  }).join("");

  const gridHtml = !CN.done ? '<div class="cn-grid' + (CN.shake ? " shake" : "") + '" role="group" aria-label="Connect 4x4 grid">'
    + remBoard.map(nm => {
      const p = P.find(x => x.n === nm);
      const on = CN.sel.includes(nm);
      const last = nm.length > 16 ? nm.split(" ").slice(-1)[0] : nm;
      return '<button type="button" class="cn-tile' + (on ? " on" : "") + '" data-cn="' + esc(nm) + '" aria-pressed="' + on + '"><b>' + esc(last) + '</b>' + (p ? '<small>' + esc(p.pos.split(" ").pop().slice(0, 3).toUpperCase()) + '</small>' : '') + '</button>';
    }).join("") + '</div>' : "";

  const leftM = Math.max(0, CN.maxMistakes - CN.mistakes);
  const pips = Array.from({ length: CN.maxMistakes }, (_, i) => '<i class="cn-pip' + (i < leftM ? " on" : "") + '" aria-hidden="true"></i>').join("");
  const acts = !CN.done
    ? '<div class="cn-meta"><span>Mistakes left: <b>' + leftM + '</b></span><span class="cn-pips" aria-hidden="true">' + pips + '</span></div>'
      + (CN.msg ? '<div class="cn-msg" role="status">' + esc(CN.msg) + '</div>' : '')
      + '<div class="btn-grid cols3"><button class="btn" id="cnsub" type="button"' + (CN.sel.length === 4 ? "" : " disabled") + '>Submit (' + CN.sel.length + '/4)</button><button class="gh" id="cnshf" type="button">Shuffle</button><button class="gh" id="cndes" type="button"' + (CN.sel.length ? "" : " disabled") + '>Clear</button></div>'
      + '<div class="kfoot-row"><button class="gh" id="cnrev" type="button">Reveal groups</button><button class="gh qt" id="cnqt" type="button">Quit</button></div>'
    : '<div class="kres-hero ' + (CN.won ? "ok rare" : "miss") + '"><span class="kpts"><b>' + (CN.score || 0) + '</b><em>/ 100</em></span><p>' + (CN.won ? "Solved with " + leftM + " mistake" + (leftM === 1 ? "" : "s") + " left" : "Out of mistakes — all 4 groups revealed") + '</p></div>'
      + '<div class="cn-hist">' + CN.history.map(r => '<div>' + r + '</div>').join("") + '</div>'
      + '<div class="btn-grid cols2" style="margin-top:10px"><button class="btn" id="cnsh" type="button">Share Match Card</button><button class="gh" id="cngridsh" type="button">Share Emoji Grid</button><button class="gh" id="cnag" type="button">New practice</button><button class="gh" id="cnbk" type="button">Matchday home</button></div>';

  $("app").innerHTML = '<div class="card mid hud-corners kstyle">'
    + '<div class="khead"><div class="khead-k"><span>Connect 4×4 · ' + (CN.daily ? "Daily" : "Practice") + '</span><em class="live">' + (CN.done ? "Full time" : CN.solved.length + "/4 groups") + '</em></div><div class="kprompt">Find 4 Hidden Groups</div></div>'
    + '<div class="cn-banner-sm" aria-hidden="true"><img src="media/connect-banner.webp" alt="" referrerpolicy="no-referrer" onerror="this.remove()"></div>'
    + solvedHtml + gridHtml + acts + '</div>';

  CN.shake = false;
  document.querySelectorAll("[data-cn]").forEach(b => b.onclick = () => {
    const nm = b.dataset.cn;
    const idx = CN.sel.indexOf(nm);
    if (idx >= 0) CN.sel.splice(idx, 1);
    else if (CN.sel.length < 4) { CN.sel.push(nm); cue("flip"); }
    CN.msg = "";
    cnRender();
  });
  if ($("cnsub")) $("cnsub").onclick = cnSubmit;
  if ($("cnshf")) $("cnshf").onclick = () => { CN.board = shuf(CN.board); cue("flip"); cnRender(); };
  if ($("cndes")) $("cndes").onclick = () => { CN.sel = []; cnRender(); };
  if ($("cnrev")) $("cnrev").onclick = () => { CN.solved = [0, 1, 2, 3]; cnFinish(false); };
  if ($("cnqt")) $("cnqt").onclick = () => { cnClear(); hubOpen = true; S = { ph: "setup" }; enter = true; draw(); };
  if ($("cnag")) $("cnag").onclick = () => cnStart(false, genCode());
  if ($("cnbk")) $("cnbk").onclick = () => { hubOpen = true; S = { ph: "setup" }; enter = true; draw(); };
  if ($("cngridsh")) $("cngridsh").onclick = () => share("YouKnowBall ⚽ Connect 4×4\n" + (CN.won ? (CN.score || 0) + "/100" : "Missed") + "\n" + CN.history.join("\n") + "\n" + location.origin + location.pathname + "?m=n" + (CN.daily ? "" : "&seed=" + encodeURIComponent(CN.displayKey || "")), $("cngridsh"));
  if ($("cnsh")) $("cnsh").onclick = () => runLazy("so", () => openShareModal({
    title: "Connect 4×4",
    sub: (CN.daily ? "Daily " + (CN.displayKey || dkey(new Date())) : "Practice"),
    score: (CN.score || 0) + " / 100",
    daily: Boolean(CN.daily),
    badge: CN.daily ? "DAILY CONNECT" : "CONNECT 4×4",
    visual: {
      type: "connect",
      tiers: CN.groups.map(g => g.tier),
      labels: CN.groups.map(g => g.label),
      history: (CN.history || []).map(row => [...String(row || "")].map(ch => ch === "🟨" ? 0 : ch === "🟩" ? 1 : ch === "🟦" ? 2 : ch === "🟪" ? 3 : -1).filter(n => n >= 0)).filter(r => r.length === 4),
    },
    rows: CN.groups.map(g => [CN_TIERS[g.tier].label, g.label]),
    spoilerRows: [["Solved", CN.won ? "4 / 4 groups" : "Missed"], ["Mistakes left", Math.max(0, CN.maxMistakes - CN.mistakes) + " / " + CN.maxMistakes], ["Guesses", String((CN.history || []).length)]],
    emojiLine: (CN.history || []).join("\n"),
    cta: location.origin + location.pathname + "?m=n",
  }), false);
}

/* ============================================================
   CAREER TIMELINE QUIZ (t) — 5-player chronological club arc
   ============================================================ */
let TL = null;

function tlBuild(isDaily, seedKey) {
  const prev = seed;
  seed = hs("ykb-tl:" + (isDaily ? "daily:" : "prac:") + seedKey);
  const eligible = P.filter(p => cnClubsOf(p).length >= 3);
  const deck = shuf(eligible).slice(0, 5);
  seed = prev;
  return {
    seedKey: (isDaily ? "daily:" : "prac:") + seedKey,
    displayKey: seedKey,
    daily: !!isDaily,
    deck,
    i: 0,
    hint: 0, // 0=clubs only (100), 1=+decade (80), 2=+nat/pos (60), 3=+fact (40)
    scores: [0, 0, 0, 0, 0],
    resolved: false,
    got: false,
    err: "",
    pick: null,
    pickRaw: null,
    done: false,
    counted: 0,
  };
}

function tlSave() {
  try {
    if (!TL || TL.done) { if (ST.rgtl) { ST.rgtl = null; sv(); } return; }
    ST.rgtl = {
      v: 1,
      seedKey: TL.seedKey,
      displayKey: TL.displayKey,
      daily: !!TL.daily,
      deck: TL.deck.map(p => p.n),
      i: TL.i,
      hint: TL.hint,
      scores: TL.scores.slice(),
      resolved: !!TL.resolved,
      got: !!TL.got,
    };
    sv();
  } catch (e) {}
}
function tlClear() { try { if (ST.rgtl) { ST.rgtl = null; sv(); } } catch (e) {} }
function tlResume() {
  const r = ST.rgtl;
  if (!r || r.v !== 1 || !Array.isArray(r.deck) || r.deck.length !== 5) {
    tlClear(); enter = true; draw(); return;
  }
  const by = {}; P.forEach(p => by[p.n] = p);
  const deck = r.deck.map(n => by[n]).filter(Boolean);
  if (deck.length !== 5) { tlClear(); enter = true; draw(); return; }
  TL = {
    seedKey: r.seedKey,
    displayKey: r.displayKey || "",
    daily: !!r.daily,
    deck,
    i: Math.min(4, Math.max(0, +r.i || 0)),
    hint: Math.min(3, Math.max(0, +r.hint || 0)),
    scores: Array.isArray(r.scores) && r.scores.length === 5 ? r.scores.map(x => +x || 0) : [0, 0, 0, 0, 0],
    resolved: !!r.resolved,
    got: !!r.got,
    err: "",
    pick: null,
    pickRaw: null,
    done: false,
    counted: 0,
  };
  S = { ph: "tl" };
  enter = true;
  draw();
}

function tlSetup(h) {
  const dk = dkey(new Date()), rec = ST.tl && ST.tl[dk];
  h += '<div class="stat cols2" style="margin-top:0"><div><b>' + (ST.tlb || 0) + '/500</b><span>Best score</span></div><div><b>' + Object.keys(ST.tl || {}).length + '</b><span>Dailies played</span></div></div>'
    + '<p class="who">Five players, one chronological club timeline each. Guess early with just the clubs for 100 pts, or reveal era, nation, and trivia clues for fewer points.</p>'
    + (rec ? '<div class="kphase-note">Today\'s Timeline complete: <b>' + rec.s + '/500 pts</b></div>' : '')
    + '<div class="btn-grid cols2"><button class="btn" id="tlgo" type="button">' + (rec ? "Replay daily Timeline" : "Start daily Timeline") + '</button><button class="gh" id="tlpr" type="button">Practice run</button></div></div>';
  $("app").innerHTML = h;
  wireHub();
  $("tlgo").onclick = () => tlStart(true, dk);
  $("tlpr").onclick = () => tlStart(false, CH ? CH.code : genCode());
}

function tlStart(isDaily, seedKey) {
  TL = tlBuild(!!isDaily, seedKey || (isDaily ? dkey(new Date()) : genCode()));
  tlSave();
  S = { ph: "tl" };
  enter = true;
  cue("whistle");
  draw();
}

function tlFinish() {
  if (!TL) return;
  TL.done = true;
  TL.total = TL.scores.reduce((a, b) => a + b, 0);
  tlClear();
  if (!TL.counted) {
    TL.counted = 1;
    ST.g = (ST.g || 0) + 1;
    ST.tlb = Math.max(ST.tlb || 0, TL.total);
    if (TL.daily) {
      ST.tl = ST.tl || {};
      const dk = TL.displayKey || dkey(new Date());
      const prev = ST.tl[dk];
      if (!prev || TL.total > (prev.s || 0)) ST.tl[dk] = { s: TL.total, g: TL.scores.slice(), t: Date.now() };
    }
    onModeDone({ board: TL.daily ? "timeline-" + (TL.displayKey || dkey(new Date())) : null, score: TL.total, leagueDelta: { timeline: TL.total } });
  }
  cue(TL.total >= 350 ? "cheer" : "finish", 30);
  tlRender();
  const anchor = $("app").querySelector(".kres-hero") || $("app");
  if (typeof fxEdge === "function") fxEdge(TL.total >= 400 ? "rare" : TL.total >= 250 ? "goal" : "miss");
  if (TL.total >= 250) {
    if (typeof burst === "function") burst(anchor, TL.total >= 400 ? 22 : 14);
    if (typeof fxCallout === "function") fxCallout(TL.total >= 400 ? "WORLDIE RUN!" : "FULL TIME!", anchor, TL.total >= 400 ? "rare" : "goal");
  }
}

function tlRender() {
  if (!TL) { tlStart(true, dkey(new Date())); return; }
  const sum = TL.scores.reduce((a, b) => a + b, 0);
  if (TL.done) {
    $("app").innerHTML = '<div class="card mid hud-corners kstyle">'
      + '<div class="khead"><div class="khead-k"><span>Club Timeline · ' + (TL.daily ? "Daily" : "Practice") + '</span><em class="ok">Full time</em></div><div class="kprompt">Career Report</div></div>'
      + '<div class="kres-hero ok"><span class="kpts"><b>' + TL.total + '</b><em>/ 500</em></span><p>' + TL.scores.filter(x => x > 0).length + ' / 5 players solved</p></div>'
      + '<div class="gnt-sum">' + TL.deck.map((p, k) => '<div class="gnt-srow"><span>#' + (k + 1) + ' · ' + esc(p.n) + '</span><b>' + TL.scores[k] + ' / 100</b></div>').join("") + '</div>'
      + '<div class="btn-grid cols2" style="margin-top:12px"><button class="btn" id="tlsh" type="button">Share Match Card</button><button class="gh" id="tlag" type="button">Practice again</button><button class="gh" id="tlbk" type="button" style="grid-column:1/-1">Matchday home</button></div></div>';
    $("tlag").onclick = () => tlStart(false, genCode());
    $("tlbk").onclick = () => { hubOpen = true; S = { ph: "setup" }; enter = true; draw(); };
    $("tlsh").onclick = () => runLazy("so", () => openShareModal({
      title: "Club Timeline",
      sub: (TL.daily ? "Daily " + TL.displayKey : "Practice Run"),
      score: TL.total + " / 500",
      daily: Boolean(TL.daily),
      badge: TL.daily ? "DAILY TIMELINE" : "CLUB TIMELINE",
      visual: { type: "timeline", scores: TL.scores.slice(), labels: TL.deck.map(p => p.n.split(" ").pop()) },
      rows: TL.deck.map((p, k) => [p.n, TL.scores[k] + " pts"]),
      spoilerRows: TL.scores.map((sc, k) => ["Player #" + (k + 1), sc + " / 100"]),
      emojiLine: TL.scores.map(sc => sc >= 100 ? "🟨" : sc >= 60 ? "🟩" : sc > 0 ? "🟦" : "⬛").join(""),
      cta: location.origin + location.pathname + "?m=t",
    }), false);
    return;
  }

  const p = TL.deck[TL.i];
  const clubs = cnClubsOf(p);
  const worth = [100, 80, 60, 40][TL.hint] || 40;
  const tlNodes = '<div class="tl-track" role="list" aria-label="Career club timeline">'
    + clubs.map((cl, idx) => '<div role="listitem" class="tl-node"><span class="tl-step">' + (idx + 1) + '</span><b>' + esc(cl) + '</b></div>').join('<span class="tl-arrow" aria-hidden="true">→</span>')
    + '</div>';
  const hints = [];
  if (TL.hint >= 1) hints.push('<span><b>Born:</b> ' + Math.floor(+p.yr / 10) * 10 + 's</span>');
  if (TL.hint >= 2) hints.push('<span><b>Profile:</b> ' + esc(p.nat) + ' · ' + esc(p.pos) + '</span>');
  if (TL.hint >= 3) hints.push('<span><b>Clue:</b> ' + esc(p.ft) + '</span>');

  const body = TL.resolved
    ? '<div class="kres-hero ' + (TL.got ? "ok" : "miss") + '"><b>' + esc(p.n) + '</b><p>+' + TL.scores[TL.i] + ' pts</p></div>'
      + pcard(p)
      + '<div class="kacts"><button class="btn" id="tlnx" type="button">' + (TL.i < 4 ? "Next player →" : "See final report") + '</button></div>'
    : (hints.length ? '<div class="tl-hints">' + hints.join("") + '</div>' : '')
      + inWrapHtml("tlin", 'placeholder="Who walked this career path?" aria-label="Guess player from timeline"')
      + '<div class="sugg" id="tlin_sugg" role="listbox" hidden></div>'
      + '<div class="err">' + esc(TL.err) + '</div>'
      + (TL.pick ? pickHtml(TL.pick) : "")
      + '<div class="kacts"><button class="btn" id="tlg" type="button">Guess (worth ' + worth + ' pts)</button><div class="btn-grid cols2"><button class="gh" id="tlh" type="button"' + (TL.hint >= 3 ? " disabled" : "") + '>' + (TL.hint >= 3 ? "All hints shown" : "Hint (-20 pts)") + '</button><button class="gh" id="tlsk" type="button">Skip player</button></div></div>';

  $("app").innerHTML = '<div class="card mid hud-corners kstyle">'
    + '<div class="khead"><div class="khead-k"><span>Club Timeline · Player ' + (TL.i + 1) + ' / 5</span><em class="live">' + sum + ' / 500</em></div><div class="kprompt">' + (TL.resolved ? "Career Revealed" : "Who Am I?") + '</div></div>'
    + tlNodes + body
    + '<div class="kfoot-row"><button class="gh qt" id="tlqt" type="button">Quit</button></div></div>';

  tlSave();
  if ($("tlqt")) $("tlqt").onclick = () => { tlClear(); hubOpen = true; S = { ph: "setup" }; enter = true; draw(); };
  if ($("tlnx")) $("tlnx").onclick = () => {
    if (TL.i < 4) { TL.i++; TL.hint = 0; TL.resolved = false; TL.got = false; TL.err = ""; TL.pick = null; TL.pickRaw = null; cue("flip"); tlRender(); }
    else tlFinish();
  };
  if (!TL.resolved) {
    const resolveOk = () => {
      TL.resolved = true; TL.got = true; TL.scores[TL.i] = worth; TL.err = "";
      albumUnlock(p); questBump("solve", 1); if (tier(p) === 2) questBump("legend", 1);
      ST.solved = (ST.solved || 0) + 1;
      cue("cheer", 30); buzz(VIB.solve); tlRender();
      const anchor = $("app").querySelector(".pcard") || $("app");
      if (typeof burst === "function") burst(anchor, 16);
      if (typeof fxEdge === "function") fxEdge(worth >= 100 ? "rare" : "goal");
      if (typeof fxCallout === "function") fxCallout("+" + worth + " PTS", anchor, worth >= 100 ? "rare" : "goal");
    };
    const missFx = () => { buzz(VIB.bad); if (typeof fxEdge === "function") fxEdge("miss"); };
    const doSub = () => {
      const el = $("tlin"), v = norm(el ? el.value : "");
      if (!v) return;
      const ms = matchPlayers(v);
      if (!ms.length) { TL.err = "No player matches that name."; cue("reject"); missFx(); tlRender(); return; }
      if (ms.length > 1) { TL.pickRaw = ms; TL.pick = ms.map(asPick); TL.err = ambMsg(ms); tlRender(); return; }
      if (ms[0].n === p.n) resolveOk();
      else { cue("miss"); missFx(); TL.err = "Not " + ms[0].n + "."; if (TL.hint < 3) TL.hint++; else TL.resolved = true; tlRender(); }
    };
    $("tlg").onclick = doSub;
    $("tlh").onclick = () => { if (TL.hint < 3) { TL.hint++; TL.err = ""; cue("flip"); } tlRender(); };
    $("tlsk").onclick = () => { TL.resolved = true; TL.got = false; cue("miss"); missFx(); tlRender(); };
    wireClear("tlin", () => {});
    wireSuggest("tlin", "tlin_sugg", doSub);
    $("tlin").onkeydown = e => { if (e.key === "Enter") doSub(); };
    if (TL.pick) wirePicks(k => {
      const ch = TL.pickRaw[k]; TL.pick = null; TL.pickRaw = null;
      if (ch && ch.n === p.n) resolveOk();
      else { cue("miss"); missFx(); TL.err = "Not " + (ch ? ch.n : "that player") + "."; if (TL.hint < 3) TL.hint++; else TL.resolved = true; tlRender(); }
    });
  }
}
