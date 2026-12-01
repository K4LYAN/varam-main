/* Varam's home hero (the "spotlight"): one oil at a time on a parchment stage.
   Reads the live catalogue (window.Varam), adds to the shared cart, and runs
   one intro sequence; after that, motion only answers the visitor
   (arrows, swipe, ← →, pack size, quantity). */
(function () {
  "use strict";
  const V = window.Varam;
  const $ = (s) => document.querySelector(s);
  const root = document.querySelector(".spotlight"); // the hero section: holds the stage state and oil colours
  if (!root || !V) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));

  /* Two words for the inflated name: what it's made from, and what it is */
  const WORDS = {
    "wood-pressed-groundnut-oil": ["Groundnut", "Oil"],
    "wood-pressed-white-sesame-oil": ["Sesame", "Oil"],
    "wood-pressed-black-sesame-oil": ["Sesame", "Oil"],
    "wood-pressed-coconut-oil": ["Coconut", "Oil"],
    "kachi-ghani-mustard-oil": ["Mustard", "Oil"],
    "wood-pressed-sunflower-oil": ["Sunflower", "Oil"],
    "pure-castor-oil": ["Castor", "Oil"],
    "pure-ghee": ["Pure", "Ghee"],
    "pure-honey": ["Pure", "Honey"],
  };
  /* Short, true facts for the two floating chips */
  function chipsFor(p) {
    if (/honey/i.test(p.name)) return ["Natural honey", "Thick and golden"];
    if (/ghee/i.test(p.name)) return ["Slow-heated", "Filtered clear"];
    if (/black sesame/i.test(p.name)) return ["Wooden ghani", "Black sesame"];
    return ["Wooden ghani", "Unrefined"];
  }
  const shortName = (p) => (WORDS[p.slug] ? (p.slug.includes("black-sesame") ? "Black sesame" : WORDS[p.slug][0]) : p.name);

  /* Colour helpers: the pour and splash take each oil's own colour */
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const c = (v) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
    return "#" + ((c((n >> 16) & 255) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).padStart(6, "0");
  }
  function setOilColour(tone) {
    const t = /^#[0-9a-f]{6}$/i.test(tone || "") ? tone : "#d7a436";
    root.style.setProperty("--oil", t);
    root.style.setProperty("--oil-light", shade(t, 0.45));
    root.style.setProperty("--oil-dark", shade(t, -0.4));
  }

  const view = { products: [], i: 0, variant: null, qty: 1, busy: false };
  const el = {
    w1: $("#w1"), w2: $("#w2"), bottle: $("#bottle"), splash: $(".splash"), pour: $(".pour"), pool: $(".pool"), landing: $("#landing"), hero: $("#hero"),
    chip1: $("#chip1"), chip2: $("#chip2"), price: $("#price"), priceSub: $("#price-sub"), priceBox: $(".sp-price"),
    sizes: $("#sizes"), note: $("#note"), idx: $("#idx"), total: $("#total"), pname: $("#pname"),
    qty: $("#qty"), minus: $("#minus"), plus: $("#plus"), add: $("#add"), announce: $("#announce"), caption: $("#hero-caption"),
  };

  const product = () => view.products[view.i];
  const pad = (n) => String(n).padStart(2, "0");

  /* ---------- Inflated words ---------- */

  function letters(word, start) {
    return [...word]
      .map((ch, k) => `<span class="l" style="--d:${((start + k) * 0.04).toFixed(3)}s">${ch === " " ? "&nbsp;" : V.esc(ch)}</span>`)
      .join("");
  }
  function inflate(p) {
    const [a, b] = WORDS[p.slug] || [p.name, ""];
    el.w1.innerHTML = letters(a, 0);
    el.w2.innerHTML = letters(b, a.length * 0.6);
    // Long first words shrink a little so they stay inside the screen
    el.w1.style.setProperty("--fit", a.length > 6 ? Math.max(0.66, 6 / a.length).toFixed(2) : "1");
    el.w1.style.setProperty("--chars", String(Math.max(4, a.length)));
    if (!reduce) [...document.querySelectorAll(".word .l")].forEach((l) => l.classList.add("in"));
  }
  async function deflate() {
    if (reduce) return;
    const ls = [...document.querySelectorAll(".word .l")];
    ls.forEach((l, k) => {
      l.style.setProperty("--d", `${(k * 0.015).toFixed(3)}s`);
      l.classList.remove("in");
      l.classList.add("out");
    });
    await wait(260 + ls.length * 15);
  }

  /* ---------- Details ---------- */

  function renderDetails(p) {
    const variants = p.variants;
    view.variant = variants.find((v) => v.stockQty > 0) || variants[0];
    view.qty = 1;
    setOilColour(p.accentColor);

    el.bottle.innerHTML = V.bottleSvg(p.name, p.accentColor, view.variant.sizeLabel, p.labelFront);
    el.caption.textContent = `${p.name}, ${view.variant.sizeLabel} bottle`;
    el.chip1.textContent = chipsFor(p)[0];
    el.chip2.textContent = chipsFor(p)[1];
    el.note.textContent = p.tagline || "";

    // Only real pack sizes: one pill per variant
    el.sizes.setAttribute("role", "radiogroup");
    el.sizes.setAttribute("aria-label", "Pack size");
    el.sizes.innerHTML = variants
      .map((v) => `<button type="button" role="radio" aria-checked="${v.id === view.variant.id}" data-variant="${v.id}"${v.stockQty <= 0 ? " disabled" : ""}>${V.esc(v.sizeLabel)}</button>`)
      .join("");

    el.idx.textContent = pad(view.i + 1);
    el.total.textContent = pad(view.products.length);
    el.pname.textContent = shortName(p);
    renderPrice();
    el.announce.textContent = `${p.name}, ${V.inr(view.variant.price)} for ${view.variant.sizeLabel}`;
  }

  function renderPrice(animate) {
    const v = view.variant;
    el.price.textContent = V.inr(v.price * view.qty);
    el.priceSub.textContent = `${view.qty} × ${v.sizeLabel}${v.stockQty > 0 ? "" : " · sold out"}`;
    el.qty.textContent = view.qty;
    const max = Math.min(10, v.stockQty);
    el.minus.disabled = view.qty <= 1;
    el.plus.disabled = view.qty >= max;
    el.add.disabled = v.stockQty <= 0;
    el.add.textContent = v.stockQty > 0 ? "Add to cart" : "Sold out";
    if (animate) {
      el.priceBox.classList.remove("swap");
      void el.priceBox.offsetWidth;
      el.priceBox.classList.add("swap");
    }
  }

  /* ---------- Switching oils ---------- */

  async function go(step) {
    if (view.busy || view.products.length < 2) return;
    view.busy = true;
    const n = view.products.length;
    view.i = (view.i + step + n) % n;
    const p = product();

    if (!reduce) {
      el.bottle.style.setProperty("--shift", step > 0 ? "-6vw" : "6vw");
      el.bottle.classList.remove("enter");
      el.bottle.classList.add("leave");
      await Promise.all([deflate(), wait(380)]);
    }
    renderDetails(p);
    inflate(p);
    el.priceBox.classList.remove("swap");
    void el.priceBox.offsetWidth;
    el.priceBox.classList.add("swap");
    if (!reduce) {
      el.bottle.classList.remove("leave");
      void el.bottle.offsetWidth;
      el.bottle.classList.add("enter");
      [el.chip1, el.chip2].forEach((c) => {
        c.classList.remove("swap");
        void c.offsetWidth;
        c.classList.add("swap");
      });
      await wait(480);
      el.landing.classList.remove("pulse");
      void el.landing.getBoundingClientRect();
      el.landing.classList.add("pulse");
      await wait(300);
    }
    view.busy = false;
  }

  /* ---------- Where the stream meets the pool ---------- */

  // The stream's end (x = 155 of its 200-wide viewBox) lands on the pool's surface:
  // stretch the stream down to the pool and put the ripples exactly there.
  function placeLanding() {
    const hero = el.hero.getBoundingClientRect();
    const pool = el.pool.getBoundingClientRect();
    const cs = getComputedStyle(el.pour);
    const left = parseFloat(cs.left);
    const top = parseFloat(cs.top);
    const width = parseFloat(cs.width);
    const surfaceY = pool.top + pool.height * 0.5 - hero.top;
    el.pour.style.height = `${Math.max(40, surfaceY - top)}px`;
    el.landing.style.left = `${left + width * 0.775}px`;
    el.landing.style.top = `${surfaceY}px`;
    el.landing.classList.add("ready");
  }
  /* The hero fills the screen below the site header (bars + menu), measured live */
  function fitStage() {
    // #site-header is display: contents, so add up the bars and the island inside it
    const parts = [...(document.getElementById("site-header")?.children || [])].filter((el) => !/absolute|fixed/.test(getComputedStyle(el).position));
    root.style.setProperty("--nav-h", `${parts.reduce((h, el) => h + el.offsetHeight, 0)}px`);
    // The floating island sits over the top of the hero rather than on a strip of its own
    const island = document.querySelector(".site-header");
    root.style.setProperty("--island-h", `${island ? island.offsetHeight : 0}px`);
    placeLanding();
  }
  // Mark the hero as on screen (the floating Call / WhatsApp buttons step aside meanwhile)
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => root.classList.toggle("in-view", entry.isIntersecting), { threshold: 0.35 }).observe(root);
  }
  let raf = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(fitStage);
  });

  /* ---------- Controls ---------- */

  $("#prev").addEventListener("click", () => go(-1));
  $("#next").addEventListener("click", () => go(1));
  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea, select, .drawer")) return;
    // Only while the hero is on screen, so arrow keys still scroll the rest of the page
    const r = root.getBoundingClientRect();
    if (r.bottom < innerHeight * 0.4 || r.top > innerHeight * 0.4) return;
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  });

  // Swipe left / right on the bottle area
  let startX = null;
  const stage = $(".sp-stage");
  stage.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" && !e.target.closest("button, a")) startX = e.clientX;
  });
  stage.addEventListener("pointerup", (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  });

  el.sizes.addEventListener("click", (e) => {
    const b = e.target.closest("[data-variant]");
    if (!b || b.disabled) return;
    view.variant = product().variants.find((v) => v.id === Number(b.dataset.variant));
    view.qty = 1;
    el.sizes.querySelectorAll("[data-variant]").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
    el.bottle.innerHTML = V.bottleSvg(product().name, product().accentColor, view.variant.sizeLabel, product().labelFront);
    renderPrice(true);
  });
  el.minus.addEventListener("click", () => {
    if (view.qty > 1) {
      view.qty--;
      renderPrice(true);
    }
  });
  el.plus.addEventListener("click", () => {
    if (view.qty < Math.min(10, view.variant.stockQty)) {
      view.qty++;
      renderPrice(true);
    }
  });
  el.add.addEventListener("click", async () => {
    const p = product();
    el.add.disabled = true;
    try {
      await V.addToCart(view.variant.id, view.qty, el.bottle.querySelector("svg"), `${p.name} (${view.variant.sizeLabel}) × ${view.qty}`);
      el.add.textContent = "Added";
      el.add.classList.add("added");
      setTimeout(() => {
        el.add.classList.remove("added");
        renderPrice();
      }, 1400);
    } catch (err) {
      V.toast(err.message || "Couldn't add to cart. Try again.", { error: true });
      renderPrice();
    }
  });

  /* ---------- Start ---------- */

  async function start() {
    const t0 = performance.now();
    await V.ready();
    fitStage();
    const { products } = await V.loadCatalog();
    // Oils first (those with printed labels), then ghee and honey
    view.products = [...products].sort((a, b) => Number(!a.labelFront) - Number(!b.labelFront));
    const wanted = new URLSearchParams(location.search).get("oil");
    const at = view.products.findIndex((p) => p.slug === wanted);
    view.i = at >= 0 ? at : 0;

    renderDetails(product());
    // Let the falling drop land before the stage fills
    await wait(Math.max(0, 820 - (performance.now() - t0)));
    root.classList.remove("is-loading");
    root.classList.add("is-intro");
    await wait(120);
    inflate(product());
    placeLanding();
    // Once the pool has finished opening out, measure again
    await wait(1600);
    placeLanding();
  }

  start().catch((err) => {
    console.error(err);
    root.classList.remove("is-loading");
    el.announce.textContent = "The oils couldn't load. Open the shop instead.";
    V.toast("The oils couldn't load. Refresh the page or open the shop.", { error: true });
  });
})();
