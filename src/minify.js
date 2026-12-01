"use strict";

/**
 * Serve the site's own CSS and JavaScript minified.
 *
 * Visitors (and anyone using "view source") get compact, comment-free files with
 * shortened variable names instead of the readable originals in public/. The
 * originals stay untouched on disk. Each file is minified once and cached until it
 * changes. Set MINIFY=0 to serve the readable files (handy while developing).
 *
 * Browsers must download code to run it, so this makes copying harder and pages
 * lighter; it can't make code impossible to download — no website can.
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { minify: minifyJs } = require("terser");
const csso = require("csso");

const cache = new Map(); // file → { mtimeMs, body, etag }

async function build(file, type) {
  const src = await fs.promises.readFile(file, "utf8");
  if (type === "js") {
    const out = await minifyJs(src, {
      compress: { passes: 2 },
      mangle: true,
      format: { comments: false },
    });
    return out.code || src;
  }
  // restructure: false keeps every rule in its original order, so the cascade is unchanged
  return csso.minify(src, { comments: false, restructure: false }).css;
}

module.exports = function minifyAssets(publicDir) {
  const enabled = process.env.MINIFY !== "0";
  return async function (req, res, next) {
    if (!enabled || (req.method !== "GET" && req.method !== "HEAD")) return next();
    const m = req.path.match(/^\/(js|css)\/([\w.-]+)\.(js|css)$/);
    if (!m || m[1] !== m[3]) return next();
    const type = m[3];
    const file = path.join(publicDir, type, `${m[2]}.${type}`);
    let stat;
    try {
      stat = await fs.promises.stat(file);
    } catch {
      return next(); // not a file on disk (e.g. the generated /js/data.js)
    }
    try {
      let hit = cache.get(file);
      if (!hit || hit.mtimeMs !== stat.mtimeMs) {
        const body = await build(file, type);
        hit = { mtimeMs: stat.mtimeMs, body, etag: `"${crypto.createHash("sha1").update(body).digest("base64url").slice(0, 20)}"` };
        cache.set(file, hit);
      }
      res.set({
        "Content-Type": type === "js" ? "text/javascript; charset=utf-8" : "text/css; charset=utf-8",
        "Cache-Control": "no-cache",
        ETag: hit.etag,
      });
      if (req.headers["if-none-match"] === hit.etag) return res.status(304).end();
      res.send(hit.body);
    } catch (err) {
      console.error(`[minify] ${m[2]}.${type}:`, err.message);
      next(); // fall back to the original file
    }
  };
};
