/* YouKnowBall v73 — Social Module: Group-Chat Match Card Studio, Friend Leagues & Seeded Challenges. */

const SOC_BACKS = [
  { id: "classic", name: "Classic Pitch", bg: "#0B162C", bg2: "#13264A", accent: "#FFD040", ink: "#F5F2E8", mut: "#A3B6D6" },
  { id: "obsidian", name: "Floodlight Obsidian", bg: "#070A12", bg2: "#111A2B", accent: "#32E3A0", ink: "#F3F8FF", mut: "#95AAC8" },
  { id: "goldboot", name: "Golden Boot", bg: "#1B1508", bg2: "#2F2410", accent: "#F8C84A", ink: "#FFF8E7", mut: "#D6C18E" },
  { id: "terracotta", name: "Retro Terracotta", bg: "#2B1410", bg2: "#442019", accent: "#FF8B63", ink: "#FFF3EC", mut: "#E0B4A4" },
  { id: "holo", name: "Holographic Legend", bg: "#11183A", bg2: "#2A1F4D", accent: "#7CEBFF", ink: "#F7FBFF", mut: "#B8C7F0" },
];

const SOC_FORMATS = {
  square: { id: "square", label: "Square", size: "1080×1080", w: 1080, h: 1080 },
  wide: { id: "wide", label: "Wide", size: "1200×630", w: 1200, h: 630 },
  story: { id: "story", label: "Story 9:16", size: "1080×1920", w: 1080, h: 1920 },
};

function socGetBack(id) {
  if (typeof activeCardBack === "function") return activeCardBack(id);
  const want = id || (typeof cfg !== "undefined" && cfg && cfg.cbk) || ST.cbk || "classic";
  return SOC_BACKS.find(b => b.id === want) || SOC_BACKS[0];
}

function socBuildCaption(spec) {
  const head = "YouKnowBall ⚽ " + spec.title + (spec.sub ? " (" + spec.sub + ")" : "");
  const parts = [head, "Score: " + spec.score];
  if (spec.emojiLine) parts.push(spec.emojiLine);
  if (spec.cta) parts.push(spec.cta);
  return parts.join("\n");
}

function normalizeShareSpec(raw) {
  const s = raw && typeof raw === "object" ? raw : {};
  const title = String(s.title || s.mode || "Match Report").trim();
  const sub = String(s.sub || "").trim();
  const score = String(s.score != null ? s.score : "0").trim();
  const daily = Boolean(s.daily);
  const badge = String(s.badge || (daily ? "DAILY MATCH" : "FULL TIME")).trim().toUpperCase();
  const cta = String(s.cta || s.url || "").trim();
  const emojiLine = String(s.emojiLine || "").trim();
  const rows = Array.isArray(s.rows)
    ? s.rows.slice(0, 6).map(r => Array.isArray(r) ? [String(r[0] || ""), String(r[1] || "")] : [String(r || ""), ""])
    : [];
  const spoilerRows = Array.isArray(s.spoilerRows) && s.spoilerRows.length
    ? s.spoilerRows.slice(0, 6).map(r => Array.isArray(r) ? [String(r[0] || ""), String(r[1] || "")] : [String(r || ""), ""])
    : rows;
  const hasSpoilers = spoilerRows.length > 0 && rows.length > 0 && JSON.stringify(spoilerRows) !== JSON.stringify(rows);
  const visual = s.visual && typeof s.visual === "object" ? s.visual : null;
  const rankTag = String(s.rankTag !== undefined ? s.rankTag : (typeof rankInfo === "function" ? (rankInfo().title || "") : "")).trim();
  const streakNum = Number.isFinite(s.streak) ? Math.max(0, Math.round(s.streak)) : (typeof streak === "function" ? streak() : 0);
  const caption = String(s.caption || socBuildCaption({ title, sub, score, emojiLine, cta })).trim();
  return { title, sub, score, badge, cta, daily, emojiLine, rows, spoilerRows, hasSpoilers, visual, caption, rankTag, streak: streakNum };
}

function socRoundRect(x, rx, ry, rw, rh, r) {
  const rad = Math.min(r, rw / 2, rh / 2);
  if (typeof x.roundRect === "function") {
    x.beginPath();
    x.roundRect(rx, ry, rw, rh, rad);
    return;
  }
  x.beginPath();
  x.moveTo(rx + rad, ry);
  x.lineTo(rx + rw - rad, ry);
  x.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rad);
  x.lineTo(rx + rw, ry + rh - rad);
  x.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rad, ry + rh);
  x.lineTo(rx + rad, ry + rh);
  x.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rad);
  x.lineTo(rx, ry + rad);
  x.quadraticCurveTo(rx, ry, rx + rad, ry);
  x.closePath();
}

function socEllipsize(x, text, maxW) {
  const s = String(text || "");
  if (!maxW || maxW <= 0 || typeof x.measureText !== "function") return s.slice(0, 32);
  if (x.measureText(s).width <= maxW) return s;
  let lo = 0, hi = s.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (x.measureText(s.slice(0, mid) + "…").width <= maxW) lo = mid;
    else hi = mid - 1;
  }
  return lo > 0 ? s.slice(0, lo) + "…" : "…";
}

function socFitFont(x, text, weight, maxPx, minPx, family, maxW) {
  let px = maxPx;
  while (px > minPx) {
    x.font = weight + " " + px + "px " + family;
    if (typeof x.measureText !== "function" || x.measureText(text).width <= maxW) break;
    px -= 2;
  }
  x.font = weight + " " + px + "px " + family;
  return px;
}

function socDrawVisual(x, visual, box, cb, hideSpoilers) {
  if (!visual || !visual.type) return false;
  const { x: bx, y: by, w: bw, h: bh } = box;
  const t = visual.type;

  // Framed glass panel behind visual strip
  x.fillStyle = "rgba(255,255,255,0.045)";
  socRoundRect(x, bx, by, bw, bh, 18);
  x.fill();
  x.strokeStyle = "rgba(255,255,255,0.12)";
  x.lineWidth = 2;
  x.stroke();

  const innerPad = Math.max(16, Math.round(Math.min(bw, bh) * 0.08));
  const ix = bx + innerPad, iy = by + innerPad, iw = bw - innerPad * 2, ih = bh - innerPad * 2;
  const okCol = "#32E3A0", midCol = "#FFD040", offCol = "rgba(255,255,255,0.13)", coralCol = "#FF7E67";
  const tierCols = ["#FFD040", "#32E3A0", "#7CEBFF", "#B89BFF"];

  if (t === "wordle") {
    const grid = Array.isArray(visual.grid) ? visual.grid.slice(0, 6) : [];
    const rows = Math.max(1, grid.length || 6);
    const cols = 5;
    const gap = Math.max(6, Math.min(12, Math.floor(Math.min(iw, ih) * 0.04)));
    const tile = Math.max(18, Math.floor(Math.min((iw - gap * (cols - 1)) / cols, (ih - gap * (rows - 1)) / rows)));
    const tw = cols * tile + (cols - 1) * gap;
    const th = rows * tile + (rows - 1) * gap;
    const ox = ix + (iw - tw) / 2, oy = iy + (ih - th) / 2;
    for (let r = 0; r < rows; r++) {
      const row = Array.isArray(grid[r]) ? grid[r] : [];
      for (let c = 0; c < cols; c++) {
        const st = row[c] || "empty";
        x.fillStyle = st === "ok" ? okCol : st === "mid" ? midCol : st === "no" ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.06)";
        socRoundRect(x, ox + c * (tile + gap), oy + r * (tile + gap), tile, tile, Math.max(4, tile * 0.18));
        x.fill();
      }
    }
    return true;
  }

  if (t === "grid") {
    const cells = Array.isArray(visual.cells) ? visual.cells.slice(0, 9) : Array(9).fill(false);
    const labels = Array.isArray(visual.labels) ? visual.labels.slice(0, 9) : [];
    const gap = Math.max(8, Math.min(14, Math.floor(Math.min(iw, ih) * 0.05)));
    const sz = Math.max(24, Math.floor(Math.min((iw - gap * 2) / 3, (ih - gap * 2) / 3)));
    const tw = sz * 3 + gap * 2, ox = ix + (iw - tw) / 2, oy = iy + (ih - tw) / 2;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const i = r * 3 + c, filled = Boolean(cells[i]);
        const cx = ox + c * (sz + gap), cy = oy + r * (sz + gap);
        x.fillStyle = filled ? okCol : "rgba(255,255,255,0.09)";
        socRoundRect(x, cx, cy, sz, sz, 10);
        x.fill();
        x.strokeStyle = filled ? okCol : "rgba(255,255,255,0.18)";
        x.lineWidth = 2;
        x.stroke();
        x.textAlign = "center";
        x.textBaseline = "middle";
        if (filled) {
          x.fillStyle = "#08141E";
          if (!hideSpoilers && labels[i]) {
            x.font = '700 ' + Math.max(12, Math.round(sz * 0.19)) + 'px "Bricolage Grotesque",system-ui,sans-serif';
            x.fillText(socEllipsize(x, labels[i], sz - 10), cx + sz / 2, cy + sz / 2);
          } else {
            x.font = '800 ' + Math.round(sz * 0.42) + 'px "Bricolage Grotesque",system-ui,sans-serif';
            x.fillText("✓", cx + sz / 2, cy + sz / 2 + 1);
          }
        } else {
          x.fillStyle = cb.mut;
          x.font = '700 ' + Math.round(sz * 0.28) + 'px "Bricolage Grotesque",system-ui,sans-serif';
          x.fillText("—", cx + sz / 2, cy + sz / 2);
        }
      }
    }
    x.textAlign = "left"; x.textBaseline = "alphabetic";
    return true;
  }

  if (t === "krillion") {
    const shots = Array.isArray(visual.shots) ? visual.shots.slice(0, 7) : [];
    const n = Math.max(1, shots.length || 7);
    const gap = Math.max(8, Math.floor(iw * 0.025));
    const barW = Math.floor((iw - gap * (n - 1)) / n);
    const labelH = Math.max(26, Math.round(ih * 0.18));
    const topPad = Math.max(28, Math.round(ih * 0.2));
    const maxBarH = Math.max(30, ih - labelH - topPad);
    const baseY = iy + ih - labelH;
    for (let i = 0; i < n; i++) {
      const val = Math.max(0, Math.min(100, Number(shots[i] || 0)));
      const bx2 = ix + i * (barW + gap);
      const bh2 = val > 0 ? Math.max(12, Math.round((val / 100) * maxBarH)) : 6;
      x.fillStyle = "rgba(255,255,255,0.06)";
      socRoundRect(x, bx2, baseY - maxBarH, barW, maxBarH, 8);
      x.fill();
      x.fillStyle = val >= 85 ? cb.accent : val >= 60 ? okCol : val >= 30 ? "#7CEBFF" : val > 0 ? "rgba(245,242,232,0.55)" : offCol;
      socRoundRect(x, bx2, baseY - bh2, barW, bh2, 8);
      x.fill();
      x.textAlign = "center";
      x.fillStyle = val >= 85 ? cb.accent : val > 0 ? cb.ink : cb.mut;
      x.font = '800 ' + Math.max(14, Math.min(24, Math.round(barW * 0.3))) + 'px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText(String(val), bx2 + barW / 2, baseY - bh2 - 10);
      x.fillStyle = cb.mut;
      x.font = '600 ' + Math.max(12, Math.min(18, Math.round(barW * 0.24))) + 'px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText("#" + (i + 1), bx2 + barW / 2, iy + ih - 2);
    }
    x.textAlign = "left";
    return true;
  }

  if (t === "connect") {
    const tiers = Array.isArray(visual.tiers) ? visual.tiers.slice(0, 4) : [0, 1, 2, 3];
    const labels = Array.isArray(visual.labels) ? visual.labels.slice(0, 4) : [];
    const history = Array.isArray(visual.history) ? visual.history.slice(0, 8) : [];
    const hasHist = history.length > 0 && iw >= 320;
    const leftW = hasHist ? Math.floor(iw * 0.6) : iw;
    const gap = Math.max(8, Math.round(ih * 0.055));
    const barH = Math.max(24, Math.floor((ih - gap * 3) / 4));
    for (let i = 0; i < 4; i++) {
      const tr = Number.isInteger(tiers[i]) ? tiers[i] : i;
      const col = tierCols[tr % 4] || cb.accent;
      const y = iy + i * (barH + gap);
      x.fillStyle = col;
      socRoundRect(x, ix, y, leftW, barH, 10);
      x.fill();
      x.fillStyle = "#0A1220";
      x.textBaseline = "middle";
      const lbl = (!hideSpoilers && labels[i]) ? labels[i] : ("TIER " + (tr + 1));
      x.font = '800 ' + Math.max(14, Math.min(22, Math.round(barH * 0.44))) + 'px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText(socEllipsize(x, lbl.toUpperCase(), leftW - 28), ix + 14, y + barH / 2 + 1);
    }
    if (hasHist) {
      const hx = ix + leftW + Math.max(18, Math.round(iw * 0.05));
      const hw = ix + iw - hx;
      const cg = 5;
      const csz = Math.max(12, Math.min(26, Math.floor(Math.min((hw - cg * 3) / 4, (ih - cg * (history.length - 1)) / history.length))));
      const gridW = csz * 4 + cg * 3, gridH = csz * history.length + cg * (history.length - 1);
      const gox = hx + (hw - gridW) / 2, goy = iy + (ih - gridH) / 2;
      history.forEach((row, r) => {
        (Array.isArray(row) ? row.slice(0, 4) : []).forEach((tr, c) => {
          x.fillStyle = tierCols[tr % 4] || offCol;
          socRoundRect(x, gox + c * (csz + cg), goy + r * (csz + cg), csz, csz, 5);
          x.fill();
        });
      });
    }
    x.textBaseline = "alphabetic";
    return true;
  }

  if (t === "timeline" || t === "gauntlet") {
    const scores = Array.isArray(visual.scores) ? visual.scores.slice(0, 5) : [0, 0, 0, 0, 0];
    const lbls = Array.isArray(visual.labels) ? visual.labels.slice(0, 5) : [];
    const n = 5;
    if (t === "timeline") {
      const cy = iy + ih * 0.44;
      const stepX = iw / n;
      x.strokeStyle = "rgba(255,255,255,0.22)";
      x.lineWidth = 4;
      x.beginPath();
      x.moveTo(ix + stepX * 0.5, cy);
      x.lineTo(ix + stepX * (n - 0.5), cy);
      x.stroke();
      const rad = Math.max(20, Math.min(38, Math.floor(Math.min(stepX * 0.34, ih * 0.3))));
      for (let i = 0; i < n; i++) {
        const val = Number(scores[i] || 0);
        const cx = ix + stepX * (i + 0.5);
        x.fillStyle = val >= 100 ? cb.accent : val >= 60 ? okCol : val > 0 ? "#7CEBFF" : cb.bg2;
        x.beginPath(); x.arc(cx, cy, rad, 0, Math.PI * 2); x.fill();
        x.strokeStyle = val > 0 ? "#0A1220" : "rgba(255,255,255,0.28)";
        x.lineWidth = 3; x.stroke();
        x.textAlign = "center"; x.textBaseline = "middle";
        x.fillStyle = val > 0 ? "#08141E" : cb.mut;
        x.font = '800 ' + Math.max(14, Math.round(rad * 0.62)) + 'px "Bricolage Grotesque",system-ui,sans-serif';
        x.fillText(String(val), cx, cy + 1);
        x.textBaseline = "alphabetic";
        x.fillStyle = cb.mut;
        x.font = '700 ' + Math.max(12, Math.min(18, Math.round(rad * 0.48))) + 'px "Bricolage Grotesque",system-ui,sans-serif';
        x.fillText(hideSpoilers ? ("P" + (i + 1)) : socEllipsize(x, lbls[i] || ("P" + (i + 1)), stepX - 6), cx, iy + ih - 4);
      }
      x.textAlign = "left";
      return true;
    }
    const gap = Math.max(8, Math.round(ih * 0.055));
    const rh = Math.max(20, Math.floor((ih - gap * (n - 1)) / n));
    for (let i = 0; i < n; i++) {
      const val = Math.max(0, Math.min(100, Number(scores[i] || 0)));
      const y = iy + i * (rh + gap);
      const nameW = Math.min(190, Math.round(iw * 0.36));
      x.fillStyle = cb.mut;
      x.textBaseline = "middle";
      x.font = '700 ' + Math.max(13, Math.min(20, Math.round(rh * 0.56))) + 'px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText(socEllipsize(x, lbls[i] || ("Stage " + (i + 1)), nameW - 10), ix, y + rh / 2 + 1);
      const trkX = ix + nameW, trkW = iw - nameW - 58;
      x.fillStyle = "rgba(255,255,255,0.09)";
      socRoundRect(x, trkX, y + rh * 0.22, trkW, rh * 0.56, rh * 0.28);
      x.fill();
      if (val > 0) {
        x.fillStyle = val >= 80 ? cb.accent : val >= 50 ? okCol : "#7CEBFF";
        socRoundRect(x, trkX, y + rh * 0.22, Math.max(10, Math.round(trkW * (val / 100))), rh * 0.56, rh * 0.28);
        x.fill();
      }
      x.textAlign = "right";
      x.fillStyle = cb.ink;
      x.font = '800 ' + Math.max(13, Math.min(20, Math.round(rh * 0.56))) + 'px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText(String(val), ix + iw, y + rh / 2 + 1);
      x.textAlign = "left";
    }
    x.textBaseline = "alphabetic";
    return true;
  }

  if (t === "draft" || t === "missingxi") {
    const slots = Array.isArray(visual.slots) ? visual.slots.slice(0, 11) : [];
    // Subtle pitch markings
    x.strokeStyle = "rgba(50,227,160,0.20)";
    x.lineWidth = 2;
    socRoundRect(x, ix, iy, iw, ih, 12);
    x.stroke();
    x.beginPath(); x.moveTo(ix, iy + ih / 2); x.lineTo(ix + iw, iy + ih / 2); x.stroke();
    x.beginPath(); x.arc(ix + iw / 2, iy + ih / 2, Math.min(iw, ih) * 0.14, 0, Math.PI * 2); x.stroke();
    const lines = [
      slots.filter(s => s && s.row === 0),
      slots.filter(s => s && s.row === 1),
      slots.filter(s => s && s.row === 2),
      slots.filter(s => s && s.row === 3),
    ];
    const rowY = [0.13, 0.36, 0.60, 0.83];
    const dotR = Math.max(12, Math.min(25, Math.floor(Math.min(iw / 12, ih / 10.5))));
    lines.forEach((rowSlots, ri) => {
      const cnt = rowSlots.length || 1;
      rowSlots.forEach((sl, ci) => {
        const cx = ix + (iw / (cnt + 1)) * (ci + 1);
        const cy = iy + ih * rowY[ri];
        x.fillStyle = sl.filled ? (t === "draft" ? cb.accent : okCol) : "rgba(255,255,255,0.12)";
        x.beginPath(); x.arc(cx, cy, dotR, 0, Math.PI * 2); x.fill();
        x.strokeStyle = sl.filled ? "#0A1220" : "rgba(255,255,255,0.34)";
        x.lineWidth = 2; x.stroke();
        x.textAlign = "center"; x.textBaseline = "middle";
        x.fillStyle = sl.filled ? "#08141E" : cb.mut;
        x.font = '800 ' + Math.max(9, Math.round(dotR * 0.64)) + 'px "Bricolage Grotesque",system-ui,sans-serif';
        x.fillText(String(sl.lab || sl.role || "?").slice(0, 3).toUpperCase(), cx, cy + 1);
        if (!hideSpoilers && sl.name && ih >= 180) {
          x.textBaseline = "top";
          x.font = '700 ' + Math.max(11, Math.min(16, Math.round(dotR * 0.62))) + 'px "Bricolage Grotesque",system-ui,sans-serif';
          const nm = socEllipsize(x, sl.name, iw / (cnt + 0.5));
          const tw = (typeof x.measureText === "function" ? x.measureText(nm).width : nm.length * 8) + 12;
          x.fillStyle = "rgba(7,12,24,0.72)";
          socRoundRect(x, cx - tw / 2, cy + dotR + 3, tw, 20, 6);
          x.fill();
          x.fillStyle = cb.ink;
          x.fillText(nm, cx, cy + dotR + 6);
        }
      });
    });
    x.textAlign = "left"; x.textBaseline = "alphabetic";
    return true;
  }

  if (t === "blindrank") {
    const items = Array.isArray(visual.deltas) ? visual.deltas.slice(0, 5) : [];
    const gap = Math.max(8, Math.round(ih * 0.055));
    const rh = Math.max(20, Math.floor((ih - gap * 4) / 5));
    for (let i = 0; i < 5; i++) {
      const d = items[i] || { slot: i + 1, exact: false, near: false };
      const y = iy + i * (rh + gap);
      const col = d.exact ? okCol : d.near ? midCol : offCol;
      x.fillStyle = col;
      socRoundRect(x, ix, y, iw, rh, 9);
      x.fill();
      x.textBaseline = "middle";
      x.fillStyle = (d.exact || d.near) ? "#0A1220" : cb.ink;
      x.font = '800 ' + Math.max(14, Math.min(22, Math.round(rh * 0.5))) + 'px "Bricolage Grotesque",system-ui,sans-serif';
      const rightTxt = d.exact ? "EXACT MATCH" : d.near ? "1 SPOT OFF" : "OFF ORDER";
      const leftTxt = (!hideSpoilers && d.name) ? ("#" + (i + 1) + " · " + d.name) : ("#" + (i + 1));
      x.fillText(socEllipsize(x, leftTxt, iw * 0.58), ix + 14, y + rh / 2 + 1);
      x.textAlign = "right";
      x.font = '700 ' + Math.max(12, Math.min(18, Math.round(rh * 0.44))) + 'px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText(rightTxt, ix + iw - 14, y + rh / 2 + 1);
      x.textAlign = "left";
    }
    x.textBaseline = "alphabetic";
    return true;
  }

  if (t === "clues") {
    const res = Array.isArray(visual.res) ? visual.res.slice(0, 12) : [];
    const n = Math.max(1, res.length);
    const gap = Math.max(8, Math.min(14, Math.floor(iw * 0.025)));
    const sz = Math.max(24, Math.min(68, Math.floor((iw - gap * (n - 1)) / n), ih));
    const tw = n * sz + (n - 1) * gap;
    const ox = ix + (iw - tw) / 2, oy = iy + (ih - sz) / 2;
    for (let i = 0; i < n; i++) {
      const v = Number(res[i] || 0);
      x.fillStyle = v === 0 ? "rgba(255,255,255,0.12)" : v <= 2 ? okCol : v <= 4 ? midCol : coralCol;
      socRoundRect(x, ox + i * (sz + gap), oy, sz, sz, 10);
      x.fill();
      x.textAlign = "center"; x.textBaseline = "middle";
      x.fillStyle = v === 0 ? cb.mut : "#08141E";
      x.font = '800 ' + Math.max(14, Math.round(sz * 0.44)) + 'px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText(v === 0 ? "✕" : String(v), ox + i * (sz + gap) + sz / 2, oy + sz / 2 + 1);
    }
    x.textAlign = "left"; x.textBaseline = "alphabetic";
    return true;
  }

  if (t === "duel") {
    const streakVal = Math.max(0, Number(visual.streak || 0));
    const total = Math.max(10, Math.min(20, streakVal + 2));
    const gap = 6;
    const segW = Math.max(12, Math.floor((iw - gap * (total - 1)) / total));
    const segH = Math.max(26, Math.min(48, Math.floor(ih * 0.44)));
    const ox = ix + (iw - (segW * total + gap * (total - 1))) / 2;
    const oy = iy + (ih - segH) / 2 - 8;
    for (let i = 0; i < total; i++) {
      const lit = i < streakVal;
      x.fillStyle = lit ? (i >= 4 ? cb.accent : okCol) : "rgba(255,255,255,0.11)";
      socRoundRect(x, ox + i * (segW + gap), oy, segW, segH, 6);
      x.fill();
    }
    x.textAlign = "center";
    x.fillStyle = cb.mut;
    x.font = '700 18px "Bricolage Grotesque",system-ui,sans-serif';
    x.fillText(streakVal + " IN A ROW · BEST " + Number(visual.best || streakVal), ix + iw / 2, oy + segH + 28);
    x.textAlign = "left";
    return true;
  }

  return false;
}

function drawMatchCardCanvas(rawSpec, format, backId, opts) {
  const spec = normalizeShareSpec(rawSpec);
  const fmt = SOC_FORMATS[format] || SOC_FORMATS.square;
  const W = fmt.w, H = fmt.h;
  const isWide = fmt.id === "wide", isStory = fmt.id === "story";
  const hideSpoilers = opts && typeof opts.hideSpoilers === "boolean" ? opts.hideSpoilers : spec.daily;
  const cb = socGetBack(backId);
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext && c.getContext("2d");
  if (!x) return null;

  // Floodlit gradient arena backdrop
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, cb.bg);
  g.addColorStop(1, cb.bg2);
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);

  if (typeof x.createRadialGradient === "function") {
    const rad = x.createRadialGradient(W * 0.85, H * 0.14, 10, W * 0.85, H * 0.14, Math.max(W, H) * 0.6);
    rad.addColorStop(0, cb.accent + "26");
    rad.addColorStop(1, cb.accent + "00");
    x.fillStyle = rad;
    x.fillRect(0, 0, W, H);
  }

  // Subtle geometric pitch markings & rounded frame
  const frameM = isWide ? 28 : 38;
  x.strokeStyle = cb.accent + "16";
  x.lineWidth = 2.5;
  socRoundRect(x, frameM, frameM, W - frameM * 2, H - frameM * 2, 24);
  x.stroke();
  if (!isStory) {
    x.beginPath();
    x.arc(W * (isWide ? 0.78 : 0.5), H * 0.52, isWide ? 140 : 210, 0, Math.PI * 2);
    x.stroke();
    x.beginPath();
    x.moveTo(W * 0.5, frameM);
    x.lineTo(W * 0.5, H - frameM);
    x.stroke();
  }

  // Top accent bar
  x.fillStyle = cb.accent;
  x.fillRect(0, 0, W, isWide ? 10 : 14);

  // Header wordmark + badge pill
  const pad = isWide ? 60 : isStory ? 80 : 72;
  const headerY = isWide ? 82 : isStory ? 124 : 112;
  x.fillStyle = cb.accent;
  x.font = '800 ' + (isWide ? 22 : isStory ? 32 : 26) + 'px "Bricolage Grotesque",system-ui,sans-serif';
  x.fillText("YOUKNOWBALL", pad, headerY);

  // Top-right badge pill
  x.font = '800 ' + (isWide ? 18 : isStory ? 24 : 20) + 'px "Bricolage Grotesque",system-ui,sans-serif';
  const bTxt = spec.badge.slice(0, 22);
  const bw = (typeof x.measureText === "function" ? x.measureText(bTxt).width : bTxt.length * 12) + 34;
  const bh = isWide ? 36 : isStory ? 46 : 40;
  x.fillStyle = cb.accent;
  socRoundRect(x, W - pad - bw, headerY - bh + 9, bw, bh, bh / 2);
  x.fill();
  x.fillStyle = "#081220";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(bTxt, W - pad - bw / 2, headerY - bh / 2 + 10);
  x.textAlign = "left";
  x.textBaseline = "alphabetic";

  // Title & subtitle
  const titleMaxW = isWide ? 470 : (W - pad * 2);
  socFitFont(x, spec.title, "800", isWide ? 44 : isStory ? 74 : 58, 30, '"Bricolage Grotesque",system-ui,sans-serif', titleMaxW);
  x.fillStyle = cb.ink;
  x.fillText(socEllipsize(x, spec.title, titleMaxW), pad, isWide ? 142 : isStory ? 224 : 194);

  if (spec.sub) {
    x.fillStyle = cb.mut;
    x.font = '600 ' + (isWide ? 21 : isStory ? 32 : 26) + 'px "Bricolage Grotesque",system-ui,sans-serif';
    x.fillText(socEllipsize(x, spec.sub, titleMaxW), pad, isWide ? 178 : isStory ? 276 : 238);
  }

  // Hero Score numeral (extra breathing room beneath subtitle)
  const scoreY = isWide ? 302 : isStory ? 454 : 368;
  socFitFont(x, spec.score, "800", isWide ? 94 : isStory ? 164 : 120, 56, '"Anton","Bricolage Grotesque",system-ui,sans-serif', titleMaxW);
  x.fillStyle = cb.accent;
  x.fillText(spec.score, pad, scoreY);

  // Rank & streak seal
  const sealParts = [];
  if (spec.rankTag) sealParts.push(spec.rankTag.toUpperCase());
  if (spec.streak >= 2) sealParts.push(spec.streak + "-DAY STREAK");
  if (sealParts.length) {
    const sTxt = sealParts.join("  ·  ");
    const sy = scoreY + (isWide ? 46 : isStory ? 60 : 48);
    x.font = '700 ' + (isWide ? 17 : isStory ? 24 : 20) + 'px "Bricolage Grotesque",system-ui,sans-serif';
    const sw = Math.min(titleMaxW, (typeof x.measureText === "function" ? x.measureText(sTxt).width : sTxt.length * 11) + 28);
    const sh = isWide ? 34 : isStory ? 46 : 38;
    x.fillStyle = "rgba(255,255,255,0.08)";
    socRoundRect(x, pad, sy - sh + 9, sw, sh, 10);
    x.fill();
    x.strokeStyle = cb.accent + "66";
    x.lineWidth = 1.5;
    x.stroke();
    x.fillStyle = cb.ink;
    x.textBaseline = "middle";
    x.fillText(socEllipsize(x, sTxt, sw - 20), pad + 14, sy - sh / 2 + 10);
    x.textBaseline = "alphabetic";
  }

  // Rows selection (spoiler safety)
  const activeRows = hideSpoilers ? spec.spoilerRows : spec.rows;

  // Layout Visual Strip + Breakdown Rows per format
  if (isWide) {
    // Subtle left-column challenge cue to balance right-side visual + rows
    x.fillStyle = "rgba(255,255,255,0.05)";
    socRoundRect(x, pad, 444, 456, 68, 14);
    x.fill();
    x.strokeStyle = cb.accent + "30";
    x.lineWidth = 1.5;
    x.stroke();
    x.textBaseline = "middle";
    x.fillStyle = cb.accent;
    x.font = '800 17px "Bricolage Grotesque",system-ui,sans-serif';
    x.fillText("PLAY TODAY · FREE & INSTANT", pad + 20, 468);
    x.fillStyle = cb.mut;
    x.font = '600 18px "Bricolage Grotesque",system-ui,sans-serif';
    const wideHint = spec.cta ? spec.cta.replace(/^https?:\/\//, "") : "Can you top this match card?";
    x.fillText(socEllipsize(x, wideHint, 416), pad + 20, 493);
    x.textBaseline = "alphabetic";

    const rx = 560, rw = W - rx - pad;
    let rowTop = 128;
    if (spec.visual) {
      socDrawVisual(x, spec.visual, { x: rx, y: 118, w: rw, h: 204 }, cb, hideSpoilers);
      rowTop = 342;
    }
    const maxRows = spec.visual ? 3 : 5;
    activeRows.slice(0, maxRows).forEach((r, i) => {
      const y = rowTop + i * 62;
      x.fillStyle = "rgba(255,255,255,0.065)";
      socRoundRect(x, rx, y, rw, 50, 12);
      x.fill();
      x.textBaseline = "middle";
      x.fillStyle = cb.mut;
      x.font = '600 20px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText(socEllipsize(x, r[0], rw * 0.48), rx + 18, y + 26);
      x.fillStyle = cb.ink;
      x.textAlign = "right";
      x.font = '700 21px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText(socEllipsize(x, r[1], rw * 0.46), rx + rw - 18, y + 26);
      x.textAlign = "left";
    });
    x.textBaseline = "alphabetic";
  } else if (isStory) {
    let cursorY = 568;
    if (spec.visual) {
      const vh = (spec.visual.type === "draft" || spec.visual.type === "missingxi" || spec.visual.type === "grid") ? 520 : 380;
      socDrawVisual(x, spec.visual, { x: pad, y: cursorY, w: W - pad * 2, h: vh }, cb, hideSpoilers);
      cursorY += vh + 56;
    } else {
      cursorY += 40;
    }
    activeRows.slice(0, 6).forEach((r, i) => {
      const y = cursorY + i * 108;
      if (y + 88 > H - 280) return;
      x.fillStyle = "rgba(255,255,255,0.065)";
      socRoundRect(x, pad, y, W - pad * 2, 86, 18);
      x.fill();
      x.textBaseline = "middle";
      x.fillStyle = cb.mut;
      x.font = '600 30px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText(socEllipsize(x, r[0], (W - pad * 2) * 0.44), pad + 28, y + 44);
      x.fillStyle = cb.ink;
      x.textAlign = "right";
      x.font = '700 32px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText(socEllipsize(x, r[1], (W - pad * 2) * 0.50), W - pad - 28, y + 44);
      x.textAlign = "left";
    });
    // Story Challenge Callout Card above footer
    const ctaY = H - 252;
    x.fillStyle = "rgba(255,255,255,0.055)";
    socRoundRect(x, pad, ctaY, W - pad * 2, 118, 22);
    x.fill();
    x.strokeStyle = cb.accent + "44";
    x.lineWidth = 2;
    x.stroke();
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillStyle = cb.accent;
    x.font = '800 30px "Bricolage Grotesque",system-ui,sans-serif';
    x.fillText("THINK YOU KNOW BALL?", W / 2, ctaY + 44);
    x.fillStyle = cb.mut;
    x.font = '600 24px "Bricolage Grotesque",system-ui,sans-serif';
    const storyHint = spec.cta ? spec.cta.replace(/^https?:\/\//, "") : "Play free daily challenges on YouKnowBall";
    x.fillText(socEllipsize(x, storyHint, W - pad * 2 - 48), W / 2, ctaY + 84);
    x.textAlign = "left";
    x.textBaseline = "alphabetic";
  } else {
    // Square 1080x1080
    let cursorY = 446;
    if (spec.visual) {
      const vh = (spec.visual.type === "draft" || spec.visual.type === "missingxi") ? 286 : 234;
      socDrawVisual(x, spec.visual, { x: pad, y: cursorY, w: W - pad * 2, h: vh }, cb, hideSpoilers);
      cursorY += vh + 26;
    }
    const maxRows = spec.visual ? 4 : 6;
    const rh = spec.visual ? 56 : 64;
    const gap = 12;
    activeRows.slice(0, maxRows).forEach((r, i) => {
      const y = cursorY + i * (rh + gap);
      if (y + rh > H - 108) return;
      x.fillStyle = "rgba(255,255,255,0.065)";
      socRoundRect(x, pad, y, W - pad * 2, rh, 14);
      x.fill();
      x.textBaseline = "middle";
      x.fillStyle = cb.mut;
      x.font = '600 24px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText(socEllipsize(x, r[0], (W - pad * 2) * 0.46), pad + 24, y + rh / 2 + 1);
      x.fillStyle = cb.ink;
      x.textAlign = "right";
      x.font = '700 26px "Bricolage Grotesque",system-ui,sans-serif';
      x.fillText(socEllipsize(x, r[1], (W - pad * 2) * 0.48), W - pad - 24, y + rh / 2 + 1);
      x.textAlign = "left";
    });
    x.textBaseline = "alphabetic";
  }

  // Footer CTA + spoiler-free indicator
  const footY = H - (isWide ? 48 : isStory ? 84 : 64);
  x.fillStyle = cb.mut;
  x.font = '600 ' + (isWide ? 18 : isStory ? 26 : 22) + 'px "Bricolage Grotesque",system-ui,sans-serif';
  x.fillText(cb.name + "  ·  Can you beat this score?", pad, footY);
  if (hideSpoilers && spec.hasSpoilers) {
    x.textAlign = "right";
    x.fillStyle = cb.accent;
    x.fillText("Spoiler-free", W - pad, footY);
    x.textAlign = "left";
  }

  return c;
}

function openShareModal(rawSpec) {
  const spec = normalizeShareSpec(rawSpec);
  const existing = $("sharemodal");
  if (existing) existing.remove();
  ST.shc = (ST.shc || 0) + 1; sv();
  if (typeof trCheck === "function") trCheck();

  let fmt = "square";
  let backId = socGetBack().id;
  let hideSpoilers = spec.daily || spec.hasSpoilers;

  const ov = document.createElement("div");
  ov.id = "sharemodal";
  ov.className = "sh-ov";
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-modal", "true");
  ov.setAttribute("aria-label", "Match Card Studio");
  const prevFocus = document.activeElement;

  const drawPreview = () => {
    const cv = drawMatchCardCanvas(spec, fmt, backId, { hideSpoilers });
    const wrap = $("shprevwrap");
    if (wrap) {
      wrap.dataset.fmt = fmt;
      wrap.innerHTML = "";
      if (cv) {
        cv.id = "shprev";
        cv.setAttribute("role", "img");
        cv.setAttribute("aria-label", "Generated " + spec.title + " match card preview");
        wrap.appendChild(cv);
      }
    }
    return cv;
  };

  const backList = (typeof CARDBACKS !== "undefined" ? CARDBACKS : SOC_BACKS);
  const trN = typeof trCount === "function" ? trCount() : 0;

  ov.innerHTML = '<div class="sh-sheet card hud-corners">'
    + '<div class="sh-hd"><div><span class="mode-k">Match Card Studio</span><h3>' + esc(spec.title) + '</h3></div><button type="button" class="gh" id="shcls" aria-label="Close share dialog">&times;</button></div>'
    + '<div class="sh-fmt lb-tabs" role="tablist" aria-label="Card format">'
    + Object.values(SOC_FORMATS).map(f => '<button type="button" role="tab" aria-selected="' + (f.id === fmt) + '" class="gh' + (f.id === fmt ? " on" : "") + '" data-sfmt="' + f.id + '">' + esc(f.label) + '</button>').join("")
    + '</div>'
    + '<div class="sh-prev-wrap" id="shprevwrap" data-fmt="square"><img id="shprev" alt="Generated match card preview"></div>'
    + (spec.hasSpoilers ? '<div class="sh-opts"><button type="button" class="gh sh-spoil' + (hideSpoilers ? " on" : "") + '" id="shspoil" aria-pressed="' + hideSpoilers + '">' + (hideSpoilers ? "Spoiler-free: ON" : "Showing full details") + '</button></div>' : '')
    + '<div class="sh-backs" role="group" aria-label="Card back theme">' + backList.map(b => {
      const ok = !b.req || trN >= b.req;
      return '<button type="button" class="gh' + (b.id === backId ? " on" : "") + '" data-sbk="' + esc(b.id) + '" ' + (ok ? "" : "disabled") + '>' + esc(b.name) + (ok ? "" : " (" + b.req + "🏆)") + '</button>';
    }).join("") + '</div>'
    + '<div class="btn-grid cols2 sh-acts">'
    + '<button type="button" class="btn" id="shgo">Share image</button>'
    + '<button type="button" class="gh" id="shimgcp">Copy image</button>'
    + '<button type="button" class="gh" id="shcap">Copy caption</button>'
    + '<button type="button" class="gh" id="shdl">Download PNG</button>'
    + '</div>'
    + (spec.cta ? '<button type="button" class="gh sh-link" id="shcp">Copy challenge link</button>' : '')
    + '</div>';
  document.body.appendChild(ov);
  let lastCv = drawPreview();

  const onEsc = e => { if (e.key === "Escape" && $("sharemodal")) close(); };
  const close = () => {
    document.removeEventListener("keydown", onEsc);
    ov.remove();
    if (prevFocus && prevFocus.focus) prevFocus.focus();
  };
  $("shcls").onclick = close;
  ov.onclick = e => { if (e.target === ov) close(); };
  document.addEventListener("keydown", onEsc);

  ov.querySelectorAll("[data-sfmt]").forEach(b => b.onclick = () => {
    fmt = b.dataset.sfmt;
    ov.querySelectorAll("[data-sfmt]").forEach(x => {
      const active = x === b;
      x.classList.toggle("on", active);
      x.setAttribute("aria-selected", String(active));
    });
    lastCv = drawPreview();
  });
  if ($("shspoil")) $("shspoil").onclick = () => {
    hideSpoilers = !hideSpoilers;
    const btn = $("shspoil");
    btn.classList.toggle("on", hideSpoilers);
    btn.setAttribute("aria-pressed", String(hideSpoilers));
    btn.textContent = hideSpoilers ? "Spoiler-free: ON" : "Showing full details";
    lastCv = drawPreview();
  };
  ov.querySelectorAll("[data-sbk]").forEach(b => b.onclick = () => {
    backId = b.dataset.sbk;
    cfg.cbk = backId; ST.cbk = backId; save(); sv();
    ov.querySelectorAll("[data-sbk]").forEach(x => x.classList.toggle("on", x === b));
    lastCv = drawPreview();
  });
  $("shdl").onclick = () => {
    if (!lastCv) { toast("Could not generate card on this device."); return; }
    const slug = spec.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "card";
    const a = document.createElement("a");
    a.href = lastCv.toDataURL("image/png");
    a.download = "youknowball-" + slug + "-" + fmt + ".png";
    document.body.appendChild(a); a.click(); a.remove();
    cue("copy"); buzz(VIB.copy);
    toast("Card saved as PNG!");
  };
  $("shimgcp").onclick = () => {
    if (!lastCv) { toast("Could not generate card on this device."); return; }
    if (navigator.clipboard && typeof navigator.clipboard.write === "function" && typeof ClipboardItem === "function") {
      lastCv.toBlob(blob => {
        if (!blob) { $("shdl").click(); return; }
        navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
          .then(() => { cue("copy"); buzz(VIB.copy); toast("Image copied! Paste it in your group chat."); })
          .catch(() => { $("shdl").click(); toast("Clipboard blocked — saved PNG instead."); });
      }, "image/png");
    } else {
      $("shdl").click();
    }
  };
  $("shcap").onclick = () => { cue("copy"); buzz(VIB.copy); cp($("shcap"), spec.caption); };
  $("shgo").onclick = () => {
    if (!lastCv) return;
    cue("swish"); buzz(VIB.tap);
    lastCv.toBlob(blob => {
      if (!blob) { $("shdl").click(); return; }
      const file = new File([blob], "youknowball-" + fmt + ".png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: "YouKnowBall", text: spec.caption }).catch(() => {});
      } else {
        $("shdl").click();
      }
    }, "image/png");
  };
  if ($("shcp")) $("shcp").onclick = () => { cue("copy"); buzz(VIB.copy); cp($("shcp"), spec.cta); };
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
