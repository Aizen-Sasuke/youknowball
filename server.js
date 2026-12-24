const express = require("express");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const ROOT = __dirname;

const PUBLIC_FILES = new Set([
  "index.html",
  "404.html",
  "config.js",
  "sw.js",
  "manifest.webmanifest",
  "icon.svg",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "apple-touch-icon.png",
  "og.png",
  "robots.txt",
  "sitemap.xml",
  "llms.txt",
]);

const STATIC_OPTIONS = {
  dotfiles: "ignore",
  setHeaders(res, filePath) {
    if (filePath.endsWith(".webmanifest")) {
      res.setHeader("Content-Type", "application/manifest+json");
    }
  },
};

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self'",
  "connect-src 'self' https: wss:",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' mailto:",
].join("; ");

app.disable("x-powered-by");

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  res.setHeader("Content-Security-Policy", CSP);
  next();
});

app.get("/healthz", (req, res) => {
  res.status(200).json({ ok: true });
});

app.use("/css", express.static(path.join(ROOT, "css"), STATIC_OPTIONS));
app.use("/js", express.static(path.join(ROOT, "js"), STATIC_OPTIONS));
app.use("/media", express.static(path.join(ROOT, "media"), STATIC_OPTIONS));

app.get("/", (req, res) => {
  res.sendFile(path.join(ROOT, "index.html"));
});

app.use((req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  const rel = req.path.replace(/^\/+/, "");
  if (PUBLIC_FILES.has(rel)) {
    const filePath = path.join(ROOT, rel);
    if (rel === "sw.js") {
      res.setHeader("Cache-Control", "no-cache");
    }
    if (rel.endsWith(".webmanifest")) {
      res.setHeader("Content-Type", "application/manifest+json");
    }
    return res.sendFile(filePath);
  }
  return next();
});

app.use((req, res) => {
  res.status(404).sendFile(path.join(ROOT, "404.html"));
});

app.use((err, req, res, _next) => {
  console.error("Server error:", err && err.message ? err.message : err);
  if (res.headersSent) return;
  res.status(500).json({ error: "Internal server error" });
});

const server = app.listen(PORT, HOST, () => {
  console.log(`YouKnowBall running at http://${HOST}:${PORT}`);
});

function shutdown(signal) {
  console.log(`Received ${signal}, shutting down...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
