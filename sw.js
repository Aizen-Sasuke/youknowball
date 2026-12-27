/* YouKnowBall service worker - slim core precache + idle offline warm-up.
   Immutable versioned files and fonts serve cache-first with zero background refetch. */
const VER = "ykb-v74";
const XV = "74";

const SHELL = [
  "./",
  "index.html",
  "404.html",
  "robots.txt",
  "sitemap.xml",
  "llms.txt",
  "config.js",
  "css/main.css?v=" + XV,
  "css/fonts/anton-400-latin.woff2",
  "css/fonts/bricolage-var-latin.woff2",
  "css/fonts/atkinson-400-latin.woff2",
  "css/fonts/atkinson-700-latin.woff2",
  "js/data.js?v=" + XV,
  "js/fx.js?v=" + XV,
  "js/core.js?v=" + XV,
  "js/ui.js?v=" + XV,
  "js/classic.js?v=" + XV,
  "js/app.js?v=" + XV,
  "media/menu-bg.webp",
  "media/paper-grain.webp",
  "media/cover-art.webp",
  "media/arena-backdrop.webp",
  "media/hero-tactical.webp",
  "media/trophy-emblem.webp",
  "media/crest-emblem.webp",
  "media/connect-banner.webp",
  "media/cup-emblem.webp",
  "manifest.webmanifest",
  "icon.svg",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "apple-touch-icon.png",
  "og.png"
];

const OPTIONAL_SHELL = [
  "js/krillion-data.js?v=" + XV,
  "js/krillion.js?v=" + XV,
  "js/online.js?v=" + XV,
  "js/wordle-grid.js?v=" + XV,
  "js/extra-modes.js?v=" + XV,
  "js/arcade.js?v=" + XV,
  "js/social.js?v=" + XV,
  "js/cloud.js?v=" + XV,
  "js/puzzles.js?v=" + XV,
  "js/qrcode.js?v=" + XV,
  "media/krillion/krillion-bg.webp",
  "media/krillion/rare-crest.webp",
  "css/fonts/anton-400-latin-ext.woff2",
  "css/fonts/bricolage-var-latin-ext.woff2",
  "css/fonts/atkinson-400-latin-ext.woff2",
  "css/fonts/atkinson-700-latin-ext.woff2"
];

let warming = false;
async function warmOptional() {
  if (warming) return;
  warming = true;
  try {
    const cache = await caches.open(VER);
    for (const url of OPTIONAL_SHELL) {
      try {
        const hit = await cache.match(url);
        if (!hit) await cache.add(url);
      } catch {
        // Offline or transient failure: skip silently and retry next idle visit.
      }
    }
  } finally {
    warming = false;
  }
}

function isImmutable(url) {
  if (url.pathname.endsWith(".woff2")) return true;
  return url.searchParams.has("v") && /\.(js|css)$/.test(url.pathname);
}

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VER)
    .then(c => Promise.allSettled(SHELL.map(u => c.add(u))))
    .then(rs => {
      rs.forEach(r => { if (r.status === "rejected") console.warn("Precache failed", r.reason); });
      return self.skipWaiting();
    }));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function canWarm(){
  try{
    const c=self.navigator&&self.navigator.connection;
    if(c&&(c.saveData||/(^|-)2g$/.test(c.effectiveType||"")))return false;
  }catch{}
  return true;
}

self.addEventListener("message", e => {
  if (e.data && e.data.type === "WARM") {
    if (e.data.saveData || !canWarm()) return;
    e.waitUntil(warmOptional());
  }
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;

  // Page navigations: serve the shell offline; network first when online.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).catch(() => caches.match("index.html").catch(() => caches.match("./")))
    );
    return;
  }

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  if (url.origin === location.origin) {
    // Skip range requests for media so 206 partial responses never fail cache.put.
    if (req.headers.has("range")) {
      e.respondWith(fetch(req));
      return;
    }

    // Versioned JS/CSS and fonts are immutable: strictly cache-first, no background refetch.
    if (isImmutable(url)) {
      e.respondWith(
        caches.match(req).then(hit => {
          if (hit) return hit;
          return fetch(req).then(res => {
            if (res && res.status === 200 && res.type === "basic") {
              caches.open(VER).then(c => c.put(req, res.clone())).catch(() => {});
            }
            return res;
          });
        })
      );
      return;
    }

    // Unversioned shell assets & full-file media: cache first, refresh in the background.
    e.respondWith(
      caches.match(req).then(hit => {
        const net = fetch(req).then(res => {
          if (res && res.status === 200 && res.type === "basic") {
            caches.open(VER).then(c => c.put(req, res.clone())).catch(() => {});
          }
          return res.clone();
        }).catch(() => hit);
        return hit || net;
      })
    );
    return;
  }

  // Cross-origin: only cache PeerJS from jsDelivr.
  if (url.origin === "https://cdn.jsdelivr.net") {
    e.respondWith(
      caches.match(req).then(hit => {
        const net = fetch(req).then(res => {
          if (res && res.status === 200) {
            caches.open(VER).then(c => c.put(req, res.clone())).catch(() => {});
          }
          return res.clone();
        }).catch(() => hit);
        return hit || net;
      })
    );
  }
});
