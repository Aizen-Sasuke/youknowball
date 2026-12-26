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
    const albumArr = Object.keys(ST.album || {}).slice(0, 400);
    const dailySet = new Set([...Object.keys(ST.daily || {}), ...Object.keys(ST.wd || {}), ...Object.keys(ST.kdaily || {})]);
    const dailyArr = [...dailySet].sort().slice(-366);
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
      questXp: Math.min(1000000, Math.max(0, Math.trunc(ST.qxp || 0))),
      rankTitle: String(rk.title || "Sunday League").slice(0, 32),
      album: albumArr,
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
        ST.qxp = Math.max(ST.qxp || 0, rem.questXp || 0);
        ST.album = ST.album || {};
        (Array.isArray(rem.album) ? rem.album : []).forEach(n => { if (typeof n === "string" && !ST.album[n]) ST.album[n] = Date.now(); });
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
            questXp: merged.questXp,
            rankTitle: merged.rankTitle,
            album: merged.album,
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
    const maxCap = /^kr-/.test(cleanBoard) ? 700 : cleanBoard === "br-best" ? 100 : cleanBoard === "grid-best" ? 9 : 50000;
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

  return {
    init,
    signIn,
    signOut,
    syncProfile,
    submitScore,
    fetchBoard,
    getUser: () => user,
    isReady: () => ready,
    isBusy: () => busy,
    onChange: fn => { listeners.add(fn); return () => listeners.delete(fn); },
  };
})();
window.YKBCloud = YKBCloud;
