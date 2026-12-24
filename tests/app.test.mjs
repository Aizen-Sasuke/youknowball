import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import net from "node:net";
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
  "js/krillion-data.js",
  "js/core.js",
  "js/ui.js",
  "js/classic.js",
  "js/online.js",
  "js/krillion.js",
  "js/wordle-grid.js",
  "js/app.js",
];

function loadAppContext() {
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
  for (const rel of APP_SCRIPTS) {
    const code = fs.readFileSync(path.join(ROOT, rel), "utf8");
    vm.runInContext(code, ctx, { filename: rel });
  }
  return ctx;
}

const ctx = loadAppContext();

test("index.html script tags exist on disk and match sw.js precache and version", () => {
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const xvMatch = /const\s+XV\s*=\s*"(\d+)"/.exec(sw);
  assert.ok(xvMatch, "sw.js must define XV version");
  const xv = xvMatch[1];

  const verBadge = /<span[^>]+id="ver"[^>]*>v(\d+)<\/span>/.exec(html);
  assert.ok(verBadge, "index.html must include version badge");
  assert.equal(verBadge[1], xv, "index.html version badge must match sw.js XV");

  const scripts = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m => m[1]);
  assert.ok(scripts.length >= 10, "expected ordered module script tags");
  for (const src of scripts) {
    const [rel, query] = src.split("?");
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `missing script file: ${rel}`);
    if (query) {
      assert.equal(query, `v=${xv}`, `script ${src} version must match v=${xv}`);
      assert.ok(sw.includes(`"${rel}?v=" + XV`), `sw.js SHELL must precache ${rel}?v=${xv}`);
    } else {
      assert.ok(sw.includes(`"${rel}"`), `sw.js SHELL must precache ${rel}`);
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

  const home = await fetch(`${baseUrl}/`);
  assert.equal(home.status, 200);
  assert.equal(home.headers.get("x-content-type-options"), "nosniff");
  assert.equal(home.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
  assert.ok(home.headers.get("permissions-policy"));
  assert.ok(home.headers.get("content-security-policy"));
  assert.equal(home.headers.get("x-powered-by"), null);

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
});
