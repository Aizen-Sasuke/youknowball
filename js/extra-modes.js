/* YouKnowBall — Higher-or-Lower (h), Blind Rank (b) & Missing XI (x) modes.
   Strictly factual stats derived directly from the verified 505-player deck (P). */

const clubCount = p => String(p && p.cl || "").split(",").map(s => s.trim()).filter(Boolean).length;
const posBucket = p => {
  const s = String(p && p.pos || "").toLowerCase();
  if (s.includes("goal")) return "GK";
  if (s.includes("def")) return "DEF";
  if (s.includes("mid")) return "MID";
  return "FWD";
};

/* ---------- 1. HIGHER-OR-LOWER (factual birth year or senior club count) ---------- */
let HL = null;
const HL_METRICS = {
  yr: { id: "yr", label: "Birth year", ask: "Was born", hi: "Later (younger)", lo: "Earlier (older)", val: p => +p.yr, fmt: p => String(p.yr) },
  cl: { id: "cl", label: "Senior clubs", ask: "Played for", hi: "More clubs", lo: "Fewer clubs", val: p => clubCount(p), fmt: p => clubCount(p) + (clubCount(p) === 1 ? " club" : " clubs") },
};

function hlSetup(h) {
  h += '<div class="stat cols2" style="margin-top:0"><div><b>' + (ST.hlb || 0) + '</b><span>Best streak</span></div><div><b>' + (ST.hlg || 0) + '</b><span>Runs played</span></div></div>'
    + '<div class="form-grid cols2" style="margin-top:14px">'
    + opt("hlm", "Compare by", [["mix", "Mixed (clubs & birth year)"], ["cl", "Senior clubs count"], ["yr", "Birth year (older / younger)"]], cfg.hlm || "mix")
    + poolCtl(cfg.pool)
    + '</div>' + poolExtra(cfg.pool)
    + '<div class="opts"><label><input type="checkbox" id="o_snd"' + (cfg.snd ? " checked" : "") + '>Sound effects</label><label><input type="checkbox" id="o_hap"' + (cfg.hap ? " checked" : "") + '>Vibration</label></div>'
    + '<div class="step"><i>02</i>Kick off</div>'
    + '<div class="btn-grid cols2"><button class="btn" id="go" type="button">Start streak</button><button class="gh" id="st" type="button">Stats</button></div>'
    + '<div class="err" aria-live="polite" id="er"></div></div>';
  $("app").innerHTML = h;
  wireHub();
  document.querySelectorAll(".opts input").forEach(i => i.onchange = () => { cfg[i.id.slice(2)] = i.checked; save(); });
  $("st").onclick = () => openTab("stats");
  $("go").onclick = () => { cfg.hlm = $("hlm").value; cfg.pool = $("pl").value; save(); hlStart(); };
}

function hlPickMetric(mode) {
  if (mode === "yr" || mode === "cl") return HL_METRICS[mode];
  return Math.random() < 0.5 ? HL_METRICS.cl : HL_METRICS.yr;
}

function hlStart() {
  const pool = P.filter(p => inPool(p, cfg.pool || "x"));
  if (pool.length < 4) {
    S = { ph: "setup" }; enter = true; draw();
    setErr("er", "Need at least 4 players in this filter for Higher-or-Lower.");
    return;
  }
  const deck = shuf(pool);
  HL = {
    mode: cfg.hlm || "mix",
    deck,
    idx: 1,
    left: deck[0],
    right: deck[1],
    metric: hlPickMetric(cfg.hlm || "mix"),
    streak: 0,
    phase: "guess",
    lastOk: null,
    counted: 0,
  };
  S = { ph: "hl" };
  cue("whistle");
  enter = true;
  draw();
}

function hlGuess(dir) {
  if (!HL || HL.phase !== "guess") return;
  const lv = HL.metric.val(HL.left), rv = HL.metric.val(HL.right);
  const actual = rv > lv ? "hi" : rv < lv ? "lo" : "eq";
  const ok = dir === actual;
  HL.lastOk = ok;
  HL.actual = actual;
  HL.phase = "reveal";
  if (ok) {
    HL.streak++;
    ST.hlb = Math.max(ST.hlb || 0, HL.streak);
    albumUnlock(HL.right);
    albumUnlock(HL.left);
    questBump("hol", HL.streak, "max");
    sv();
    if (HL.streak > 0 && HL.streak % 5 === 0) cue("cheer", 25);
    else cue("goal", 15);
    buzz(VIB.solve);
    if (typeof fxEdge === "function") fxEdge(HL.streak >= 5 ? "rare" : "goal");
    hlRender();
    const anchor = $("app").querySelector(".vs-card.right") || $("app");
    if (typeof burst === "function") burst(anchor, HL.streak >= 5 ? 18 : 12);
    if (typeof fxCallout === "function") fxCallout(HL.streak >= 3 ? "STREAK ×" + HL.streak : "CORRECT!", anchor, HL.streak >= 5 ? "rare" : "goal");
  } else {
    cue("clang");
    buzz(VIB.bad);
    if (typeof fxEdge === "function") fxEdge("miss");
    if (!HL.counted) {
      HL.counted = 1;
      ST.hlg = (ST.hlg || 0) + 1;
      ST.g = (ST.g || 0) + 1;
      ST.hlb = Math.max(ST.hlb || 0, HL.streak);
      onModeDone({ board: "hol-best", score: ST.hlb || 0 });
    }
    hlRender();
  }
}

function hlNext() {
  if (!HL || !HL.lastOk) return;
  cue("flip");
  HL.idx++;
  if (HL.idx >= HL.deck.length) {
    HL.deck = shuf(P.filter(p => inPool(p, cfg.pool || "x")));
    HL.idx = 0;
  }
  const nxt = HL.deck[HL.idx] === HL.right ? HL.deck[(HL.idx + 1) % HL.deck.length] : HL.deck[HL.idx];
  HL.left = HL.right;
  HL.right = nxt;
  HL.metric = hlPickMetric(HL.mode);
  HL.phase = "guess";
  HL.lastOk = null;
  hlRender();
}

function hlRender() {
  if (!HL) { S = { ph: "setup" }; draw(); return; }
  const m = HL.metric, rev = HL.phase === "reveal", ended = rev && !HL.lastOk;
  const lv = m.val(HL.left), rv = m.val(HL.right);
  const head = '<div class="khead"><div class="khead-k"><span>Higher-or-Lower &middot; ' + esc(m.label) + '</span><em class="' + (ended ? "miss" : rev ? "ok" : "live") + '">' + (ended ? "Streak ended" : rev ? "Correct" : "Live duel") + '</em></div>'
    + '<div class="kprompt">' + esc(m.ask) + '</div>'
    + '<p class="kscope">Factual data from the verified ' + P.length + '-player deck</p></div>';
  const leftCard = '<div class="vs-card left"><span class="vs-tag">' + esc(LGL[HL.left.lg] || HL.left.lg) + ' &middot; ' + esc(HL.left.nat) + '</span>'
    + '<h4>' + esc(HL.left.n) + '</h4><small>' + esc(HL.left.pos) + '</small>'
    + '<div class="vs-val"><b>' + esc(m.fmt(HL.left)) + '</b></div></div>';
  const rightCard = '<div class="vs-card right' + (rev ? (HL.lastOk ? " ok" : " miss") : "") + '"><span class="vs-tag">' + esc(LGL[HL.right.lg] || HL.right.lg) + ' &middot; ' + esc(HL.right.nat) + '</span>'
    + '<h4>' + esc(HL.right.n) + '</h4><small>' + esc(HL.right.pos) + '</small>'
    + '<div class="vs-val">' + (rev ? '<b data-to="' + rv + '" data-from="' + lv + '">' + rv + '</b><span>' + (m.id === "cl" ? (rv === 1 ? "club" : "clubs") : "year born") + '</span>' : '<b class="vs-q">?</b><span>higher, lower or same</span>') + '</div></div>';
  const vsHtml = '<div class="vs-wrap">' + leftCard + '<span class="vs-badge" aria-hidden="true">VS</span>' + rightCard + '</div>';
  let body = "";
  if (!rev) {
    body = '<div class="hl-acts btn-grid cols3">'
      + '<button class="btn" id="hlhi" type="button">&uarr; ' + esc(m.hi) + '</button>'
      + '<button class="gh" id="hleq" type="button">= Same</button>'
      + '<button class="gh" id="hllo" type="button">&darr; ' + esc(m.lo) + '</button>'
      + '</div>';
  } else if (HL.lastOk) {
    body = '<div class="kacts"><button class="btn" id="hlnx" type="button">Next challenger &raquo;</button><p class="kenter">or press Enter</p></div>';
  } else {
    body = '<div class="kres-hero miss"><div class="kbig miss"><b>GAME OVER</b><span>' + HL.streak + '</span><em>streak &middot; best ' + (ST.hlb || 0) + '</em></div></div>'
      + '<div class="btn-grid cols2"><button class="btn" id="hlag" type="button">Play again</button><button class="gh" id="hlsh" type="button">Share Match Card</button></div>';
  }
  $("app").innerHTML = '<div class="card mid hud-corners kstyle">'
    + '<div class="hd bug"><span class="rd">Streak <b>' + HL.streak + '</b></span><span class="badge">Best ' + (ST.hlb || 0) + '</span><span class="wp">' + esc(m.label) + '</span></div>'
    + head + vsHtml + body
    + '<div class="kfoot-row"><button class="gh qt" type="button">Quit game</button></div></div>';
  if ($("hlhi")) $("hlhi").onclick = () => hlGuess("hi");
  if ($("hllo")) $("hllo").onclick = () => hlGuess("lo");
  if ($("hleq")) $("hleq").onclick = () => hlGuess("eq");
  if ($("hlnx")) $("hlnx").onclick = hlNext;
  if ($("hlag")) $("hlag").onclick = hlStart;
  if ($("hlsh")) $("hlsh").onclick = () => runLazy("so", () => openShareModal({
    title: "Higher-or-Lower",
    sub: m.label + " Duel",
    score: HL.streak + " STREAK",
    badge: HL.streak >= 5 ? "ON FIRE" : "FULL TIME",
    visual: { type: "duel", streak: HL.streak, best: ST.hlb || HL.streak },
    rows: [["Streak", String(HL.streak)], ["Best streak", String(ST.hlb || 0)], ["Metric", m.label]],
    cta: location.origin + location.pathname + "?m=h",
  }), false);
  say(rev ? (HL.lastOk ? "Correct! Streak " + HL.streak : "Streak over. Score " + HL.streak) : HL.left.n + " versus " + HL.right.n + ". Compare " + m.label);
}

/* ---------- 2. BLIND RANK (5 players, lock into #1-#5 with no peeking) ---------- */
let BR = null;
const BR_THEMES = {
  clubs: { id: "clubs", label: "Club Globetrotters", desc: "#1 = most senior clubs played for", val: p => clubCount(p), fmt: p => clubCount(p) + (clubCount(p) === 1 ? " club" : " clubs"), descSort: true },
  oldest: { id: "oldest", label: "Oldest Legends First", desc: "#1 = earliest birth year", val: p => +p.yr, fmt: p => "Born " + p.yr, descSort: false },
  youngest: { id: "youngest", label: "Newest Generation", desc: "#1 = latest birth year", val: p => +p.yr, fmt: p => "Born " + p.yr, descSort: true },
  fewest: { id: "fewest", label: "One-Club Loyalists", desc: "#1 = fewest senior clubs listed", val: p => clubCount(p), fmt: p => clubCount(p) + (clubCount(p) === 1 ? " club" : " clubs"), descSort: false },
};

function brSetup(h) {
  h += '<div class="stat cols2" style="margin-top:0"><div><b>' + (ST.brb || 0) + '/100</b><span>Best score</span></div><div><b>' + (ST.brg || 0) + '</b><span>Runs played</span></div></div>'
    + '<div class="form-grid cols2" style="margin-top:14px">'
    + opt("brt", "Ranking theme", Object.values(BR_THEMES).map(t => [t.id, t.label]), cfg.brt || "clubs")
    + poolCtl(cfg.pool)
    + '</div>' + poolExtra(cfg.pool)
    + '<div class="opts"><label><input type="checkbox" id="o_snd"' + (cfg.snd ? " checked" : "") + '>Sound effects</label><label><input type="checkbox" id="o_hap"' + (cfg.hap ? " checked" : "") + '>Vibration</label></div>'
    + '<div class="step"><i>02</i>Kick off</div>'
    + '<div class="btn-grid cols2"><button class="btn" id="go" type="button">Start Blind Rank</button><button class="gh" id="st" type="button">Stats</button></div>'
    + '<div class="err" aria-live="polite" id="er"></div></div>';
  $("app").innerHTML = h;
  wireHub();
  document.querySelectorAll(".opts input").forEach(i => i.onchange = () => { cfg[i.id.slice(2)] = i.checked; save(); });
  $("st").onclick = () => openTab("stats");
  $("go").onclick = () => { cfg.brt = $("brt").value; cfg.pool = $("pl").value; save(); brStart(); };
}

function brStart() {
  const pool = P.filter(p => inPool(p, cfg.pool || "x"));
  if (pool.length < 5) {
    S = { ph: "setup" }; enter = true; draw();
    setErr("er", "Need at least 5 players in this filter for Blind Rank.");
    return;
  }
  const theme = BR_THEMES[cfg.brt] || BR_THEMES.clubs;
  // Prefer 5 players with varied stat values so rankings feel sharp and fair.
  let chosen = [];
  const shuffled = shuf(pool);
  const seenVals = new Set();
  for (const p of shuffled) {
    const v = theme.val(p);
    if (chosen.length < 5 && !seenVals.has(v)) { seenVals.add(v); chosen.push(p); }
  }
  for (const p of shuffled) {
    if (chosen.length >= 5) break;
    if (!chosen.includes(p)) chosen.push(p);
  }
  BR = { theme, deck: chosen, i: 0, slots: [null, null, null, null, null], done: false, score: 0, counted: 0 };
  S = { ph: "br" };
  cue("whistle");
  enter = true;
  draw();
}

function brPlace(slotIdx) {
  if (!BR || BR.done || BR.slots[slotIdx] !== null) return;
  BR.slots[slotIdx] = BR.deck[BR.i];
  cue("lock");
  buzz(VIB.good);
  BR.i++;
  if (BR.i >= 5) {
    BR.done = true;
    const t = BR.theme;
    const truth = BR.deck.slice().sort((a, b) => t.descSort ? t.val(b) - t.val(a) : t.val(a) - t.val(b));
    let deltaSum = 0;
    BR.truth = truth;
    BR.details = BR.slots.map((p, idx) => {
      const want = truth.indexOf(p);
      const exact = t.val(p) === t.val(truth[idx]);
      const diff = exact ? 0 : Math.abs(want - idx);
      deltaSum += diff;
      return { p, idx, want, diff, exact };
    });
    // Max possible sum of absolute slot deltas for 5 items is 12 -> clean 0..100 score
    BR.score = Math.max(0, Math.round((1 - deltaSum / 12) * 100));
    if (!BR.counted) {
      BR.counted = 1;
      BR.deck.forEach(p => albumUnlock(p));
      ST.brg = (ST.brg || 0) + 1;
      ST.g = (ST.g || 0) + 1;
      ST.brb = Math.max(ST.brb || 0, BR.score);
      questBump("br", BR.score, "max");
      onModeDone({ board: "br-best", score: ST.brb || 0 });
    }
    if (BR.score >= 80) cue("cheer", 20);
    else cue("finish");
  }
  brRender();
  if (BR.done) {
    const anchor = $("app").querySelector(".kres-hero") || $("app");
    if (typeof fxEdge === "function") fxEdge(BR.score >= 80 ? "rare" : "goal");
    if (BR.score >= 80) {
      if (typeof burst === "function") burst(anchor, 18);
      if (typeof fxCallout === "function") fxCallout("GREAT RANKING!", anchor, "rare");
    } else if (BR.score >= 50 && typeof fxCallout === "function") {
      fxCallout("RANKED!", anchor, "goal");
    }
  }
}

function brRender() {
  if (!BR) { S = { ph: "setup" }; draw(); return; }
  const t = BR.theme;
  if (!BR.done) {
    const cur = BR.deck[BR.i];
    const slots = BR.slots.map((p, k) =>
      '<button type="button" class="br-slot' + (p ? " filled" : "") + '" data-slot="' + k + '"' + (p ? " disabled" : "") + '>'
      + '<span class="br-num">#' + (k + 1) + '</span>'
      + '<span class="br-name">' + (p ? esc(p.n) : "Lock player here") + '</span>'
      + (p ? '<small class="br-lock">Locked</small>' : '<small class="br-hint">Tap to place</small>')
      + '</button>'
    ).join("");
    $("app").innerHTML = '<div class="card mid hud-corners kstyle">'
      + '<div class="hd bug"><span class="rd">Player <b>' + (BR.i + 1) + '</b> / 5</span><span class="badge">' + esc(t.label) + '</span><span class="wp">Blind Rank</span></div>'
      + '<div class="khead"><div class="khead-k"><span>' + esc(t.desc) + '</span><em class="live">No moving once locked</em></div>'
      + '<div class="kprompt">' + esc(cur.n) + '</div>'
      + '<p class="kscope">' + esc(cur.nat) + ' &middot; ' + esc(cur.pos) + ' &middot; ' + esc(LGL[cur.lg] || cur.lg) + '</p></div>'
      + '<div class="br-list">' + slots + '</div>'
      + '<div class="kfoot-row"><button class="gh qt" type="button">Quit game</button></div></div>';
    document.querySelectorAll(".br-slot[data-slot]").forEach(b => b.onclick = () => brPlace(+b.dataset.slot));
    say("Player " + (BR.i + 1) + " of 5: " + cur.n + ". Choose slot 1 to 5.");
    return;
  }
  const rows = BR.details.map(d =>
    '<div class="br-res-row' + (d.diff === 0 ? " exact" : d.diff === 1 ? " near" : " off") + '">'
    + '<span class="br-num">#' + (d.idx + 1) + '</span>'
    + '<div class="br-rm"><b>' + esc(d.p.n) + '</b><small>' + esc(t.fmt(d.p)) + '</small></div>'
    + '<span class="br-delta">' + (d.diff === 0 ? "Exact" : "Actual #" + (d.want + 1)) + '</span></div>'
  ).join("");
  $("app").innerHTML = '<div class="card mid hud-corners kstyle">'
    + '<div class="khead"><div class="khead-k"><span>Blind Rank &middot; ' + esc(t.label) + '</span><em class="ok">Complete</em></div>'
    + '<div class="kprompt">Your final order</div></div>'
    + '<div class="kres-hero ' + (BR.score >= 80 ? "ok rare" : BR.score >= 50 ? "ok" : "miss") + '"><div class="kbig"><b>' + (BR.score >= 90 ? "MASTERCLASS" : BR.score >= 70 ? "SHARP EYE" : BR.score >= 45 ? "SOLID" : "TOUGH DRAW") + '</b><span>' + BR.score + '</span><em>out of 100 &middot; best ' + (ST.brb || 0) + '</em></div></div>'
    + '<div class="br-res">' + rows + '</div>'
    + '<div class="btn-grid cols2"><button class="btn" id="brag" type="button">Play again</button><button class="gh" id="brsh" type="button">Share Match Card</button></div>'
    + '<div class="kfoot-row"><button class="gh qt" type="button">Back home</button></div></div>';
  $("brag").onclick = brStart;
  $("brsh").onclick = () => runLazy("so", () => openShareModal({
    title: "Blind Rank",
    sub: t.label,
    score: BR.score + " / 100",
    badge: BR.score >= 85 ? "MASTERCLASS" : "FULL TIME",
    visual: { type: "blindrank", deltas: BR.details.map(d => ({ slot: d.idx + 1, exact: d.diff === 0, near: d.diff === 1, name: d.p.n.split(" ").pop() })) },
    rows: BR.details.map(d => ["#" + (d.idx + 1) + " " + d.p.n.split(" ").pop(), d.diff === 0 ? "Exact" : "Actual #" + (d.want + 1)]),
    spoilerRows: [["Exact hits", BR.details.filter(d => d.diff === 0).length + " / 5"], ["Theme", t.label], ["Personal best", (ST.brb || 0) + " / 100"]],
    cta: location.origin + location.pathname + "?m=b",
  }), false);
  say("Blind Rank complete. Score " + BR.score + " out of 100.");
}

/* ---------- 3. MISSING XI (interactive 4-3-3 tactical pitch) ---------- */
let MX = null;
const MX_FORM = [
  { id: 0, pos: "FWD", lab: "LW", row: 0 }, { id: 1, pos: "FWD", lab: "ST", row: 0 }, { id: 2, pos: "FWD", lab: "RW", row: 0 },
  { id: 3, pos: "MID", lab: "CM", row: 1 }, { id: 4, pos: "MID", lab: "CDM", row: 1 }, { id: 5, pos: "MID", lab: "CM", row: 1 },
  { id: 6, pos: "DEF", lab: "LB", row: 2 }, { id: 7, pos: "DEF", lab: "CB", row: 2 }, { id: 8, pos: "DEF", lab: "CB", row: 2 }, { id: 9, pos: "DEF", lab: "RB", row: 2 },
  { id: 10, pos: "GK", lab: "GK", row: 3 },
];

function mxCandidates(scope, bucket) {
  return P.filter(p => posBucket(p) === bucket && (
    scope.type === "all" ||
    (scope.type === "lg" && p.lg === scope.val) ||
    (scope.type === "nat" && p.nat === scope.val) ||
    (scope.type === "pool" && inPool(p, scope.val))
  ));
}

function mxPickScope(pref) {
  const scopes = [];
  if (pref && pref !== "auto") {
    scopes.push(pref === "x" ? { type: "all", val: "x", name: "World All-Stars" } : pref.startsWith("n:") ? { type: "nat", val: pref.slice(2), name: pref.slice(2) } : { type: "pool", val: pref, name: POOLNAME(pref) });
  }
  ["PL", "LL", "SA", "BL", "L1"].forEach(lg => scopes.push({ type: "lg", val: lg, name: LGL[lg] + " XI" }));
  scopes.push({ type: "all", val: "x", name: "World All-Stars XI" });
  for (const sc of (pref && pref !== "auto" ? scopes : shuf(scopes))) {
    const ok = mxCandidates(sc, "GK").length >= 1 && mxCandidates(sc, "DEF").length >= 4 && mxCandidates(sc, "MID").length >= 3 && mxCandidates(sc, "FWD").length >= 3;
    if (ok) return sc;
  }
  return { type: "all", val: "x", name: "World All-Stars XI" };
}

function mxSetup(h) {
  h += '<div class="stat cols2" style="margin-top:0"><div><b>' + (ST.mxg || 0) + '</b><span>XIs completed</span></div><div><b>' + (ST.mxfull || 0) + '</b><span>Full XI clears</span></div></div>'
    + '<div class="form-grid cols2" style="margin-top:14px">'
    + opt("mxd", "Missing slots", [["6", "6 missing spine (recommended)"], ["11", "Full XI (11 missing)"]], cfg.mxd || "6")
    + opt("mxs", "Squad theme", [["auto", "Random League / All-Stars"], ["PL", "Premier League XI"], ["LL", "La Liga XI"], ["SA", "Serie A XI"], ["BL", "Bundesliga XI"], ["L1", "Ligue 1 XI"], ["x", "World All-Stars XI"]], cfg.mxs || "auto")
    + '</div>'
    + '<div class="opts"><label><input type="checkbox" id="o_snd"' + (cfg.snd ? " checked" : "") + '>Sound effects</label><label><input type="checkbox" id="o_hap"' + (cfg.hap ? " checked" : "") + '>Vibration</label></div>'
    + '<div class="step"><i>02</i>Kick off</div>'
    + '<div class="btn-grid cols2"><button class="btn" id="go" type="button">Kick off Missing XI</button><button class="gh" id="st" type="button">Stats</button></div>'
    + '<div class="err" aria-live="polite" id="er"></div></div>';
  $("app").innerHTML = h;
  wireHub();
  document.querySelectorAll(".opts input").forEach(i => i.onchange = () => { cfg[i.id.slice(2)] = i.checked; save(); });
  $("st").onclick = () => openTab("stats");
  $("go").onclick = () => { cfg.mxd = $("mxd").value; cfg.mxs = $("mxs").value; save(); mxStart(); };
}

function mxSave() {
  try {
    if (!MX || MX.done) { if (ST.rgmx) { ST.rgmx = null; sv(); } return; }
    ST.rgmx = {
      v: 1, scope: MX.scope, full: !!MX.full, active: MX.active, used: MX.used.slice(),
      slots: MX.slots.map(s => ({
        id: s.id, pos: s.pos, lab: s.lab, row: s.row, anchor: !!s.anchor,
        filled: s.filled ? s.filled.n : null, target: s.target ? s.target.n : null, clue: s.clue || s.pos,
      })),
    };
    sv();
  } catch (e) {}
}
function mxClear() { try { if (ST.rgmx) { ST.rgmx = null; sv(); } } catch (e) {} }
function mxResume() {
  const r = ST.rgmx;
  if (!r || r.v !== 1 || !r.scope || !Array.isArray(r.slots) || r.slots.length !== 11) {
    mxClear(); enter = true; draw(); return;
  }
  const by = {}; P.forEach(p => by[p.n] = p);
  const slots = r.slots.map(s => ({
    id: s.id, pos: s.pos, lab: s.lab, row: s.row, anchor: !!s.anchor,
    filled: s.filled && by[s.filled] ? by[s.filled] : null,
    target: s.target && by[s.target] ? by[s.target] : null,
    clue: s.clue || s.pos,
  }));
  MX = {
    scope: r.scope, full: !!r.full, slots,
    active: Number.isInteger(r.active) ? r.active : 0,
    used: Array.isArray(r.used) ? r.used.filter(n => by[n]) : [],
    msg: "", okMsg: false, done: false, counted: 0,
  };
  S = { ph: "mx" };
  enter = true;
  draw();
}

function mxStart() {
  const scope = mxPickScope(cfg.mxs || "auto");
  const full = (cfg.mxd || "6") === "11";
  const byB = {
    GK: shuf(mxCandidates(scope, "GK")),
    DEF: shuf(mxCandidates(scope, "DEF")),
    MID: shuf(mxCandidates(scope, "MID")),
    FWD: shuf(mxCandidates(scope, "FWD")),
  };
  const used = new Set();
  const pickOne = b => {
    const p = byB[b].find(x => !used.has(x.n));
    if (p) used.add(p.n);
    return p || null;
  };
  const targets = MX_FORM.map(s => pickOne(s.pos));
  const missingIds = full ? MX_FORM.map(s => s.id) : shuf([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 6);
  const slots = MX_FORM.map((s, idx) => ({
    id: s.id,
    pos: s.pos,
    lab: s.lab,
    row: s.row,
    anchor: !missingIds.includes(idx),
    filled: !missingIds.includes(idx) ? targets[idx] : null,
    target: targets[idx],
    clue: targets[idx] ? (scope.type === "lg" ? targets[idx].nat : (LGL[targets[idx].lg] || targets[idx].lg)) : s.pos,
  }));
  MX = { scope, full, slots, active: missingIds[0], used: slots.filter(s => s.anchor && s.filled).map(s => s.filled.n), msg: "", okMsg: false, done: false, counted: 0 };
  mxSave();
  S = { ph: "mx" };
  cue("whistle");
  enter = true;
  draw();
}

function mxFillGuess() {
  if (!MX || MX.done) return;
  const el = $("mxin"), raw = (el && el.value || "").trim(), v = norm(raw);
  if (!v) { setErr("mxer", "Type a player name first."); return; }
  const slot = MX.slots[MX.active];
  if (!slot || slot.filled) return;
  const ms = matchPlayers(v);
  if (!ms.length) { MX.okMsg = false; MX.msg = "Player not found in the roster."; cue("reject"); buzz(VIB.bad); if (typeof fxEdge === "function") fxEdge("miss"); mxRender(); return; }
  const p = ms.find(x => posBucket(x) === slot.pos && !MX.used.includes(x.n)) || ms[0];
  if (MX.used.includes(p.n)) { MX.okMsg = false; MX.msg = p.n + " is already on your pitch."; cue("reject"); buzz(VIB.bad); if (typeof fxEdge === "function") fxEdge("miss"); mxRender(); return; }
  if (posBucket(p) !== slot.pos) { MX.okMsg = false; MX.msg = p.n + " is a " + posBucket(p) + ", not a " + slot.pos + "."; cue("miss"); buzz(VIB.bad); if (typeof fxEdge === "function") fxEdge("miss"); mxRender(); return; }
  const fitsScope = MX.scope.type === "all" || (MX.scope.type === "lg" && p.lg === MX.scope.val) || (MX.scope.type === "nat" && p.nat === MX.scope.val) || (MX.scope.type === "pool" && inPool(p, MX.scope.val));
  if (!fitsScope) { MX.okMsg = false; MX.msg = p.n + " does not fit " + MX.scope.name + "."; cue("miss"); buzz(VIB.bad); if (typeof fxEdge === "function") fxEdge("miss"); mxRender(); return; }
  slot.filled = p;
  MX.used.push(p.n);
  albumUnlock(p);
  MX.okMsg = true;
  MX.msg = p.n + " locked into " + slot.lab + "!";
  cue("lock");
  buzz(VIB.good);
  const nextOpen = MX.slots.find(s => !s.filled);
  if (!nextOpen) {
    MX.done = true;
    mxFinish(true);
    return;
  }
  MX.active = nextOpen.id;
  mxRender();
  const node = $("app").querySelector('.mx-slot[data-id="' + slot.id + '"]');
  if (typeof burst === "function" && node) burst(node, 10);
  if (typeof fxEdge === "function") fxEdge("goal");
  if (typeof fxCallout === "function" && node) fxCallout(slot.lab + " LOCKED!", node, "goal");
}

function mxFinish(won) {
  if (!MX) return;
  MX.done = true;
  mxClear();
  if (!MX.counted) {
    MX.counted = 1;
    ST.g = (ST.g || 0) + 1;
    if (won) {
      ST.mxg = (ST.mxg || 0) + 1;
      if (MX.full) ST.mxfull = (ST.mxfull || 0) + 1;
      questBump("mx", 1, "sum");
      cue("cheer", 25);
      buzz(VIB.combo);
      if (typeof fxEdge === "function") fxEdge("rare");
    }
    onModeDone();
  }
  mxRender();
  if (won) {
    const anchor = $("app").querySelector(".kres-hero") || $("app");
    if (typeof burst === "function") burst(anchor, 22);
    if (typeof fxCallout === "function") fxCallout("XI COMPLETE!", anchor, "rare");
  }
}

function mxRender() {
  if (!MX) { S = { ph: "setup" }; draw(); return; }
  const filledN = MX.slots.filter(s => s.filled).length;
  const openSlot = !MX.done && MX.slots[MX.active] && !MX.slots[MX.active].filled ? MX.slots[MX.active] : MX.slots.find(s => !s.filled);
  if (openSlot && !MX.done) MX.active = openSlot.id;
  const rowsHtml = [0, 1, 2, 3].map(r => {
    const items = MX.slots.filter(s => s.row === r).map(s => {
      const cls = "mx-slot" + (s.anchor ? " anchor" : s.filled ? " on" : "") + (!MX.done && openSlot && openSlot.id === s.id ? " active" : "");
      const label = s.filled ? esc(s.filled.n.split(" ").pop()) : (MX.done && s.target ? esc(s.target.n.split(" ").pop()) : esc(s.lab));
      const sub = s.filled ? esc(s.lab) : (MX.done ? "Suggested" : esc(s.clue));
      return '<button type="button" class="' + cls + '" data-id="' + s.id + '"' + (s.anchor || MX.done ? " disabled" : "") + '><i>' + esc(s.lab) + '</i><b>' + label + '</b><small>' + sub + '</small></button>';
    }).join("");
    return '<div class="mx-row">' + items + '</div>';
  }).join("");
  const ctrl = !MX.done && openSlot
    ? '<div class="mx-dock"><div class="mx-target"><span>Active slot</span><b>' + esc(openSlot.lab) + ' &middot; ' + esc(openSlot.pos) + ' &middot; ' + esc(MX.scope.name) + '</b></div>'
      + '<div class="kinput">' + inWrapHtml("mxin", 'placeholder="Type any ' + esc(openSlot.pos) + '..." aria-label="Player for ' + esc(openSlot.lab) + '"') + '<button class="btn" id="mxgo" type="button">Lock in</button></div>'
      + '<div class="sugg" id="mxsugg" role="listbox" aria-label="Player suggestions" hidden></div>'
      + '<div class="err' + (MX.okMsg ? " okm" : "") + '" aria-live="polite" id="mxer">' + esc(MX.msg) + '</div>'
      + '<div class="btn-grid cols2"><button class="gh" id="mxhint" type="button">Hint</button><button class="gh" id="mxgive" type="button">Reveal XI</button></div></div>'
    : '<div class="kres-hero ' + (filledN === 11 ? "ok rare" : "ok") + '"><div class="kbig"><b>' + (filledN === 11 ? "FULL XI!" : "XI REVEALED") + '</b><span>' + filledN + '/11</span><em>' + esc(MX.scope.name) + '</em></div></div>'
      + '<div class="btn-grid cols2"><button class="btn" id="mxag" type="button">New Missing XI</button><button class="gh" id="mxsh" type="button">Share Match Card</button></div>';
  $("app").innerHTML = '<div class="card mid hud-corners kstyle">'
    + '<div class="hd bug"><span class="rd">Squad <b>' + filledN + '</b>/11</span><span class="badge">' + (MX.full ? "Full XI" : "Spine 6") + '</span><span class="wp">' + esc(MX.scope.name) + '</span></div>'
    + '<div class="khead"><div class="khead-k"><span>4-3-3 Formation</span><em class="' + (MX.done ? "ok" : "live") + '">' + (MX.done ? "Full time" : "Tap any open jersey") + '</em></div></div>'
    + '<div class="mx-pitch" role="group" aria-label="4-3-3 tactical pitch">' + rowsHtml + '</div>'
    + ctrl
    + '<div class="kfoot-row"><button class="gh qt" type="button">Quit game</button></div></div>';
  if (!MX.done) mxSave();
  document.querySelectorAll(".mx-slot[data-id]").forEach(b => b.onclick = () => {
    const id = +b.dataset.id;
    if (MX.slots[id] && !MX.slots[id].filled) { MX.active = id; MX.msg = ""; mxRender(); }
  });
  if ($("mxgo")) $("mxgo").onclick = mxFillGuess;
  if ($("mxhint")) $("mxhint").onclick = () => {
    if (!openSlot || !openSlot.target) return;
    MX.okMsg = true;
    MX.msg = "Hint: " + openSlot.target.nat + " · born " + openSlot.target.yr + " · initials " + openSlot.target.ini;
    mxRender();
  };
  if ($("mxgive")) $("mxgive").onclick = () => mxFinish(false);
  if ($("mxag")) $("mxag").onclick = mxStart;
  if ($("mxsh")) $("mxsh").onclick = () => runLazy("so", () => openShareModal({
    title: "Missing XI",
    sub: MX.scope.name + " · 4-3-3",
    score: filledN + " / 11",
    badge: filledN === 11 ? "FULL XI" : "SQUAD REPORT",
    visual: { type: "missingxi", slots: MX.slots.map(s => ({ row: s.row, lab: s.lab, role: s.pos, filled: Boolean(s.filled), name: s.filled ? s.filled.n.split(" ").pop() : "" })) },
    rows: [
      ["FWD", MX.slots.filter(s => s.row === 0).map(s => s.filled ? s.filled.n.split(" ").pop() : "—").join(" · ")],
      ["MID", MX.slots.filter(s => s.row === 1).map(s => s.filled ? s.filled.n.split(" ").pop() : "—").join(" · ")],
      ["DEF", MX.slots.filter(s => s.row === 2).map(s => s.filled ? s.filled.n.split(" ").pop() : "—").join(" · ")],
      ["GK", MX.slots[10] && MX.slots[10].filled ? MX.slots[10].filled.n.split(" ").pop() : "—"],
    ],
    spoilerRows: [["Filled", filledN + " / 11"], ["Theme", MX.scope.name], ["Mode", MX.full ? "Full XI" : "Spine 6"]],
    cta: location.origin + location.pathname + "?m=x",
  }), false);
  if ($("mxin")) {
    wireClear("mxin", () => setErr("mxer", ""));
    wireSuggest("mxin", "mxsugg", () => mxFillGuess());
    $("mxin").onkeydown = e => { if (e.key === "Enter") mxFillGuess(); };
    $("mxin").focus({ preventScroll: true });
  }
}

document.addEventListener("keydown", e => {
  if (S && S.ph === "hl" && HL) {
    if (e.target && e.target.closest && e.target.closest("input,select,textarea,button,a")) return;
    if (HL.phase === "guess") {
      if (e.key === "ArrowUp") { e.preventDefault(); hlGuess("hi"); }
      if (e.key === "ArrowDown") { e.preventDefault(); hlGuess("lo"); }
      if (e.key === "=") { e.preventDefault(); hlGuess("eq"); }
    } else if (HL.lastOk && e.key === "Enter") { e.preventDefault(); hlNext(); }
  }
});
