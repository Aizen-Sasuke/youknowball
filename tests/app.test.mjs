import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import net from "node:net";
import http from "node:http";
import zlib from "node:zlib";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function makeElement(tag = "div") {
  const attrs = new Map();
  const classes = new Set();
  return {
    tagName: tag.toUpperCase(),
    id: "",
    innerHTML: "",
    textContent: "",
    value: "",
    hidden: false,
    disabled: false,
    open: false,
    checked: false,
    dataset: {},
    style: { setProperty() {}, removeProperty() {} },
    classList: {
      add(...xs) { xs.forEach(x => classes.add(x)); },
      remove(...xs) { xs.forEach(x => classes.delete(x)); },
      toggle(x, force) {
        if (force === undefined) {
          if (classes.has(x)) { classes.delete(x); return false; }
          classes.add(x); return true;
        }
        if (force) classes.add(x); else classes.delete(x);
        return !!force;
      },
      contains(x) { return classes.has(x); },
    },
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.get(k) ?? null; },
    removeAttribute(k) { attrs.delete(k); },
    addEventListener() {},
    removeEventListener() {},
    appendChild() {},
    removeChild() {},
    focus() {},
    click() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    closest() { return null; },
    getBoundingClientRect() { return { top: 0, left: 0, width: 0, height: 0 }; },
    parentNode: null,
  };
}

const APP_SCRIPTS = [
  "js/data.js",
  "js/fx.js",
  "js/krillion-data.js",
  "js/core.js",
  "js/ui.js",
  "js/classic.js",
  "js/online.js",
  "js/krillion.js",
  "js/wordle-grid.js",
  "js/app.js",
];

function loadAppContext(scripts = APP_SCRIPTS) {
  const elements = new Map();
  const getEl = (id) => {
    if (!elements.has(id)) {
      const el = makeElement();
      el.id = id;
      elements.set(id, el);
    }
    return elements.get(id);
  };
  const store = new Map();
  const storage = {
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(k, String(v)); },
    removeItem(k) { store.delete(k); },
  };
  const doc = {
    documentElement: makeElement("html"),
    head: makeElement("head"),
    body: makeElement("body"),
    visibilityState: "visible",
    getElementById: getEl,
    querySelector() { return null; },
    querySelectorAll() { return []; },
    createElement: makeElement,
    addEventListener() {},
  };
  const win = {
    document: doc,
    localStorage: storage,
    sessionStorage: storage,
    location: { origin: "http://127.0.0.1:3000", pathname: "/", search: "", href: "http://127.0.0.1:3000/" },
    history: { replaceState() {}, pushState() {} },
    navigator: { vibrate() { return false; } },
    matchMedia() { return { matches: false, addEventListener() {} }; },
    addEventListener() {},
    removeEventListener() {},
    requestAnimationFrame() { return 0; },
    setTimeout() { return 0; },
    clearTimeout() {},
    setInterval() { return 0; },
    clearInterval() {},
    scrollTo() {},
    innerWidth: 1280,
    innerHeight: 800,
    YKB_CONFIG: {},
    URLSearchParams,
    Date,
    Math,
    JSON,
    Map,
    Set,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    Promise,
    console,
    parseInt,
    parseFloat,
    isFinite,
    isNaN,
    encodeURIComponent,
    decodeURIComponent,
  };
  win.window = win;
  win.self = win;

  const ctx = vm.createContext(win);
  for (const rel of scripts) {
    const code = fs.readFileSync(path.join(ROOT, rel), "utf8");
    vm.runInContext(code, ctx, { filename: rel });
  }
  return ctx;
}

const ctx = loadAppContext();

test("index.html boot scripts and LAZY mode scripts match sw.js caches and version", () => {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const xvMatch = /const\s+XV\s*=\s*"(\d+)"/.exec(sw);
  assert.ok(xvMatch, "sw.js must define XV version");
  const xv = xvMatch[1];

  const verBadge = /<span[^>]+id="ver"[^>]*>v(\d+)<\/span>/.exec(html);
  assert.ok(verBadge, "index.html must include version badge");
  assert.equal(verBadge[1], xv, "index.html version badge must match sw.js XV");

  const shellBlock = /const\s+SHELL\s*=\s*\[([\s\S]*?)\];/.exec(sw);
  const optBlock = /const\s+OPTIONAL_SHELL\s*=\s*\[([\s\S]*?)\];/.exec(sw);
  assert.ok(shellBlock && optBlock, "sw.js must define SHELL and OPTIONAL_SHELL");

  const scripts = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m => m[1]);
  assert.equal(scripts.length, 7, "expected slim boot script list (no eager optional modes)");
  for (const src of scripts) {
    const [rel, query] = src.split("?");
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `missing script file: ${rel}`);
    if (query) {
      assert.equal(query, `v=${xv}`, `script ${src} version must match v=${xv}`);
      assert.ok(shellBlock[1].includes(`"${rel}?v=" + XV`), `sw.js SHELL must precache ${rel}?v=${xv}`);
    } else {
      assert.ok(shellBlock[1].includes(`"${rel}"`), `sw.js SHELL must precache ${rel}`);
    }
  }

  const lazyMap = vm.runInContext("LAZY", ctx);
  for (const files of Object.values(lazyMap)) {
    for (const rel of files) {
      assert.ok(fs.existsSync(path.join(ROOT, rel)), `missing lazy script file: ${rel}`);
      assert.ok(optBlock[1].includes(`"${rel}?v=" + XV`), `sw.js OPTIONAL_SHELL must warm ${rel}?v=${xv}`);
    }
  }
});

test("esc escapes HTML special characters", () => {
  const esc = vm.runInContext("esc", ctx);
  assert.equal(esc('<img src="x" onerror="1">&'), "&lt;img src=&quot;x&quot; onerror=&quot;1&quot;&gt;&amp;");
  assert.equal(esc(null), "");
});

test("spl splits words and escapes character content", () => {
  const spl = vm.runInContext("spl", ctx);
  const out = spl("<A> B");
  assert.match(out, /&lt;/);
  assert.match(out, /&gt;/);
  assert.doesNotMatch(out, /<A>/);
});

test("norm, knorm, and lev normalize and enforce input length cap", () => {
  const { norm, knorm, lev, MAX_IN } = vm.runInContext("({ norm, knorm, lev, MAX_IN })", ctx);
  assert.equal(MAX_IN, 64);
  assert.equal(norm("  Mbappé!  "), "mbappe");
  assert.equal(knorm("CR7 — Real Madrid"), "cr7 real madrid");
  const longA = "a".repeat(200);
  const longB = "a".repeat(64) + "b".repeat(136);
  assert.equal(norm(longA).length, 64);
  assert.equal(knorm(longA).length, 64);
  assert.equal(lev(longA, longB), 0);
  assert.equal(lev("kitten", "sitting"), 3);
});

test("safeAssign strips prototype-pollution keys", () => {
  const safeAssign = vm.runInContext("safeAssign", ctx);
  const parsed = JSON.parse('{"ok":1,"__proto__":{"polluted":true},"constructor":{"bad":1},"prototype":{"bad":2}}');
  const dst = safeAssign({}, parsed);
  assert.equal(dst.ok, 1);
  assert.equal({}.polluted, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(dst, "__proto__"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(dst, "constructor"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(dst, "prototype"), false);
});

test("pubId hashes private player ids deterministically without exposing them", () => {
  const pubId = vm.runInContext("pubId", ctx);
  const raw = "secret-tab-id-1234";
  const out = pubId(raw);
  assert.match(out, /^p[0-9a-z]+$/);
  assert.equal(out, pubId(raw));
  assert.notEqual(out, raw);
  assert.notEqual(out, pubId("other-tab-id-5678"));
});

test("inPool filters everyone, star/legend, league, nation, and birth decade", () => {
  const inPool = vm.runInContext("inPool", ctx);
  const player = { r: 0, lg: "PL", nat: "England", yr: 1998 };
  assert.equal(inPool(player, "x"), true);
  assert.equal(inPool(player, "0"), true);
  assert.equal(inPool(player, "1"), false);
  assert.equal(inPool(player, "PL"), true);
  assert.equal(inPool(player, "LL"), false);
  assert.equal(inPool(player, "n:England"), true);
  assert.equal(inPool(player, "n:Brazil"), false);
  assert.equal(inPool(player, "y:1990"), true);
  assert.equal(inPool(player, "y:1980"), false);
});

test("wcmp produces expected league labels and birth year hints", () => {
  const wcmp = vm.runInContext("wcmp", ctx);
  const guess = { lg: "PL", nat: "England", pos: "Forward", cl: "Arsenal, Chelsea", yr: 1995 };
  const target = { lg: "PL", nat: "France", pos: "Forward", cl: "Chelsea, Real Madrid", yr: 1998 };
  const cells = wcmp(guess, target);
  assert.equal(cells[0].l, "Premier League");
  assert.equal(cells[0].s, "ok");
  assert.equal(cells[1].s, "no");
  assert.equal(cells[2].s, "ok");
  assert.equal(cells[3].l, "Shared club");
  assert.equal(cells[3].s, "ok");
  assert.equal(cells[4].s, "mid");
  assert.match(cells[4].l, /1995/);
});

test("krMatchAll handles exact, core, shortform, typo, and caches prompt index", () => {
  const krMatchAll = vm.runInContext("krMatchAll", ctx);
  const prompt = {
    id: "test-1",
    a: [
      ["Chelsea F.C.", 10, "Blues"],
      ["Manchester United F.C.", 15, ""],
      ["Real Madrid Club de Fútbol", 10, ""],
    ],
  };
  assert.deepEqual(Array.from(krMatchAll(prompt, "Chelsea")), [0]);
  assert.ok(prompt._idx instanceof ctx.Map);
  const idxRef = prompt._idx;
  assert.deepEqual(Array.from(krMatchAll(prompt, "Blues")), [0]);
  assert.deepEqual(Array.from(krMatchAll(prompt, "Man Utd")), [1]);
  assert.deepEqual(Array.from(krMatchAll(prompt, "Chelsa")), [0]);
  assert.equal(prompt._idx, idxRef);
});

async function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      srv.close(() => resolve(addr.port));
    });
  });
}

async function waitForHealth(baseUrl, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/healthz`);
      if (res.ok) return;
    } catch {
      // Server still starting
    }
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error("Timed out waiting for server /healthz");
}

test("server.js serves public assets with security headers and blocks private files", async (t) => {
  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port) },
    stdio: "ignore",
  });
  t.after(() => {
    child.kill("SIGTERM");
  });

  await waitForHealth(baseUrl);

  const health = await fetch(`${baseUrl}/healthz`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true });

  const home = await fetch(`${baseUrl}/`, { headers: { "Accept-Encoding": "gzip" } });
  assert.equal(home.status, 200);
  assert.equal(home.headers.get("x-content-type-options"), "nosniff");
  assert.equal(home.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
  assert.ok(home.headers.get("permissions-policy"));
  assert.ok(home.headers.get("content-security-policy"));
  assert.equal(home.headers.get("x-powered-by"), null);
  assert.equal(home.headers.get("cache-control"), "no-cache");
  assert.match(home.headers.get("vary") || "", /accept-encoding/i);
  assert.equal(home.headers.get("content-encoding"), "gzip");

  const coreBr = await fetch(`${baseUrl}/js/core.js?v=74`, { headers: { "Accept-Encoding": "br, gzip" } });
  assert.equal(coreBr.status, 200);
  assert.equal(coreBr.headers.get("content-encoding"), "br");
  assert.equal(coreBr.headers.get("cache-control"), "public, max-age=31536000, immutable");
  const coreText = await coreBr.text();
  assert.match(coreText, /runLazy/);

  const font = await fetch(`${baseUrl}/css/fonts/anton-400-latin.woff2`);
  assert.equal(font.status, 200);
  assert.equal(font.headers.get("cache-control"), "public, max-age=31536000, immutable");

  const videoRange = await fetch(`${baseUrl}/media/krillion/youknowball-tap-in.mp4`, {
    headers: { "Range": "bytes=0-1023", "Accept-Encoding": "br, gzip" },
  });
  assert.equal(videoRange.status, 206);
  assert.equal(videoRange.headers.get("content-encoding"), null);

  const manifest = await fetch(`${baseUrl}/manifest.webmanifest`);
  assert.equal(manifest.status, 200);
  assert.match(manifest.headers.get("content-type") || "", /application\/manifest\+json/);

  const sw = await fetch(`${baseUrl}/sw.js`);
  assert.equal(sw.status, 200);
  assert.equal(sw.headers.get("cache-control"), "no-cache");

  const pkg = await fetch(`${baseUrl}/package.json`);
  assert.equal(pkg.status, 404);

  const srvFile = await fetch(`${baseUrl}/server.js`);
  assert.equal(srvFile.status, 404);

  // Raw node:http checks for byte-exact Brotli/Gzip parity, HEAD, and <1KB uncompressed headers.
  const rawGet = (urlPath, opts = {}) => new Promise((resolve, reject) => {
    const req = http.request(`${baseUrl}${urlPath}`, opts, res => {
      const chunks = [];
      res.on("data", c => chunks.push(c));
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on("error", reject);
    req.end();
  });

  for (const rel of ["js/core.js", "js/data.js", "js/krillion-data.js"]) {
    const diskBuf = fs.readFileSync(path.join(ROOT, rel));
    const brRaw = await rawGet(`/${rel}?v=74`, { headers: { "Accept-Encoding": "br" } });
    assert.equal(brRaw.status, 200);
    assert.equal(brRaw.headers["content-encoding"], "br");
    assert.match(brRaw.headers["vary"] || "", /accept-encoding/i);
    assert.ok(zlib.brotliDecompressSync(brRaw.body).equals(diskBuf), `${rel} brotli output must match disk bytes exactly`);

    const gzRaw = await rawGet(`/${rel}?v=74`, { headers: { "Accept-Encoding": "gzip" } });
    assert.equal(gzRaw.status, 200);
    assert.equal(gzRaw.headers["content-encoding"], "gzip");
    assert.match(gzRaw.headers["vary"] || "", /accept-encoding/i);
    assert.ok(zlib.gunzipSync(gzRaw.body).equals(diskBuf), `${rel} gzip output must match disk bytes exactly`);
  }

  const headRes = await rawGet("/js/core.js?v=74", { method: "HEAD", headers: { "Accept-Encoding": "br, gzip" } });
  assert.equal(headRes.status, 200);
  assert.equal(headRes.headers["content-encoding"], undefined);
  assert.equal(headRes.body.length, 0);

  const tinyRes = await rawGet("/healthz", { headers: { "Accept-Encoding": "br, gzip" } });
  assert.equal(tinyRes.status, 200);
  assert.equal(tinyRes.headers["content-encoding"], undefined);
  assert.equal(tinyRes.headers["vary"], undefined);
});

test("setTheme keeps #tg, #ktheme, aria attributes, and getCpal aligned with dark mode state", () => {
  const c = loadAppContext();
  const tg = c.document.getElementById("tg");
  const tgl = c.document.getElementById("tgl");
  const kt = c.document.getElementById("ktheme");

  assert.equal(c.document.documentElement.dataset.theme, "dark", "fresh context should default to dark futuristic theme");
  assert.equal(vm.runInContext("getCpal().bg", c), "#060B18");

  c.setTheme(true, false);
  assert.equal(c.document.documentElement.dataset.theme, "light");
  assert.equal(tg.getAttribute("aria-pressed"), "false");
  assert.equal(tg.getAttribute("aria-label"), "Switch to dark theme");
  assert.equal(tgl.textContent, "Dark");
  assert.equal(kt.getAttribute("aria-pressed"), "false");
  assert.equal(kt.getAttribute("aria-label"), "Switch to dark theme");
  assert.equal(kt.textContent, "Dark");
  assert.equal(vm.runInContext("getCpal().bg", c), "#F3E7CF");

  c.setTheme(false, false);
  assert.equal(c.document.documentElement.dataset.theme, "dark");
  assert.equal(tg.getAttribute("aria-pressed"), "true");
  assert.equal(tg.getAttribute("aria-label"), "Switch to light theme");
  assert.equal(tgl.textContent, "Light");
  assert.equal(kt.getAttribute("aria-pressed"), "true");
  assert.equal(kt.getAttribute("aria-label"), "Switch to light theme");
  assert.equal(kt.textContent, "Light");
  assert.equal(vm.runInContext("getCpal().bg", c), "#060B18");
});

test("runLazy skips post() on loading card and runs it once after async mode load completes", async () => {
  const c = loadAppContext(["js/data.js", "js/fx.js", "js/core.js", "js/ui.js", "js/classic.js", "js/app.js"]);
  let resolveMode;
  let fnCalls = 0;
  c.modeReady = () => new Promise(res => { resolveMode = res; });
  const before = c.post.n || 0;

  c.runLazy("kr", () => { fnCalls++; }, true);
  c.post(); // simulate draw()/setup() calling post() while loading card is shown
  assert.equal(fnCalls, 0);
  assert.equal(c.post.n || 0, before, "real post() must be skipped while lazy mode is still loading");
  assert.match(c.document.getElementById("app").innerHTML, /Loading/);

  resolveMode(true);
  await new Promise(r => setTimeout(r, 0));
  assert.equal(fnCalls, 1);
  assert.equal(c.post.n || 0, before + 1, "real post() must run exactly once after lazy mode renders");
});

test("Classic, Solo, Daily, Wordle, Grid, and Krillion gameplay state transitions work", () => {
  const c = loadAppContext();

  // Classic round goal + miss + next
  vm.runInContext('cfg.names = ["Alice", "Bob"]; cfg.R = 5; cfg.pool = "x"; cfg.pen = true; cfg.gmo = "turns"; start("c");', c);
  assert.equal(vm.runInContext("S.ph", c), "play");
  assert.equal(vm.runInContext("S.deck.length", c), 5);
  vm.runInContext("classicGoal()", c);
  assert.equal(vm.runInContext("S.done", c), true);
  assert.ok(vm.runInContext("S.pl[0].s", c) > 0);
  vm.runInContext("next()", c);
  assert.equal(vm.runInContext("S.i", c), 1);
  assert.equal(vm.runInContext("S.done", c), false);

  // Solo 3 strikes ends endless run
  vm.runInContext('cfg.sr = 99; start("s");', c);
  assert.equal(vm.runInContext("S.solo.endless", c), true);
  for (let i = 0; i < 3; i++) {
    vm.runInContext("S.sh = 5; classicMiss(true, false); next();", c);
  }
  assert.equal(vm.runInContext("S.ph", c), "end");

  // Daily uses deterministic seeded deck
  vm.runInContext('start("d", "2026-01-15");', c);
  const deckA = vm.runInContext("S.deck.map(p => p.n)", c);
  vm.runInContext('start("d", "2026-01-15");', c);
  const deckB = vm.runInContext("S.deck.map(p => p.n)", c);
  assert.deepEqual(Array.from(deckA), Array.from(deckB));

  // Wordle exact match wins
  vm.runInContext('wordleStart(null, true);', c);
  const target = vm.runInContext("WS.t", c);
  c.wordlePlay(target);
  assert.equal(vm.runInContext("WS.won", c), true);
  assert.equal(vm.runInContext("WS.done", c), true);

  // Grid rejects duplicate players and accepts valid match
  vm.runInContext('cfg.gd = "e"; cfg.pool = "x"; gridStart();', c);
  const match = vm.runInContext(
    'P.find(p => p.cl.split(", ").includes(GS.rows[0]) && p.nat === GS.cols[0])',
    c
  );
  assert.ok(match, "expected at least one player matching cell (0,0)");
  c.gridPlay(match);
  assert.equal(vm.runInContext("GS.f[0] && GS.f[0].n", c), match.n);
  const usedBefore = vm.runInContext("GS.used.length", c);
  c.gridPlay(match);
  assert.equal(vm.runInContext("GS.used.length", c), usedBefore);

  // Krillion match scoring
  const prompt = vm.runInContext('({ id: "ktest", a: [["Arsenal F.C.", 25, "Gunners"]] })', c);
  assert.deepEqual(Array.from(c.krMatchAll(prompt, "Gunners")), [0]);
});

test("online.js cleanSnap sanitizes malformed snapshots and olLeave cancels pending retry timers", () => {
  const timers = new Map();
  let nextTimerId = 1;
  const c = loadAppContext();
  c.setTimeout = (fn) => { const id = nextTimerId++; timers.set(id, fn); return id; };
  c.clearTimeout = (id) => { timers.delete(id); };

  const cleanSnap = vm.runInContext("cleanSnap", c);
  assert.equal(cleanSnap(null), null);
  assert.equal(cleanSnap([]), null);
  assert.equal(cleanSnap({ ph: "bogus" }), null);

  const dirty = cleanSnap({
    ph: "play",
    r: "2",
    N: 999,
    sh: 9,
    gmode: "sim",
    sc: [["Alice", "bad", "p1", 0], "not-array", ["Bob", 5, "p2", 9]],
    cl: ["Clue 1", 123, "Clue 3"],
    fb: { p1: "1:1", __proto__: "bad", p2: 42 },
    res: { n: "Messi", pts: "12", all: "oops-not-array" },
  });
  assert.equal(dirty.ph, "play");
  assert.equal(dirty.r, 2);
  assert.equal(dirty.N, 99);
  assert.equal(dirty.sh, 5);
  assert.equal(dirty.sc.length, 2);
  assert.deepEqual(Array.from(dirty.sc[0]), ["Alice", 0, "p1", 0]);
  assert.deepEqual(Array.from(dirty.sc[1]), ["Bob", 5, "p2", null]);
  assert.equal(dirty.cl.length, 3);
  assert.equal(dirty.cl[1], "");
  assert.equal(dirty.fb.p1, "1:1");
  assert.equal(dirty.fb.p2, undefined);
  assert.deepEqual(Array.from(dirty.res.all), []);

  // Retry timer cancellation on leave + duplicate leave guard
  c.__leaves = 0;
  vm.runInContext('S = { ph: "ol" }; OL = { host: false, gone: 0, hgone: 0, leaving: false, nm: "Bob", code: "abc123", un: [], iv: null, retryTm: null, leaveTm: null }; R = { leave() { window.__leaves++; } };', c);
  c.olRetry();
  assert.equal(timers.size, 1, "olRetry should register a pending retry timer");
  c.olLeave();
  assert.equal(timers.size, 0, "olLeave must cancel pending retry timer");
  assert.equal(c.__leaves, 1);
  // Second leave call must be a no-op
  c.olLeave();
  assert.equal(c.__leaves, 1);
});

test("online.js peerRoom sanitizes guests, strips sealed guesses/pid on broadcast, and prevents pid hijacking", async () => {
  const c = loadAppContext();
  const sent = [];
  let peerHandlers = {};
  let connHandlers = {};
  let nextConnId = 1;

  class MockPeer {
    constructor(id) {
      this.id = id || "host-id";
      peerHandlers = {};
    }
    on(ev, fn) { peerHandlers[ev] = fn; if (ev === "open") c.setTimeout(() => fn(this.id), 0); }
    reconnect() {}
    destroy() {}
    connect() { return { on() {}, send() {} }; }
  }
  c.Peer = MockPeer;
  const origSetTimeout = c.setTimeout;
  c.setTimeout = (fn, ms = 0) => { if (ms < 1000) fn(); return 0; };

  const room = vm.runInContext("peerRoom()", c);
  const api = await room.join("ykb-abc123", true);
  assert.ok(api);

  const makeConn = (peerId) => {
    const h = {};
    connHandlers[peerId] = h;
    return {
      peer: peerId,
      on(ev, fn) { h[ev] = fn; },
      send(msg) { sent.push({ to: peerId, msg }); },
      close() {},
    };
  };

  const c1 = makeConn("peer-" + nextConnId++);
  const c2 = makeConn("peer-" + nextConnId++);
  peerHandlers.connection(c1);
  connHandlers[c1.peer].open();
  connHandlers[c1.peer].data({ t: "p", p: { nm: "Alice", pid: "alicepid1", g: { r: 1, sh: 1, t: "Messi", k: 10 }, extra: "drop" } });

  const lastBroadcast1 = sent.filter(x => x.msg.t === "s").pop().msg.m;
  assert.equal(lastBroadcast1[c1.peer].nm, "Alice");
  assert.equal(lastBroadcast1[c1.peer].g, undefined, "sealed guess g must be stripped before broadcast");
  assert.equal(lastBroadcast1[c1.peer].pid, undefined, "private pid must be stripped before broadcast");
  assert.equal(lastBroadcast1[c1.peer].extra, undefined, "unknown guest fields must be stripped");

  // Second peer attempts to hijack Alice's pid while Alice is connected
  peerHandlers.connection(c2);
  connHandlers[c2.peer].open();
  connHandlers[c2.peer].data({ t: "p", p: { nm: "Mallory", pid: "alicepid1" } });

  const peers = api.peers();
  const alicePeer = peers.find(p => p.peer === c1.peer);
  const malloryPeer = peers.find(p => p.peer === c2.peer);
  assert.equal(alicePeer.presence.pid, "alicepid1");
  assert.equal(malloryPeer.presence.pid, undefined, "hijacked pid must be rejected while owner is connected");
  c.setTimeout = origSetTimeout;
});

test("sw.js enforces immutable cache-first, range bypass, jsDelivr allowlist, and saveData/2g warm-up guard", async () => {
  const swCode = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const handlers = {};
  const cacheStore = new Map();
  const fetched = [];
  const added = [];

  const mockCache = {
    async match(req) {
      const key = typeof req === "string" ? req : req.url;
      return cacheStore.get(key) || null;
    },
    async put(req, res) {
      const key = typeof req === "string" ? req : req.url;
      cacheStore.set(key, res);
    },
    async add(url) {
      added.push(url);
      cacheStore.set(url, { status: 200, type: "basic", url });
    },
  };

  const makeRes = (status = 200, type = "basic") => ({
    status,
    type,
    clone() { return makeRes(status, type); },
  });

  const swCtx = vm.createContext({
    URL,
    Promise,
    console,
    location: { origin: "https://ykb.test" },
    navigator: { connection: { saveData: false, effectiveType: "4g" } },
    caches: {
      async open() { return mockCache; },
      async match(req) { return mockCache.match(req); },
      async keys() { return []; },
      async delete() { return true; },
    },
    fetch: async (req) => {
      const u = typeof req === "string" ? req : req.url;
      fetched.push(u);
      return makeRes(200, u.startsWith("https://ykb.test") ? "basic" : "cors");
    },
    self: {
      navigator: { connection: { saveData: false, effectiveType: "4g" } },
      addEventListener(ev, fn) { handlers[ev] = fn; },
      skipWaiting: () => Promise.resolve(),
      clients: { claim: () => Promise.resolve() },
    },
  });

  vm.runInContext(swCode, swCtx, { filename: "sw.js" });

  // Immutable cached hit makes zero network requests
  const coreUrl = "https://ykb.test/js/core.js?v=74";
  cacheStore.set(coreUrl, makeRes(200, "basic"));
  let responded = null;
  handlers.fetch({
    request: { method: "GET", mode: "cors", url: coreUrl, headers: { has: () => false } },
    respondWith(p) { responded = p; },
  });
  await responded;
  assert.equal(fetched.length, 0, "cached immutable asset must not trigger background refetch");

  // Range request bypasses cache
  const vidUrl = "https://ykb.test/media/krillion/youknowball-tap-in.mp4";
  cacheStore.set(vidUrl, makeRes(200, "basic"));
  handlers.fetch({
    request: { method: "GET", mode: "cors", url: vidUrl, headers: { has: (k) => k === "range" } },
    respondWith(p) { responded = p; },
  });
  await responded;
  assert.deepEqual(fetched, [vidUrl]);

  // Unknown cross-origin is NOT intercepted
  responded = null;
  handlers.fetch({
    request: { method: "GET", mode: "cors", url: "https://example.org/other.js", headers: { has: () => false } },
    respondWith(p) { responded = p; },
  });
  assert.equal(responded, null);

  // jsDelivr IS intercepted and cached
  const peerUrl = "https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js";
  handlers.fetch({
    request: { method: "GET", mode: "cors", url: peerUrl, headers: { has: () => false } },
    respondWith(p) { responded = p; },
  });
  await responded;
  assert.ok(fetched.includes(peerUrl));

  // saveData skips automatic warm-up
  let waited = null;
  swCtx.self.navigator.connection = { saveData: true, effectiveType: "4g" };
  handlers.message({ data: { type: "WARM" }, waitUntil(p) { waited = p; } });
  assert.equal(waited, null, "WARM must skip when saveData is true");

  // 2g skips automatic warm-up
  swCtx.self.navigator.connection = { saveData: false, effectiveType: "2g" };
  handlers.message({ data: { type: "WARM" }, waitUntil(p) { waited = p; } });
  assert.equal(waited, null, "WARM must skip on 2g connections");

  // 4g warms optional shell
  swCtx.self.navigator.connection = { saveData: false, effectiveType: "4g" };
  handlers.message({ data: { type: "WARM" }, waitUntil(p) { waited = p; } });
  assert.ok(waited, "WARM should run on normal 4g connections");
  await waited;
  assert.ok(added.includes("js/krillion-data.js?v=74"));
  assert.ok(added.includes("js/extra-modes.js?v=74"));
  assert.ok(added.includes("js/arcade.js?v=74"));
  assert.ok(added.includes("js/social.js?v=74"));
  assert.ok(added.includes("js/cloud.js?v=74"));
  assert.ok(added.includes("js/puzzles.js?v=74"));
});

test("player deck has zero Auto~ facts, balanced leagues/GKs, and natural Krillion club nicknames match", () => {
  const { P, RAW, KDATA, krMatchAll } = vm.runInContext("({ P, RAW, KDATA: window.KDATA, krMatchAll })", ctx);
  assert.equal(P.length, 505, "expected 505-player deck");
  const autoCount = RAW.split("\n").filter(l => /\|Auto~/.test(l)).length;
  assert.equal(autoCount, 0, "expected zero Auto~ placeholder facts");

  const leagues = { PL: 0, LL: 0, SA: 0, BL: 0, L1: 0, OT: 0 };
  let gks = 0;
  for (const p of P) {
    leagues[p.lg] = (leagues[p.lg] || 0) + 1;
    if (String(p.pos).toLowerCase() === "goalkeeper") gks++;
  }
  assert.ok(leagues.L1 >= 35, `expected L1 >= 35, got ${leagues.L1}`);
  assert.ok(leagues.BL >= 40, `expected BL >= 40, got ${leagues.BL}`);
  assert.ok(leagues.OT >= 25, `expected OT >= 25, got ${leagues.OT}`);
  assert.ok(gks >= 24, `expected GK >= 24, got ${gks}`);

  const findPrompt = (id) => KDATA.prompts.find(p => p.id === id);
  const checkNick = (promptId, query, expectedSubstr) => {
    const p = findPrompt(promptId);
    assert.ok(p, `missing prompt ${promptId}`);
    const hits = Array.from(krMatchAll(p, query)).map(i => p.a[i][0]);
    assert.ok(hits.some(name => name.toLowerCase().includes(expectedSubstr.toLowerCase())),
      `expected "${query}" on ${promptId} to match "${expectedSubstr}", got ${JSON.stringify(hits)}`);
  };

  checkNick("fc-gareth-bale", "spurs", "Tottenham");
  checkNick("fc-gareth-bale", "lafc", "Los Angeles");
  checkNick("fc-kevin-de-bruyne", "man city", "Manchester City");
  checkNick("fc-cristiano-ronaldo", "man utd", "Manchester United");
  checkNick("fc-cristiano-ronaldo", "juve", "Juventus");
  checkNick("fc-diogo-jota", "wolves", "Wolverhampton");
  checkNick("fc-frank-lampard", "west ham", "West Ham");
  checkNick("fc-lionel-messi", "barca", "Barcelona");
  checkNick("fc-lionel-messi", "psg", "Paris Saint-Germain");
  checkNick("fc-antoine-griezmann", "atleti", "Atlético Madrid");
  checkNick("fc-robert-lewandowski", "bvb", "Dortmund");
  checkNick("fc-zinedine-zidane", "cannes", "Cannes");
});

test("extended diacritic folding, club normalization, and shared-city disambiguation work", () => {
  const { foldStr, norm, knorm, KDATA, krMatchAll } = vm.runInContext(
    "({ foldStr, norm, knorm, KDATA: window.KDATA, krMatchAll })",
    ctx
  );
  assert.equal(norm("Ødegaard"), "odegaard");
  assert.equal(norm("Groß"), "gross");
  assert.equal(norm("Łódź"), "lodz");
  assert.equal(knorm("Brøndby IF"), "brondby if");
  assert.equal(knorm("İstanbul Başakşehir F.K."), "istanbul basaksehir f k");
  assert.equal(foldStr("æœđðþıİ"), "aeoeddthii");

  const findPrompt = (id) => KDATA.prompts.find(p => p.id === id);
  const matchNames = (id, q) => {
    const p = findPrompt(id);
    assert.ok(p, `missing prompt ${id}`);
    return Array.from(krMatchAll(p, q)).map(i => p.a[i][0]);
  };

  assert.ok(matchNames("fc-pierre-emerick-aubameyang", "st. etienne").some(n => n.includes("Saint-Étienne")));
  assert.ok(matchNames("fc-james-rodriguez", "fc porto").some(n => n.includes("Porto")));
  assert.ok(matchNames("fc-james-rodriguez", "olympiacos").some(n => n.includes("Olympiacos")));
  assert.ok(matchNames("fc-michael-laudrup", "brondby").some(n => n.includes("Brøndby")));
  assert.ok(matchNames("fc-mesut-ozil", "istanbul basaksehir").some(n => n.includes("Başakşehir")));
  assert.ok(matchNames("fc-ronaldo", "inter").some(n => n.includes("Inter Milan")));
  assert.ok(matchNames("fc-robert-lewandowski", "bayern").some(n => n.includes("Bayern")));

  // Shared-city disambiguation when a player represented both rivals
  const milanHits = matchNames("fc-ronaldo", "milan");
  assert.equal(milanHits.length, 2, `expected AC & Inter Milan chooser, got ${JSON.stringify(milanHits)}`);
  const madridHits = matchNames("fc-thibaut-courtois", "madrid");
  assert.equal(madridHits.length, 2, `expected Real & Atletico Madrid chooser, got ${JSON.stringify(madridHits)}`);
  const manHits = matchNames("fc-carlos-tevez", "manchester");
  assert.equal(manHits.length, 2, `expected Man Utd & Man City chooser, got ${JSON.stringify(manHits)}`);
});

test("findRosterSuggest, krAvg, allDailiesToday, and new local badges work", () => {
  const c = loadAppContext();
  assert.equal(c.findRosterSuggest("m", 5).length, 0);
  const mess = c.findRosterSuggest("me", 5);
  assert.ok(mess.length >= 1 && mess.length <= 5);
  assert.ok(c.findRosterSuggest("cr7", 5).some(p => p.n === "Cristiano Ronaldo"));

  const today = vm.runInContext("dkey(new Date())", c);
  vm.runInContext(`
    ST = {
      g: 4, solved: 12, best: 5, fast: 4200, ls: 7,
      daily: { "${today}": { s: 15, g: "🟩🟩" } },
      wd: { "${today}": { w: 3, g: "🟩" } },
      kdaily: { "${today}": { s: 520, g: [100, 60, 30, 85, 100, 85, 60] } },
      klog: [
        { d: "${today}", s: 520, g: [100, 60, 30, 85, 100, 85, 60] },
        { d: "practice", s: 380, g: [30, 60, 30, 0, 85, 85, 90] }
      ],
      kb: 520, gb: 9, gbd: { m: 9 }, ach: {}
    };
  `, c);

  assert.equal(vm.runInContext("krAvg()", c), 450);
  assert.equal(vm.runInContext(`allDailiesToday("${today}")`, c), 3);
  for (const id of ["krworldie", "krhat", "kr500", "grid9", "day3", "streak7"]) {
    assert.equal(c.achEarned(id), true, `expected badge "${id}" to be earned`);
  }
  c.achCheck();
  assert.ok(vm.runInContext("ST.ach.krworldie && ST.ach.grid9 && ST.ach.day3 && ST.ach.streak7", c));
});

test("findKrillionSuggest is spoiler-free, covers clubs and players, and burst respects low-FX", () => {
  const c = loadAppContext();
  const { KDATA, findKrillionSuggest, findRosterSuggest, burst } = vm.runInContext(
    "({ KDATA: window.KDATA, findKrillionSuggest, findRosterSuggest, burst })",
    c
  );
  const messi = KDATA.prompts.find(p => p.id === "fc-lionel-messi");
  const ronaldo = KDATA.prompts.find(p => p.id === "fc-cristiano-ronaldo");
  const barca = KDATA.prompts.find(p => p.id === "pc-fc-barcelona");
  assert.ok(messi && ronaldo && barca, "expected Messi, Ronaldo, and Barcelona prompts");

  assert.equal(findKrillionSuggest(messi, "m", 6).length, 0);

  const mHits = Array.from(findKrillionSuggest(messi, "ma", 6)).map(x => ({
    label: x.label, value: x.value, sub: x.sub,
  }));
  const rHits = Array.from(findKrillionSuggest(ronaldo, "ma", 6)).map(x => ({
    label: x.label, value: x.value, sub: x.sub,
  }));
  assert.ok(mHits.length >= 2 && mHits.length <= 6);
  assert.deepEqual(mHits, rHits, "suggestions must be identical across fc-* prompts so valid answers are never leaked");
  assert.ok(mHits.every(x => x.sub === "Club"), "club prompt suggestions must only show 'Club' with no rarity/points");
  const messiAnswers = new Set(messi.a.map(a => a[0]));
  assert.ok(mHits.some(x => !messiAnswers.has(x.value)), "club suggestions should include decoys alongside valid answers");

  const pHits = Array.from(findKrillionSuggest(barca, "me", 6));
  assert.ok(pHits.length >= 1 && pHits.length <= 6);
  assert.ok(pHits.every(x => x.sub === "Player"), "player prompt suggestions must only show 'Player'");

  const rosterHits = Array.from(findRosterSuggest("me", 6));
  assert.ok(rosterHits.length >= 1 && rosterHits.length <= 6);
  assert.ok(Array.from(findRosterSuggest("cr7", 6)).some(p => p.n === "Cristiano Ronaldo"));

  // burst() must be defined and safely no-op under low-FX mode
  assert.equal(typeof burst, "function");
  let appended = 0;
  c.document.body.dataset.low = "1";
  c.document.body.appendChild = () => { appended++; };
  const fakeEl = makeElement("div");
  fakeEl.getBoundingClientRect = () => ({ left: 100, top: 100, width: 80, height: 40 });
  burst(fakeEl, 10);
  assert.equal(appended, 0, "burst() must not append sparks when FX low is enabled");
});

test("Futuristic HUD and Matchday Paper visual accents exist, are cached in sw.js, and render", () => {
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  for (const rel of [
    "media/paper-grain.webp",
    "media/cover-art.webp",
    "media/krillion/rare-crest.webp",
    "media/arena-backdrop.webp",
    "media/hero-tactical.webp",
    "media/trophy-emblem.webp",
    "media/crest-emblem.webp",
  ]) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `missing visual asset: ${rel}`);
    assert.ok(sw.includes(`"${rel}"`), `sw.js must cache ${rel}`);
  }
  const c = loadAppContext();
  const hub = vm.runInContext("hubHtml()", c);
  assert.match(hub, /hero-tactical\.webp/);
  assert.match(hub, /trophy-emblem\.webp/);
  assert.match(hub, /rankbar/);
  assert.match(hub, /hud-corners/);
  assert.match(hub, /referrerpolicy="no-referrer"/i);
  const scene = vm.runInContext("krScene()", c);
  assert.match(scene, /kbeams/);
  const hud = vm.runInContext('krHud({ i: 2, ans: [{ ok: true }, { ok: false }], total: 100, phase: "answer", tl: 5.2 })', c);
  assert.match(hud, /id="kt"/);
  assert.match(hud, /ktimer lo/);
});

test("Krillion unfinished dive renders conflict card instead of staying stuck loading", () => {
  const c = loadAppContext();
  const today = vm.runInContext("dkey(new Date())", c);
  vm.runInContext(`
    const deck = window.KDATA.prompts.slice(0, 7);
    ST.rgk = {
      v: 1,
      kr: {
        daily: true,
        dk: "${today}",
        deck,
        i: 2,
        phase: "answer",
        tl: 15,
        end: Date.now() + 15000,
        ans: [{ q: deck[0].q, id: deck[0].id, ok: true, pts: 60, name: "X", typed: "x" }, { q: deck[1].q, id: deck[1].id, ok: false, pts: 0, name: "", typed: "y" }],
        total: 60,
        tries: 0,
        typed: "",
        picks: [],
        confirm: null,
        msg: ""
      }
    };
    document.getElementById("app").innerHTML = "<div>Loading — Preparing this mode…</div>";
    krStart(true);
  `, c);
  const html = c.document.getElementById("app").innerHTML;
  assert.doesNotMatch(html, /Preparing this mode/);
  assert.match(html, /conflict-card/);
  assert.match(html, /Dive in progress/);
  assert.match(html, /id="kcres"/);
  assert.match(html, /id="kcrep"/);
  assert.match(html, /id="kchome"/);
});

test("v63 symmetry and richer screen markup renders across Krillion, Stats, Wordle, and Grid", () => {
  const c = loadAppContext();
  const today = vm.runInContext("dkey(new Date())", c);

  // Empty logbook
  vm.runInContext("ST.klog = []; krLogRender();", c);
  assert.match(c.document.getElementById("app").innerHTML, /empty-box/);

  // Populated logbook KPI strip + tag
  vm.runInContext(`
    ST.kb = 420;
    ST.klog = [{ d: "${today}", s: 420, g: [100, 60, 30, 85, 60, 85, 0], a: [{ q: "Q1", typed: "A", name: "A", pts: 100 }] }];
    krLogRender();
  `, c);
  const logHtml = c.document.getElementById("app").innerHTML;
  assert.match(logHtml, /stat cols3/);
  assert.match(logHtml, /lgdx-tag daily/);

  // Krillion summary sheet 2-col layout & balanced buttons
  const fullHtml = vm.runInContext(`
    krFull({
      daily: true,
      dk: "${today}",
      saved: { s: 420, g: [100, 60, 30, 85, 60, 85, 0], log: [{ q: "Q1", id: window.KDATA.prompts[0].id, pts: 100 }] },
      ans: []
    })
  `, c);
  assert.match(fullHtml, /ksheet-cols/);
  assert.match(fullHtml, /klegend cols3/);
  assert.match(fullHtml, /btn-grid cols2/);

  // Stats screen balanced Personal Bests & badge progress bar
  vm.runInContext('S = { ph: "st" }; draw0();', c);
  const stHtml = c.document.getElementById("app").innerHTML;
  assert.match(stHtml, /stat cols2/);
  assert.match(stHtml, /ach-prog/);

  // Daily setup header
  vm.runInContext('hubOpen = false; cfg.mode = "d"; setup();', c);
  assert.match(c.document.getElementById("app").innerHTML, /mode-hd/);

  // Wordle & Grid framed boards
  vm.runInContext('wordleStart(null, true); wordleRender();', c);
  assert.match(c.document.getElementById("app").innerHTML, /wboard/);
  vm.runInContext('cfg.gd = "e"; cfg.pool = "x"; gridStart(); gridRender();', c);
  assert.match(c.document.getElementById("app").innerHTML, /gboard/);
});

test("v64 rankInfo progression, arcade FX low-mode guards, and balanced Classic/Sim actions", () => {
  const c = loadAppContext();
  const r0 = vm.runInContext('ST = { g: 0, solved: 0, best: 0, daily: {}, wd: {}, kdaily: {}, kb: 0, gb: 0, ach: {} }; rankInfo();', c);
  assert.equal(r0.lvl, 1);
  assert.equal(r0.title, "Sunday League");
  assert.equal(r0.xp, 0);

  const rMid = vm.runInContext('ST = { g: 12, solved: 40, best: 6, daily: { "2026-01-01": {} }, wd: {}, kdaily: {}, kb: 500, gb: 9, ach: { first: 1, kr500: 1 } }; rankInfo();', c);
  assert.ok(rMid.xp >= 1400 && rMid.lvl >= 4, `expected Captain+ tier, got ${JSON.stringify(rMid)}`);
  assert.ok(rMid.pct >= 0 && rMid.pct <= 100);

  // Stats screen shows rank-card and crest-emblem
  vm.runInContext('S = { ph: "st" }; draw0();', c);
  const stHtml = c.document.getElementById("app").innerHTML;
  assert.match(stHtml, /rank-card/);
  assert.match(stHtml, /trophy-emblem\.webp/);
  assert.match(stHtml, /crest-emblem\.webp/);

  // Classic play screen uses balanced .play-acts + .btn-grid.cols2
  vm.runInContext('cfg.names = ["Alex"]; cfg.R = 5; cfg.T = 0; cfg.gmo = "turns"; cfg.pool = "x"; start("c");', c);
  const clHtml = c.document.getElementById("app").innerHTML;
  assert.match(clHtml, /play-acts/);
  assert.match(clHtml, /btn-grid cols2/);

  // Simultaneous mode uses balanced .play-acts + .btn-grid.cols2
  vm.runInContext('cfg.names = ["Alex", "Sam"]; cfg.gmo = "sim"; start("c"); simStart();', c);
  const simHtml = c.document.getElementById("app").innerHTML;
  assert.match(simHtml, /play-acts/);
  assert.match(simHtml, /btn-grid cols2/);

  // Arcade FX helpers must safely no-op when FX low is enabled
  let appended = 0;
  c.document.body.dataset.low = "1";
  c.document.body.appendChild = () => { appended++; };
  const fxedge = c.document.getElementById("fxedge");
  vm.runInContext('fxCallout("+100 PTS", null, "rare"); fxEdge("goal"); fxUrgent(true);', c);
  assert.equal(appended, 0);
  if (fxedge) assert.equal(fxedge.classList.contains("urgent"), false);
});

test("v65 Krillion cards group header, result slabs, balanced action rows, and footer quit cleanly", () => {
  const c = loadAppContext();
  const setupDeck = `
    S = {
      ph: "kr",
      kr: {
        daily: true, dk: "2026-12-25",
        deck: window.KDATA.prompts.slice(0, 7),
        i: 0, phase: "preview", tl: 3, end: Date.now() + 3000,
        tries: 0, typed: "", picks: [], confirm: null, ans: [], total: 0, msg: ""
      }
    };
    krRender();
  `;
  vm.runInContext(setupDeck, c);
  const prevHtml = c.document.getElementById("app").innerHTML;
  assert.match(prevHtml, /class="khead"/);
  assert.match(prevHtml, /class="kphase-note"/);
  assert.match(prevHtml, /class="kacts"><button class="btn" id="kstart"/);
  assert.match(prevHtml, /class="kfoot-row"><button class="gh qt kquit"/);

  vm.runInContext('S.kr.phase = "answer"; S.kr.confirm = { i: 0, name: S.kr.deck[0].a[0][0], typed: "test" }; krRender();', c);
  const ansHtml = c.document.getElementById("app").innerHTML;
  assert.match(ansHtml, /class="kinput-wrap"/);
  assert.match(ansHtml, /kconfirm[^>]*>.*btn-grid cols2.*id="ky".*id="kn"/);
  assert.match(ansHtml, /class="kacts"><button class="gh idk" id="kpass"/);
  assert.match(ansHtml, /class="kfoot-row"><button class="gh qt kquit"/);

  vm.runInContext('S.kr.confirm = null; S.kr.phase = "result"; S.kr.ans = [{ q: S.kr.deck[0].q, id: S.kr.deck[0].id, ok: true, pts: 85, name: S.kr.deck[0].a[0][0], typed: S.kr.deck[0].a[0][0] }]; S.kr.total = 85; krRender();', c);
  const hitHtml = c.document.getElementById("app").innerHTML;
  assert.match(hitHtml, /kres-hero ok rare/);
  assert.match(hitHtml, /kans-box/);
  assert.match(hitHtml, /krarity-box/);
  assert.match(hitHtml, /ksub-acts btn-grid cols2/);
  assert.match(hitHtml, /class="kacts"><button class="btn" id="knx"/);
  assert.match(hitHtml, /class="kfoot-row"><button class="gh qt kquit"/);

  vm.runInContext('S.kr.ans = [{ q: S.kr.deck[0].q, id: S.kr.deck[0].id, ok: false, pts: 0, name: "", typed: "nope" }]; S.kr.total = 0; krRender();', c);
  const missHtml = c.document.getElementById("app").innerHTML;
  assert.match(missHtml, /kres-hero miss/);
  assert.match(missHtml, /kmiss-hint/);
  assert.match(missHtml, /kthumb solo/);

  vm.runInContext('S.kr.phase = "all"; krRender();', c);
  const allHtml = c.document.getElementById("app").innerHTML;
  assert.match(allHtml, /kall-hd/);
  assert.match(allHtml, /kall-cnt/);
  assert.match(allHtml, /kall-list/);
  assert.match(allHtml, /class="kacts"><button class="btn" id="kback"/);
});

test("v66 expansion: Higher-or-Lower, Blind Rank, Missing XI, Album, Quests, Online Krillion & cloud setup", () => {
  const c = loadAppContext([...APP_SCRIPTS.slice(0, -1), "js/extra-modes.js", "js/app.js"]);

  // Hub displays 15 modes, Daily Quests strip, and Album/Leaderboard/Cloud Sync actions
  const hub = vm.runInContext("hubHtml()", c);
  assert.equal(vm.runInContext("MODES.length", c), 15);
  assert.match(hub, /quests-card/);
  assert.match(hub, /id="hgo"/);
  assert.match(hub, /id="hlb"/);
  assert.match(hub, /id="hsync"/);
  assert.match(hub, /id="hgnt"/);
  assert.match(hub, /id="htrophy"/);
  assert.doesNotMatch(hub, /id="halbum"|id="hlg"|id="hdrf"|id="hdraft"/);

  // Higher-or-Lower factual duel & streak tracking
  vm.runInContext('ST.album = {}; ST.hlb = 0; cfg.hlm = "yr"; hlStart();', c);
  assert.equal(vm.runInContext("S.ph", c), "hl");
  const expectedDir = vm.runInContext("(+HL.right.yr > +HL.left.yr) ? 'hi' : (+HL.right.yr < +HL.left.yr ? 'lo' : 'eq')", c);
  vm.runInContext(`hlGuess("${expectedDir}");`, c);
  assert.equal(vm.runInContext("HL.lastOk", c), true);
  assert.equal(vm.runInContext("HL.streak", c), 1);
  assert.ok(vm.runInContext("albumCount()", c) >= 2, "Higher-or-Lower correct guess should unlock stickers");
  assert.match(c.document.getElementById("app").innerHTML, /vs-wrap/);

  // Blind Rank 5-slot locking & bounded 0..100 score
  vm.runInContext('cfg.brt = "clubs"; brStart();', c);
  assert.equal(vm.runInContext("S.ph", c), "br");
  for (let i = 0; i < 5; i++) vm.runInContext(`brPlace(${i});`, c);
  assert.equal(vm.runInContext("BR.done", c), true);
  const brScore = vm.runInContext("BR.score", c);
  assert.ok(brScore >= 0 && brScore <= 100, `expected Blind Rank score in [0,100], got ${brScore}`);
  assert.match(c.document.getElementById("app").innerHTML, /br-res/);

  // Missing XI 4-3-3 tactical pitch solvability & slot fill
  vm.runInContext('cfg.mxd = "6"; cfg.mxs = "auto"; mxStart();', c);
  assert.equal(vm.runInContext("S.ph", c), "mx");
  assert.equal(vm.runInContext("MX.slots.length", c), 11);
  assert.equal(vm.runInContext("MX.slots.filter(s => s.filled).length", c), 5);
  assert.equal(vm.runInContext("MX.slots.every(s => !!s.target)", c), true, "all 11 XI slots must have valid target players");
  assert.match(c.document.getElementById("app").innerHTML, /mx-pitch/);

  // Album filter & card rendering
  vm.runInContext('S = { ph: "album" }; albumRender();', c);
  const alHtml = c.document.getElementById("app").innerHTML;
  assert.match(alHtml, /album-grid/);
  assert.match(alHtml, /al-card on/);
  assert.match(alHtml, /al-card off/);

  // Daily Quests determinism & one-time XP claim
  const qsA = vm.runInContext('dailyQuests("2026-12-26").map(q => q.id)', c);
  const qsB = vm.runInContext('dailyQuests("2026-12-26").map(q => q.id)', c);
  assert.equal(qsA.length, 3);
  assert.deepEqual(Array.from(qsA), Array.from(qsB));
  vm.runInContext('ST.qxp = 0; ST.quests = {};', c);
  const firstQuest = vm.runInContext('dailyQuests()[0]', c);
  const xpBefore = vm.runInContext('ST.qxp', c);
  vm.runInContext(`questBump("${firstQuest.kind}", ${firstQuest.goal}, "max"); questBump("${firstQuest.kind}", ${firstQuest.goal}, "max");`, c);
  assert.equal(vm.runInContext("ST.qxp", c), xpBefore + firstQuest.xp, "quest XP should be awarded once per day");

  // Audio cue definitions exist
  for (const name of ["clang", "flip", "lock", "quest", "rankup"]) {
    assert.ok(vm.runInContext(`Boolean(CUES["${name}"])`, c), `missing cue definition: ${name}`);
  }

  // Online Krillion snapshot sanitization
  const cleanKr = vm.runInContext('cleanSnap({ ph: "play", r: 1, N: 7, gmode: "kr", set: { r: 7, sp: 25, gmode: "kr" }, kr: { q: "Name a club", id: "fc-test", count: 12 }, sc: [["Ana", 85, "p1", null]] })', c);
  assert.equal(cleanKr.gmode, "kr");
  assert.equal(cleanKr.set.gmode, "kr");
  assert.equal(cleanKr.kr.q, "Name a club");
  assert.equal(cleanKr.kr.count, 12);

  // Firebase config & rules files exist
  for (const rel of ["js/cloud.js", "firebase-applet-config.json", "firestore.rules", "firebase-blueprint.json", "security_spec.md"]) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `missing required Firebase file: ${rel}`);
  }
});

test("v67 overhaul: 483 players, COMP pools, Daily Gauntlet, Draft 4-3-3, Trophy Cabinet, Leagues, PWA & shell", () => {
  const c = loadAppContext([...APP_SCRIPTS.slice(0, -1), "js/arcade.js", "js/social.js", "js/app.js"]);

  // COMP filtering
  assert.equal(vm.runInContext("P.length", c), 505, "expected 505 players");
  assert.ok(vm.runInContext("COMPS.length", c) >= 5, "expected populated competition filters");

  // Trophy Cabinet (32 trophies + 5 card backs)
  assert.equal(vm.runInContext("TROPHIES.length", c), 32);
  assert.equal(vm.runInContext("CARDBACKS.length", c), 5);
  vm.runInContext('S = { ph: "tr" }; trRender();', c);
  const trHtml = c.document.getElementById("app").innerHTML;
  assert.match(trHtml, /cbk-grid/);
  assert.match(trHtml, /tr-grid/);

  // Daily Gauntlet: 5 deterministic stages, bounded 0..500 score
  vm.runInContext('ST.gnt = {}; ST.gntb = 0; gntStart("2026-12-26");', c);
  assert.equal(vm.runInContext("S.ph", c), "gnt");
  assert.equal(vm.runInContext("GNT.scores.length", c), 5);
  assert.equal(vm.runInContext("Boolean(GNT.s1 && GNT.s2 && GNT.s3 && GNT.s4 && GNT.s5)", c), true);
  const gntScore = vm.runInContext("gntFinish(); GNT.total", c);
  assert.ok(gntScore >= 0 && gntScore <= 500, `expected Gauntlet score in [0,500], got ${gntScore}`);
  assert.match(c.document.getElementById("app").innerHTML, /gnt-sum/);

  // Draft 4-3-3: 11 slots, factual chemistry scoring
  vm.runInContext('drfStart("test433");', c);
  assert.equal(vm.runInContext("S.ph", c), "drf");
  assert.equal(vm.runInContext("DRF.choices.length", c), 11);
  assert.equal(vm.runInContext("DRF.choices.every(opts => opts.length === 3)", c), true);
  for (let i = 0; i < 11; i++) {
    vm.runInContext(`DRF.picks[${i}] = DRF.choices[${i}][0];`, c);
  }
  const chem = vm.runInContext("drfChem(DRF.picks).score", c);
  assert.ok(chem >= 0 && chem <= 100, `expected Draft chemistry in [0,100], got ${chem}`);
  vm.runInContext("drfFinish();", c);
  assert.equal(vm.runInContext("DRF.done", c), true);
  assert.match(c.document.getElementById("app").innerHTML, /drf-links/);

  // Friend Leagues renders safely for guest users
  vm.runInContext('S = { ph: "lg" }; lgRender();', c);
  assert.match(c.document.getElementById("app").innerHTML, /Friend Leagues|Sign in/i);

  // Audio cues for v67
  for (const name of ["draft", "link", "trophy"]) {
    assert.ok(vm.runInContext(`Boolean(CUES["${name}"])`, c), `missing v67 cue: ${name}`);
  }

  // Manifest theme & shortcuts + index.html boot script count & accessibility
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.webmanifest"), "utf8"));
  assert.equal(manifest.background_color, "#060B18");
  assert.equal(manifest.theme_color, "#060B18");
  assert.ok(Array.isArray(manifest.shortcuts) && manifest.shortcuts.length >= 4);

  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const scriptSrcs = html.match(/<script\s+src="/g) || [];
  assert.equal(scriptSrcs.length, 7, "index.html must keep exactly 7 boot script tags");
  assert.match(html, /class="skip-link"/);
  assert.match(html, /id="netstat"/);
  assert.match(html, /tabbar-in cols4/);
  assert.match(html, /data-t="social"/);
  assert.match(html, /data-t="album"/);
  assert.match(html, /v=74/);
});

test("v68 audit: 100% CURRENT coverage, Status labels, legacy trophy cleanup, resume states, onModeDone & in-place album search", () => {
  const c = loadAppContext([...APP_SCRIPTS.slice(0, -1), "js/extra-modes.js", "js/arcade.js", "js/social.js", "js/app.js"]);

  // 100% CURRENT coverage & Status label for Free Agent / In memoriam / Retired
  const missingCur = vm.runInContext("P.filter(p => !curOf(p.n)).length", c);
  assert.equal(missingCur, 0, "every player must have a CURRENT entry");
  const pogbaCard = vm.runInContext('pcard(P.find(p => p.n === "Paul Pogba"))', c);
  assert.match(pogbaCard, /<dt>Status<\/dt><dd>Free Agent<\/dd>/);
  const jotaCard = vm.runInContext('pcard(P.find(p => p.n === "Diogo Jota"))', c);
  assert.match(jotaCard, /<dt>Status<\/dt><dd>In memoriam/);

  // Legacy t_wom5 key is stripped during boot
  const cMig = loadAppContext(["config.js", "js/data.js", "js/fx.js"]);
  vm.runInContext('localStorage.setItem("ykbs", JSON.stringify({ tr: { t_wom5: 123, t_first: 456 } }));', cMig);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "js/core.js"), "utf8"), cMig, { filename: "js/core.js" });
  assert.equal(vm.runInContext("Boolean(ST.tr.t_wom5)", cMig), false);
  assert.equal(vm.runInContext("Boolean(ST.tr.t_first)", cMig), true);

  // TR_TOTAL matches TROPHIES.length
  assert.equal(vm.runInContext("TR_TOTAL", c), vm.runInContext("TROPHIES.length", c));

  // Decluttered hub layout structure
  const hub = vm.runInContext("hubHtml()", c);
  assert.match(hub, /class="hub-strip"/);
  assert.match(hub, /class="gnt-slim tilt"/);
  assert.doesNotMatch(hub, /class="hub-heroes"/);

  // Daily Gauntlet save -> banner -> resume -> clear
  vm.runInContext('gntStart("2026-12-26"); GNT.stage = 2; GNT.scores[0] = 100; GNT.scores[1] = 100; gntSave();', c);
  assert.match(vm.runInContext("rgBanner()", c), /id="rgrgnt"/);
  vm.runInContext("GNT = null; gntResume();", c);
  assert.equal(vm.runInContext("GNT.stage", c), 2);
  assert.equal(vm.runInContext("GNT.scores[0]", c), 100);
  vm.runInContext("gntFinish();", c);
  assert.equal(vm.runInContext("ST.rggnt", c), null);

  // Draft 4-3-3 save -> banner -> resume -> clear
  vm.runInContext('drfStart("res433"); DRF.picks[0] = DRF.choices[0][0]; drfSave();', c);
  assert.match(vm.runInContext("rgBanner()", c), /id="rgrdrf"/);
  vm.runInContext("DRF = null; drfResume();", c);
  assert.equal(vm.runInContext("DRF.code", c), "res433");
  assert.ok(vm.runInContext("Boolean(DRF.picks[0])", c));
  vm.runInContext("drfFinish();", c);
  assert.equal(vm.runInContext("ST.rgdrf", c), null);

  // Missing XI save -> banner -> resume -> clear
  vm.runInContext('cfg.mxd = "6"; mxStart(); mxSave();', c);
  assert.match(vm.runInContext("rgBanner()", c), /id="rgrmx"/);
  vm.runInContext("MX = null; mxResume();", c);
  assert.equal(vm.runInContext("MX.slots.length", c), 11);
  vm.runInContext("mxFinish(false);", c);
  assert.equal(vm.runInContext("ST.rgmx", c), null);

  // Unified completion helper & in-place Album search helper exist
  assert.equal(vm.runInContext("typeof onModeDone", c), "function");
  assert.equal(vm.runInContext("typeof albumFilterGrid", c), "function");
});

test("v69 release: Connect 4x4 exclusivity, Club Timeline, upgraded pcard, Album Compare, Draft hints, Cup brackets & assets", () => {
  const c = loadAppContext([...APP_SCRIPTS.slice(0, -1), "js/extra-modes.js", "js/arcade.js", "js/social.js", "js/puzzles.js", "js/app.js"]);

  // Generated WebP assets exist & cached by sw.js
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  for (const rel of ["media/connect-banner.webp", "media/cup-emblem.webp"]) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `missing asset: ${rel}`);
    assert.ok(sw.includes(`"${rel}"`), `sw.js must precache ${rel}`);
  }

  // New v69 audio cues & trophy parity (32)
  assert.ok(vm.runInContext('Boolean(CUES.group && CUES.cup)', c));
  assert.equal(vm.runInContext("TR_TOTAL", c), 32);
  assert.equal(vm.runInContext("TROPHIES.length", c), 32);
  assert.equal(vm.runInContext("MODES.length", c), 15);

  // Connect 4x4: deterministic mutual exclusivity, One away!, solve, save/resume/clear
  vm.runInContext('cnStart(true, "2026-12-26");', c);
  assert.equal(vm.runInContext("S.ph", c), "cn");
  assert.equal(vm.runInContext("CN.groups.length", c), 4);
  assert.equal(vm.runInContext("CN.board.length", c), 16);
  const allBoardNames = vm.runInContext("CN.groups.flatMap(g => g.players)", c);
  assert.equal(new Set(allBoardNames).size, 16, "all 16 Connect players must be unique across 4 groups");

  // Trigger "One away!" by picking 3 from group 0 and 1 from group 1
  vm.runInContext('CN.sel = [CN.groups[0].players[0], CN.groups[0].players[1], CN.groups[0].players[2], CN.groups[1].players[0]]; cnSubmit();', c);
  assert.match(vm.runInContext("CN.msg", c), /One away/i);
  assert.equal(vm.runInContext("CN.mistakes", c), 1);

  // Save -> Banner -> Resume
  vm.runInContext("cnSave();", c);
  assert.match(vm.runInContext("rgBanner()", c), /id="rgrcn"/);
  vm.runInContext("CN = null; cnResume();", c);
  assert.equal(vm.runInContext("CN.mistakes", c), 1);

  // Solve all 4 groups -> Clear snapshot
  vm.runInContext('CN.solved = []; CN.mistakes = 0; for (let i = 0; i < 4; i++) { CN.sel = CN.groups[i].players.slice(); cnSubmit(); }', c);
  assert.equal(vm.runInContext("CN.done", c), true);
  assert.equal(vm.runInContext("CN.won", c), true);
  assert.equal(vm.runInContext("CN.score", c), 100);
  assert.equal(vm.runInContext("ST.rgcn", c), null);

  // Club Timeline: >=3 clubs per player, hint scoring, save/resume/clear
  vm.runInContext('tlStart(true, "2026-12-26");', c);
  assert.equal(vm.runInContext("S.ph", c), "tl");
  assert.equal(vm.runInContext("TL.deck.length", c), 5);
  assert.equal(vm.runInContext("TL.deck.every(p => cnClubsOf(p).length >= 3)", c), true);
  vm.runInContext("TL.i = 2; TL.hint = 1; TL.scores = [100, 80, 0, 0, 0]; tlSave();", c);
  assert.match(vm.runInContext("rgBanner()", c), /id="rgrtl"/);
  vm.runInContext("TL = null; tlResume();", c);
  assert.equal(vm.runInContext("TL.i", c), 2);
  assert.equal(vm.runInContext("TL.hint", c), 1);
  vm.runInContext("tlFinish();", c);
  assert.equal(vm.runInContext("ST.rgtl", c), null);
  assert.equal(vm.runInContext("TL.total", c), 180);

  // Upgraded pcard: crest monogram, career path strip, shared clubs
  const messiCard = vm.runInContext('pcard(P.find(p => p.n === "Lionel Messi"))', c);
  assert.match(messiCard, /pc-crest/);
  assert.match(messiCard, /pc-career/);
  assert.match(messiCard, /pc-mates/);

  // Album Rivalry Compare chemistry calculation
  const cmp = vm.runInContext('rivalryCompare(P.find(p => p.n === "Lionel Messi"), P.find(p => p.n === "Neymar"))', c);
  assert.ok(cmp && cmp.chemScore >= 4 && cmp.chemScore <= 10, `expected strong Messi/Neymar chem, got ${JSON.stringify(cmp)}`);
  assert.ok(cmp.sharedClubs.length >= 1, "Messi & Neymar should share at least one club");

  // Draft 4-3-3 best link hint helper
  vm.runInContext('drfStart("hint433"); DRF.picks[0] = DRF.choices[0][0];', c);
  const bestIdx = vm.runInContext('drfBestLinkIdx(DRF.picks, 2, DRF.choices[2])', c);
  assert.ok(bestIdx >= 0 && bestIdx <= 2);

  // League Cup bracket determinism for 2, 4, and 6 members
  const b2 = vm.runInContext('buildCupBracket([{uid:"a",displayName:"A",total:100},{uid:"b",displayName:"B",total:50}],[])', c);
  assert.equal(b2.size, 2);
  assert.equal(b2.rounds.length, 1);
  assert.equal(b2.champion.uid, "a");

  const b4 = vm.runInContext('buildCupBracket([{uid:"a",displayName:"A",total:400},{uid:"b",displayName:"B",total:300},{uid:"c",displayName:"C",total:200},{uid:"d",displayName:"D",total:100}],[])', c);
  assert.equal(b4.size, 4);
  assert.equal(b4.rounds.length, 2);
  assert.equal(b4.champion.uid, "a");

  const b6 = vm.runInContext('buildCupBracket([{uid:"a",displayName:"A",total:600},{uid:"b",displayName:"B",total:500},{uid:"c",displayName:"C",total:400},{uid:"d",displayName:"D",total:300},{uid:"e",displayName:"E",total:200},{uid:"f",displayName:"F",total:100}],[])', c);
  assert.equal(b6.size, 8);
  assert.equal(b6.rounds.length, 3);
  assert.equal(b6.champion.uid, "a");
});

test("v73 Match Card Studio: spec normalization, 3 formats, spoiler masking & all visual strips render cleanly", () => {
  const c = loadAppContext([...APP_SCRIPTS.slice(0, -1), "js/extra-modes.js", "js/arcade.js", "js/social.js", "js/puzzles.js", "js/app.js"]);

  // Legacy mode/url aliases normalize cleanly
  const leg = vm.runInContext('normalizeShareSpec({ mode: "Daily Classic", score: "18 PTS", url: "https://ykb.test/?d=1", daily: true })', c);
  assert.equal(leg.title, "Daily Classic");
  assert.equal(leg.cta, "https://ykb.test/?d=1");
  assert.equal(leg.daily, true);
  assert.equal(leg.hasSpoilers, false);
  assert.match(leg.caption, /Daily Classic/);
  assert.match(leg.caption, /18 PTS/);

  // Spoiler detection distinguishes spoilerRows vs full rows
  const sp = vm.runInContext(`normalizeShareSpec({
    title: "Football Wordle",
    score: "3 / 6",
    daily: true,
    rows: [["Answer", "Lionel Messi"], ["League", "La Liga"]],
    spoilerRows: [["Result", "Solved in 3"], ["Streak", "5 days"]],
    cta: "https://ykb.test/?m=w"
  })`, c);
  assert.equal(sp.hasSpoilers, true);
  assert.equal(sp.spoilerRows[0][1], "Solved in 3");

  // Mock 2D context recorder to verify dimensions, spoiler hiding, and zero errors across all formats + visuals
  let drawnText = [];
  const makeMockCtx = () => ({
    fillStyle: "", strokeStyle: "", lineWidth: 1, font: "", textAlign: "left", textBaseline: "alphabetic",
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    fillRect() {}, strokeRect() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
    quadraticCurveTo() {}, arc() {}, fill() {}, stroke() {}, roundRect() {},
    measureText(s) { return { width: String(s || "").length * 10 }; },
    fillText(s) { drawnText.push(String(s || "")); },
  });
  c.document.createElement = (tag) => {
    const el = makeElement(tag);
    if (tag === "canvas") {
      el.width = 0; el.height = 0;
      el.getContext = () => makeMockCtx();
      el.toDataURL = () => "data:image/png;base64,MOCK";
      el.toBlob = (cb) => cb({ type: "image/png" });
    }
    return el;
  };

  // Check exact dimensions for Square (1080x1080), Wide (1200x630), Story (1080x1920)
  for (const [fmt, expW, expH] of [["square", 1080, 1080], ["wide", 1200, 630], ["story", 1080, 1920]]) {
    drawnText = [];
    const cv = vm.runInContext(`drawMatchCardCanvas({
      title: "Football Wordle",
      sub: "Daily 2026-12-27",
      score: "3 / 6",
      daily: true,
      visual: { type: "wordle", grid: [["no","mid","no","no","ok"],["ok","ok","ok","ok","ok"]] },
      rows: [["Answer", "SECRET PLAYER"], ["League", "Premier League"]],
      spoilerRows: [["Result", "Solved in 2 tries"], ["Streak", "4 days"]]
    }, "${fmt}", "classic", { hideSpoilers: true })`, c);
    assert.equal(cv.width, expW, `${fmt} width must be ${expW}`);
    assert.equal(cv.height, expH, `${fmt} height must be ${expH}`);
    assert.ok(!drawnText.some(t => t.includes("SECRET PLAYER")), `${fmt} spoiler-free card must hide answer`);
    assert.ok(drawnText.some(t => t.includes("Spoiler-free")), `${fmt} spoiler-free card should display badge`);

    drawnText = [];
    vm.runInContext(`drawMatchCardCanvas({
      title: "Football Wordle",
      score: "3 / 6",
      daily: true,
      rows: [["Answer", "SECRET PLAYER"]],
      spoilerRows: [["Result", "Solved in 2 tries"]]
    }, "${fmt}", "obsidian", { hideSpoilers: false })`, c);
    assert.ok(drawnText.some(t => t.includes("SECRET PLAYER")), `${fmt} full details card should show answer`);
  }

  // Exercise all visual strip renderers without throwing
  const visuals = [
    { type: "wordle", grid: [["ok", "mid", "no", "ok", "ok"]] },
    { type: "grid", cells: [true, true, false, true, false, true, true, false, true], labels: ["Messi", "Xavi", "", "Henry", "", "Kaka", "Pirlo", "", "Neuer"] },
    { type: "krillion", shots: [100, 85, 60, 30, 15, 10, 0] },
    { type: "connect", tiers: [0, 1, 2, 3], labels: ["Barca", "Milan", "WC Winners", "GKs"], history: [[0,0,0,0],[1,2,1,1],[1,1,1,1]] },
    { type: "timeline", scores: [100, 80, 60, 40, 0], labels: ["Messi", "Modric", "Bale", "Kroos", "Kane"] },
    { type: "gauntlet", scores: [100, 70, 67, 80, 100], labels: ["Clue", "Career", "H/L", "Rank", "Link"] },
    { type: "draft", slots: Array.from({ length: 11 }, (_, i) => ({ row: i < 3 ? 0 : i < 6 ? 1 : i < 10 ? 2 : 3, lab: "P" + i, role: "MID", filled: true, name: "Star" })) },
    { type: "missingxi", slots: Array.from({ length: 11 }, (_, i) => ({ row: i < 3 ? 0 : i < 6 ? 1 : i < 10 ? 2 : 3, lab: "P" + i, role: "DEF", filled: i % 2 === 0, name: "Star" })) },
    { type: "blindrank", deltas: [0, 1, 2, 0, 1].map((d, i) => ({ slot: i + 1, exact: d === 0, near: d === 1, name: "P" + i })) },
    { type: "clues", res: [1, 2, 3, 5, 0] },
    { type: "duel", streak: 7, best: 12 },
  ];
  for (const v of visuals) {
    c.__vis = v;
    const ok = vm.runInContext('Boolean(drawMatchCardCanvas({ title: "Test", score: "99", visual: window.__vis, rows: [["A", "B"]] }, "square", "holo"))', c);
    assert.equal(ok, true, `visual strip "${v.type}" must render cleanly`);
  }
});

test("v74 Matchday Juice: new cues, combo pitch scaling, suspended AudioContext resume, gating & low-FX guards", () => {
  const c = loadAppContext([...APP_SCRIPTS.slice(0, -1), "js/extra-modes.js", "js/arcade.js", "js/social.js", "js/puzzles.js", "js/app.js"]);

  // All v74 cues and haptic patterns exist
  assert.equal(vm.runInContext('Boolean(CUES.tap && CUES.copy && CUES.swish && typeof CUES.combo === "function")', c), true);
  assert.equal(vm.runInContext('Boolean(VIB.tap && VIB.copy && Array.isArray(VIB.combo))', c), true);

  // Combo cue scales frequency monotonically with streak
  const f1 = vm.runInContext("CUES.combo(1).notes[0]", c);
  const f4 = vm.runInContext("CUES.combo(4).notes[0]", c);
  const f9 = vm.runInContext("CUES.combo(9).notes[0]", c);
  assert.ok(f1 < f4 && f4 < f9, `expected rising combo frequencies, got ${f1}, ${f4}, ${f9}`);

  // AudioContext auto-resumes when suspended, and respects cfg.snd = false
  let resumed = 0, oscStarted = 0;
  const fakeAx = {
    state: "suspended",
    currentTime: 0,
    destination: {},
    resume() { resumed++; this.state = "running"; return Promise.resolve(); },
    suspend() { this.state = "suspended"; return Promise.resolve(); },
    createOscillator() { return { type: "sine", frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {}, start() { oscStarted++; }, stop() {} }; },
    createGain() { return { gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} }, connect() {} }; },
  };
  c.__fakeAx = fakeAx;
  vm.runInContext("ax = window.__fakeAx; cfg.snd = true; cue('swish');", c);
  assert.equal(resumed, 1, "suspended AudioContext must auto-resume on cue");
  assert.ok(oscStarted >= 3, "swish cue should play 3 layered notes");

  // Respects cfg.snd = false (no oscillators started)
  oscStarted = 0;
  vm.runInContext("cfg.snd = false; cue('swish');", c);
  assert.equal(oscStarted, 0, "muted sound setting must block oscillator playback");

  // Tap rate limiter prevents double-firing inside 45ms
  oscStarted = 0;
  vm.runInContext("cfg.snd = true; _lastTapAt = 0; cue('tap'); cue('tap');", c);
  assert.equal(oscStarted, 1, "tap cue must debounce duplicate triggers within 45ms");

  // Haptics respect cfg.hap = false
  const vibCalls = [];
  c.navigator.vibrate = p => { vibCalls.push(p); return true; };
  vm.runInContext("cfg.hap = true; buzz(VIB.copy); cfg.hap = false; buzz(VIB.bad);", c);
  assert.deepEqual(vibCalls, [18], "buzz must fire when enabled and stay silent when cfg.hap is false");

  // Low-FX mode suppresses fxOff-gated visual effects
  c.document.body.dataset.low = "1";
  assert.equal(vm.runInContext("fxOff()", c), true);
  delete c.document.body.dataset.low;

  // CSS contains v74 animations with reduced-motion and low-FX guards
  const css = fs.readFileSync(path.join(ROOT, "css/main.css"), "utf8");
  assert.match(css, /@keyframes ykbFlipIn/);
  assert.match(css, /@keyframes ykbPopIn/);
  assert.match(css, /body\[data-low="1"\] \.wr\.nw \.wc/);
});

