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

app.disable("x-powered-by");

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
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

app.listen(PORT, HOST, () => {
  console.log(`YouKnowBall running at http://${HOST}:${PORT}`);
});
