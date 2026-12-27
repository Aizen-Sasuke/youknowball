/* YouKnowBall — Optional Firebase Auth (Google Sign-In) & Cloud Firestore Sync + Leaderboards.
   Zero-build CDN ESM adapter: keeps the app 100% guest-first and offline-safe. */
const OperationType = {
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write",
};

const YKBCloud = (() => {
  let mod = null, app = null, auth = null, db = null, provider = null, fbCfg = null;
  let user = null, ready = false, initP = null, busy = false, lastSyncAt = 0;
  const listeners = new Set();

  const notify = () => listeners.forEach(fn => { try { fn({ ready, user, busy, lastSyncAt }); } catch {} });

  function handleFirestoreError(error, operationType, path) {
    const errInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: auth && auth.currentUser ? auth.currentUser.uid : null,
        email: auth && auth.currentUser ? auth.currentUser.email : null,
        emailVerified: auth && auth.currentUser ? auth.currentUser.emailVerified : null,
        isAnonymous: auth && auth.currentUser ? auth.currentUser.isAnonymous : null,
        tenantId: auth && auth.currentUser ? auth.currentUser.tenantId : null,
        providerInfo: (auth && auth.currentUser && auth.currentUser.providerData || []).map(p => ({
          providerId: p.providerId,
          email: p.email,
        })),
      },
      operationType,
      path,
    };
    console.error("Firestore Error: ", JSON.stringify(errInfo));
    throw new Error(JSON.stringify(errInfo));
  }

  async function init() {
    if (ready) return true;
    if (initP) return initP;
    initP = (async () => {
      try {
        fbCfg = await fetch("firebase-applet-config.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null);
        if (!fbCfg || !fbCfg.projectId || !fbCfg.firestoreDatabaseId) throw new Error("Missing Firebase configuration.");
        const [fApp, fAuth, fDb] = await Promise.all([
          import("https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js"),
          import("https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js"),
          import("https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js"),
        ]);
        mod = { fApp, fAuth, fDb };
        app = fApp.getApps().length ? fApp.getApp() : fApp.initializeApp(fbCfg);
        auth = fAuth.getAuth(app);
        db = fDb.getFirestore(app, fbCfg.firestoreDatabaseId);
        provider = new fAuth.GoogleAuthProvider();
        fAuth.onAuthStateChanged(auth, u => {
          user = u || null;
          ready = true;
          notify();
          if (user) syncProfile(true).catch(() => {});
        });
        // Non-blocking startup connection probe
        fDb.getDocFromServer(fDb.doc(db, "test", "connection")).catch(error => {
          if (error instanceof Error && error.message.includes("the client is offline")) {
            console.error("Please check your Firebase configuration.");
          }
        });
        ready = true;
        notify();
        return true;
      } catch (e) {
        initP = null;
        console.warn("Cloud features unavailable:", e && e.message ? e.message : e);
        return false;
      }
    })();
    return initP;
  }

  const safeName = u => {
    const raw = (u && u.displayName) || (typeof cfg !== "undefined" && cfg && cfg.on) || "Manager";
    return String(raw).replace(/[^\w\s.\-']/g, "").trim().slice(0, 24) || "Manager";
  };

  function localProfilePayload(u) {
    const rk = typeof rankInfo === "function" ? rankInfo() : { title: "Sunday League" };
    const albumArr = Object.keys(ST.album || {}).slice(0, 700);
    const trophyArr = Object.keys(ST.tr || {}).slice(0, 40);
    const dailySet = new Set([...Object.keys(ST.daily || {}), ...Object.keys(ST.wd || {}), ...Object.keys(ST.kdaily || {}), ...Object.keys(ST.gnt || {})]);
    const dailyArr = [...dailySet].sort().slice(-366);
    const cbk = String((typeof cfg !== "undefined" && cfg && cfg.cbk) || ST.cbk || "classic").replace(/[^a-z0-9_\-]/g, "").slice(0, 24) || "classic";
    return {
      uid: u.uid,
      displayName: safeName(u).slice(0, 32),
      games: Math.min(100000, Math.max(0, Math.trunc(ST.g || 0))),
      solved: Math.min(100000, Math.max(0, Math.trunc(ST.solved || 0))),
      bestStreak: Math.min(5000, Math.max(0, Math.trunc(ST.best || 0))),
      soloBest: Math.min(50000, Math.max(0, Math.trunc(ST.sb || 0))),
      krillionBest: Math.min(700, Math.max(0, Math.trunc(ST.kb || 0))),
      gridBest: Math.min(9, Math.max(0, Math.trunc(ST.gb || 0))),
      holBest: Math.min(5000, Math.max(0, Math.trunc(ST.hlb || 0))),
      brBest: Math.min(100, Math.max(0, Math.trunc(ST.brb || 0))),
      mxDone: Math.min(10000, Math.max(0, Math.trunc(ST.mxg || 0))),
      gauntletBest: Math.min(500, Math.max(0, Math.trunc(ST.gntb || 0))),
      draftBest: Math.min(100, Math.max(0, Math.trunc(ST.drfb || 0))),
      questXp: Math.min(1000000, Math.max(0, Math.trunc(ST.qxp || 0))),
      rankTitle: String(rk.title || "Sunday League").slice(0, 32),
      cardBack: cbk,
      album: albumArr,
      trophies: trophyArr,
      dailyKeys: dailyArr,
    };
  }

  async function signIn() {
    if (!await init()) { toast("Cloud sync is unavailable right now."); return null; }
    try {
      const res = await mod.fAuth.signInWithPopup(auth, provider);
      user = res.user;
      notify();
      await syncProfile(false);
      toast("Signed in as " + safeName(user));
      return user;
    } catch (e) {
      if (e && e.code !== "auth/popup-closed-by-user") toast("Sign-in cancelled or blocked.");
      return null;
    }
  }

  async function signOut() {
    if (!auth || !mod) return;
    await mod.fAuth.signOut(auth);
    user = null;
    notify();
    toast("Signed out — local progress stays on this device.");
  }

  async function syncProfile(silent) {
    if (!await init() || !user || busy) return false;
    if (!user.emailVerified) return false;
    busy = true; notify();
    const { doc, getDoc, setDoc, updateDoc, serverTimestamp } = mod.fDb;
    const pth = "users/" + user.uid;
    try {
      const ref = doc(db, "users", user.uid);
      let snap;
      try {
        snap = await getDoc(ref);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, pth);
      }
      const local = localProfilePayload(user);
      if (snap && snap.exists()) {
        const rem = snap.data() || {};
        // Merge bests upward so local progress is never lost
        ST.g = Math.max(ST.g || 0, rem.games || 0);
        ST.solved = Math.max(ST.solved || 0, rem.solved || 0);
        ST.best = Math.max(ST.best || 0, rem.bestStreak || 0);
        ST.sb = Math.max(ST.sb || 0, rem.soloBest || 0);
        ST.kb = Math.max(ST.kb || 0, rem.krillionBest || 0);
        ST.gb = Math.max(ST.gb || 0, rem.gridBest || 0);
        ST.hlb = Math.max(ST.hlb || 0, rem.holBest || 0);
        ST.brb = Math.max(ST.brb || 0, rem.brBest || 0);
        ST.mxg = Math.max(ST.mxg || 0, rem.mxDone || 0);
        ST.gntb = Math.max(ST.gntb || 0, rem.gauntletBest || 0);
        ST.drfb = Math.max(ST.drfb || 0, rem.draftBest || 0);
        ST.qxp = Math.max(ST.qxp || 0, rem.questXp || 0);
        ST.album = ST.album || {};
        (Array.isArray(rem.album) ? rem.album : []).forEach(n => { if (typeof n === "string" && !ST.album[n]) ST.album[n] = Date.now(); });
        ST.tr = ST.tr || {};
        (Array.isArray(rem.trophies) ? rem.trophies : []).forEach(n => { if (typeof n === "string" && !ST.tr[n]) ST.tr[n] = Date.now(); });
        sv();
        const merged = localProfilePayload(user);
        try {
          await updateDoc(ref, {
            displayName: merged.displayName,
            games: merged.games,
            solved: merged.solved,
            bestStreak: merged.bestStreak,
            soloBest: merged.soloBest,
            krillionBest: merged.krillionBest,
            gridBest: merged.gridBest,
            holBest: merged.holBest,
            brBest: merged.brBest,
            mxDone: merged.mxDone,
            gauntletBest: merged.gauntletBest,
            draftBest: merged.draftBest,
            questXp: merged.questXp,
            rankTitle: merged.rankTitle,
            cardBack: merged.cardBack,
            album: merged.album,
            trophies: merged.trophies,
            dailyKeys: merged.dailyKeys,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, pth);
        }
      } else {
        try {
          await setDoc(ref, Object.assign({}, local, {
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }));
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, pth);
        }
      }
      lastSyncAt = Date.now();
      if (!silent) toast("Progress synced to cloud.");
      return true;
    } catch (e) {
      if (!silent) toast("Cloud sync paused — progress saved locally.");
      return false;
    } finally {
      busy = false; notify();
    }
  }

  async function submitScore(boardId, score) {
    if (!await init() || !user || !user.emailVerified) return false;
    const cleanBoard = String(boardId || "").replace(/[^a-zA-Z0-9_\-]/g, "").slice(0, 64);
    const val = Math.max(0, Math.trunc(Number(score) || 0));
    if (!cleanBoard || val <= 0) return false;
    const maxCap = /^kr-/.test(cleanBoard) ? 700
      : /^gauntlet-/.test(cleanBoard) ? 500
      : /^timeline-/.test(cleanBoard) ? 500
      : (/^connect-/.test(cleanBoard) || cleanBoard === "br-best" || cleanBoard === "draft-best") ? 100
      : cleanBoard === "grid-best" ? 9
      : 50000;
    const capped = Math.min(maxCap, val);
    const { doc, getDoc, setDoc, updateDoc, serverTimestamp } = mod.fDb;
    const pth = "leaderboards/" + cleanBoard + "/entries/" + user.uid;
    try {
      const ref = doc(db, "leaderboards", cleanBoard, "entries", user.uid);
      let snap;
      try {
        snap = await getDoc(ref);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, pth);
      }
      const rk = typeof rankInfo === "function" ? rankInfo() : { title: "Sunday League" };
      if (snap && snap.exists()) {
        const cur = snap.data() || {};
        if (capped < (cur.score || 0)) return true; // Keep higher score, skip write
        await updateDoc(ref, {
          displayName: safeName(user).slice(0, 24),
          score: capped,
          rankTitle: String(rk.title || "Sunday League").slice(0, 32),
          updatedAt: serverTimestamp(),
        }).catch(err => handleFirestoreError(err, OperationType.UPDATE, pth));
      } else {
        await setDoc(ref, {
          uid: user.uid,
          boardId: cleanBoard,
          displayName: safeName(user).slice(0, 24),
          score: capped,
          rankTitle: String(rk.title || "Sunday League").slice(0, 32),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(err => handleFirestoreError(err, OperationType.CREATE, pth));
      }
      return true;
    } catch {
      return false;
    }
  }

  async function fetchBoard(boardId) {
    if (!await init()) return { ok: false, rows: [], err: "Cloud unavailable." };
    const cleanBoard = String(boardId || "").replace(/[^a-zA-Z0-9_\-]/g, "").slice(0, 64);
    const { collection, query, where, orderBy, limit, getDocs } = mod.fDb;
    const pth = "leaderboards/" + cleanBoard + "/entries";
    try {
      const q = query(
        collection(db, "leaderboards", cleanBoard, "entries"),
        where("boardId", "==", cleanBoard),
        where("score", ">=", 0),
        orderBy("score", "desc"),
        limit(25),
      );
      const snap = await getDocs(q);
      const rows = snap.docs.map(d => d.data());
      return { ok: true, rows };
    } catch (err) {
      // Fallback if composite index is still building: scoped query + client sort
      try {
        const q2 = query(
          collection(db, "leaderboards", cleanBoard, "entries"),
          where("boardId", "==", cleanBoard),
          limit(50),
        );
        const snap2 = await getDocs(q2);
        const rows2 = snap2.docs.map(d => d.data()).sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 25);
        return { ok: true, rows: rows2 };
      } catch (e2) {
        try { handleFirestoreError(e2, OperationType.LIST, pth); } catch {}
        return { ok: false, rows: [], err: "Could not load leaderboard right now." };
      }
    }
  }

  function isoWeekKey(d) {
    const dt = d ? new Date(d) : new Date();
    const t = new Date(Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const yrStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    const wk = Math.ceil((((t - yrStart) / 86400000) + 1) / 7);
    return t.getUTCFullYear() + "-W" + String(wk).padStart(2, "0");
  }

  function genLeagueCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "";
    for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function cacheLeague(id, name, code) {
    ST.lgs = Array.isArray(ST.lgs) ? ST.lgs.filter(x => x && x.id !== id) : [];
    ST.lgs.unshift({ id, name: String(name || "").slice(0, 40), code: String(code || "").slice(0, 6) });
    ST.lgs = ST.lgs.slice(0, 12);
    sv();
  }

  function uncacheLeague(id) {
    ST.lgs = Array.isArray(ST.lgs) ? ST.lgs.filter(x => x && x.id !== id) : [];
    sv();
  }

  async function createLeague(rawName) {
    if (!await init() || !user || !user.emailVerified) return { ok: false, err: "Sign in with Google first." };
    const name = String(rawName || "").replace(/[^\w\s.\-'&]/g, "").trim().slice(0, 40);
    if (name.length < 2) return { ok: false, err: "League name must be at least 2 characters." };
    const { doc, writeBatch, serverTimestamp } = mod.fDb;
    const code = genLeagueCode();
    const leagueId = "lg_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    const weekKey = isoWeekKey();
    const rk = typeof rankInfo === "function" ? rankInfo() : { title: "Sunday League" };
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, "leagues", leagueId), {
        leagueId,
        name,
        code,
        ownerUid: user.uid,
        weekKey,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, "leagues", leagueId, "members", user.uid), {
        uid: user.uid,
        displayName: safeName(user).slice(0, 24),
        rankTitle: String(rk.title || "Sunday League").slice(0, 32),
        joinedAt: serverTimestamp(),
      });
      batch.set(doc(db, "leagueCodes", code), {
        code,
        leagueId,
        name,
        ownerUid: user.uid,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      cacheLeague(leagueId, name, code);
      await postLeagueScoreTo(leagueId, weekKey);
      await postLeagueScoreTo(leagueId, "ALL");
      return { ok: true, id: leagueId, name, code, weekKey };
    } catch (err) {
      try { handleFirestoreError(err, OperationType.WRITE, "leagues/" + leagueId); } catch {}
      return { ok: false, err: "Could not create league right now." };
    }
  }

  async function joinLeague(rawCode) {
    if (!await init() || !user || !user.emailVerified) return { ok: false, err: "Sign in with Google first." };
    const code = String(rawCode || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    if (code.length !== 6) return { ok: false, err: "Enter a 6-character invite code." };
    const { doc, getDoc, setDoc, serverTimestamp } = mod.fDb;
    try {
      const snap = await getDoc(doc(db, "leagueCodes", code));
      if (!snap.exists()) return { ok: false, err: "No league found with code " + code + "." };
      const info = snap.data();
      const rk = typeof rankInfo === "function" ? rankInfo() : { title: "Sunday League" };
      await setDoc(doc(db, "leagues", info.leagueId, "members", user.uid), {
        uid: user.uid,
        displayName: safeName(user).slice(0, 24),
        rankTitle: String(rk.title || "Sunday League").slice(0, 32),
        joinedAt: serverTimestamp(),
      });
      cacheLeague(info.leagueId, info.name, code);
      await postLeagueScoreTo(info.leagueId, isoWeekKey());
      await postLeagueScoreTo(info.leagueId, "ALL");
      return { ok: true, id: info.leagueId, name: info.name, code };
    } catch (err) {
      try { handleFirestoreError(err, OperationType.WRITE, "leagueCodes/" + code); } catch {}
      return { ok: false, err: "Could not join that league right now." };
    }
  }

  async function postLeagueScoreTo(leagueId, weekKey, delta) {
    if (!await init() || !user || !user.emailVerified || !leagueId) return false;
    const wk = weekKey === "ALL" ? "ALL" : isoWeekKey();
    const entryId = wk + "_" + user.uid;
    const { doc, getDoc, setDoc, updateDoc, serverTimestamp } = mod.fDb;
    const ref = doc(db, "leagues", leagueId, "scores", entryId);
    const rk = typeof rankInfo === "function" ? rankInfo() : { title: "Sunday League" };
    const dn = safeName(user).slice(0, 24);
    const rt = String(rk.title || "Sunday League").slice(0, 32);
    const d = delta || {};
    try {
      const snap = await getDoc(ref);
      const base = snap.exists() ? snap.data() : { gauntlet: 0, krillion: 0, draft: 0, solo: 0, connect: 0, timeline: 0 };
      const isAll = wk === "ALL";
      const gauntlet = Math.min(500, Math.max(base.gauntlet || 0, Math.trunc(d.gauntlet || (isAll ? (ST.gntb || 0) : 0))));
      const krillion = Math.min(700, Math.max(base.krillion || 0, Math.trunc(d.krillion || (isAll ? (ST.kb || 0) : 0))));
      const draft = Math.min(100, Math.max(base.draft || 0, Math.trunc(d.draft || (isAll ? (ST.drfb || 0) : 0))));
      const solo = Math.min(50000, Math.max(base.solo || 0, Math.trunc(d.solo || (isAll ? (ST.sb || 0) : 0))));
      const connect = Math.min(100, Math.max(base.connect || 0, Math.trunc(d.connect || (isAll ? (ST.cnb || 0) : 0))));
      const timeline = Math.min(500, Math.max(base.timeline || 0, Math.trunc(d.timeline || (isAll ? (ST.tlb || 0) : 0))));
      const total = Math.min(65000, gauntlet + krillion + draft * 5 + connect * 2 + timeline + Math.min(5000, solo * 2));
      if (snap.exists()) {
        await updateDoc(ref, { displayName: dn, rankTitle: rt, gauntlet, krillion, draft, solo, connect, timeline, total, updatedAt: serverTimestamp() });
      } else {
        await setDoc(ref, { uid: user.uid, weekKey: wk, displayName: dn, rankTitle: rt, gauntlet, krillion, draft, solo, connect, timeline, total, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      return true;
    } catch {
      return false;
    }
  }

  async function postLeagueScores(delta) {
    if (!await init() || !user || !user.emailVerified) return;
    const list = Array.isArray(ST.lgs) ? ST.lgs.slice(0, 8) : [];
    const wk = isoWeekKey();
    for (const lg of list) {
      if (!lg || !lg.id) continue;
      await postLeagueScoreTo(lg.id, wk, delta);
      await postLeagueScoreTo(lg.id, "ALL", delta);
    }
  }

  async function loadLeague(leagueId, windowMode) {
    if (!await init() || !user) return { ok: false, err: "Sign in to view Friend Leagues." };
    const { doc, getDoc, collection, query, where, limit, getDocs } = mod.fDb;
    const wk = windowMode === "all" ? "ALL" : isoWeekKey();
    try {
      const lSnap = await getDoc(doc(db, "leagues", leagueId));
      if (!lSnap.exists()) { uncacheLeague(leagueId); return { ok: false, err: "This league no longer exists." }; }
      const league = lSnap.data();
      const [mSnap, sSnap] = await Promise.all([
        getDocs(query(collection(db, "leagues", leagueId, "members"), limit(50))),
        getDocs(query(collection(db, "leagues", leagueId, "scores"), where("weekKey", "==", wk), limit(50))),
      ]);
      const members = mSnap.docs.map(d => d.data());
      const scores = sSnap.docs.map(d => d.data()).sort((a, b) => (b.total || 0) - (a.total || 0));
      cacheLeague(leagueId, league.name, league.code);
      return { ok: true, league, members, scores, weekKey: wk };
    } catch (err) {
      try { handleFirestoreError(err, OperationType.GET, "leagues/" + leagueId); } catch {}
      return { ok: false, err: "Could not load league standings (you may no longer be a member)." };
    }
  }

  async function leaveLeague(leagueId) {
    if (!await init() || !user) return false;
    const { doc, deleteDoc } = mod.fDb;
    try {
      await deleteDoc(doc(db, "leagues", leagueId, "members", user.uid));
      uncacheLeague(leagueId);
      return true;
    } catch { return false; }
  }

  async function removeMember(leagueId, targetUid) {
    if (!await init() || !user || !targetUid) return false;
    const { doc, deleteDoc } = mod.fDb;
    try {
      await deleteDoc(doc(db, "leagues", leagueId, "members", targetUid));
      return true;
    } catch { return false; }
  }

  async function regenerateCode(leagueId, oldCode, name) {
    if (!await init() || !user || !user.emailVerified) return { ok: false, err: "Sign in first." };
    const { doc, writeBatch, serverTimestamp } = mod.fDb;
    const nextCode = genLeagueCode();
    try {
      const batch = writeBatch(db);
      if (oldCode) batch.delete(doc(db, "leagueCodes", oldCode));
      batch.set(doc(db, "leagueCodes", nextCode), {
        code: nextCode,
        leagueId,
        name: String(name || "League").slice(0, 40),
        ownerUid: user.uid,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, "leagues", leagueId), {
        code: nextCode,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      cacheLeague(leagueId, name, nextCode);
      return { ok: true, code: nextCode };
    } catch {
      return { ok: false, err: "Could not regenerate invite code." };
    }
  }

  const CH_MODES = { cn: 100, tl: 500, drf: 100, gnt: 500, kr: 700 };

  async function loadChallenges(leagueId) {
    if (!await init() || !user || !leagueId) return { ok: false, items: [], err: "Sign in to view challenges." };
    const { collection, query, limit, getDocs } = mod.fDb;
    const pth = "leagues/" + leagueId + "/challenges";
    try {
      const snap = await getDocs(query(collection(db, "leagues", leagueId, "challenges"), limit(30)));
      const items = snap.docs.map(d => d.data()).sort((a, b) => {
        const at = a.createdAt && a.createdAt.toMillis ? a.createdAt.toMillis() : 0;
        const bt = b.createdAt && b.createdAt.toMillis ? b.createdAt.toMillis() : 0;
        return bt - at;
      });
      return { ok: true, items };
    } catch (err) {
      try { handleFirestoreError(err, OperationType.LIST, pth); } catch {}
      return { ok: false, items: [], err: "Could not load challenges." };
    }
  }

  async function createChallenge(leagueId, mode, seedCode, rawTitle, creatorScore) {
    if (!await init() || !user || !user.emailVerified) return { ok: false, err: "Sign in with Google first." };
    if (!leagueId || !Object.prototype.hasOwnProperty.call(CH_MODES, mode)) return { ok: false, err: "Invalid challenge mode." };
    const code = String(seedCode || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
    if (code.length < 4) return { ok: false, err: "Invalid challenge seed." };
    const maxS = CH_MODES[mode];
    const score = Math.min(maxS, Math.max(0, Math.trunc(Number(creatorScore) || 0)));
    const title = String(rawTitle || "").replace(/[^\w\s.\-'×:!?]/g, "").trim().slice(0, 48) || "Head-to-Head Challenge";
    const { doc, setDoc, serverTimestamp } = mod.fDb;
    const challengeId = "ch_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
    const pth = "leagues/" + leagueId + "/challenges/" + challengeId;
    try {
      await setDoc(doc(db, "leagues", leagueId, "challenges", challengeId), {
        challengeId,
        leagueId,
        mode,
        seedCode: code,
        title,
        creatorUid: user.uid,
        creatorName: safeName(user).slice(0, 24),
        creatorScore: score,
        opponentUid: "",
        opponentName: "",
        opponentScore: 0,
        winnerUid: "",
        status: "open",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { ok: true, id: challengeId };
    } catch (err) {
      try { handleFirestoreError(err, OperationType.CREATE, pth); } catch {}
      return { ok: false, err: "Could not create challenge right now." };
    }
  }

  async function acceptChallenge(leagueId, challenge, opponentScore) {
    if (!await init() || !user || !user.emailVerified) return { ok: false, err: "Sign in with Google first." };
    if (!leagueId || !challenge || !challenge.challengeId) return { ok: false, err: "Invalid challenge." };
    if (challenge.creatorUid === user.uid) return { ok: false, err: "You cannot accept your own challenge." };
    const maxS = CH_MODES[challenge.mode] || 500;
    const opp = Math.min(maxS, Math.max(0, Math.trunc(Number(opponentScore) || 0)));
    const creatorS = Math.trunc(Number(challenge.creatorScore) || 0);
    const winnerUid = opp > creatorS ? user.uid : opp < creatorS ? challenge.creatorUid : "tie";
    const { doc, updateDoc, serverTimestamp } = mod.fDb;
    const pth = "leagues/" + leagueId + "/challenges/" + challenge.challengeId;
    try {
      await updateDoc(doc(db, "leagues", leagueId, "challenges", challenge.challengeId), {
        opponentUid: user.uid,
        opponentName: safeName(user).slice(0, 24),
        opponentScore: opp,
        winnerUid,
        status: "done",
        updatedAt: serverTimestamp(),
      });
      return { ok: true, winnerUid, opponentScore: opp };
    } catch (err) {
      try { handleFirestoreError(err, OperationType.UPDATE, pth); } catch {}
      return { ok: false, err: "Could not submit challenge score." };
    }
  }

  async function deleteChallenge(leagueId, challengeId) {
    if (!await init() || !user || !leagueId || !challengeId) return false;
    const { doc, deleteDoc } = mod.fDb;
    try {
      await deleteDoc(doc(db, "leagues", leagueId, "challenges", challengeId));
      return true;
    } catch { return false; }
  }

  return {
    init,
    signIn,
    signOut,
    syncProfile,
    submitScore,
    fetchBoard,
    isoWeekKey,
    createLeague,
    joinLeague,
    postLeagueScores,
    loadLeague,
    leaveLeague,
    removeMember,
    regenerateCode,
    loadChallenges,
    createChallenge,
    acceptChallenge,
    deleteChallenge,
    getUser: () => user,
    isReady: () => ready,
    isBusy: () => busy,
    onChange: fn => { listeners.add(fn); return () => listeners.delete(fn); },
  };
})();
window.YKBCloud = YKBCloud;
