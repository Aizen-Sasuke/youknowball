/* YouKnowBall service worker - cache the app shell for offline play.
   Small on purpose: no routing tricks, only GET, always fall back to network. */
const VER = "ykb-v55";
const XV = "55";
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
  "css/fonts/anton-400-latin-ext.woff2",
  "css/fonts/bricolage-var-latin.woff2",
  "css/fonts/bricolage-var-latin-ext.woff2",
  "css/fonts/atkinson-400-latin.woff2",
  "css/fonts/atkinson-400-latin-ext.woff2",
  "css/fonts/atkinson-700-latin.woff2",
  "css/fonts/atkinson-700-latin-ext.woff2",
  "js/data.js?v=" + XV,
  "js/fx.js?v=" + XV,
  "js/qrcode.js?v=" + XV,
  "js/krillion-data.js?v=" + XV,
  "js/app.js?v=" + XV,
  "media/menu-bg.webp",
  "media/krillion/krillion-bg.webp",
  "media/krillion/youknowball-tap-in.webm?v=" + XV,
  "media/krillion/youknowball-tap-in.mp4?v=" + XV,
  "media/krillion/youknowball-off-the-post.webm?v=" + XV,
  "media/krillion/youknowball-off-the-post.mp4?v=" + XV,
  "media/krillion/youknowball-screamer.webm?v=" + XV,
  "media/krillion/youknowball-screamer.mp4?v=" + XV,
  "media/krillion/youknowball-panenka.webm?v=" + XV,
  "media/krillion/youknowball-panenka.mp4?v=" + XV,
  "media/krillion/youknowball-top-bins.webm?v=" + XV,
  "media/krillion/youknowball-top-bins.mp4?v=" + XV,
  "media/krillion/youknowball-miss.webm?v=" + XV,
  "media/krillion/youknowball-miss.mp4?v=" + XV,
  "manifest.webmanifest",
  "icon.svg",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "apple-touch-icon.png",
  "og.png"
];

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

  const same = new URL(req.url).origin === location.origin;
  if (same) {
    // App shell: cache first, refresh in the background.
    e.respondWith(
      caches.match(req).then(hit => {
        const net = fetch(req).then(res => {
          if (res && res.ok) caches.open(VER).then(c => c.put(req, res.clone()));
          return res.clone();
        }).catch(() => hit);
        return hit || net;
      })
    );
    return;
  }

  // Cross-origin (PeerJS CDN): stale-while-revalidate.
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && res.ok) caches.open(VER).then(c => c.put(req, res.clone()));
        return res.clone();
      }).catch(() => hit);
      return hit || net;
    })
  );
});
