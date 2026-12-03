"use strict";

/**
 * Serve WebP to browsers that accept it.
 *
 * Pages keep referencing /img/*.jpg (and .png). When the browser's Accept header includes
 * image/webp and a .webp copy sits next to the file (made by scripts/make-webp.py), that
 * copy is sent instead — 30–40% smaller. Everyone else gets the original. `Vary: Accept`
 * keeps caches from mixing the two.
 */
const fs = require("fs");
const path = require("path");

module.exports = function webp(publicDir) {
  const exists = new Map(); // .webp path -> boolean (files only change on deploy)
  const hasWebp = (file) => {
    if (!exists.has(file)) exists.set(file, fs.existsSync(file));
    return exists.get(file);
  };
  return function (req, res, next) {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    const m = req.path.match(/^\/img\/([\w./-]+)\.(jpe?g|png)$/i);
    if (!m || m[1].includes("..")) return next();
    res.vary("Accept");
    if (!/image\/webp/.test(req.headers.accept || "")) return next();
    const file = path.join(publicDir, "img", `${m[1]}.webp`);
    if (!hasWebp(file)) return next();
    res.type("image/webp");
    res.sendFile(file, { maxAge: "7d" }); // same as the other images (see app.js)
  };
};
