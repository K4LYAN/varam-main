"use strict";

/** The Varam Express app: security headers, compression, pages, JSON API and static files. */
const express = require("express");
const helmet = require("helmet");
const compression = require("compression");
const path = require("path");

const pages = require("./routes/pages");
const api = require("./routes/api");
const minifyAssets = require("./minify");
const webp = require("./webp");

const PUBLIC = path.join(__dirname, "..", "public");
const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(
  helmet({
    // Only this site's own scripts (plus three.js from cdnjs for the 3D bottle) may run;
    // other sites may not frame the pages. Fonts, photos and the store map are allowed
    // from their exact hosts.
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "https://cdnjs.cloudflare.com"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "data:", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "blob:", "https://images.unsplash.com"],
        connectSrc: ["'self'"],
        frameSrc: ["https://www.google.com", "https://maps.google.com"],
        workerSrc: ["'self'", "blob:"],
        frameAncestors: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);
app.use(compression());

app.use("/api", api);
app.use(pages);
app.use(minifyAssets(PUBLIC)); // /css/*.css and /js/*.js are sent minified
app.use(webp(PUBLIC)); // /img/*.jpg|png are sent as WebP to browsers that accept it
app.use(
  express.static(PUBLIC, {
    extensions: ["html"],
    dotfiles: "deny",
    setHeaders(res, file) {
      // Pages, styles and scripts: browsers check for a new version on every visit (a quick
      // 304 when nothing changed), so a deploy shows up immediately. Images and fonts
      // rarely change, so they may be kept for a week.
      const longLived = /\.(jpe?g|png|webp|gif|svg|ico|woff2?)$/i.test(file);
      res.set("Cache-Control", longLived ? "public, max-age=604800" : "no-cache");
    },
  })
);

app.use((req, res) => res.status(404).sendFile(path.join(PUBLIC, "404.html")));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error("[varam]", err);
  res.status(err.status || 500).send("Something went wrong. Please try again.");
});

module.exports = app;
