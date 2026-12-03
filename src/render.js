"use strict";

/**
 * Server-side content for search engines, social previews and AI crawlers.
 *
 * The pages draw products with JavaScript, which Google can run but many other
 * crawlers (Bing, WhatsApp/Facebook previews, ChatGPT/Perplexity) cannot. Before a
 * page is sent, the loading skeletons are replaced with real, readable content
 * from src/data/store.json — names, prices, pack sizes, descriptions, links and
 * label images. In the browser the page scripts then redraw it as before.
 *
 * Also generates /sitemap.xml (with last-modified dates and product images) and
 * /llms.txt (a plain-text summary for AI answer engines).
 */
const fs = require("fs");
const path = require("path");
const store = require("./store");
const guides = require("./data/guides");
const { withLoader } = require("./loader-markup");

const PUBLIC = path.join(__dirname, "..", "public");
const DATA = path.join(__dirname, "data", "store.json");
const SITE = "https://varams.in";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");

/* ---------------- HTML files (cached until they change on disk) ---------------- */

const fileCache = new Map();
function readPage(rel) {
  const file = path.join(PUBLIC, rel);
  const { mtimeMs } = fs.statSync(file);
  const hit = fileCache.get(file);
  if (hit && hit.mtimeMs === mtimeMs) return hit.html;
  // Normalise Windows line endings so the skeleton markers below always match
  const html = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  fileCache.set(file, { mtimeMs, html });
  return html;
}

/** Replace `from` once if present; pages keep working unchanged if a marker is missing. */
const swap = (html, from, to) => (html.includes(from) ? html.replace(from, () => to) : html);

/* ---------------- Product snippets ---------------- */

const fromPrice = (p) => Math.min(...p.variants.map((v) => v.price));
const sizes = (p) => p.variants.map((v) => v.sizeLabel).join(", ");
const inStock = (p) => p.variants.some((v) => v.stockQty > 0);

/** A plain product card: real link, name, category, price and tagline. */
function card(p) {
  return `<article class="card ssr-card">
  <a class="card-link" href="products/${esc(p.slug)}.html" aria-label="View ${esc(p.name)}"></a>
  <div class="card-media">${p.labelFront ? `<img src="${esc(p.labelFront)}" alt="${esc(p.name)} — Varam's label" width="400" height="400" loading="lazy">` : ""}</div>
  <div class="card-body">
    <span class="kicker">${esc(p.category?.name || "Varam's")}</span>
    <h3><a href="products/${esc(p.slug)}.html">${esc(p.name)}</a></h3>
    <p class="tagline">${esc(p.tagline)}</p>
    <p class="price"><b>${inr(fromPrice(p))}</b> <span>${esc(sizes(p))}</span> · ${inStock(p) ? "In stock" : "Sold out"}</p>
  </div>
</article>`;
}

function bestsellers(products) {
  const featured = products.filter((p) => p.isFeatured && inStock(p));
  return (featured.length >= 4 ? featured : [...featured, ...products.filter((p) => !featured.includes(p))]).slice(0, 4);
}

function related(products, product) {
  const others = products.filter((p) => p.id !== product.id);
  const same = others.filter((p) => p.category?.slug === product.category?.slug);
  return [...same, ...others.filter((p) => !same.includes(p))].slice(0, 4);
}

/** Readable product details in place of the loading skeleton. */
function productBlock(p, s) {
  const isOil = !/ghee|honey/i.test(p.name);
  return `<div class="pdp" id="pdp">
      <div class="pdp-media">${p.labelFront ? `<img src="${esc(p.labelFront)}" alt="${esc(p.name)} bottle label by Varam's" width="400" height="400">` : ""}</div>
      <div class="pdp-info">
        <span class="kicker">${esc(p.category?.name || "Varam's")}</span>
        <h1>${esc(p.name)}</h1>
        <p class="lead">${esc(p.tagline)}</p>
        <p class="price-big"><b>${inr(fromPrice(p))}</b> <span>${esc(sizes(p))}</span></p>
        <p>${inStock(p) ? "In stock" : "Currently sold out"} · Delivery across India and worldwide · Free pickup at our Vijayawada store.</p>
        <h2>About this ${isOil ? "oil" : "product"}</h2>
        <p>${esc(p.description || p.tagline)}</p>
        <dl>
          <dt>Pack sizes</dt><dd>${p.variants.map((v) => `${esc(v.sizeLabel)} — ${inr(v.price)}`).join("; ")}</dd>
          <dt>Process</dt><dd>${isOil ? "Cold-pressed in a traditional wooden ghani (gaanuga), naturally settled and filtered — unrefined, no chemicals." : "Traditionally prepared, filtered and packed."}</dd>
          <dt>Order</dt><dd>Add to cart and send the order on WhatsApp (${esc(s.whatsappPhone || "+91 95157 18720")}), call ${esc(s.storePhone || "077992 28444")}, or email ${esc(s.emails?.primary || "")}.</dd>
        </dl>
        ${p.labelFull ? `<figure><img src="${esc(p.labelFull)}" alt="Printed label of Varam's ${esc(p.name)}: nutrition facts, benefits, FSSAI licence and outlets" width="1600" height="320" loading="lazy"><figcaption>Full label: nutrition facts and benefits</figcaption></figure>` : ""}
      </div>
    </div>`;
}

/** Uses, local names, storage and a short FAQ under the product (kept outside #pdp so the page script leaves it alone). */
function guideBlock(p) {
  const g = guides[p.slug];
  if (!g) return "";
  const isOil = !/ghee|honey/i.test(p.name);
  return `<section class="section pdp-guide" aria-labelledby="guide-title">
      <div class="guide-grid">
        <div class="guide-main">
          <span class="kicker">Know your ${isOil ? "oil" : esc(p.category?.name?.toLowerCase() || "product")}</span>
          <h2 id="guide-title">${esc(p.name)}: uses, storage &amp; FAQ</h2>
          <p>${esc(g.about)}</p>
          <h3>How families use it</h3>
          <ul class="guide-uses">${g.uses.map((u) => `<li>${esc(u)}</li>`).join("")}</ul>
          <h3>Storage</h3>
          <p>${esc(g.storage)}</p>
          ${g.localNames?.length ? `<p class="guide-names"><b>Also known as:</b> ${g.localNames.map(esc).join(" · ")}</p>` : ""}
        </div>
        <div class="guide-faq">
          <h3>Questions about ${esc(p.name)}</h3>
          ${g.faq.map((f) => `<details class="faq-d"><summary>${esc(f.q)}</summary><div class="faq-a">${esc(f.a)}</div></details>`).join("\n          ")}
          <p class="guide-more">More answers on delivery, payment and pickup in our <a href="faq.html">FAQ</a>.</p>
        </div>
      </div>
    </section>`;
}

function productFaqLd(p) {
  const g = guides[p.slug];
  if (!g?.faq?.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${productUrl(p)}#faq`,
    mainEntity: g.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

/** Search-friendly title and description: the product, "buy online", the starting price and the local name. */
function productMeta(p) {
  const g = guides[p.slug];
  const from = inr(fromPrice(p));
  let title = `${p.name} – Buy Online from ${from} | Varam's`;
  if (title.length > 62) title = `${p.name} – from ${from} | Varam's`; // keep it within Google's ~60 characters
  const local = g?.localNames?.[0] && !p.name.includes("(") ? ` (${g.localNames[0]})` : "";
  const packs = [...p.variants].sort((a, b) => a.price - b.price).map((v) => `${v.sizeLabel} ${inr(v.price)}`).join(", ");
  const made = /honey/i.test(p.name) ? "natural honey from" : /ghee/i.test(p.name) ? "made the traditional way by" : "wood-pressed & unrefined by";
  let desc = `${p.name}${local}, ${made} Varam's, Vijayawada. ${packs}. ${p.tagline} Delivered across India.`;
  if (desc.length > 158) desc = `${p.name}${local}, ${made} Varam's, Vijayawada. ${packs}. Delivered across India.`;
  if (desc.length > 158) desc = `${p.name}, ${made} Varam's, Vijayawada. ${packs}. Delivered across India.`;
  return { title, desc };
}

function setMeta(html, { title, desc }) {
  const t = esc(title);
  const d = esc(desc);
  return html
    .replace(/<title>[^<]*<\/title>/, () => `<title>${t}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(">)/, (m, a, b) => a + d + b)
    .replace(/(<meta property="og:title" content=")[^"]*(">)/, (m, a, b) => a + t + b)
    .replace(/(<meta property="og:description" content=")[^"]*(">)/, (m, a, b) => a + d + b)
    .replace(/(<meta name="twitter:title" content=")[^"]*(">)/, (m, a, b) => a + t + b)
    .replace(/(<meta name="twitter:description" content=")[^"]*(">)/, (m, a, b) => a + d + b);
}

/**
 * A plain footer with links to every product, for crawlers that don't run JavaScript.
 * In the browser common.js redraws #site-footer with the full interactive footer.
 */
function footerBlock() {
  const s = store.settings();
  const products = store.products();
  const cats = [...new Map(products.filter((p) => p.category).map((p) => [p.category.slug, p.category])).values()];
  return `<div id="site-footer"><footer class="site-footer"><div class="container">
      <div class="cols">
        <div><a class="brand" href="index.html"><img src="img/varam-logo-sm.jpg" alt="Varam's logo" width="44" height="44"><span><b>VARAM'S</b><small>COLD-PRESSED OILS</small></span></a>
          <p class="f-about">Cold-pressed oils, pure ghee and honey from Vijayawada.</p></div>
        <div><h4>Our oils</h4><ul>${products.map((p) => `<li><a href="products/${esc(p.slug)}.html">${esc(p.name)}</a></li>`).join("")}</ul></div>
        <div><h4>Shop</h4><ul>${cats.map((c) => `<li><a href="shop.html?category=${esc(c.slug)}">${esc(c.name)}</a></li>`).join("")}</ul></div>
        <div><h4>Help</h4><ul><li><a href="faq.html">FAQ</a></li><li><a href="process.html">Our Process</a></li><li><a href="about.html">About us</a></li><li><a href="blog.html">Blog</a></li><li><a href="gallery.html">Gallery</a></li><li><a href="contact.html">Contact &amp; Store</a></li></ul></div>
        <div class="f-contact"><h4>Contact</h4><ul class="footer-contact">
          <li><a href="tel:${esc(String(s.storePhone || "07799228444").replace(/[^\d+]/g, ""))}">Call ${esc(s.storePhone || "077992 28444")}</a></li>
          <li><a href="https://wa.me/${esc(s.whatsappNumber || "919515718720")}">WhatsApp ${esc(s.whatsappPhone || "+91 95157 18720")}</a></li>
          ${s.emails?.primary ? `<li><a href="mailto:${esc(s.emails.primary)}">${esc(s.emails.primary)}</a></li>` : ""}
          <li>${esc(s.storeAddress || "BRTS Rd, Vijayawada")}</li></ul></div>
      </div>
    </div></footer></div>`;
}
/* Loading screen component (src/loader-markup.js): added to every rendered page */
/* The header is drawn by common.js; until then the server puts the main menu links in it
   (visually hidden), so crawlers and screen readers have real navigation without JavaScript. */
const NAV_LINKS = [
  ["index.html", "Home"],
  ["shop.html", "Shop Oils"],
  ["process.html", "Our Process"],
  ["about.html", "About"],
  ["blog.html", "Blog"],
  ["gallery.html", "Gallery"],
  ["contact.html", "Contact & Store"],
  ["faq.html", "FAQ"],
];
const headerBlock = () =>
  `<div id="site-header"><nav class="sr-only ssr-nav" aria-label="Main">${NAV_LINKS.map(([href, label]) => `<a href="${href}">${esc(label)}</a>`).join("")}</nav></div>`;

const withFooter = (html) =>
  withLoader(swap(swap(html, '<div id="site-footer"></div>', footerBlock()), '<div id="site-header"></div>', headerBlock()));

const SKELETON_PDP =/<div class="pdp" id="pdp">\s*<div class="pdp-media skeleton"[^>]*><\/div>\s*<div><div class="skeleton"[^>]*><\/div><\/div>\s*<\/div>/;
const SKELETONS_4 = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
const SKELETONS_6 = SKELETONS_4 + '<div class="skeleton"></div><div class="skeleton"></div>';

/* ---------------- Pages ---------------- */

function home() {
  const products = store.products();
  let html = swap(readPage("index.html"), `<div class="grid" id="product-grid">\n          ${SKELETONS_4}\n        </div>`, `<div class="grid" id="product-grid">${bestsellers(products).map(card).join("")}</div>`);
  html = swap(html, "    <!-- FAQ teaser -->", `    ${galleryStrip()}\n\n    <!-- FAQ teaser -->`);
  return withFooter(html);
}

function faqPage() {
  return withFooter(readPage("faq.html"));
}

/** Our Process: the "Oils we press" list comes from the live catalogue. */
function processPage() {
  const oils = store
    .products()
    .map(
      (p) =>
        `<li><a href="products/${esc(p.slug)}.html">${p.labelFront ? `<img src="${esc(p.labelFront)}" alt="" width="38" height="38" loading="lazy">` : ""}<span>${esc(p.name.replace(/^Cold-Pressed\s+/i, ""))}</span><small>${inr(fromPrice(p))}</small></a></li>`,
    )
    .join("");
  return withFooter(swap(readPage("process.html"), '<ul class="proc-oils" id="proc-oils"></ul>', `<ul class="proc-oils" id="proc-oils">${oils}</ul>`));
}

function contactPage() {
  return withFooter(readPage("contact.html"));
}

/** About Us: the at-a-glance numbers come from the store data, so they stay true. */
function aboutPage() {
  const s = store.settings();
  const n = store.products().length;
  return withFooter(
    readPage("about.html")
      .replace("<!--@rating-->", () => (s.googleRating ? `${s.googleRating} ★` : "Loved"))
      .replace("<!--@reviews-->", () => (s.googleReviewCount ? `on Google, from ${s.googleReviewCount} reviews` : "by families who visit"))
      .replace("<!--@products-->", () => String(n)),
  );
}

/* ---------------- Gallery (server-rendered from src/data/gallery.js) ---------------- */

const gallery = () => require("./data/gallery");
// Stock photos are cropped to a mix of shapes so the masonry grid has rhythm
const SHAPES = [[4, 5], [1, 1], [4, 3], [3, 4], [1, 1], [5, 4]];
function galleryImage(g, i, w = 700) {
  if (!/^photo-/.test(g.src)) return { src: g.src, big: g.src, w: 400, h: 400 };
  const [a, b] = SHAPES[i % SHAPES.length];
  const h = Math.round((w * b) / a);
  const base = `https://images.unsplash.com/${g.src}?auto=format&fit=crop&q=72`;
  return { src: `${base}&w=${w}&h=${h}`, big: `https://images.unsplash.com/${g.src}?auto=format&fit=max&w=1600&q=80`, w, h };
}
function galleryItem(g, i, { lazy = true } = {}) {
  const im = galleryImage(g, i);
  return `<li class="g-item${g.own ? " g-own" : ""}" data-topic="${esc(g.topic)}">
            <button class="g-open" type="button" data-full="${esc(im.big)}" data-caption="${esc(g.caption)}" aria-label="View larger: ${esc(g.caption)}">
              <img src="${esc(im.src)}" alt="${esc(g.alt)}" width="${im.w}" height="${im.h}"${lazy ? ' loading="lazy"' : ""}>
            </button>
            <p class="g-cap">${esc(g.caption)}<small>${g.own ? "Varam's" : "Photo: Unsplash"}</small></p>
          </li>`;
}
const lightbox = `<dialog class="lightbox" id="lightbox" aria-label="Photo viewer">
      <figure><img alt="" width="1600" height="1067"><figcaption></figcaption></figure>
      <button class="lb-btn lb-prev" type="button" aria-label="Previous photo">‹</button>
      <button class="lb-btn lb-next" type="button" aria-label="Next photo">›</button>
      <button class="lb-btn lb-close" type="button" aria-label="Close">×</button>
    </dialog>`;

/** Six photos for the home page strip (the ones marked home: true). */
function galleryStrip() {
  const { photos } = gallery();
  const picks = photos.filter((g) => g.home).slice(0, 6);
  return `<section class="section gallery-home" aria-labelledby="gallery-title">
      <div class="container">
        <div class="section-head center" data-reveal="blur-in">
          <div><span class="kicker">Gallery</span><h2 id="gallery-title">From seed to bottle</h2></div>
        </div>
        <ul class="gallery gallery-strip" data-reveal data-stagger="70">
          ${picks.map((g, i) => galleryItem(g, i)).join("\n          ")}
        </ul>
        <p class="section-more"><a class="btn btn-outline" href="gallery.html">View the full gallery</a></p>
      </div>
    </section>
    ${lightbox}`;
}

/** Mix our own photos in among the others (one of ours, then two others…) for a varied grid. */
function mixPhotos(list) {
  const own = list.filter((g) => g.own);
  const other = list.filter((g) => !g.own);
  const out = [];
  while (own.length || other.length) {
    if (own.length) out.push(own.shift());
    out.push(...other.splice(0, 2));
  }
  return out;
}

function galleryPage() {
  const { TOPICS } = gallery();
  const photos = mixPhotos(gallery().photos);
  const topics = TOPICS.filter((t) => photos.some((g) => g.topic === t));
  const url = `${SITE}/gallery.html`;
  const ownCount = photos.filter((g) => g.own).length;
  return pageShell({
    url,
    title: "Gallery – Cold-Pressed Oils, Seeds & Bottles | Varam's",
    desc: "Photos of Varam's cold-pressed oil bottles, and of the seeds, pressing and kitchens behind every bottle of ghani oil from Vijayawada.",
    image: `${SITE}/${photos[0].src}`,
    bodyClass: "gallery-page",
    ld: [
      {
        "@context": "https://schema.org",
        "@type": "ImageGallery",
        "@id": `${url}#gallery`,
        url,
        name: "Varam's gallery",
        inLanguage: "en-IN",
        about: { "@id": `${SITE}/index.html#store` },
        image: photos.map((g, i) => ({
          "@type": "ImageObject",
          contentUrl: g.own ? `${SITE}/${g.src}` : galleryImage(g, i).big,
          caption: g.caption,
          ...(g.own ? { creator: { "@id": `${SITE}/index.html#store` } } : { creditText: "Unsplash", license: "https://unsplash.com/license" }),
        })),
      },
      breadcrumbLd([
        ["Home", `${SITE}/`],
        ["Gallery", url],
      ]),
    ],
    main: `    <header class="page-hero">
      <div class="container narrow">
        <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span>/</span><span aria-current="page">Gallery</span></nav>
        <p class="eyebrow"><span class="te" lang="te">చిత్రాలు</span> Gallery</p>
        <h1>From seed to bottle</h1>
        <p class="lead">Our bottles, and the seeds, fields and kitchens behind every drop of ghani oil. Tap any photo to see it larger.</p>
      </div>
    </header>

    <section class="section" aria-label="Photos">
      <div class="container">
        <div class="chips gallery-filters" role="toolbar" aria-label="Filter photos">
          <button type="button" class="chip" data-topic="All" aria-pressed="true">All</button>${topics
            .map((t) => `<button type="button" class="chip" data-topic="${esc(t)}" aria-pressed="false">${esc(t)}</button>`)
            .join("")}
        </div>
        <ul class="gallery" id="gallery">
          ${photos.map((g, i) => galleryItem(g, i, { lazy: i > 5 })).join("\n          ")}
        </ul>
        <p class="g-credits">The ${ownCount} bottle photos are Varam&#39;s own. Other photos are from <a href="https://unsplash.com" target="_blank" rel="noopener">Unsplash</a>, used under the Unsplash License.</p>
      </div>
    </section>
    ${lightbox}`,
  });
}

/* ---------------- Blog (fully server-rendered from src/data/blog.js) ---------------- */

const blogPosts = () => require("./data/blog");
const blogUrl = (p) => `${SITE}/blog/${p.slug}.html`;
const coverSrc = (p, w, h) => `${p.cover.src}?auto=format&fit=crop&w=${w}&h=${h}&q=72`;
const prettyDate = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** A complete page in the site's shell: head (meta, social, structured data) + header + main + footer. */
function pageShell({ url, title, desc, image, ogType = "website", ld = [], bodyClass = "", base = "", main, preloadImage }) {
  const t = esc(title);
  const d = esc(desc);
  return withFooter(`<!doctype html>
<html lang="en-IN">
<head>
  ${base ? `<base href="${base}">\n  ` : ""}<meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#2B4723">
  <title>${t}</title>
  <meta name="description" content="${d}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="${url}">
  <link rel="alternate" hreflang="en-IN" href="${url}">
  <link rel="alternate" hreflang="x-default" href="${url}">
  <meta property="og:site_name" content="Varam&#39;s Cold-Pressed Oils">
  <meta property="og:locale" content="en_IN">
  <meta property="og:type" content="${ogType}">
  <meta property="og:title" content="${t}">
  <meta property="og:description" content="${d}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${esc(image)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${t}">
  <meta name="twitter:description" content="${d}">
  <meta name="twitter:image" content="${esc(image)}">
  ${ld.map(ldScript).join("\n  ")}
  <link rel="icon" href="img/varam-logo-sm.jpg">
  <link rel="apple-touch-icon" href="img/varam-logo-sm.jpg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="preconnect" href="https://images.unsplash.com">${preloadImage ? `\n  <link rel="preload" as="image" href="${esc(preloadImage)}">` : ""}
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,500&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Tiro+Telugu&display=swap">
  <link rel="stylesheet" href="css/style.css">
  <link rel="stylesheet" href="css/effects.css">
  <link rel="stylesheet" href="css/theme.css"><link rel="stylesheet" href="css/refresh.css">
</head>
<body class="${bodyClass}">
  <div id="site-header"></div>

  <main id="main">
${main}
  </main>

  <div id="site-footer"></div>
  <script src="js/motion.js"></script>
  <script src="js/data.js"></script>
  <script src="js/common.js"></script>
  <script src="js/pages.js"></script>
</body>
</html>
`);
}

const breadcrumbLd = (items) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
});

function postCard(p, lazy = true) {
  return `<article class="post-card">
          <a class="post-card-link" href="blog/${esc(p.slug)}.html" aria-label="${esc(p.title)}"></a>
          <figure class="post-cover"><img src="${esc(coverSrc(p, 720, 450))}" alt="${esc(p.cover.alt)}" width="720" height="450"${lazy ? ' loading="lazy"' : ""}></figure>
          <div class="post-card-body">
            <p class="post-meta"><span class="post-tag">${esc(p.tag)}</span><span>${esc(prettyDate(p.date))} · ${p.minutes} min read</span></p>
            <h2><a href="blog/${esc(p.slug)}.html">${esc(p.title)}</a></h2>
            <p>${esc(p.description)}</p>
            <span class="post-more">Read the guide <i aria-hidden="true">→</i></span>
          </div>
        </article>`;
}

function blogIndex() {
  const posts = blogPosts();
  const [first, ...rest] = posts;
  const url = `${SITE}/blog.html`;
  return pageShell({
    url,
    title: "Blog – Cold-Pressed Oil Guides, Recipes & Care | Varam's",
    desc: "Guides from Varam's on cold-pressed (ghani) oils: how they are made, which oil suits which dish, and how to store oil, ghee and honey at home.",
    image: coverSrc(first, 1200, 630),
    bodyClass: "blog-page",
    ld: [
      {
        "@context": "https://schema.org",
        "@type": "Blog",
        "@id": `${url}#blog`,
        url,
        name: "The Varam's blog",
        inLanguage: "en-IN",
        publisher: { "@id": `${SITE}/index.html#store` },
        blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: blogUrl(p), datePublished: p.date, image: coverSrc(p, 1200, 630) })),
      },
      breadcrumbLd([
        ["Home", `${SITE}/`],
        ["Blog", url],
      ]),
    ],
    main: `    <header class="page-hero">
      <div class="container narrow">
        <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span>/</span><span aria-current="page">Blog</span></nav>
        <p class="eyebrow"><span class="te" lang="te">కథలు</span> From our kitchen</p>
        <h1>The Varam blog</h1>
        <p class="lead">Simple, honest guides to cold-pressed oil: how it is made, which oil suits which dish, and how to keep it fresh at home.</p>
      </div>
    </header>

    <section class="section" aria-label="Latest articles">
      <div class="container">
        <div class="post-feature" data-reveal="fade-up">${postCard(first, false)}</div>
        <div class="post-grid" data-reveal data-stagger="90">
        ${rest.map((p) => postCard(p)).join("\n        ")}
        </div>
      </div>
    </section>`,
  });
}

function blogPost(slug) {
  const posts = blogPosts();
  const p = posts.find((x) => x.slug === slug);
  if (!p) return null;
  const url = blogUrl(p);
  const more = posts.filter((x) => x !== p).slice(0, 3);
  const hero = coverSrc(p, 1400, 700);
  return pageShell({
    url,
    base: "../",
    title: p.seoTitle || `${p.title} | Varam's`, // the shorter search title; the page shows the full one
    desc: p.description,
    image: coverSrc(p, 1200, 630),
    ogType: "article",
    bodyClass: "post-page",
    preloadImage: hero,
    ld: [
      {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "@id": `${url}#post`,
        mainEntityOfPage: url,
        headline: p.title,
        description: p.description,
        image: [coverSrc(p, 1200, 630)],
        datePublished: p.date,
        dateModified: p.updated || p.date,
        inLanguage: "en-IN",
        articleSection: p.tag,
        author: { "@type": "Organization", name: "Varam's", url: `${SITE}/about.html` },
        publisher: { "@id": `${SITE}/index.html#store` },
        isPartOf: { "@id": `${SITE}/blog.html#blog` },
      },
      breadcrumbLd([
        ["Home", `${SITE}/`],
        ["Blog", `${SITE}/blog.html`],
        [p.title, url],
      ]),
    ],
    main: `    <article class="post">
      <header class="post-hero">
        <div class="container narrow">
          <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span>/</span><a href="blog.html">Blog</a><span>/</span><span aria-current="page">${esc(p.tag)}</span></nav>
          <p class="post-meta"><span class="post-tag">${esc(p.tag)}</span><span><time datetime="${esc(p.date)}">${esc(prettyDate(p.date))}</time> · ${p.minutes} min read</span></p>
          <h1>${esc(p.title)}</h1>
          <p class="lead">${esc(p.description)}</p>
        </div>
        <figure class="post-hero-img container"><img src="${esc(hero)}" alt="${esc(p.cover.alt)}" width="1400" height="700" fetchpriority="high"></figure>
      </header>
      <div class="container narrow prose">
${p.body.trim()}
        <aside class="post-cta">
          <div><b>Taste the difference</b><p>Cold-pressed in a wooden ghani in Vijayawada, delivered across India.</p></div>
          <a class="btn btn-primary" href="shop.html">Shop our oils</a>
        </aside>
      </div>
    </article>

    <section class="section section-paper" aria-labelledby="more-posts">
      <div class="container">
        <div class="section-head center"><div><span class="kicker">Keep reading</span><h2 id="more-posts">More from the blog</h2></div></div>
        <div class="post-grid">
        ${more.map((x) => postCard(x)).join("\n        ")}
        </div>
      </div>
    </section>`,
  });
}

function shop() {
  const products = store.products();
  const html = swap(readPage("shop.html"), `<div class="grid shop-grid" id="shop-grid">\n            ${SKELETONS_6}\n          </div>`, `<div class="grid shop-grid" id="shop-grid">${products.map(card).join("")}</div>`);
  return withFooter(html.replace(LD_ITEMLIST, () => ldScript(itemListLd(products))));
}

function product(slug) {
  const p = store.product(slug);
  if (!p) return null;
  let html = readPage(path.join("products", `${slug}.html`));
  html = html.replace(SKELETON_PDP, () => productBlock(p, store.settings()) + "\n    " + guideBlock(p));
  html = swap(html, '<div class="grid" id="related"></div>', `<div class="grid" id="related">${related(store.products(), p).map(card).join("")}</div>`);
  html = setMeta(html, productMeta(p));
  html = withFooter(html);
  // Structured data and preview image always match the live prices, stock and label photos
  const faqLd = productFaqLd(p);
  html = html.replace(LD_PRODUCT, () => ldScript(productLd(p, store.settings())) + (faqLd ? "\n  " + ldScript(faqLd) : ""));
  if (p.labelFront) html = setPreviewImage(html, abs(p.labelFront));
  // Point AI agents at the plain-Markdown copy of this page
  html = html.replace("</head>", () => `  <link rel="alternate" type="text/markdown" href="${productUrl(p).replace(/\.html$/, ".md")}">\n</head>`);
  return html;
}

/* ---------------- sitemap.xml and llms.txt ---------------- */

function lastModified() {
  return new Date(fs.statSync(DATA).mtimeMs).toISOString().slice(0, 10);
}

function sitemap() {
  const day = lastModified();
  const url = (loc, extra = "", priority = "0.7") => `  <url><loc>${SITE}/${loc}</loc><lastmod>${day}</lastmod><priority>${priority}</priority>${extra}</url>`;
  const img = (src, title) => `<image:image><image:loc>${SITE}/${esc(src)}</image:loc><image:title>${esc(title)}</image:title></image:image>`;
  const rows = [
    url("", "", "1.0"),
    url("shop.html", "", "0.9"),
    url("process.html", "", "0.7"),
    url("about.html", "", "0.6"),
    url("contact.html", "", "0.8"),
    url("faq.html", "", "0.6"),
    url("blog.html", "", "0.7"),
    url("gallery.html", "", "0.5"),
    ...blogPosts().map((p) =>
      `  <url><loc>${blogUrl(p)}</loc><lastmod>${p.updated || p.date}</lastmod><priority>0.6</priority><image:image><image:loc>${esc(coverSrc(p, 1200, 630))}</image:loc><image:title>${esc(p.title)}</image:title></image:image></url>`,
    ),
    ...store.products().map((p) =>
      url(
        `products/${p.slug}.html`,
        [p.labelFront && img(p.labelFront, `${p.name} — Varam's`), p.labelFull && img(p.labelFull, `${p.name} label and nutrition facts`)].filter(Boolean).join(""),
        "0.8",
      ),
    ),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${rows.join("\n")}
</urlset>
`;
}

function llmsTxt() {
  const s = store.settings();
  const lines = store
    .products()
    .map((p) => `- [${p.name}](${SITE}/products/${p.slug}.html): ${inr(fromPrice(p))} (${sizes(p)}). ${p.tagline}`);
  return `# Varam's — Cold-Pressed Oils, Vijayawada

> Varam's (Varam Organic Oil, వరం గానుగ నూనె) makes traditional cold-pressed (wood-pressed, gaanuga / mara chekku) oils, pure ghee and natural honey in Vijayawada, Andhra Pradesh, India. Oils are pressed slowly in a wooden ghani, left to settle naturally and bottled unrefined. Orders are accepted from all over India and other countries.

## Products
${lines.join("\n")}

## Ordering
- Shop: ${SITE}/shop.html — add to cart, then send the order on WhatsApp (+${s.whatsappNumber || "919515718720"}).
- Delivery across India (free above ${inr(s.freeDeliveryThreshold)}, otherwise ${inr(s.deliveryFee)}); free pickup at the store; international shipping quoted by email.
- Payment: UPI in India, pay at the store for pickups, payment link for orders from other countries.

## Contact
- Store: ${s.storeAddress || "BRTS Rd, Vijayawada"} (${s.storeHours || ""})
- Call: ${s.storePhone || "077992 28444"}
- WhatsApp: ${s.whatsappPhone || "+91 95157 18720"} (https://wa.me/${s.whatsappNumber || "919515718720"})
- Email: ${[s.emails?.primary, s.emails?.info, s.emails?.support].filter(Boolean).join(", ")}

## More
- How our oil is made (wooden ghani, natural settling): ${SITE}/process.html
- About Varam's: ${SITE}/about.html
- Contact, store address, hours and map: ${SITE}/contact.html
- FAQ: ${SITE}/faq.html
- Blog — guides to cold-pressed oil: ${SITE}/blog.html
${blogPosts()
  .map((p) => `  - [${p.title}](${blogUrl(p)}): ${p.description}`)
  .join("\n")}
- Everything in one file (all products, prices and FAQ answers): ${SITE}/llms-full.txt
- Each product as Markdown: ${SITE}/products/<slug>.md (for example ${SITE}/products/wood-pressed-groundnut-oil.md)
- Product catalogue as JSON: ${SITE}/api/products
- Product feed (Google Merchant format): ${SITE}/feed.xml
`;
}

/* ---------------- Structured data built from store.json ---------------- */

const abs = (src) => (/^https?:/.test(src) ? src : `${SITE}/${String(src).replace(/^\//, "")}`);
const productUrl = (p) => `${SITE}/products/${p.slug}.html`;
const productImages = (p) => [p.labelFront, p.labelFull].filter(Boolean).map(abs);
const ldScript = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

/** One year ahead, so Google's "priceValidUntil" never looks stale. */
const priceValidUntil = () => new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10);

function shippingDetails(s) {
  return {
    "@type": "OfferShippingDetails",
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
    shippingRate: { "@type": "MonetaryAmount", currency: "INR", value: s.deliveryFee ?? 60 },
    description: `Free delivery in India on orders of ₹${s.freeDeliveryThreshold ?? 999} or more; free pickup at the Vijayawada store.`,
  };
}

function productLd(p, s) {
  const until = priceValidUntil();
  const offers = p.variants.map((v) => ({
    "@type": "Offer",
    sku: v.sku,
    name: `${p.name} – ${v.sizeLabel}`,
    price: v.price,
    priceCurrency: "INR",
    priceValidUntil: until,
    availability: v.stockQty > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    itemCondition: "https://schema.org/NewCondition",
    url: productUrl(p),
    seller: { "@id": `${SITE}/index.html#store` },
    shippingDetails: shippingDetails(s),
  }));
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${productUrl(p)}#product`,
    name: p.name,
    description: p.description || p.tagline,
    image: productImages(p).length ? productImages(p) : [`${SITE}/img/varam-logo.jpg`],
    sku: p.variants[0]?.sku,
    brand: { "@type": "Brand", name: "Varam's" },
    manufacturer: { "@id": `${SITE}/index.html#store` },
    category: p.category?.name,
    countryOfOrigin: "IN",
    url: productUrl(p),
    offers: offers.length === 1 ? offers[0] : offers,
  };
}

function itemListLd(products) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Varam's cold-pressed oils, ghee and honey",
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: productUrl(p), name: p.name })),
  };
}

const LD_PRODUCT = /<script type="application\/ld\+json">\{"@context":"https:\/\/schema\.org","@type":"Product".*?<\/script>/;
const LD_ITEMLIST = /<script type="application\/ld\+json">\{"@context":"https:\/\/schema\.org","@type":"ItemList".*?<\/script>/;

/** Social preview image: the product's own label instead of the logo. */
function setPreviewImage(html, src) {
  return html
    .replace(/(<meta property="og:image" content=")[^"]*(">)/, (m, a, b) => a + esc(src) + b)
    .replace(/(<meta name="twitter:image" content=")[^"]*(">)/, (m, a, b) => a + esc(src) + b);
}

/* ---------------- FAQ (read from faq.html, the single source) ---------------- */

const stripTags = (s) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();

function faqs() {
  const html = readPage("faq.html");
  const out = [];
  const re = /<details class="faq-d"[^>]*data-cat="([^"]*)"[^>]*><summary>([\s\S]*?)<span[\s\S]*?<\/summary><div class="faq-a">([\s\S]*?)<\/div><\/details>/g;
  let m;
  while ((m = re.exec(html))) out.push({ topic: stripTags(m[1]), q: stripTags(m[2]), a: stripTags(m[3]) });
  return out;
}

/* ---------------- Plain-text and feed formats for crawlers ---------------- */

function guideMarkdown(p) {
  const g = guides[p.slug];
  if (!g) return "";
  return `
${g.about}
${g.localNames?.length ? `\nAlso known as: ${g.localNames.join(", ")}\n` : ""}
## Uses
${g.uses.map((u) => `- ${u}`).join("\n")}

## Storage
${g.storage}

## Questions
${g.faq.map((f) => `**${f.q}**\n${f.a}`).join("\n\n")}
`;
}

function productMarkdown(p, s) {
  const isOil = !/ghee|honey/i.test(p.name);
  return `# ${p.name} — Varam's

${p.tagline}

- Category: ${p.category?.name || ""}
- Price: ${p.variants.map((v) => `${inr(v.price)} for ${v.sizeLabel}${v.stockQty > 0 ? "" : " (sold out)"}`).join("; ")}
- Process: ${isOil ? "Cold-pressed (wood-pressed) in a traditional wooden ghani (gaanuga); unrefined, no chemicals." : "Traditionally prepared and filtered."}
- Made in: Vijayawada, Andhra Pradesh, India
- Page: ${productUrl(p)}
${productImages(p).map((src, i) => `- ${i ? "Full label (nutrition facts)" : "Label image"}: ${src}`).join("\n")}

## About
${p.description || p.tagline}
${guideMarkdown(p)}
## How to order
Add to cart on ${productUrl(p)} and send the order on WhatsApp (+${s.whatsappNumber || "919515718720"}), call ${s.storePhone || "077992 28444"}, or email ${s.emails?.primary || "varam@varams.in"}. Free delivery in India above ${inr(s.freeDeliveryThreshold)}, otherwise ${inr(s.deliveryFee)}; free pickup at the Vijayawada store; international orders quoted by email.
`;
}

function llmsFull() {
  const s = store.settings();
  const products = store.products();
  const byTopic = {};
  for (const f of faqs()) (byTopic[f.topic] ||= []).push(f);
  return `${llmsTxt().trim()}

---

# Full product details

${products.map((p) => productMarkdown(p, s).replace(/^# /, "## ").replace(/^## (About|Uses|Storage|Questions|How to order)/gm, "### $1")).join("\n")}
---

# Frequently asked questions

${Object.entries(byTopic)
  .map(([topic, list]) => `## ${topic}\n\n${list.map((f) => `### ${f.q}\n${f.a}\n`).join("\n")}`)
  .join("\n")}
---

# About Varam's
${s.storeName || "Varam Organic Oil"} — ${s.storeAddress || "Vijayawada, Andhra Pradesh"}. ${s.storeHours || ""}.
Google rating: ${s.googleRating || "–"} from ${s.googleReviewCount || 0} reviews (${s.googleReviewsUrl || s.mapsUrl || ""}).
Instagram: ${s.instagramUrl || ""}
`;
}

/** Google Merchant Center product feed (RSS 2.0) — for free listings in Google Shopping. */
function merchantFeed() {
  const s = store.settings();
  const items = store
    .products()
    .flatMap((p) =>
      p.variants.map(
        (v) => `  <item>
    <g:id>${esc(v.sku)}</g:id>
    <g:item_group_id>${esc(p.slug)}</g:item_group_id>
    <title>${esc(`Varam's ${p.name} – ${v.sizeLabel}`)}</title>
    <description>${esc(p.description || p.tagline)}</description>
    <link>${productUrl(p)}</link>
    <g:image_link>${esc(productImages(p)[0] || `${SITE}/img/varam-logo.jpg`)}</g:image_link>${productImages(p)
          .slice(1)
          .map((src) => `\n    <g:additional_image_link>${esc(src)}</g:additional_image_link>`)
          .join("")}
    <g:availability>${v.stockQty > 0 ? "in_stock" : "out_of_stock"}</g:availability>
    <g:price>${Number(v.price).toFixed(2)} INR</g:price>
    <g:condition>new</g:condition>
    <g:brand>Varam's</g:brand>
    <g:identifier_exists>no</g:identifier_exists>
    <g:product_type>${esc(p.category?.name || "")}</g:product_type>
    <g:size>${esc(v.sizeLabel)}</g:size>
    <g:shipping><g:country>IN</g:country><g:price>${Number(s.deliveryFee ?? 60).toFixed(2)} INR</g:price></g:shipping>
  </item>`,
      ),
    );
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
  <title>Varam's Cold-Pressed Oils</title>
  <link>${SITE}/</link>
  <description>Cold-pressed oils, pure ghee and natural honey from Vijayawada.</description>
${items.join("\n")}
</channel>
</rss>
`;
}

module.exports = { home, shop, faqPage, processPage, contactPage, aboutPage, galleryPage, blogIndex, blogPost, blogPosts, product, sitemap, llmsTxt, llmsFull, productMarkdown, merchantFeed, faqs };
