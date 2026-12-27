/* YouKnowBall v67 — Social Module: Friend Leagues, Seeded Challenge Builder & High-DPI Canvas Shareable Match Cards. */

const SOC_BACKS = [
  { id: "classic", name: "Classic Pitch", bg: "#0B162C", bg2: "#13264A", accent: "#FFD040", ink: "#F5F2E8", mut: "#A3B6D6" },
  { id: "obsidian", name: "Floodlight Obsidian", bg: "#070A12", bg2: "#111A2B", accent: "#32E3A0", ink: "#F3F8FF", mut: "#95AAC8" },
  { id: "goldboot", name: "Golden Boot", bg: "#1B1508", bg2: "#2F2410", accent: "#F8C84A", ink: "#FFF8E7", mut: "#D6C18E" },
  { id: "terracotta", name: "Retro Terracotta", bg: "#2B1410", bg2: "#442019", accent: "#FF8B63", ink: "#FFF3EC", mut: "#E0B4A4" },
  { id: "holo", name: "Holographic Legend", bg: "#11183A", bg2: "#2A1F4D", accent: "#7CEBFF", ink: "#F7FBFF", mut: "#B8C7F0" },
];

function socGetBack(id) {
  if (typeof activeCardBack === "function") return activeCardBack(id);
  const want = id || (typeof cfg !== "undefined" && cfg && cfg.cbk) || ST.cbk || "classic";
  return SOC_BACKS.find(b => b.id === want) || SOC_BACKS[0];
}

function drawMatchCardCanvas(spec, format, backId) {
  const wide = format === "wide";
  const W = wide ? 1200 : 1080;
  const H = wide ? 630 : 1080;
  const cb = socGetBack(backId);
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext && c.getContext("2d");
  if (!x) return null;

  // Gradient arena backdrop
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, cb.bg);
  g.addColorStop(1, cb.bg2);
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);

  // Subtle geometric pitch markings
  x.strokeStyle = cb.accent + "22";
  x.lineWidth = 3;
  x.strokeRect(36, 36, W - 72, H - 72);
  x.beginPath();
  x.arc(W * (wide ? 0.8 : 0.5), H * 0.5, wide ? 150 : 210, 0, Math.PI * 2);
  x.stroke();
  x.beginPath();
  x.moveTo(W * 0.5, 36);
  x.lineTo(W * 0.5, H - 36);
  x.stroke();

  // Top accent bar
  x.fillStyle = cb.accent;
  x.fillRect(0, 0, W, 12);

  // Wordmark & title
  const pad = wide ? 64 : 76;
  x.fillStyle = cb.accent;
  x.font = '700 ' + (wide ? 24 : 30) + 'px "Bricolage Grotesque",system-ui,sans-serif';
  x.fillText("YOUKNOWBALL", pad, wide ? 86 : 118);

  x.fillStyle = cb.ink;
  x.font = '800 ' + (wide ? 46 : 62) + 'px "Bricolage Grotesque",system-ui,sans-serif';
  x.fillText(String(spec.title || "Match Report").slice(0, 28), pad, wide ? 148 : 204);

  x.fillStyle = cb.mut;
  x.font = '500 ' + (wide ? 22 : 28) + 'px "Bricolage Grotesque",system-ui,sans-serif';
  x.fillText(String(spec.sub || "").slice(0, 48), pad, wide ? 186 : 254);

  // Hero Score block
  const sy = wide ? 290 : 395;
  x.fillStyle = cb.accent;
  x.font = '800 ' + (wide ? 88 : 116) + 'px "Anton","Bricolage Grotesque",system-ui,sans-serif';
  x.fillText(String(spec.score || "0"), pad, sy);

  // Breakdown rows
  const rows = Array.isArray(spec.rows) ? spec.rows.slice(0, 6) : [];
  if (wide) {
    const rx = 560, rw = W - rx - pad;
    rows.forEach((r, i) => {
      const y = 148 + i * 68;
      x.fillStyle = "rgba(255,255,255,0.06)";
      x.fillRect(rx, y - 34, rw, 52);
      x.fillStyle = cb.mut;
      x.font = '600 22px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText(String(r[0] || "").slice(0, 22), rx + 20, y);
      x.fillStyle = cb.ink;
      x.textAlign = "right";
      x.font = '700 24px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText(String(r[1] || "").slice(0, 26), rx + rw - 20, y);
      x.textAlign = "left";
    });
  } else {
    rows.forEach((r, i) => {
      const y = 490 + i * 74;
      x.fillStyle = "rgba(255,255,255,0.06)";
      x.fillRect(pad, y - 40, W - pad * 2, 58);
      x.fillStyle = cb.mut;
      x.font = '600 28px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText(String(r[0] || "").slice(0, 24), pad + 24, y);
      x.fillStyle = cb.ink;
      x.textAlign = "right";
      x.font = '700 30px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText(String(r[1] || "").slice(0, 28), W - pad - 24, y);
      x.textAlign = "left";
    });
  }

  // Footer CTA
  x.fillStyle = cb.mut;
  x.font = '600 ' + (wide ? 19 : 24) + 'px "Bricolage Grotesque",system-ui,sans-serif';
  x.fillText(cb.name + " · Can you beat this score?", pad, H - (wide ? 54 : 74));

  return c;
}

function openShareModal(spec) {
  const existing = $("sharemodal");
  if (existing) existing.remove();
  ST.shc = (ST.shc || 0) + 1; sv();
  if (typeof trCheck === "function") trCheck();

  let fmt = "square";
  let backId = socGetBack().id;

  const ov = document.createElement("div");
  ov.id = "sharemodal";
  ov.className = "sh-ov";
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-modal", "true");
  ov.setAttribute("aria-label", "Share match card");
  const prevFocus = document.activeElement;

  const drawPreview = () => {
    const cv = drawMatchCardCanvas(spec, fmt, backId);
    const img = $("shprev");
    if (cv && img) img.src = cv.toDataURL("image/png");
    return cv;
  };

  const backList = (typeof CARDBACKS !== "undefined" ? CARDBACKS : SOC_BACKS);
  const trN = typeof trCount === "function" ? trCount() : 0;

  ov.innerHTML = '<div class="sh-sheet card">'
    + '<div class="sh-hd"><h3>Share Match Card</h3><button type="button" class="gh" id="shcls" aria-label="Close share dialog">&times;</button></div>'
    + '<div class="sh-fmt lb-tabs"><button type="button" class="gh on" data-sfmt="square">Square (1080×1080)</button><button type="button" class="gh" data-sfmt="wide">Wide (1200×630)</button></div>'
    + '<div class="sh-prev-wrap"><img id="shprev" alt="Generated match card preview"></div>'
    + '<div class="sh-backs">' + backList.map(b => {
      const ok = !b.req || trN >= b.req;
      return '<button type="button" class="gh' + (b.id === backId ? " on" : "") + '" data-sbk="' + esc(b.id) + '" ' + (ok ? "" : "disabled") + '>' + esc(b.name) + (ok ? "" : " (" + b.req + "🏆)") + '</button>';
    }).join("") + '</div>'
    + '<div class="btn-grid cols2"><button type="button" class="btn" id="shgo">Share image</button><button type="button" class="gh" id="shdl">Download PNG</button></div>'
    + (spec.cta ? '<button type="button" class="gh" id="shcp" style="width:100%;margin-top:8px">Copy challenge link</button>' : '')
    + '</div>';
  document.body.appendChild(ov);
  let lastCv = drawPreview();

  const close = () => { ov.remove(); if (prevFocus && prevFocus.focus) prevFocus.focus(); };
  $("shcls").onclick = close;
  ov.onclick = e => { if (e.target === ov) close(); };
  document.addEventListener("keydown", function escH(e) { if (e.key === "Escape" && $("sharemodal")) { close(); document.removeEventListener("keydown", escH); } });

  ov.querySelectorAll("[data-sfmt]").forEach(b => b.onclick = () => {
    fmt = b.dataset.sfmt;
    ov.querySelectorAll("[data-sfmt]").forEach(x => x.classList.toggle("on", x === b));
    lastCv = drawPreview();
  });
  ov.querySelectorAll("[data-sbk]").forEach(b => b.onclick = () => {
    backId = b.dataset.sbk;
    cfg.cbk = backId; ST.cbk = backId; save(); sv();
    ov.querySelectorAll("[data-sbk]").forEach(x => x.classList.toggle("on", x === b));
    lastCv = drawPreview();
  });
  $("shdl").onclick = () => {
    if (!lastCv) { toast("Could not generate card on this device."); return; }
    const a = document.createElement("a");
    a.href = lastCv.toDataURL("image/png");
    a.download = "youknowball-" + String(spec.title || "card").toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".png";
    document.body.appendChild(a); a.click(); a.remove();
    toast("Match card saved as PNG.");
  };
  $("shgo").onclick = () => {
    if (!lastCv) return;
    lastCv.toBlob(blob => {
      if (!blob) { $("shdl").click(); return; }
      const file = new File([blob], "youknowball.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: "YouKnowBall", text: spec.title + " — " + spec.score + (spec.cta ? "\n" + spec.cta : "") }).catch(() => {});
      } else {
        $("shdl").click();
      }
    });
  };
  if ($("shcp")) $("shcp").onclick = () => cp($("shcp"), spec.cta);
  $("shcls").focus();
}

/* ============================================================
   FRIEND LEAGUES (S.ph === "lg")
   ============================================================ */
let lgState = { activeId: null, win: "week", tab: "standings", data: null, challenges: [], chLoading: false, chErr: "", loading: false, err: "", joinPrefill: "" };

const LG_CH_MODES = {
  cn: { label: "Connect 4×4", short: "CN", max: 100, best: () => Math.min(100, ST.cnb || 0) },
  tl: { label: "Club Timeline", short: "TL", max: 500, best: () => Math.min(500, ST.tlb || 0) },
  drf: { label: "Draft 4-3-3", short: "DRF", max: 100, best: () => Math.min(100, ST.drfb || 0) },
  gnt: { label: "Daily Gauntlet", short: "GNT", max: 500, best: () => Math.min(500, ST.gntb || 0) },
  kr: { label: "Krillion", short: "KR", max: 700, best: () => Math.min(700, ST.kb || 0) },
};

function buildCupBracket(scores, members) {
  const scoreMap = {};
  (Array.isArray(scores) ? scores : []).forEach(r => { if (r && r.uid) scoreMap[r.uid] = r; });
  const roster = [];
  const seen = new Set();
  (Array.isArray(scores) ? scores : []).forEach(r => {
    if (!r || !r.uid || seen.has(r.uid)) return;
    seen.add(r.uid);
    roster.push({ uid: r.uid, name: r.displayName || "Manager", score: Number(r.total || 0) });
  });
  (Array.isArray(members) ? members : []).forEach(m => {
    if (!m || !m.uid || seen.has(m.uid)) return;
    seen.add(m.uid);
    const sr = scoreMap[m.uid];
    roster.push({ uid: m.uid, name: m.displayName || "Manager", score: sr ? Number(sr.total || 0) : 0 });
  });
  roster.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const n = roster.length;
  if (n === 0) return { size: 0, rounds: [], champion: null };
  const size = n <= 2 ? 2 : n <= 4 ? 4 : 8;
  const seeded = roster.slice(0, size);
  seeded.forEach((p, idx) => { p.seed = idx + 1; });
  while (seeded.length < size) seeded.push({ uid: null, name: "BYE", score: -1, seed: seeded.length + 1, bye: true });

  // Standard symmetric seeding order: 1v8, 4v5, 2v7, 3v6 (or 1v4, 2v3; or 1v2)
  const order = size === 8 ? [0, 7, 3, 4, 1, 6, 2, 5] : size === 4 ? [0, 3, 1, 2] : [0, 1];
  const roundLabel = cnt => cnt === 1 ? "Final" : cnt === 2 ? "Semifinals" : "Quarterfinals";
  const play = (a, b) => {
    if (!a || a.bye) return b;
    if (!b || b.bye) return a;
    if (a.score !== b.score) return a.score > b.score ? a : b;
    return a.seed <= b.seed ? a : b;
  };

  let cur = order.map(idx => seeded[idx]);
  const rounds = [];
  while (cur.length >= 2) {
    const matches = [];
    const next = [];
    for (let i = 0; i < cur.length; i += 2) {
      const a = cur[i], b = cur[i + 1];
      const winner = play(a, b);
      matches.push({ a, b, winner });
      next.push(winner);
    }
    rounds.push({ label: roundLabel(matches.length), matches });
    cur = next;
  }
  return { size, rounds, champion: cur[0] || null };
}

function lgCupHtml(scores, members, weekKey) {
  const br = buildCupBracket(scores, members);
  if (!br.rounds.length) {
    return '<div class="empty-box"><p class="who">Add at least one member with a score to generate the Cup bracket.</p></div>';
  }
  const champHtml = br.champion && !br.champion.bye
    ? '<div class="cup-hero"><img class="cup-emb" src="media/cup-emblem.webp" alt="" referrerpolicy="no-referrer" onerror="this.remove()"><div><span class="mode-k">' + esc(weekKey === "ALL" ? "All-Time Cup" : "Weekly Cup · " + weekKey) + '</span><b>' + esc(br.champion.name) + '</b><small>Seed #' + br.champion.seed + ' · ' + br.champion.score + ' pts · ' + br.size + '-slot knockout</small></div></div>'
    : '';
  const roundsHtml = br.rounds.map(rd => '<div class="cup-round"><h4>' + esc(rd.label) + '</h4><div class="cup-matches">'
    + rd.matches.map(m => {
      const aWin = m.winner && m.a && m.winner.uid === m.a.uid && !m.a.bye;
      const bWin = m.winner && m.b && m.winner.uid === m.b.uid && !m.b.bye;
      const slot = (p, win) => '<div class="cup-slot' + (p && p.bye ? " bye" : "") + (win ? " win" : "") + '"><span class="cup-sd">' + (p && !p.bye ? "#" + p.seed : "—") + '</span><b>' + esc(p ? p.name : "BYE") + '</b><em>' + (p && !p.bye ? p.score : "BYE") + '</em></div>';
      return '<div class="cup-match">' + slot(m.a, aWin) + slot(m.b, bWin) + '</div>';
    }).join("")
    + '</div></div>').join("");
  return champHtml + '<div class="cup-grid">' + roundsHtml + '</div>';
}

function lgLaunchChallenge(mode, seedCode) {
  const code = String(seedCode || "").toLowerCase();
  if (mode === "cn") runLazy("pz", () => cnStart(false, code), true);
  else if (mode === "tl") runLazy("pz", () => tlStart(false, code), true);
  else if (mode === "drf") runLazy("ar", () => drfStart(code), true);
  else if (mode === "gnt") runLazy("ar", () => gntStart(/^\d{4}-\d{2}-\d{2}$/.test(code) ? code : dkey(new Date())), true);
  else if (mode === "kr") runLazy("kr", () => krStart(true), true);
}

function lgChallengesHtml(u, isOwner) {
  const items = Array.isArray(lgState.challenges) ? lgState.challenges : [];
  const formHtml = '<div class="lg-fbox lg-chform"><h4>Create Head-to-Head Challenge</h4>'
    + '<div class="form-grid cols2">'
    + '<div><label class="lab" for="lgchmode">Mode</label><select id="lgchmode">'
    + Object.entries(LG_CH_MODES).map(([k, v]) => '<option value="' + k + '">' + esc(v.label) + ' (best ' + v.best() + ')</option>').join("")
    + '</select></div>'
    + '<div><label class="lab" for="lgchtitle">Label (optional)</label><input id="lgchtitle" maxlength="40" placeholder="e.g. Derby Night Duel" autocomplete="off"></div>'
    + '</div>'
    + '<button class="btn" id="lgchmk" type="button" style="width:100%;margin-top:8px">Post challenge with my best</button></div>';

  const listHtml = lgState.chLoading
    ? '<p class="who" style="text-align:center">Loading challenges…</p>'
    : lgState.chErr
      ? '<div class="empty-box"><p class="who">' + esc(lgState.chErr) + '</p></div>'
      : items.length
        ? '<div class="ch-list">' + items.map(ch => {
          const info = LG_CH_MODES[ch.mode] || { label: ch.mode, short: "CH" };
          const isOpen = ch.status === "open";
          const mine = ch.creatorUid === u.uid;
          const winnerLabel = isOpen ? "Open" : ch.winnerUid === "tie" ? "Draw" : (ch.winnerUid === ch.creatorUid ? ch.creatorName : ch.opponentName) + " won";
          return '<div class="ch-card' + (isOpen ? " open" : " done") + '">'
            + '<div class="ch-top"><span class="mode-k">' + esc(info.label) + ' · Seed ' + esc(String(ch.seedCode || "").toUpperCase()) + '</span><em class="ch-st">' + esc(winnerLabel) + '</em></div>'
            + '<b>' + esc(ch.title || "Head-to-Head Challenge") + '</b>'
            + '<div class="ch-vs"><div><span>' + esc(ch.creatorName || "Host") + '</span><strong>' + Number(ch.creatorScore || 0) + '</strong></div>'
            + '<i aria-hidden="true">VS</i>'
            + '<div><span>' + esc(isOpen ? "Waiting…" : (ch.opponentName || "Opponent")) + '</span><strong>' + (isOpen ? "?" : Number(ch.opponentScore || 0)) + '</strong></div></div>'
            + '<div class="btn-grid cols2" style="margin-top:8px">'
            + '<button type="button" class="gh" data-chplay="' + esc(ch.challengeId) + '">Play seed</button>'
            + (isOpen && !mine ? '<button type="button" class="btn" data-chacc="' + esc(ch.challengeId) + '">Submit my score</button>'
              : (mine || isOwner) ? '<button type="button" class="gh" data-chdel="' + esc(ch.challengeId) + '">Remove</button>' : '<span></span>')
            + '</div></div>';
        }).join("") + '</div>'
        : '<div class="empty-box"><p class="who">No head-to-head challenges yet. Post one above to dare your league!</p></div>';

  return formHtml + listHtml;
}

function lgRender() {
  const u = (typeof YKBCloud === "object" && YKBCloud && YKBCloud.getUser) ? YKBCloud.getUser() : null;
  const cached = Array.isArray(ST.lgs) ? ST.lgs : [];
  let body = "";

  if (!u) {
    body = '<div class="empty-box"><h4>Private Friend Leagues</h4><p class="who">Sign in with Google to create private invite-code leagues, compare Weekly &amp; All-Time standings, play Cup knockout brackets, and launch head-to-head challenges. Solo play stays 100% free offline.</p></div>';
  } else if (lgState.activeId) {
    if (lgState.loading) {
      body = '<p class="who" style="text-align:center">Loading league standings…</p>';
    } else if (lgState.err) {
      body = '<div class="empty-box"><p class="who">' + esc(lgState.err) + '</p><button class="gh" id="lglistbk" type="button">Back to my leagues</button></div>';
    } else if (lgState.data) {
      const { league, members, scores, weekKey } = lgState.data;
      const isOwner = league.ownerUid === u.uid;
      const tabNav = '<div class="lb-tabs lg-seg" role="tablist" aria-label="League view">'
        + '<button type="button" role="tab" aria-selected="' + (lgState.tab === "standings") + '" class="gh' + (lgState.tab === "standings" ? " on" : "") + '" data-ltab="standings">Standings</button>'
        + '<button type="button" role="tab" aria-selected="' + (lgState.tab === "cup") + '" class="gh' + (lgState.tab === "cup" ? " on" : "") + '" data-ltab="cup">Cup</button>'
        + '<button type="button" role="tab" aria-selected="' + (lgState.tab === "challenges") + '" class="gh' + (lgState.tab === "challenges" ? " on" : "") + '" data-ltab="challenges">Challenges</button>'
        + '</div>';
      const memHtml = members.map(m => '<div class="lg-mem"><span><b>' + esc(m.displayName || "Manager") + '</b> · <small>' + esc(m.rankTitle || "Sunday League") + (m.uid === league.ownerUid ? " · Host" : "") + '</small></span>'
        + (isOwner && m.uid !== u.uid ? '<button class="gh lg-kick" type="button" data-kick="' + esc(m.uid) + '">Remove</button>' : '') + '</div>').join("");

      let pane = "";
      if (lgState.tab === "cup") {
        pane = '<div class="lb-tabs"><button type="button" class="gh' + (lgState.win === "week" ? " on" : "") + '" data-lwin="week">This week</button><button type="button" class="gh' + (lgState.win === "all" ? " on" : "") + '" data-lwin="all">All-time</button></div>'
          + lgCupHtml(scores, members, weekKey);
      } else if (lgState.tab === "challenges") {
        pane = lgChallengesHtml(u, isOwner);
      } else {
        const tbl = scores.length
          ? '<div class="lb-list lg-table">' + scores.map((r, i) => '<div class="lb-row' + (i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "") + '">'
            + '<span class="lb-rk">' + (i + 1) + '</span>'
            + '<div class="lb-nm"><b>' + esc(r.displayName || "Manager") + '</b><small>G ' + (r.gauntlet || 0) + ' · K ' + (r.krillion || 0) + ' · D ' + (r.draft || 0) + ' · CN ' + (r.connect || 0) + ' · TL ' + (r.timeline || 0) + '</small></div>'
            + '<strong class="lb-sc">' + Number(r.total || 0) + '</strong></div>').join("") + '</div>'
          : '<div class="empty-box"><p class="who">No scores posted for <b>' + esc(weekKey === "ALL" ? "All-Time" : weekKey) + '</b> yet. Play Daily Gauntlet, Krillion, Draft, Connect, Timeline, or Solo to get on the board!</p></div>';
        pane = '<div class="lb-tabs"><button type="button" class="gh' + (lgState.win === "week" ? " on" : "") + '" data-lwin="week">This week (' + esc(YKBCloud.isoWeekKey()) + ')</button><button type="button" class="gh' + (lgState.win === "all" ? " on" : "") + '" data-lwin="all">All-time</button></div>'
          + tbl
          + '<div class="lg-chal"><span class="mode-k">Quick launch</span><div class="btn-grid cols2">'
          + '<button class="gh" id="lgc_drf" type="button">Seeded Draft 4-3-3</button>'
          + '<button class="gh" id="lgc_cn" type="button">Daily Connect 4×4</button>'
          + '<button class="gh" id="lgc_gnt" type="button">Daily Gauntlet</button>'
          + '<button class="gh" id="lgc_sync" type="button">Post my bests</button></div></div>';
      }

      body = '<div class="lg-hd"><div><span class="mode-k">Code ' + esc(league.code) + ' · ' + members.length + ' member' + (members.length === 1 ? "" : "s") + '</span><h3>' + esc(league.name) + '</h3></div>'
        + '<button class="gh" id="lginv" type="button">Copy invite link</button></div>'
        + tabNav
        + pane
        + '<details class="lg-members"><summary>Members (' + members.length + ')</summary><div class="lg-memlist">' + memHtml + '</div>'
        + '<div class="btn-grid cols2" style="margin-top:10px">'
        + (isOwner ? '<button class="gh" id="lgregen" type="button">New invite code</button>' : '<span></span>')
        + '<button class="gh" id="lgleave" type="button">Leave league</button></div></details>'
        + '<div class="kacts"><button class="gh" id="lglistbk" type="button">&larr; All my leagues</button></div>';
    }
  } else {
    const listHtml = cached.length
      ? '<div class="lg-cards">' + cached.map(lg => '<button type="button" class="lg-card" data-lopen="' + esc(lg.id) + '"><b>' + esc(lg.name) + '</b><small>Code ' + esc(lg.code) + ' · View table &rarr;</small></button>').join("") + '</div>'
      : '<div class="empty-box"><p class="who">You haven\'t joined a Friend League yet. Create one below or enter a 6-character invite code.</p></div>';
    body = listHtml
      + '<div class="lg-forms">'
      + '<div class="lg-fbox"><h4>Create a league</h4><div class="input-act"><input id="lgname" maxlength="40" placeholder="e.g. Sunday Five-a-Side" autocomplete="off"><button class="btn" id="lgmk" type="button">Create</button></div></div>'
      + '<div class="lg-fbox"><h4>Join with invite code</h4><div class="input-act"><input id="lgcode" maxlength="6" placeholder="ABC123" value="' + esc(lgState.joinPrefill || "") + '" autocapitalize="characters" autocomplete="off"><button class="gh" id="lgjn" type="button">Join</button></div></div>'
      + '</div>';
  }

  $("app").innerHTML = '<div class="card mid hud-corners kstyle">'
    + '<div class="khead"><div class="khead-k"><span>Social Arena</span><em class="live">Leagues &amp; Cups</em></div><div class="kprompt">Friend Leagues</div></div>'
    + acctBarHtml()
    + body
    + '<div class="kfoot-row"><button class="gh" id="lgbk" type="button">&larr; Matchday home</button></div></div>';

  wireAcctBar(() => lgRender());
  $("lgbk").onclick = () => { hubOpen = true; S = { ph: "setup" }; enter = true; draw(); };
  if ($("lglistbk")) $("lglistbk").onclick = () => { lgState.activeId = null; lgState.data = null; lgState.err = ""; lgRender(); };

  document.querySelectorAll("[data-lopen]").forEach(b => b.onclick = () => lgOpen(b.dataset.lopen, "week", "standings"));
  document.querySelectorAll("[data-lwin]").forEach(b => b.onclick = () => lgOpen(lgState.activeId, b.dataset.lwin, lgState.tab));
  document.querySelectorAll("[data-ltab]").forEach(b => b.onclick = () => {
    lgState.tab = b.dataset.ltab;
    if (lgState.tab === "cup") cue("cup");
    if (lgState.tab === "challenges" && lgState.activeId) lgLoadChallenges(lgState.activeId);
    else lgRender();
  });

  if ($("lgmk")) $("lgmk").onclick = () => {
    const nm = $("lgname").value.trim();
    runLazy("cl", () => YKBCloud.createLeague(nm).then(res => {
      if (res && res.ok) {
        if (typeof trCheck === "function") trCheck();
        toast("League created! Invite code: " + res.code);
        lgOpen(res.id, "week", "standings");
      } else toast((res && res.err) || "Could not create league.");
    }), false);
  };
  if ($("lgjn")) $("lgjn").onclick = () => {
    const cd = $("lgcode").value.trim().toUpperCase();
    runLazy("cl", () => YKBCloud.joinLeague(cd).then(res => {
      if (res && res.ok) {
        lgState.joinPrefill = "";
        if (typeof trCheck === "function") trCheck();
        toast("Joined " + res.name + "!");
        lgOpen(res.id, "week", "standings");
      } else toast((res && res.err) || "Could not join league.");
    }), false);
  };
  if ($("lginv") && lgState.data) $("lginv").onclick = () => {
    const inviteUrl = location.origin + location.pathname + "?league=" + lgState.data.league.code;
    cp($("lginv"), inviteUrl);
  };
  if ($("lgc_drf")) $("lgc_drf").onclick = () => {
    const seedCode = genCode();
    const uLink = location.origin + location.pathname + "?m=f&seed=" + seedCode;
    share("League Draft 4-3-3 Challenge! Same player pool (seed " + seedCode.toUpperCase() + "):\n" + uLink, $("lgc_drf"));
  };
  if ($("lgc_cn")) $("lgc_cn").onclick = () => runLazy("pz", () => cnStart(true), true);
  if ($("lgc_gnt")) $("lgc_gnt").onclick = () => runLazy("ar", () => gntStart(), true);
  if ($("lgc_sync")) $("lgc_sync").onclick = () => runLazy("cl", () => YKBCloud.postLeagueScores().then(() => {
    toast("Posted your best scores to the league.");
    lgOpen(lgState.activeId, lgState.win, lgState.tab);
  }), false);
  if ($("lgleave")) $("lgleave").onclick = () => runLazy("cl", () => YKBCloud.leaveLeague(lgState.activeId).then(() => {
    toast("Left league.");
    lgState.activeId = null; lgState.data = null; lgRender();
  }), false);
  if ($("lgregen") && lgState.data) $("lgregen").onclick = () => runLazy("cl", () => YKBCloud.regenerateCode(lgState.activeId, lgState.data.league.code, lgState.data.league.name).then(res => {
    if (res && res.ok) { toast("New invite code: " + res.code); lgOpen(lgState.activeId, lgState.win, lgState.tab); }
    else toast((res && res.err) || "Could not update code.");
  }), false);
  document.querySelectorAll("[data-kick]").forEach(b => b.onclick = () => runLazy("cl", () => YKBCloud.removeMember(lgState.activeId, b.dataset.kick).then(() => {
    toast("Member removed.");
    lgOpen(lgState.activeId, lgState.win, lgState.tab);
  }), false));

  // Head-to-head challenge handlers
  if ($("lgchmk")) $("lgchmk").onclick = () => {
    const mode = $("lgchmode").value;
    const title = $("lgchtitle").value.trim() || ((LG_CH_MODES[mode] || {}).label + " Duel");
    const seedCode = mode === "gnt" ? dkey(new Date()).replace(/-/g, "") : genCode();
    const myScore = (LG_CH_MODES[mode] || { best: () => 0 }).best();
    runLazy("cl", () => YKBCloud.createChallenge(lgState.activeId, mode, seedCode, title, myScore).then(res => {
      if (res && res.ok) { toast("Challenge posted!"); lgLoadChallenges(lgState.activeId); }
      else toast((res && res.err) || "Could not post challenge.");
    }), false);
  };
  document.querySelectorAll("[data-chplay]").forEach(b => b.onclick = () => {
    const ch = (lgState.challenges || []).find(x => x.challengeId === b.dataset.chplay);
    if (ch) lgLaunchChallenge(ch.mode, ch.seedCode);
  });
  document.querySelectorAll("[data-chacc]").forEach(b => b.onclick = () => {
    const ch = (lgState.challenges || []).find(x => x.challengeId === b.dataset.chacc);
    if (!ch) return;
    const myScore = (LG_CH_MODES[ch.mode] || { best: () => 0 }).best();
    runLazy("cl", () => YKBCloud.acceptChallenge(lgState.activeId, ch, myScore).then(res => {
      if (res && res.ok) {
        if (res.winnerUid === u.uid) {
          ST.h2h = (ST.h2h || 0) + 1; sv();
          if (typeof trCheck === "function") trCheck();
          cue("cup");
          toast("You won the H2H challenge!");
        } else if (res.winnerUid === "tie") toast("Challenge ended in a draw!");
        else toast("Score submitted — challenger leads.");
        lgLoadChallenges(lgState.activeId);
      } else toast((res && res.err) || "Could not accept challenge.");
    }), false);
  });
  document.querySelectorAll("[data-chdel]").forEach(b => b.onclick = () => runLazy("cl", () => YKBCloud.deleteChallenge(lgState.activeId, b.dataset.chdel).then(() => {
    toast("Challenge removed.");
    lgLoadChallenges(lgState.activeId);
  }), false));
}

function lgLoadChallenges(leagueId) {
  lgState.chLoading = true; lgState.chErr = ""; lgRender();
  runLazy("cl", () => YKBCloud.loadChallenges(leagueId).then(res => {
    if (S.ph !== "lg" || lgState.activeId !== leagueId) return;
    lgState.chLoading = false;
    if (res && res.ok) { lgState.challenges = res.items || []; lgState.chErr = ""; }
    else { lgState.challenges = []; lgState.chErr = (res && res.err) || "Could not load challenges."; }
    lgRender();
  }), false);
}

function lgOpen(leagueId, win, tab) {
  lgState.activeId = leagueId;
  lgState.win = win || "week";
  lgState.tab = tab || lgState.tab || "standings";
  lgState.loading = true;
  lgState.err = "";
  lgRender();
  runLazy("cl", () => YKBCloud.loadLeague(leagueId, lgState.win).then(res => {
    if (S.ph !== "lg" || lgState.activeId !== leagueId) return;
    lgState.loading = false;
    if (res && res.ok) {
      lgState.data = res; lgState.err = "";
      if (lgState.tab === "challenges") lgLoadChallenges(leagueId);
    } else {
      lgState.data = null; lgState.err = (res && res.err) || "Could not load league.";
    }
    lgRender();
  }), false);
}
