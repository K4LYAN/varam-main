/* Varam — shared header, footer, cart and WhatsApp checkout. Products and prices come from js/data.js, which the Node app builds from src/data/store.json. */
/* =====================================================================
   Varam — shared storefront script (header, cart, checkout, helpers)
   ===================================================================== */
(function () {
  "use strict";

  /* ---------------- Helpers ---------------- */

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const inr = (n) => "₹" + Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------------- Static data layer (replaces the server API) ---------------- */

  const DATA = window.VARAM_DATA || { catalog: { products: [], categories: [] }, settings: {}, coupons: [] };
  const round2 = (n) => Math.round(n * 100) / 100;

  function allVariants() {
    const map = new Map();
    for (const p of DATA.catalog.products) for (const v of p.variants) map.set(v.id, { p, v });
    return map;
  }

  function findCouponLocal(code) {
    const c = String(code || "").trim().toUpperCase();
    return DATA.coupons.find((x) => x.code === c && (!x.expiresAt || new Date(x.expiresAt) > new Date())) || null;
  }

  function couponDiscountLocal(coupon, subtotal) {
    if (!coupon) return { discount: 0, error: "" };
    if (subtotal < coupon.minOrderAmount) return { discount: 0, error: "Add items worth ₹" + coupon.minOrderAmount + " or more to use " + coupon.code };
    const d = coupon.discountType === "percent" ? (subtotal * coupon.discountValue) / 100 : coupon.discountValue;
    return { discount: round2(Math.min(d, subtotal)), error: "" };
  }

  /** Same rules as the store's server-side pricing (pricingService.quote). */
  function quoteLocal({ items, couponCode, fulfillment, country = "India" }) {
    const variants = allVariants();
    const merged = new Map();
    for (const it of Array.isArray(items) ? items.slice(0, 100) : []) {
      const id = Number(it && it.variantId);
      const q = Math.floor(Number(it && it.quantity));
      if (Number.isInteger(id) && id > 0 && q > 0) merged.set(id, Math.min(50, (merged.get(id) || 0) + q));
    }
    const lines = [...merged].map(([variantId, quantity]) => {
      const hit = variants.get(variantId);
      if (!hit) return { variantId, quantity, available: false, stock: 0, reason: "No longer available" };
      const { p, v } = hit;
      const stock = Number(v.stockQty);
      return {
        variantId, productId: p.id, name: p.name, slug: p.slug, sizeLabel: v.sizeLabel, sku: v.sku, imageUrl: p.imageUrl,
        accentColor: p.accentColor, unitPrice: v.price, mrp: v.mrp, quantity, stock, available: stock > 0,
        reason: stock <= 0 ? "Out of stock" : stock < quantity ? "Only " + stock + " left" : "", lineTotal: round2(v.price * quantity),
      };
    });
    const valid = lines.filter((l) => l.available && l.stock >= l.quantity);
    const subtotal = round2(valid.reduce((s, l) => s + l.lineTotal, 0));
    const international = fulfillment !== "pickup" && country !== "India";
    let coupon = null;
    let couponError = "";
    if (couponCode) {
      coupon = findCouponLocal(couponCode);
      if (!coupon) couponError = "This coupon code is not valid or has expired";
    }
    const { discount, error } = couponDiscountLocal(coupon, subtotal);
    if (error) couponError = error;
    const applied = coupon && !error ? coupon : null;
    const threshold = Number(DATA.settings.freeDeliveryThreshold) || 0;
    const fee = Number(DATA.settings.deliveryFee) || 0;
    const deliveryFee = international || fulfillment === "pickup" || subtotal === 0 ? 0 : subtotal >= threshold ? 0 : fee;
    return {
      lines, itemCount: valid.reduce((n, l) => n + l.quantity, 0), subtotal,
      discount: applied ? discount : 0, couponCode: applied ? applied.code : null, couponError, deliveryFee,
      freeDeliveryThreshold: threshold,
      amountToFreeDelivery: fulfillment === "pickup" || international ? 0 : Math.max(0, round2(threshold - subtotal)),
      international, country: international ? country : "India",
      total: round2(subtotal - (applied ? discount : 0) + deliveryFee),
      hasProblems: lines.some((l) => !l.available || l.stock < l.quantity),
    };
  }

  /** Answers the requests the storefront scripts make — in the browser, from js/data.js. */
  async function api(method, url, body) {
    const u = new URL(url, "http://local");
    const p = u.pathname;
    if (method === "GET" && p === "/api/catalog") return { ...DATA.catalog, settings: DATA.settings };
    if (method === "GET" && p === "/api/settings") return DATA.settings;
    if (method === "GET" && p === "/api/auth/me") return { user: null };
    if (method === "GET" && p.startsWith("/api/products/")) {
      const slug = decodeURIComponent(p.slice("/api/products/".length));
      const products = DATA.catalog.products;
      const product = products.find((x) => x.slug === slug);
      if (!product) {
        const err = new Error("Product not found");
        err.status = 404;
        throw err;
      }
      const others = products.filter((x) => x.id !== product.id);
      const same = others.filter((x) => x.category?.slug === product.category?.slug);
      const rest = others.filter((x) => x.category?.slug !== product.category?.slug);
      return { product, related: [...same, ...rest].slice(0, 4) };
    }
    if (method === "POST" && p === "/api/checkout/quote") return quoteLocal(body || {});
    if (method === "POST" && p === "/api/orders") {
      // No server: the order is only numbered here and sent on WhatsApp
      const q = quoteLocal(body || {});
      if (!q.itemCount || q.hasProblems) {
        const err = new Error("Please review your cart — some items are unavailable.");
        err.status = 409;
        throw err;
      }
      const d = new Date();
      const ymd = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
      const abc = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
      const rand = Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) => abc[n % abc.length]).join("");
      return {
        orderNumber: "VRM-" + ymd + "-" + rand,
        lines: q.lines.filter((l) => l.available),
        subtotal: q.subtotal, discount: q.discount, deliveryFee: q.deliveryFee, total: q.total,
        international: q.international, country: q.country, fulfillment: body.fulfillment,
      };
    }
    if (method === "POST" && p === "/api/coupons/validate") {
      const coupon = findCouponLocal(body && body.code);
      if (!coupon) return { valid: false, error: "This coupon code is not valid or has expired" };
      const { subtotal } = quoteLocal({ items: body.items, fulfillment: "pickup" });
      const { discount, error } = couponDiscountLocal(coupon, subtotal);
      if (error) return { valid: false, error };
      return { valid: true, code: coupon.code, discount, message: coupon.discountType === "percent" ? coupon.discountValue + "% off applied" : "₹" + coupon.discountValue + " off applied" };
    }
    const err = new Error("This is not available on the static site");
    err.status = 404;
    throw err;
  }

  function debounce(fn, ms) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  }

  const store = {
    get(k, fallback) {
      try {
        const v = localStorage.getItem(k);
        return v === null ? fallback : JSON.parse(v);
      } catch {
        return fallback;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch {
        /* storage unavailable */
      }
    },
  };

  /* ---------------- Icons ---------------- */

  const I = {
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l1 14H5L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7"/></svg>',
    star: '<svg viewBox="0 0 20 20" fill="currentColor"><path d="M10 1.5l2.6 5.5 6 .7-4.4 4.1 1.2 5.9L10 14.8l-5.4 2.9 1.2-5.9L1.4 7.7l6-.7z"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Z"/><path d="M5 19 13 11"/></svg>',
    drop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3c3.5 4.6 5.5 8 5.5 11a5.5 5.5 0 0 1-11 0c0-3 2-6.4 5.5-11Z"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>',
    store: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9 5 4h14l1 5M4 9v11h16V9M4 9h16M9 20v-6h6v6"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.05 4.91A9.82 9.82 0 0 0 12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.91-7.01Zm-7.01 15.24a8.23 8.23 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.83 2.42a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.5 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.5 0 5.6 3.4 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2Z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
    nav: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11 22 2l-9 19-2-8-8-2Z"/></svg>',
  };

  /* ---------------- Bottle render (used when no product photo) ---------------- */

  let bottleId = 0;
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const c = (v) => Math.max(0, Math.min(255, Math.round(v * (1 + amt))));
    return "#" + ((c((n >> 16) & 255) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).padStart(6, "0");
  }
  /**
   * Bottle drawing. With `labelSrc` (the product's real label front, img/labels/…-front.jpg)
   * the printed label is wrapped onto the bottle; otherwise a drawn VARAM label is used.
   */
  function bottleSvg(name, tone, size, labelSrc) {
    const id = "b" + ++bottleId;
    const t = /^#[0-9a-f]{6}$/i.test(tone || "") ? tone : "#D97706";
    const jar = /ghee|honey/i.test(name);
    const label = String(name)
      .replace(/^(cold-pressed|wood-pressed|kachi ghani|pure)\s+/i, "").replace(/\s*\(kachi ghani\)$/i, "")
      .replace(/\s+oil$/i, "")
      .toUpperCase();
    const body = jar
      ? "M58 150 Q44 150 44 168 L44 428 Q44 450 66 450 L174 450 Q196 450 196 428 L196 168 Q196 150 182 150 Z"
      : "M103 74 L103 112 C103 134 52 146 52 180 L52 430 Q52 450 72 450 L168 450 Q188 450 188 430 L188 180 C188 146 137 134 137 112 L137 74 Z";
    const top = jar ? 178 : 196;
    const cap = jar
      ? `<rect x="50" y="110" width="140" height="46" rx="8" fill="url(#c${id})"/><rect x="50" y="144" width="140" height="7" fill="#F59E0B"/>`
      : `<rect x="99" y="30" width="42" height="50" rx="5" fill="url(#c${id})"/><rect x="99" y="66" width="42" height="7" fill="#F59E0B"/>`;
    const fs = label.length > 12 ? 10 : 12.5;
    return `<svg class="bottle-svg" viewBox="0 0 240 480" role="img" aria-label="${esc(name)}">
<defs><clipPath id="k${id}"><path d="${body}"/></clipPath>
<linearGradient id="o${id}" x1="0" x2="1"><stop offset="0" stop-color="${shade(t, -0.38)}"/><stop offset=".3" stop-color="${t}"/><stop offset=".55" stop-color="${shade(t, 0.2)}"/><stop offset=".8" stop-color="${t}"/><stop offset="1" stop-color="${shade(t, -0.38)}"/></linearGradient>
<linearGradient id="c${id}" x1="0" x2="1"><stop offset="0" stop-color="#7f1d1d"/><stop offset=".45" stop-color="#dc2626"/><stop offset="1" stop-color="#7f1d1d"/></linearGradient>
<linearGradient id="g${id}" x1="0" x2="1"><stop offset="0" stop-color="#1c1208" stop-opacity=".34"/><stop offset=".13" stop-color="#1c1208" stop-opacity="0"/><stop offset=".22" stop-color="#fff" stop-opacity=".5"/><stop offset=".29" stop-color="#fff" stop-opacity="0"/><stop offset=".74" stop-color="#fff" stop-opacity="0"/><stop offset=".83" stop-color="#fff" stop-opacity=".22"/><stop offset=".9" stop-color="#1c1208" stop-opacity=".05"/><stop offset="1" stop-color="#1c1208" stop-opacity=".36"/></linearGradient></defs>
<ellipse cx="120" cy="456" rx="92" ry="12" fill="#000" opacity=".12"/>
<g clip-path="url(#k${id})"><rect width="240" height="480" fill="#fdf8ee" opacity=".6"/><rect y="${top}" width="240" height="300" fill="url(#o${id})"/><ellipse cx="120" cy="${top}" rx="70" ry="4.5" fill="#fff" opacity=".38"/><ellipse cx="120" cy="447" rx="64" ry="5" fill="#fff" opacity=".18"/><rect width="240" height="480" fill="url(#g${id})"/></g>
<path d="${body}" fill="none" stroke="#3b2a17" stroke-opacity=".25" stroke-width="1.2"/>${cap}
${labelSrc && !jar ? realLabel(id, labelSrc, size) : drawnLabel(id, name, label, fs, jar, size)}
</svg>`;
  }

  /** The product's printed label, clipped to the bottle with cylinder shading so it reads as wrapped. */
  function realLabel(id, src, size) {
    return `<defs><clipPath id="l${id}"><rect x="56" y="222" width="128" height="134" rx="3"/></clipPath>
<linearGradient id="w${id}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".34"/><stop offset=".16" stop-color="#000" stop-opacity=".06"/><stop offset=".32" stop-color="#fff" stop-opacity=".2"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".36"/></linearGradient></defs>
<image href="${esc(src)}" x="56" y="222" width="128" height="134" preserveAspectRatio="xMidYMid slice" clip-path="url(#l${id})"/>
<rect x="56" y="222" width="128" height="134" rx="3" fill="url(#w${id})"/>
<rect x="56" y="222" width="128" height="134" rx="3" fill="none" stroke="#3b2a17" stroke-opacity=".18"/>
${size ? `<rect x="56" y="358" width="128" height="22" rx="3" fill="#fffdf8" opacity=".94"/><text x="120" y="373" text-anchor="middle" font-family="Inter, sans-serif" font-weight="700" font-size="8.5" letter-spacing="1.2" fill="#7A2E1D">${esc(String(size).toUpperCase())}</text>` : ""}`;
  }

  /** Drawn VARAM label (ghee, honey, or any product without label artwork). */
  function drawnLabel(id, name, label, fs, jar, size) {
    return `<rect x="62" y="248" width="116" height="156" rx="3" fill="#fffdf8"/><rect x="67" y="253" width="106" height="146" rx="2" fill="none" stroke="#D92D20" stroke-width=".9"/>
<text x="120" y="300" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="22" letter-spacing="4" fill="#D92D20">VARAM</text>
<line x1="94" x2="146" y1="312" y2="312" stroke="#F59E0B" stroke-width="1.2"/>
<text x="120" y="336" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" font-size="${fs}" fill="#111827">${esc(label)}</text>
<text x="120" y="353" text-anchor="middle" font-family="Inter, sans-serif" font-weight="600" font-size="6.6" letter-spacing="1.6" fill="#4B5563">${jar ? (/honey/i.test(name) ? "NATURAL HONEY" : "TRADITIONAL GHEE") : "COLD-PRESSED OIL"}</text>
${size ? `<text x="120" y="386" text-anchor="middle" font-family="Inter, sans-serif" font-weight="700" font-size="8" letter-spacing="1.2" fill="#D97706">${esc(String(size).toUpperCase())}</text>` : ""}`;
  }

  /* What each product is made from: free Unsplash photos used behind its bottle (home hero
     and product cards). "white" photos were shot on white and blend straight into the
     page; "blob" photos fill the frame and get a soft round edge. */
  const INGREDIENTS = {
    "wood-pressed-groundnut-oil": ["1549978113-29eb25c8177f", "Groundnuts in their shells", "blob"],
    "wood-pressed-white-sesame-oil": ["1778048840964-d221d23b86ee", "Sesame seeds", "blob"],
    "wood-pressed-black-sesame-oil": ["1608797179015-0f64ad48744b", "Black sesame seeds", "white"],
    "wood-pressed-coconut-oil": ["1643171785612-163ed13cf1b4", "A whole and a halved coconut", "white"],
    "kachi-ghani-mustard-oil": ["1701188543419-f2e932565056", "Mustard seeds with a spoon", "white"],
    "wood-pressed-sunflower-oil": ["1566669086984-077347c1f4bb", "A sunflower", "blob"],
    "pure-castor-oil": ["1790546198349-2280fbe58ce5", "Castor plant seed pods", "blob"],
    "pure-ghee": ["1573812461383-e5f8b759d12e", "A jar of ghee with a spoon", "white"],
    "pure-honey": ["1623018697148-8350cf18e64e", "Golden honeycomb", "blob"],
  };
  function ingredient(slug, width = 700) {
    const it = INGREDIENTS[slug];
    if (!it) return null;
    return { src: `https://images.unsplash.com/photo-${it[0]}?auto=format&fit=crop&w=${width}&q=72`, alt: it[1], kind: it[2] };
  }

  function productVisual(p, size) {
    return p.imageUrl
      ? `<img class="photo" src="${esc(p.imageUrl)}" alt="${esc(p.name)}" loading="lazy">`
      : bottleSvg(p.name, p.accentColor, size, p.labelFront);
  }

  /* ---------------- Toasts ---------------- */

  function toast(message, { error = false, action } = {}) {
    let box = $(".toasts");
    if (!box) {
      box = document.createElement("div");
      box.className = "toasts";
      box.setAttribute("aria-live", "polite");
      document.body.appendChild(box);
    }
    const el = document.createElement("div");
    el.className = "toast" + (error ? " err" : "");
    el.innerHTML = `<span>${esc(message)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ""}`;
    if (action) el.querySelector("button").addEventListener("click", () => {
      action.onClick();
      el.remove();
    });
    box.appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  /* ---------------- App state ---------------- */

  const state = {
    settings: null,
    user: null,
    catalog: null, // { products, categories }
    ready: null,
  };

  async function loadCatalog() {
    if (!state.catalog) {
      const data = await api("GET", "/api/catalog");
      state.catalog = { products: data.products, categories: data.categories };
      state.settings = data.settings;
    }
    return state.catalog;
  }

  function findVariant(variantId) {
    for (const p of state.catalog?.products || []) {
      const v = p.variants.find((x) => x.id === variantId);
      if (v) return { product: p, variant: v };
    }
    return null;
  }

  /* ---------------- Cart (kept in this browser) ---------------- */

  const CART_KEY = "varam_cart_v1";
  const PREF_KEY = "varam_checkout_v1";

  const Cart = {
    items: [],
    prefs: Object.assign({ fulfillment: "delivery", couponCode: "" }, store.get(PREF_KEY, {})),
    quote: null,
    listeners: new Set(),

    count() {
      return this.items.reduce((n, i) => n + i.quantity, 0);
    },
    load() {
      this.items = (store.get(CART_KEY, []) || []).filter((i) => Number(i.variantId) > 0 && Number(i.quantity) > 0);
      this.changed(false);
    },
    async setQty(variantId, quantity) {
      quantity = Math.max(0, Math.min(50, Math.floor(quantity)));
      const existing = this.items.find((i) => i.variantId === variantId);
      if (quantity === 0) this.items = this.items.filter((i) => i.variantId !== variantId);
      else if (existing) existing.quantity = quantity;
      else this.items.push({ variantId, quantity });
      store.set(CART_KEY, this.items);
      this.changed(true);
    },
    async add(variantId, quantity = 1) {
      const current = this.items.find((i) => i.variantId === variantId)?.quantity || 0;
      await this.setQty(variantId, current + quantity);
    },
    async remove(variantId) {
      await this.setQty(variantId, 0);
    },
    async clear() {
      this.items = [];
      store.set(CART_KEY, []);
      this.changed(true);
    },
    setPref(k, v) {
      this.prefs[k] = v;
      store.set(PREF_KEY, this.prefs);
      this.refreshQuote();
    },
    changed(bump) {
      updateBadge(bump);
      this.refreshQuote();
      this.listeners.forEach((fn) => fn());
    },
    quoteSeq: 0,
    refreshQuote: debounce(async function () {
      const seq = ++Cart.quoteSeq;
      let q = null;
      try {
        q = await api("POST", "/api/checkout/quote", {
          items: Cart.items,
          couponCode: Cart.prefs.couponCode,
          fulfillment: isIntl() ? "delivery" : Cart.prefs.fulfillment,
          country: isIntl() ? Cart.prefs.country || "Outside India" : "India",
        });
      } catch {
        q = null;
      }
      if (seq !== Cart.quoteSeq) return; // a newer quote is on its way; drop this stale one
      Cart.quote = q;
      renderDrawer();
    }, 120),
  };

  function updateBadge(bump) {
    const n = Cart.count();
    $$(".cart-count").forEach((el) => {
      el.textContent = n > 99 ? "99+" : String(n);
      el.classList.toggle("hidden", n === 0);
      if (bump) {
        el.classList.remove("bump");
        void el.offsetWidth;
        el.classList.add("bump");
      }
    });
    $$("[data-cart-label]").forEach((el) => el.setAttribute("aria-label", `Open cart, ${n} item${n === 1 ? "" : "s"}`));
  }

  /* ---------------- Header & footer ---------------- */

  const NAV = [
    { href: "shop.html", label: "Shop Oils" },
    { href: "process.html", label: "Our Process" },
    { href: "about.html", label: "About" },
    { href: "blog.html", label: "Blog" },
    { href: "gallery.html", label: "Gallery" },
    { href: "contact.html", label: "Contact & Store" },
    { href: "faq.html", label: "FAQ" },
  ];

  /** Countries for orders from outside India (any other country can be typed after choosing "Other"). */
  const COUNTRIES = [
    "United States", "United Kingdom", "Canada", "Australia", "New Zealand", "United Arab Emirates", "Saudi Arabia", "Qatar",
    "Kuwait", "Oman", "Bahrain", "Singapore", "Malaysia", "Sri Lanka", "Nepal", "Bangladesh", "Germany", "France",
    "Netherlands", "Ireland", "Italy", "Switzerland", "Sweden", "Norway", "Denmark", "Japan", "South Africa", "Kenya", "Mauritius",
  ];
  const isIntl = () => Cart.prefs.fulfillment === "international";

  function telHref(p) {
    return "tel:+91" + String(p || "").replace(/\D/g, "").slice(-10);
  }
  /** WhatsApp chat link. settings.whatsappNumber is the WhatsApp line; storePhone is for calls. */
  function waHref(s, text) {
    return `https://wa.me/${String(s.whatsappNumber || "").replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
  }

  function utilityTrack(s, copy) {
    const tab = copy ? ' tabindex="-1"' : "";
    // "Free home delivery on orders above ₹999 · Free pickup at our Vijayawada store" → two items
    const [delivery, pickup] = String(s.announcement || "").split(/\s+·\s+/);
    const items = [
      s.whatsappNumber ? `<a href="${waHref(s)}" target="_blank" rel="noopener"${tab}>${I.wa}WhatsApp: ${esc(s.whatsappPhone || "+" + s.whatsappNumber)}</a>` : "",
      s.emails?.primary ? `<a href="mailto:${esc(s.emails.primary)}"${tab}>${I.mail}${esc(s.emails.primary)}</a>` : "",
      s.storeHours ? `<span>${I.clock}${esc(s.storeHours)}</span>` : "",
      delivery ? `<span>${I.truck}${esc(delivery)}</span>` : "",
      pickup ? `<span>${I.store}${esc(pickup)}</span>` : "",
    ].filter(Boolean);
    return `<div class="marquee-track"${copy ? ' aria-hidden="true"' : ""}>${items.join('<i class="dot" aria-hidden="true"></i>')}<i class="dot end" aria-hidden="true"></i></div>`;
  }

  /** The top bar scrolls only when its items don't fit on one line. */
  function fitUtility(bar) {
    if (!bar) return;
    bar.classList.add("static");
    const track = $(".marquee-track", bar);
    if (track && track.scrollWidth > bar.clientWidth - 16) bar.classList.remove("static");
  }

  function renderHeader() {
    const s = state.settings;
    const mount = $("#site-header");
    if (!mount || !s) return;
    mount.innerHTML = `
      <a class="skip" href="${location.pathname}#main">Skip to content</a>
      <div class="utility" aria-label="Store contact and delivery"><div class="marquee">${utilityTrack(s)}${utilityTrack(s, true)}</div></div>
      <header class="site-header"><div class="container">
        <a class="brand" href="index.html" aria-label="Varam&#39;s home"><img src="img/varam-logo-sm.jpg" alt="" width="44" height="44"><span><b>VARAM&#39;S</b><small>COLD-PRESSED OILS</small></span></a>
        <nav class="main-nav" aria-label="Main">${NAV.map((n) => `<a href="${n.href}"${location.pathname.endsWith("/" + n.href) ? ' aria-current="page"' : ""}>${n.label}</a>`).join("")}</nav>
        <div class="header-search" role="search">${I.search}
          <input type="search" id="site-search" placeholder="Search oils, ghee, honey…" autocomplete="off" aria-label="Search products" aria-controls="search-results">
          <div class="search-results hidden" id="search-results" role="listbox"></div></div>
        <div class="header-actions">
          <button class="icon-btn cart-btn" type="button" data-open-cart data-cart-label aria-label="Open cart">${I.bag}<span class="cart-count hidden">0</span></button>
          <button class="icon-btn menu-btn" type="button" aria-expanded="false" aria-controls="mobile-nav" aria-label="Menu">${I.menu}</button>
        </div>
      </div>
      <nav class="mobile-nav hidden" id="mobile-nav" aria-label="Mobile">
        <div class="mobile-search header-search" style="display:block;max-width:none">${I.search}<input type="search" id="mobile-search" placeholder="Search products…" aria-label="Search products"></div>
        ${NAV.map((n) => `<a href="${n.href}">${n.label}</a>`).join("")}
      </nav></header>`;

    const menuBtn = $(".menu-btn", mount);
    const mobile = $("#mobile-nav", mount);
    menuBtn.addEventListener("click", () => {
      const open = mobile.classList.toggle("hidden") === false;
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.innerHTML = open ? I.close : I.menu;
    });
    $$("#mobile-nav a", mount).forEach((a) => a.addEventListener("click", () => menuBtn.click()));
    // Close the menu on a tap outside the island, or with Escape
    const menuOpen = () => !mobile.classList.contains("hidden");
    document.addEventListener("click", (e) => {
      // (a tap on the menu button swaps its icon, so the tapped node may already be detached)
      if (menuOpen() && e.target.isConnected && !e.target.closest(".site-header .container, #mobile-nav")) menuBtn.click();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menuOpen()) {
        menuBtn.click();
        menuBtn.focus();
      }
    });
    const bar = $(".utility", mount);
    fitUtility(bar);
    window.addEventListener("resize", () => fitUtility(bar));
    document.fonts?.ready.then(() => fitUtility(bar));
    wireSearch($("#site-search", mount), $("#search-results", mount));
    $("#mobile-search", mount).addEventListener("keydown", (e) => {
      if (e.key === "Enter") goSearch(e.target.value);
    });
    updateBadge(false);
  }

  function goSearch(q) {
    const term = String(q || "").trim();
    if (window.VARAM_HOME && typeof window.VARAM_HOME.search === "function") {
      window.VARAM_HOME.search(term);
      document.getElementById("shop")?.scrollIntoView({ behavior: "smooth" });
    } else {
      location.href = "shop.html?q=" + encodeURIComponent(term);
    }
  }

  function wireSearch(input, box) {
    let active = -1;
    const run = debounce(async () => {
      const term = input.value.trim().toLowerCase();
      if (!term) {
        box.classList.add("hidden");
        return;
      }
      const { products } = await loadCatalog();
      const hits = products
        .filter((p) => [p.name, p.tagline, p.category?.name].join(" ").toLowerCase().includes(term))
        .slice(0, 6);
      active = -1;
      box.innerHTML = hits.length
        ? hits
            .map(
              (p) =>
                `<a href="products/${esc(p.slug)}.html" role="option" data-name="${esc(p.name)}"><span class="thumb">${bottleSvg(p.name, p.accentColor, "", p.labelFront)}</span><span><b>${esc(p.name)}</b><br><span class="muted">from ${inr(Math.min(...p.variants.map((v) => v.price)))}</span></span></a>`,
            )
            .join("")
        : `<p class="muted">No products found for “${esc(input.value.trim())}”</p>`;
      box.classList.remove("hidden");
    }, 120);
    input.addEventListener("input", run);
    input.addEventListener("keydown", (e) => {
      const links = $$("a", box);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        active = (active + (e.key === "ArrowDown" ? 1 : -1) + links.length) % Math.max(1, links.length);
        links.forEach((l, i) => l.classList.toggle("active", i === active));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (active >= 0 && links[active]) links[active].click();
        else {
          box.classList.add("hidden");
          goSearch(input.value);
        }
      } else if (e.key === "Escape") box.classList.add("hidden");
    });
    document.addEventListener("click", (e) => {
      if (!box.contains(e.target) && e.target !== input) box.classList.add("hidden");
    });
  }

  function renderFooter() {
    const s = state.settings;
    const mount = $("#site-footer");
    if (!mount || !s) return;
    const cats = (state.catalog?.categories || []).map((c) => `<li><a href="shop.html?category=${esc(c.slug)}">${esc(c.name)}</a></li>`).join("");
    mount.innerHTML = `<footer class="site-footer"><div class="container">
      <div class="cols">
        <div><a class="brand" href="index.html"><img src="img/varam-logo-sm.jpg" alt="" width="44" height="44"><span><b>VARAM&#39;S</b><small>COLD-PRESSED OILS</small></span></a>
          <p class="f-about">Cold-pressed oils, pure ghee and honey from Vijayawada.</p></div>
        <div><h4>Our oils</h4><ul>${(state.catalog?.products || []).map((p) => `<li><a href="products/${esc(p.slug)}.html">${esc(p.name)}</a></li>`).join("")}</ul></div>
        <div><h4>Shop</h4><ul>${cats}</ul></div>
        <div><h4>Help</h4><ul><li><a href="faq.html">FAQ</a></li><li><a href="process.html">Our Process</a></li><li><a href="about.html">About us</a></li><li><a href="blog.html">Blog</a></li><li><a href="gallery.html">Gallery</a></li><li><a href="contact.html">Contact &amp; Store</a></li>${
          s.instagramUrl ? `<li><a href="${esc(s.instagramUrl)}" target="_blank" rel="noopener">Instagram</a></li>` : ""
        }</ul></div>
        <div class="f-contact"><h4>Contact</h4><ul class="footer-contact">
          <li>${I.phone}<a href="${telHref(s.storePhone)}">Call ${esc(s.storePhone)}</a></li>
          ${s.whatsappNumber ? `<li>${I.wa}<a href="${waHref(s)}" target="_blank" rel="noopener">WhatsApp ${esc(s.whatsappPhone || "+" + s.whatsappNumber)}</a></li>` : ""}
          ${s.emails?.primary ? `<li>${I.mail}<a href="mailto:${esc(s.emails.primary)}">${esc(s.emails.primary)}</a></li>` : ""}
          <li>${I.pin}<span>BRTS Rd, Vijayawada</span></li></ul></div>
      </div>
      <div class="legal"><span>© ${new Date().getFullYear()} Varam&#39;s · Varam Organic Oil, Vijayawada</span><span>Shipping across India &amp; worldwide</span></div>
    </div></footer>
    <div class="contact-float">
      <a class="call-float" href="${telHref(s.storePhone)}" aria-label="Call Varam on ${esc(s.storePhone)}">${I.phone}<span>Call</span></a>
      <a class="wa-float" href="${waHref(s, "Hello Varam! I'd like to know more about your oils.")}" target="_blank" rel="noopener" aria-label="Chat with Varam on WhatsApp, ${esc(s.whatsappPhone || "")}">${I.wa}<span>WhatsApp</span></a>
    </div>`;
  }

  /* ---------------- Cart drawer & checkout ---------------- */

  let drawerEl;
  let backdropEl;
  let drawerStep = "cart"; // cart | checkout

  function ensureDrawer() {
    if (drawerEl) return;
    backdropEl = document.createElement("div");
    backdropEl.className = "backdrop hidden";
    drawerEl = document.createElement("aside");
    drawerEl.className = "drawer";
    drawerEl.setAttribute("role", "dialog");
    drawerEl.setAttribute("aria-modal", "true");
    drawerEl.setAttribute("aria-label", "Your cart");
    drawerEl.setAttribute("aria-hidden", "true");
    drawerEl.inert = true;
    document.body.append(backdropEl, drawerEl);
    backdropEl.addEventListener("click", closeDrawer);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && drawerEl.classList.contains("open")) closeDrawer();
    });
    drawerEl.addEventListener("click", onDrawerClick);
    drawerEl.addEventListener("change", (e) => {
      if (e.target.id === "co-country") {
        $("#co-country-other-wrap", drawerEl)?.classList.toggle("hidden", e.target.value !== "__other");
        if (e.target.value === "__other") $("#co-country-other", drawerEl)?.focus();
        return;
      }
    });
    drawerEl.addEventListener("submit", onCheckoutSubmit);
  }

  function openDrawer() {
    ensureDrawer();
    drawerStep = "cart";
    backdropEl.classList.remove("hidden");
    requestAnimationFrame(() => backdropEl.classList.add("show"));
    drawerEl.classList.add("open", "opening");
    clearTimeout(drawerEl._openingTimer);
    drawerEl._openingTimer = setTimeout(() => drawerEl.classList.remove("opening"), 900);
    drawerEl.inert = false;
    drawerEl.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    renderDrawer();
    Cart.refreshQuote();
    setTimeout(() => $(".drawer-head button", drawerEl)?.focus(), 50);
  }

  function closeDrawer() {
    if (!drawerEl) return;
    drawerEl.classList.remove("open");
    drawerEl.inert = true;
    drawerEl.setAttribute("aria-hidden", "true");
    backdropEl.classList.remove("show");
    setTimeout(() => backdropEl.classList.add("hidden"), 250);
    document.body.style.overflow = "";
  }

  function lineView(l) {
    const meta = findVariant(l.variantId);
    const name = l.name || meta?.product.name || "Product";
    const visual = l.imageUrl ? `<img src="${esc(l.imageUrl)}" alt="">` : bottleSvg(name, l.accentColor || meta?.product.accentColor, "", meta?.product.labelFront);
    const problem = !l.available || l.stock < l.quantity;
    const slug = l.slug || meta?.product.slug;
    return `<div class="line-item" data-line="${l.variantId}">
      <a class="thumb" href="${slug ? `products/${esc(slug)}.html` : "#"}" tabindex="-1" aria-hidden="true">${visual}</a>
      <div class="info">
        <div class="li-top">${slug ? `<a class="name" href="products/${esc(slug)}.html"><b>${esc(name)}</b></a>` : `<b>${esc(name)}</b>`}
          <button class="li-remove" type="button" data-remove="${l.variantId}" aria-label="Remove ${esc(name)} from cart">${I.close}</button></div>
        <div class="meta">${esc(l.sizeLabel || "")}${l.unitPrice ? ` · ${inr(l.unitPrice)} each${l.mrp > l.unitPrice ? `<span class="mrp">${inr(l.mrp)}</span>` : ""}` : ""}</div>
        ${problem ? `<div class="warn">${esc(l.reason || "Unavailable")}</div>` : ""}
        <div class="controls">
          <div class="qty" role="group" aria-label="Quantity for ${esc(name)}">
            <button type="button" data-qty="${l.variantId}" data-delta="-1" aria-label="${l.quantity <= 1 ? "Remove" : "Decrease"}">−</button>
            <span aria-live="polite">${l.quantity}</span>
            <button type="button" data-qty="${l.variantId}" data-delta="1" aria-label="Increase" ${(l.stock && l.quantity >= l.stock) || l.quantity >= 50 ? "disabled" : ""}>+</button>
          </div>
          <b class="li-total">${l.lineTotal ? inr(l.lineTotal) : ""}</b>
        </div>
      </div></div>`;
  }

  function renderDrawer() {
    if (!drawerEl || !drawerEl.classList.contains("open")) return;
    const q = Cart.quote;
    const s = state.settings || {};
    const count = Cart.count();
    let body;
    let foot = "";

    if (!Cart.items.length) {
      body = `<div class="empty" style="margin-top:24px;border:0"><div class="empty-art">${I.bag}</div><h3>Your cart is empty</h3><p class="muted" style="margin:6px 0 16px">Add some cold-pressed goodness.</p><a class="btn btn-primary" href="shop.html" data-close>Shop Oils</a></div>${upsellHtml()}`;
    } else if (drawerStep === "checkout") {
      const pickup = Cart.prefs.fulfillment === "pickup";
      const intl = isIntl();
      const country = Cart.prefs.country || "";
      body = `<form class="form" id="checkout-form" novalidate>
        <button type="button" class="link-btn" data-step="cart">← Back to cart</button>
        <div class="form-error hidden" id="checkout-error" role="alert"></div>
        <div class="field"><label for="co-name">Full name</label><input class="input" id="co-name" name="name" autocomplete="name" required></div>
        ${
          intl
            ? `<div class="field"><label for="co-country">Country</label><select class="select input" id="co-country" name="country" autocomplete="country-name" required>
                 <option value="">Choose your country</option>${COUNTRIES.map((c) => `<option ${c === country ? "selected" : ""}>${esc(c)}</option>`).join("")}
                 <option value="__other" ${country && !COUNTRIES.includes(country) ? "selected" : ""}>Other country…</option></select></div>
               <div class="field ${country && !COUNTRIES.includes(country) ? "" : "hidden"}" id="co-country-other-wrap"><label for="co-country-other">Country name</label><input class="input" id="co-country-other" name="countryOther" maxlength="60" value="${esc(country && !COUNTRIES.includes(country) ? country : "")}"></div>
               <div class="field"><label for="co-phone">Phone / WhatsApp with country code</label><input class="input" id="co-phone" name="phone" inputmode="tel" autocomplete="tel" required placeholder="+1 415 555 0100"></div>
               <div class="field"><label for="co-email">Email</label><input class="input" id="co-email" name="email" type="email" autocomplete="email" required placeholder="For your order confirmation"></div>`
            : `<div class="field"><label for="co-phone">Mobile number (WhatsApp)</label><input class="input" id="co-phone" name="phone" inputmode="tel" autocomplete="tel" required placeholder="10-digit mobile"></div>
               <div class="field"><label for="co-email">Email (optional)</label><input class="input" id="co-email" name="email" type="email" autocomplete="email"></div>`
        }
        ${
          pickup
            ? `<div class="bulk" style="margin:0"><div><b>Free store pickup</b><div class="muted" style="font-size:14px">${esc(s.storeAddress)}</div></div></div>`
            : `<div class="field"><label for="co-address">${intl ? "Full shipping address" : "Delivery address"}</label><textarea class="input" id="co-address" name="address" autocomplete="street-address" required></textarea></div>
               <div class="field"><label for="co-pin">${intl ? "Postal / ZIP code" : "Pincode"}</label><input class="input" id="co-pin" name="pincode" ${intl ? 'maxlength="12"' : 'inputmode="numeric" maxlength="6"'} autocomplete="postal-code" required></div>`
        }
        ${intl ? `<p class="intl-note">International shipping depends on weight and destination. We'll confirm the shipping charge with you on WhatsApp before dispatch.</p>` : ""}
        <div class="field"><label for="co-notes">Notes (optional)</label><input class="input" id="co-notes" name="notes" maxlength="300" placeholder="e.g. preferred delivery time"></div>
      </form>`;
      foot = totalsHtml(q) + `<div class="drawer-actions">
        <button class="btn btn-wa btn-block" type="submit" form="checkout-form" ${!q || q.hasProblems ? "disabled" : ""}>${I.wa} Send order on WhatsApp · ${q ? inr(q.total) : ""}</button>
      </div>`;
    } else {
      const lines = q ? q.lines : Cart.items;
      const saved = q ? q.lines.reduce((sum, l) => sum + (l.available && l.mrp > l.unitPrice ? (l.mrp - l.unitPrice) * l.quantity : 0), 0) : 0;
      body =
        lines.map(lineView).join("") +
        (saved > 0 ? `<div class="savings">You save ${inr(saved)} on MRP with this order 🎉</div>` : "") +
        `<div class="cart-links"><a class="link-btn" href="shop.html" data-close>← Continue shopping</a><button class="link-btn" type="button" data-clear-cart>Clear cart</button></div>` +
        upsellHtml();
      const pct = q && q.freeDeliveryThreshold ? Math.min(100, Math.round((q.subtotal / q.freeDeliveryThreshold) * 100)) : 0;
      foot = `<div class="seg seg-3" role="group" aria-label="Fulfilment">
          <button type="button" data-fulfil="delivery" aria-pressed="${Cart.prefs.fulfillment === "delivery"}">India delivery<small>Free above ${inr(s.freeDeliveryThreshold)}</small></button>
          <button type="button" data-fulfil="pickup" aria-pressed="${Cart.prefs.fulfillment === "pickup"}">Store pickup<small>Free · Vijayawada</small></button>
          <button type="button" data-fulfil="international" aria-pressed="${isIntl()}">Outside India<small>Shipping quoted</small></button>
        </div>
        ${
          Cart.prefs.fulfillment === "delivery" && q
            ? `<div class="progress">${q.amountToFreeDelivery > 0 ? `Add <b>${inr(q.amountToFreeDelivery)}</b> more for free delivery` : "<b>You've unlocked free delivery!</b>"}<div class="bar"><i style="width:${pct}%"></i></div></div>`
            : ""
        }
        <details class="coupon-wrap"${Cart.prefs.couponCode ? " open" : ""}><summary>Have a coupon code?</summary>
        <form class="coupon" data-coupon-form><input name="code" placeholder="Coupon code" aria-label="Coupon code" value="${esc(Cart.prefs.couponCode)}" maxlength="40" autocapitalize="characters">
          ${Cart.prefs.couponCode ? `<button class="btn btn-outline btn-sm" type="button" data-coupon-remove>Remove</button>` : `<button class="btn btn-dark btn-sm" type="submit">Apply</button>`}</form></details>
        ${
          q && Cart.prefs.couponCode
            ? q.couponCode
              ? `<div class="coupon-msg ok">${esc(q.couponCode)} applied — you save ${inr(q.discount)}</div>`
              : `<div class="coupon-msg err">${esc(q.couponError)}</div>`
            : ""
        }
        ${totalsHtml(q)}
        <div class="drawer-actions">
          <button class="btn btn-wa btn-block" type="button" data-step="checkout" ${!q || q.hasProblems || !q.subtotal ? "disabled" : ""}>${I.wa} Order on WhatsApp</button>
          <p class="wa-hint">Add your details, then send the order to us on WhatsApp. We confirm stock, delivery and payment there.</p>
          ${q && q.hasProblems ? `<p class="coupon-msg err" style="text-align:center">Remove unavailable items to continue.</p>` : ""}
        </div>`;
    }

    drawerEl.innerHTML = `<div class="drawer-head"><h2>${drawerStep === "checkout" ? "Checkout" : `Your cart${count ? ` (${count})` : ""}`}</h2>
      <button class="icon-btn" type="button" data-close aria-label="Close cart">${I.close}</button></div>
      <div class="drawer-body">${body}</div>${foot ? `<div class="drawer-foot">${foot}</div>` : ""}`;
    highlightChanges(q);
  }

  /* Small "it changed" cues after a re-render: the total and any quantity that moved */
  let lastTotal = null;
  const lastQty = new Map();
  function highlightChanges(q) {
    const grand = $(".totals .grand", drawerEl);
    if (grand && q) {
      if (lastTotal !== null && lastTotal !== q.total) grand.classList.add("bump");
      lastTotal = q.total;
    }
    $$(".line-item", drawerEl).forEach((row) => {
      const id = row.dataset.line;
      const span = $(".qty span", row);
      if (!span) return;
      const n = Number(span.textContent);
      if (lastQty.has(id) && lastQty.get(id) !== n) span.classList.add("bump");
      lastQty.set(id, n);
    });
  }

  /** "You may also like": featured, in-stock products that aren't in the cart yet. */
  function upsellHtml() {
    const inCart = new Set(Cart.items.map((i) => i.variantId));
    const picks = (state.catalog?.products || [])
      .map((p) => ({ p, v: p.variants.find((x) => x.stockQty > 0) }))
      .filter(({ p, v }) => v && !p.variants.some((x) => inCart.has(x.id)))
      .sort((a, b) => Number(b.p.isFeatured) - Number(a.p.isFeatured))
      .slice(0, 3);
    if (!picks.length) return "";
    return `<div class="upsell"><h3>You may also like</h3><div class="upsell-row">${picks
      .map(
        ({ p, v }) => `<div class="upsell-item"><a class="thumb" href="products/${esc(p.slug)}.html">${productVisual(p, v.sizeLabel)}</a>
          <b>${esc(p.name)}</b><span class="muted">${inr(v.price)} · ${esc(v.sizeLabel)}</span>
          <button type="button" data-upsell="${v.id}" aria-label="Add ${esc(p.name)} to cart">+ Add</button></div>`,
      )
      .join("")}</div></div>`;
  }

  function totalsHtml(q) {
    if (!q) return `<div class="totals"><div><span>Calculating…</span></div></div>`;
    return `<div class="totals">
      <div><span>Subtotal (${q.itemCount} item${q.itemCount === 1 ? "" : "s"})</span><span>${inr(q.subtotal)}</span></div>
      ${q.discount > 0 ? `<div class="disc"><span>Discount (${esc(q.couponCode)})</span><span>− ${inr(q.discount)}</span></div>` : ""}
      <div><span>${isIntl() ? "International shipping" : Cart.prefs.fulfillment === "pickup" ? "Store pickup" : "Delivery"}</span><span>${isIntl() ? "Confirmed on WhatsApp" : q.deliveryFee > 0 ? inr(q.deliveryFee) : "Free"}</span></div>
      <div class="grand"><span>${isIntl() ? "Total (before shipping)" : "Total"}</span><span>${inr(q.total)}</span></div></div>`;
  }

  async function onDrawerClick(e) {
    const t = e.target.closest("button, a");
    if (!t) return;
    if (t.hasAttribute("data-close")) return closeDrawer();
    if (t.dataset.qty) {
      const id = Number(t.dataset.qty);
      const item = Cart.items.find((i) => i.variantId === id);
      if (item) await guard(() => Cart.setQty(id, item.quantity + Number(t.dataset.delta)));
      return;
    }
    if (t.dataset.remove) {
      const id = Number(t.dataset.remove);
      const prevQty = Cart.items.find((i) => i.variantId === id)?.quantity || 1;
      const row = t.closest(".line-item");
      if (row) {
        row.classList.add("leaving");
        await new Promise((r) => setTimeout(r, 220));
      }
      await guard(() => Cart.remove(id));
      const meta = findVariant(id);
      toast(`${meta ? meta.product.name : "Item"} removed`, { action: { label: "Undo", onClick: () => guard(() => Cart.setQty(id, prevQty)) } });
      return;
    }
    if (t.hasAttribute("data-clear-cart")) {
      if (!confirm("Remove everything from your cart?")) return;
      return guard(() => Cart.clear());
    }
    if (t.dataset.upsell) return guard(() => Cart.add(Number(t.dataset.upsell), 1));
    if (t.dataset.fulfil) return Cart.setPref("fulfillment", t.dataset.fulfil);
    if (t.hasAttribute("data-coupon-remove")) return Cart.setPref("couponCode", "");
    if (t.dataset.step) {
      drawerStep = t.dataset.step;
      renderDrawer();
      $(".drawer-body", drawerEl).scrollTop = 0;
      return;
    }
  }

  async function guard(fn) {
    try {
      await fn();
    } catch (err) {
      toast(err.message, { error: true });
    }
  }

  drawerSubmitCoupon();
  function drawerSubmitCoupon() {
    document.addEventListener("submit", async (e) => {
      const form = e.target.closest("[data-coupon-form]");
      if (!form) return;
      e.preventDefault();
      const code = form.code.value.trim().toUpperCase();
      if (!code) return;
      try {
        const r = await api("POST", "/api/coupons/validate", { code, items: Cart.items });
        if (!r.valid) {
          toast(r.error, { error: true });
          return;
        }
        Cart.setPref("couponCode", r.code);
        toast(r.message);
      } catch (err) {
        toast(err.message, { error: true });
      }
    });
  }

  function formValues() {
    const f = $("#checkout-form", drawerEl);
    if (!f) return {};
    const data = Object.fromEntries(new FormData(f).entries());
    return data;
  }

  async function onCheckoutSubmit(e) {
    if (e.target.id !== "checkout-form") return;
    e.preventDefault();
    const errBox = $("#checkout-error", drawerEl);
    errBox.classList.add("hidden");
    const v = formValues();
    const intl = isIntl();
    const country = intl ? (v.country === "__other" ? String(v.countryOther || "").trim() : v.country || "") : "India";
    const phone = intl ? String(v.phone || "").trim() : String(v.phone || "").replace(/\D/g, "").slice(-10);
    const email = String(v.email || "").trim();
    const problems = [];
    if (!v.name || v.name.trim().length < 2) problems.push("Enter your name");
    if (intl) {
      if (!country) problems.push("Choose your country");
      const d = phone.replace(/\D/g, "");
      if (d.length < 8 || d.length > 15) problems.push("Enter your phone number with the country code");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) problems.push("Enter your email");
      if (!v.address || v.address.trim().length < 8) problems.push("Enter your full shipping address");
      if (!/^[A-Za-z0-9][A-Za-z0-9 -]{1,11}$/.test(String(v.pincode || "").trim())) problems.push("Enter your postal / ZIP code");
    } else {
      if (!/^[6-9]\d{9}$/.test(phone)) problems.push("Enter a valid 10-digit mobile number");
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) problems.push("Enter a valid email or leave it empty");
      if (Cart.prefs.fulfillment === "delivery") {
        if (!v.address || v.address.trim().length < 8) problems.push("Enter your full delivery address");
        if (!/^[1-9]\d{5}$/.test(String(v.pincode || ""))) problems.push("Enter a valid 6-digit pincode");
      }
    }
    if (problems.length) {
      errBox.textContent = problems.join(" · ");
      errBox.classList.remove("hidden");
      return;
    }
    const btn = $('button[type="submit"]', drawerEl);
    const btnHtml = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = "Opening WhatsApp…";
    // Open the tab now, while we still have the click; popup blockers stop window.open after an await
    const waWin = window.open("about:blank", "_blank");
    const quote = Cart.quote;
    try {
      const order = await api("POST", "/api/orders", {
        items: Cart.items,
        name: v.name,
        phone,
        email,
        country,
        fulfillment: intl ? "delivery" : Cart.prefs.fulfillment,
        address: v.address,
        pincode: v.pincode,
        // Payment is arranged on WhatsApp; the order record still needs a method
        paymentMethod: intl ? "INTL" : Cart.prefs.fulfillment === "pickup" ? "STORE" : "UPI",
        notes: v.notes,
        couponCode: Cart.prefs.couponCode,
      });
      Cart.items = [];
      store.set(CART_KEY, []);
      Cart.prefs.couponCode = "";
      store.set(PREF_KEY, Cart.prefs);
      Cart.changed(false);
      closeDrawer();
      if (intl) {
        Cart.prefs.country = country;
        store.set(PREF_KEY, Cart.prefs);
      }
      const waUrl = whatsAppUrl(buildOrderMessage(quote, v, order));
      if (waWin && !waWin.closed) {
        waWin.opener = null;
        waWin.location.href = waUrl;
      } else location.href = waUrl;
      showReceipt(order, v.name, waUrl);
      window.dispatchEvent(new Event("varam:catalog-stale"));
    } catch (err) {
      errBox.textContent = err.message + (err.data?.details ? " — " + err.data.details.map((d) => `${d.name}: ${d.reason}`).join(", ") : "");
      errBox.classList.remove("hidden");
      if (waWin && !waWin.closed) waWin.close();
      btn.disabled = false;
      btn.innerHTML = btnHtml;
      Cart.refreshQuote();
    }
  }

  function showReceipt(order, name, waUrl) {
    const s = state.settings || {};
    const wrap = document.createElement("div");
    wrap.className = "modal";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", "Order placed");
    const pay = "Your order has been sent to us on WhatsApp. We'll confirm stock, delivery and payment there. If WhatsApp didn't open, tap the button below.";
    wrap.innerHTML = `<div class="backdrop show" data-x></div><div class="modal-card">
      <div class="tick">${I.check}</div>
      <h2>Thank you, ${esc(String(name).split(" ")[0])}!</h2>
      <p class="muted" style="margin-top:6px">Your order has been placed.</p>
      <div class="order-no">${esc(order.orderNumber)}</div>
      <div class="receipt">
        ${order.lines.map((l) => `<div><span>${esc(l.name)} · ${esc(l.sizeLabel)} × ${l.quantity}</span><span>${inr(l.lineTotal)}</span></div>`).join("")}
        ${order.discount > 0 ? `<div><span>Discount</span><span>− ${inr(order.discount)}</span></div>` : ""}
        <div><span>${order.international ? `Shipping to ${esc(order.country)}` : order.fulfillment === "pickup" ? "Store pickup" : "Delivery"}</span><span>${order.international ? "Confirmed on WhatsApp" : order.deliveryFee > 0 ? inr(order.deliveryFee) : "Free"}</span></div>
        <div style="font-weight:800"><span>Total</span><span>${inr(order.total)}</span></div>
      </div>
      <p style="margin-top:14px;font-size:14px">${pay}</p>
      <div class="actions">
        <a class="btn btn-wa" href="${esc(waUrl)}" target="_blank" rel="noopener">${I.wa} Open WhatsApp again</a>
        <button class="btn btn-outline" type="button" data-x>Continue shopping</button>
      </div></div>`;
    document.body.appendChild(wrap);
    document.body.style.overflow = "hidden";
    const close = () => {
      wrap.remove();
      document.body.style.overflow = "";
    };
    $$("[data-x]", wrap).forEach((el) => el.addEventListener("click", close));
    wrap.addEventListener("keydown", (e) => e.key === "Escape" && close());
    $(".btn", wrap).focus();
  }

  function whatsAppUrl(text) {
    return `https://wa.me/${(state.settings || {}).whatsappNumber}?text=${encodeURIComponent(text)}`;
  }

  /** Itemised order message for WhatsApp, built from the saved order (falls back to the live quote). */
  function buildOrderMessage(q, v, order) {
    const lines = order?.lines || (q ? q.lines.filter((l) => l.available) : []);
    const intl = order ? order.international : isIntl();
    const pickup = order ? order.fulfillment === "pickup" : Cart.prefs.fulfillment === "pickup";
    const country = order?.country || (v.country === "__other" ? v.countryOther : v.country) || "";
    const discount = order ? order.discount : q?.discount || 0;
    const fee = order ? order.deliveryFee : q?.deliveryFee || 0;
    const total = order ? order.total : q?.total || 0;
    const subtotal = lines.reduce((sum, l) => sum + Number(l.lineTotal || 0), 0);
    return [
      "Hello Varam! 🙏 I would like to place an order.",
      ...(order ? [`Order no: *${order.orderNumber}*`] : []),
      "",
      "*ORDER DETAILS*",
      ...lines.map((l, i) => `${i + 1}. *${l.name}* — ${l.sizeLabel} × ${l.quantity} = ${inr(l.lineTotal)}`),
      "",
      `Subtotal: ${inr(subtotal)}`,
      ...(discount > 0 ? [`Discount: −${inr(discount)}`] : []),
      intl ? `Shipping to ${country}: please quote` : `${pickup ? "Store pickup (BRTS Rd, Vijayawada)" : "Home delivery"}: ${fee > 0 ? inr(fee) : "Free"}`,
      `*Total: ${inr(total)}*`,
      "",
      `Name: ${String(v.name || "").trim()}`,
      `Phone: ${String(v.phone || "").trim()}`,
      ...(v.email ? [`Email: ${String(v.email).trim()}`] : []),
      ...(!pickup && v.address ? [`Address: ${String(v.address).trim()}${v.pincode ? " - " + String(v.pincode).trim() : ""}`] : []),
      ...(v.notes ? [`Note: ${String(v.notes).trim()}`] : []),
      "",
      "Please confirm availability and payment details. Thank you!",
    ].join("\n");
  }

  /* ---------------- Wishlist ---------------- */

  const WISH_KEY = "varam_wishlist_v1";
  const Wishlist = {
    ids: new Set(),
    async load() {
      this.ids = new Set((store.get(WISH_KEY, []) || []).map(Number));
      this.paint();
    },
    has(id) {
      return this.ids.has(Number(id));
    },
    paint(root = document) {
      $$("[data-wish]", root).forEach((b) => b.setAttribute("aria-pressed", String(this.has(b.dataset.wish))));
    },
    async toggle(productId, btn) {
      const id = Number(productId);
      const on = !this.has(id);
      if (on) this.ids.add(id);
      else this.ids.delete(id);
      store.set(WISH_KEY, [...this.ids]);
      this.paint();
      if (btn) {
        btn.classList.remove("pop");
        void btn.offsetWidth;
        btn.classList.add("pop");
      }
      toast(on ? "Saved to your favourites on this device" : "Removed from your favourites");
      window.dispatchEvent(new Event("varam:wishlist"));
    },
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-wish]");
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    Wishlist.toggle(b.dataset.wish, b);
  });

  /** Add to cart with a fly-to-cart animation from the product visual. */
  async function addToCart(variantId, quantity = 1, fromEl, label) {
    if (fromEl && window.VaramMotion) window.VaramMotion.flyToCart(fromEl);
    await Cart.add(Number(variantId), quantity);
    if (label && !islandNotify(label)) toast(`${label} added to cart`, { action: { label: "View cart", onClick: openDrawer } });
  }

  /* ---------------- Amounts in half steps ----------------
     Customers choose an amount (0.5, 1, 1.5, 2 … litres, or kg for honey) instead of a pack
     and a count. Each amount is made of the real packs, so stock, prices and the WhatsApp
     order stay exact: 1.5 L = 1 × 1 Litre + 1 × 500 ml. */

  /** How much one pack holds, in litres or kg ("500 ml" → 0.5, "1 Kg" → 1). */
  function packSize(v) {
    const m = String(v.sizeLabel || "").match(/([\d.]+)\s*(ml|litres?|liters?|l|kg|g)\b/i);
    if (!m) return null;
    const n = parseFloat(m[1]);
    return /^(ml|g)$/i.test(m[2]) ? n / 1000 : n;
  }
  const amountUnit = (p) => (p.variants.some((v) => /\b(kg|g)\b/i.test(v.sizeLabel)) ? "kg" : "L");
  function formatAmount(n, unit) {
    return `${Number.isInteger(n) ? n : n.toFixed(1)} ${unit}`;
  }
  /** Smallest step a product can be bought in (0.5 when it has a half pack). */
  function amountStep(p) {
    return p.variants.some((v) => packSize(v) === 0.5 && v.stockQty > 0) ? 0.5 : 1;
  }
  /** The packs, price and label for an amount of a product. */
  function amountPlan(p, amount) {
    const unit = amountUnit(p);
    const big = p.variants.find((v) => packSize(v) === 1 && v.stockQty > 0);
    const small = p.variants.find((v) => packSize(v) === 0.5 && v.stockQty > 0);
    const whole = Math.floor(amount + 1e-9);
    const half = amount - whole > 0.25 ? 1 : 0;
    const counts = new Map();
    const take = (v, q) => q > 0 && counts.set(v, (counts.get(v) || 0) + q);
    if (whole) big ? take(big, whole) : small && take(small, whole * 2);
    if (half && small) take(small, 1);
    const lines = [...counts].map(([variant, qty]) => ({ variant, qty }));
    const total = lines.reduce((sum, l) => sum + (packSize(l.variant) || 0) * l.qty, 0);
    const fits = lines.every((l) => l.qty <= l.variant.stockQty);
    return {
      amount: total,
      unit,
      label: formatAmount(total, unit),
      lines,
      price: lines.reduce((sum, l) => sum + l.variant.price * l.qty, 0),
      packs: lines.map((l) => `${l.qty} × ${l.variant.sizeLabel}`).join(" + "),
      ok: lines.length > 0 && Math.abs(total - amount) < 0.01 && fits,
    };
  }
  /** The largest amount that stock allows (capped at 20). */
  function amountMax(p) {
    const step = amountStep(p);
    let a = step;
    while (a + step <= 20 && amountPlan(p, a + step).ok) a += step;
    return a;
  }
  /** How much of a product is already in the cart, as an amount. */
  function amountInCart(p) {
    return p.variants.reduce((sum, v) => sum + (packSize(v) || 0) * (Cart.items.find((i) => i.variantId === v.id)?.quantity || 0), 0);
  }
  /** Add an amount of a product: every pack it needs, one confirmation. */
  async function addAmount(p, amount, fromEl) {
    const plan = amountPlan(p, amount);
    if (!plan.ok) throw new Error("That amount isn't available right now. Try a smaller amount.");
    if (fromEl && window.VaramMotion) window.VaramMotion.flyToCart(fromEl);
    for (const l of plan.lines) await Cart.add(l.variant.id, l.qty);
    const label = `${p.name} · ${plan.label}`;
    if (!islandNotify(label)) toast(`${label} added to cart`, { action: { label: "View cart", onClick: openDrawer } });
    return plan;
  }

  /** The header island swells for a moment to show what was just added. Returns false if there is no island. */
  let islandTimer = 0;
  function islandNotify(label) {
    const header = $(".site-header");
    const box = header && $(".container", header);
    if (!box) return false;
    let note = $(".island-note", box);
    if (!note) {
      note = document.createElement("div");
      note.className = "island-note";
      note.setAttribute("role", "status");
      box.appendChild(note);
    }
    note.innerHTML = `<span class="tick" aria-hidden="true">✓</span><span class="txt"><b>Added to cart</b><small>${esc(label)}</small></span><button type="button" data-open-cart>View cart</button>`;
    header.classList.remove("island-notify");
    void box.offsetWidth;
    header.classList.add("island-notify");
    clearTimeout(islandTimer);
    islandTimer = setTimeout(() => header.classList.remove("island-notify"), 2800);
    return true;
  }

  /* ---------------- Boot ---------------- */

  async function boot() {
    try {
      const [me] = await Promise.all([api("GET", "/api/auth/me"), loadCatalog()]);
      state.user = me.user;
    } catch (err) {
      console.error(err);
      state.settings = state.settings || (await api("GET", "/api/settings").catch(() => null));
    }
    renderHeader();
    renderFooter();
    Wishlist.load();
    Cart.load();
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-open-cart]")) {
        e.preventDefault();
        openDrawer();
      }
    });
    if (location.hash === "#cart") openDrawer();
  }

  state.ready = boot();

  window.Varam = {
    api,
    esc,
    inr,
    $,
    $$,
    I,
    toast,
    debounce,
    store,
    state,
    Cart,
    Wishlist,
    addToCart,
    addAmount,
    amountPlan,
    amountStep,
    amountMax,
    amountInCart,
    formatAmount,
    bottleSvg,
    productVisual,
    ingredient,
    loadCatalog,
    openDrawer,
    closeDrawer,
    renderHeader,
    ready: () => state.ready,
  };
})();

/* Frosted header: show its hairline border and shadow once the page has scrolled. */
(() => {
  let ticking = false;
  const update = () => {
    ticking = false;
    document.querySelector(".site-header")?.classList.toggle("is-scrolled", window.scrollY > 8);
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  document.addEventListener("DOMContentLoaded", update);
})();

/* Gallery: topic filters and a lightbox (native <dialog>) — on /gallery.html and the home strip.
   Arrow keys / swipe to move between photos, Escape or a tap outside to close. */
(() => {
  const box = document.getElementById("lightbox");
  if (!box || typeof box.showModal !== "function") return;
  const img = box.querySelector("img");
  const cap = box.querySelector("figcaption");
  let items = [];
  let at = 0;
  const visible = () => [...document.querySelectorAll(".g-item")].filter((li) => !li.hidden).map((li) => li.querySelector(".g-open"));
  function show(i) {
    at = (i + items.length) % items.length;
    const b = items[at];
    img.classList.remove("is-in");
    img.src = b.dataset.full;
    img.alt = b.querySelector("img").alt;
    cap.textContent = b.dataset.caption;
    if (img.complete) img.classList.add("is-in");
    else img.onload = () => img.classList.add("is-in");
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".g-open");
    if (!b) return;
    items = visible();
    show(items.indexOf(b));
    box.showModal();
  });
  box.querySelector(".lb-prev").addEventListener("click", () => show(at - 1));
  box.querySelector(".lb-next").addEventListener("click", () => show(at + 1));
  box.querySelector(".lb-close").addEventListener("click", () => box.close());
  box.addEventListener("click", (e) => {
    if (e.target === box) box.close(); // tap on the backdrop
  });
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") show(at - 1);
    if (e.key === "ArrowRight") show(at + 1);
  });
  let x0 = null;
  box.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
  box.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1));
    x0 = null;
  });

  // Topic chips on the gallery page
  const filters = document.querySelector(".gallery-filters");
  filters?.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-topic]");
    if (!chip) return;
    const t = chip.dataset.topic;
    filters.querySelectorAll("[data-topic]").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
    document.querySelectorAll("#gallery .g-item").forEach((li) => (li.hidden = t !== "All" && li.dataset.topic !== t));
  });
})();
