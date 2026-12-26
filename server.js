const express = require("express");
const path = require("path");
const zlib = require("zlib");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "0.0.0.0";
const ROOT = __dirname;

const PUBLIC_FILES = new Set([
  "index.html",
  "404.html",
  "config.js",
  "firebase-applet-config.json",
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

const COMPRESSIBLE_RE = /^(text\/|application\/(javascript|json|manifest\+json|xml|xhtml\+xml)|image\/svg\+xml)/i;
const MIN_COMPRESS_BYTES = 1024;

function pickEncoding(header) {
  if (!header || typeof header !== "string") return null;
  if (/\bbr\b/i.test(header)) return "br";
  if (/\bgzip\b/i.test(header)) return "gzip";
  return null;
}

function appendVary(res, value) {
  const cur = res.getHeader("Vary");
  if (!cur) {
    res.setHeader("Vary", value);
    return;
  }
  const list = String(cur).split(",").map(s => s.trim().toLowerCase());
  if (!list.includes(value.toLowerCase())) {
    res.setHeader("Vary", `${cur}, ${value}`);
  }
}

function compressionMiddleware(req, res, next) {
  if (req.method !== "GET" || req.headers.range) return next();
  const encoding = pickEncoding(req.headers["accept-encoding"]);
  if (!encoding) return next();

  const origWrite = res.write.bind(res);
  const origEnd = res.end.bind(res);
  const origWriteHead = res.writeHead.bind(res);
  let decided = false;
  let stream = null;

  function cleanupStream() {
    if (stream && !stream.destroyed) {
      stream.destroy();
    }
    stream = null;
  }

  function decide() {
    if (decided) return !!stream;
    decided = true;
    const status = res.statusCode;
    if (status === 204 || status === 206 || status === 304 || status < 200) return false;
    if (res.getHeader("Content-Encoding")) return false;
    const cc = String(res.getHeader("Cache-Control") || "");
    if (/no-transform/i.test(cc)) return false;
    const ct = String(res.getHeader("Content-Type") || "").split(";")[0].trim();
    if (!COMPRESSIBLE_RE.test(ct)) return false;
    const rawLen = res.getHeader("Content-Length");
    if (rawLen != null && Number(rawLen) < MIN_COMPRESS_BYTES) return false;
    appendVary(res, "Accept-Encoding");

    res.removeHeader("Content-Length");
    res.setHeader("Content-Encoding", encoding);
    stream = encoding === "br"
      ? zlib.createBrotliCompress({ params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } })
      : zlib.createGzip({ level: 6 });

    let downstreamPaused = false;
    stream.on("data", chunk => {
      if (!origWrite(chunk)) {
        downstreamPaused = true;
        stream.pause();
        res.once("drain", () => {
          downstreamPaused = false;
          if (stream && !stream.destroyed) stream.resume();
        });
      }
    });
    stream.on("drain", () => {
      if (!downstreamPaused && !res.destroyed) res.emit("drain");
    });
    stream.on("end", () => origEnd());
    stream.on("error", err => {
      console.error("Compression error:", err && err.message ? err.message : err);
      cleanupStream();
      if (!res.writableEnded) origEnd();
    });
    res.once("close", () => {
      if (!res.writableFinished) cleanupStream();
    });
    return true;
  }

  res.writeHead = function patchedWriteHead(statusCode, reasonPhrase, headers) {
    if (typeof reasonPhrase === "object" && reasonPhrase !== null) {
      headers = reasonPhrase;
      reasonPhrase = undefined;
    }
    res.statusCode = statusCode;
    if (headers) {
      for (const [k, v] of Object.entries(headers)) {
        res.setHeader(k, v);
      }
    }
    if (!decide()) {
      return reasonPhrase !== undefined ? origWriteHead(statusCode, reasonPhrase) : origWriteHead(statusCode);
    }
    return origWriteHead(statusCode);
  };

  res.write = function patchedWrite(chunk, enc, cb) {
    if (decide() && stream) return stream.write(chunk, enc, cb);
    return origWrite(chunk, enc, cb);
  };

  res.end = function patchedEnd(chunk, enc, cb) {
    if (typeof chunk === "function") {
      cb = chunk;
      chunk = undefined;
      enc = undefined;
    } else if (typeof enc === "function") {
      cb = enc;
      enc = undefined;
    }
    if (!decided && chunk != null && !res.getHeader("Content-Length")) {
      const byteLen = Buffer.isBuffer(chunk) ? chunk.length : Buffer.byteLength(chunk, enc);
      if (byteLen < MIN_COMPRESS_BYTES) {
        decided = true;
        return origEnd(chunk, enc, cb);
      }
    }
    if (decide() && stream) {
      if (chunk != null) stream.end(chunk, enc);
      else stream.end();
      if (typeof cb === "function") res.once("finish", cb);
      return res;
    }
    return origEnd(chunk, enc, cb);
  };

  next();
}

function setStaticCacheHeaders(res, filePath) {
  const req = res.req;
  const hasVersion = Boolean(req && req.query && req.query.v);
  if (filePath.endsWith(".webmanifest")) {
    res.setHeader("Content-Type", "application/manifest+json");
  }
  if (filePath.endsWith(".woff2") || (hasVersion && (filePath.endsWith(".js") || filePath.endsWith(".css")))) {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    return;
  }
  if (/\.(webp|png|svg|ico|mp4|webm)$/i.test(filePath)) {
    res.setHeader("Cache-Control", "public, max-age=86400");
    return;
  }
  res.setHeader("Cache-Control", "public, max-age=3600");
}

const STATIC_OPTIONS = {
  dotfiles: "ignore",
  setHeaders: setStaticCacheHeaders,
};

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://www.gstatic.com https://apis.google.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.googleusercontent.com",
  "media-src 'self' blob:",
  "font-src 'self'",
  "connect-src 'self' https: wss:",
  "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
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

app.use(compressionMiddleware);

app.get("/healthz", (req, res) => {
  res.status(200).json({ ok: true });
});

app.use("/css", express.static(path.join(ROOT, "css"), STATIC_OPTIONS));
app.use("/js", express.static(path.join(ROOT, "js"), STATIC_OPTIONS));
app.use("/media", express.static(path.join(ROOT, "media"), STATIC_OPTIONS));

app.get("/", (req, res) => {
  res.setHeader("Cache-Control", "no-cache");
  res.sendFile(path.join(ROOT, "index.html"));
});

app.use((req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  const rel = req.path.replace(/^\/+/, "");
  if (PUBLIC_FILES.has(rel)) {
    const filePath = path.join(ROOT, rel);
    if (rel === "sw.js" || rel === "index.html") {
      res.setHeader("Cache-Control", "no-cache");
    } else if (rel.endsWith(".webmanifest")) {
      res.setHeader("Content-Type", "application/manifest+json");
      res.setHeader("Cache-Control", "public, max-age=3600");
    } else if (/\.(webp|png|svg|ico)$/i.test(rel)) {
      res.setHeader("Cache-Control", "public, max-age=86400");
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
