"use strict";

/**
 * Page routes: clean URLs, product pages, the generated js/data.js, sitemap.xml,
 * llms.txt and old links. Home, shop and product pages are sent with real product
 * content filled in (src/render.js) so every crawler can read them.
 */
const express = require("express");
const store = require("../store");
const render = require("../render");
const indexnow = require("../indexnow");

const router = express.Router();

const html = (res, body) => res.type("html").set("Cache-Control", "no-cache").send(body);

router.get("/js/data.js", (req, res) => {
  res.type("text/javascript").set("Cache-Control", "no-cache").send(store.browserScript());
});

router.get(["/", "/index.html"], (req, res) => html(res, render.home()));
router.get(["/shop", "/shop.html"], (req, res) => html(res, render.shop()));
router.get(["/faq", "/faq.html"], (req, res) => html(res, render.faqPage()));
router.get(["/process", "/process.html"], (req, res) => html(res, render.processPage()));
router.get(["/contact", "/contact.html"], (req, res) => html(res, render.contactPage()));
router.get(["/about", "/about.html"], (req, res) => html(res, render.aboutPage()));
router.get(["/blog", "/blog.html"], (req, res) => html(res, render.blogIndex()));
router.get(["/gallery", "/gallery.html"], (req, res) => html(res, render.galleryPage()));
router.get("/blog/:slug", (req, res, next) => {
  const page = render.blogPost(req.params.slug.replace(/\.html$/, ""));
  if (!page) return next();
  html(res, page);
});

router.get(["/product/:slug", "/products/:slug"], (req, res, next) => {
  // /products/<slug>.md — the same product as plain Markdown, for AI assistants
  if (req.params.slug.endsWith(".md")) {
    const p = store.product(req.params.slug.slice(0, -3));
    if (!p) return next();
    return res.type("text/markdown; charset=utf-8").set("Cache-Control", "no-cache").send(render.productMarkdown(p, store.settings()));
  }
  const page = render.product(req.params.slug.replace(/\.html$/, ""));
  if (!page) return next();
  html(res, page);
});

router.get("/sitemap.xml", (req, res) => {
  res.type("application/xml").set("Cache-Control", "public, max-age=3600").send(render.sitemap());
});

const text = (res, body) => res.type("text/plain; charset=utf-8").set("Cache-Control", "public, max-age=3600").send(body);
router.get("/llms.txt", (req, res) => text(res, render.llmsTxt()));
router.get("/llms-full.txt", (req, res) => text(res, render.llmsFull()));

router.get("/feed.xml", (req, res) => {
  res.type("application/xml").set("Cache-Control", "public, max-age=3600").send(render.merchantFeed());
});

// IndexNow (Bing, Yandex, Seznam, Naver): the key file proves we own the site
router.get(`/${indexnow.KEY}.txt`, (req, res) => text(res, indexnow.KEY));

// The spotlight is now the home page's hero; keep old links (and ?oil=) working
router.get(["/spotlight", "/spotlight.html"], (req, res) => {
  const q = req.originalUrl.indexOf("?");
  res.redirect(301, "/" + (q >= 0 ? req.originalUrl.slice(q) : ""));
});

// Store pages that no longer exist
router.get(/^\/(login|register|account|admin)(\/.*)?$/, (req, res) => res.redirect(301, "/"));

module.exports = router;
