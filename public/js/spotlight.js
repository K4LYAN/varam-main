/* Varam's home hero ("spotlight"): one oil at a time.
   Reads the live catalogue (window.Varam), adds to the shared cart, shows each
   oil's bottle (3D glass with the real label; the drawn SVG bottle until the 3D
   one is ready, or when WebGL is unavailable) on a wooden slab next to what it is
   pressed from. Switching oils pours the new oil into its bottle. */
(function () {
  "use strict";
  const V = window.Varam;
  const $ = (s) => document.querySelector(s);
  const root = document.querySelector(".spotlight");
  if (!root || !V) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));

  /* What each oil is pressed from: free Unsplash photos. "white" ones were shot on
     white and blend straight into the parchment; "blob" ones fill the frame and get
     a soft round edge. */
  const U = (id, w = 700) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=72`;
  const PROPS = {
    "wood-pressed-groundnut-oil": { src: U("1549978113-29eb25c8177f"), alt: "Groundnuts in their shells", kind: "blob" },
    "wood-pressed-white-sesame-oil": { src: U("1778048840964-d221d23b86ee"), alt: "Sesame seeds", kind: "blob" },
    "wood-pressed-black-sesame-oil": { src: U("1608797179015-0f64ad48744b"), alt: "Black sesame seeds", kind: "white" },
    "wood-pressed-coconut-oil": { src: U("1643171785612-163ed13cf1b4"), alt: "A whole and a halved coconut", kind: "white" },
    "kachi-ghani-mustard-oil": { src: U("1701188543419-f2e932565056"), alt: "Mustard seeds with a spoon", kind: "white" },
    "wood-pressed-sunflower-oil": { src: U("1566669086984-077347c1f4bb"), alt: "A sunflower", kind: "blob" },
    "pure-castor-oil": { src: U("1790546198349-2280fbe58ce5"), alt: "Castor plant seed pods", kind: "blob" },
    "pure-ghee": { src: U("1573812461383-e5f8b759d12e"), alt: "A jar of ghee with a spoon", kind: "white" },
    "pure-honey": { src: U("1623018697148-8350cf18e64e"), alt: "Golden honeycomb", kind: "blob" },
  };
  const SHORT = {
    "wood-pressed-groundnut-oil": "Groundnut",
    "wood-pressed-white-sesame-oil": "Sesame",
    "wood-pressed-black-sesame-oil": "Black sesame",
    "wood-pressed-coconut-oil": "Coconut",
    "kachi-ghani-mustard-oil": "Mustard",
    "wood-pressed-sunflower-oil": "Sunflower",
    "pure-castor-oil": "Castor",
    "pure-ghee": "Ghee",
    "pure-honey": "Honey",
  };

  const el = {
    bottle: $("#bottle"), svg: $("#bottle-svg"), prop: $("#prop"), propBox: $(".sp-prop"), caption: $("#hero-caption"),
    size: $("#size"), price: $("#price"), card: $(".sp-card"), add: $("#add"), addLabel: $("#add-label"),
    idx: $("#idx"), total: $("#total"), pname: $("#pname"), picker: $(".sp-picker"), announce: $("#announce"),
  };
  const view = { products: [], i: 0, busy: false };
  const product = () => view.products[view.i];
  const variantOf = (p) => p.variants.find((v) => v.stockQty > 0) || p.variants[0];
  const pad = (n) => String(n).padStart(2, "0");
  const restart = (node, cls) => {
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  };

  /* ---------- 3D bottle with a pour ---------- */

  let bottle3d = null; // current mounted 3D bottle
  let mountToken = 0;
  let three = null;
  function loadBottle3d() {
    if (window.VaramBottle3D) return Promise.resolve(window.VaramBottle3D);
    if (!three) {
      three = new Promise((resolve) => {
        const s = document.createElement("script");
        s.src = "js/bottle3d.js";
        s.onload = () => resolve(window.VaramBottle3D || null);
        s.onerror = () => resolve(null);
        document.head.appendChild(s);
      });
    }
    return three;
  }
  async function show3d(p) {
    const token = ++mountToken;
    const B = await loadBottle3d();
    if (!B || token !== mountToken) return;
    let next = null;
    try {
      next = await B.mount(el.bottle, p, { hint: false, idleSpin: false, pour: true });
    } catch (err) {
      console.warn("3D bottle unavailable:", err);
    }
    if (!next) return;
    if (token !== mountToken) return next.destroy(); // a newer oil was picked meanwhile
    const old = bottle3d;
    bottle3d = next;
    if (old) {
      old.destroy();
      el.bottle.classList.add("has-3d"); // destroy() clears it for the bottle that left
    }
    next.pour();
  }

  /* ---------- Render one oil ---------- */

  function renderInfo(p) {
    const v = variantOf(p);
    el.size.textContent = v.sizeLabel;
    el.price.textContent = V.inr(v.price);
    el.add.disabled = v.stockQty <= 0;
    el.addLabel.textContent = v.stockQty > 0 ? "Add to Cart" : "Sold out";
    el.idx.textContent = pad(view.i + 1);
    el.total.textContent = pad(view.products.length);
    el.pname.textContent = SHORT[p.slug] || p.name;
    el.caption.textContent = `${p.name}, ${v.sizeLabel}`;
    el.announce.textContent = `${p.name}, ${V.inr(v.price)} for ${v.sizeLabel}`;
    root.style.setProperty("--oil", p.accentColor || "#d7a436");
  }
  function renderProp(p) {
    const prop = PROPS[p.slug];
    el.propBox.hidden = !prop;
    if (!prop) return;
    el.propBox.classList.toggle("blob", prop.kind === "blob");
    el.prop.src = prop.src;
    el.prop.alt = prop.alt;
  }
  function renderSvgBottle(p) {
    el.svg.innerHTML = V.bottleSvg(p.name, p.accentColor, variantOf(p).sizeLabel, p.labelFront);
  }

  /* ---------- Switching oils ---------- */

  async function go(step) {
    if (view.busy || view.products.length < 2) return;
    view.busy = true;
    const n = view.products.length;
    view.i = (view.i + step + n) % n;
    const p = product();

    el.propBox.classList.add("swap");
    await wait(260);
    renderInfo(p);
    renderProp(p);
    renderSvgBottle(p);
    restart(el.card, "swap");
    restart(el.picker, "swap");
    if (!el.bottle.classList.contains("has-3d")) restart(el.bottle, "swap");
    const shown = () => el.propBox.classList.remove("swap");
    if (el.prop.complete) shown();
    else el.prop.addEventListener("load", shown, { once: true });
    setTimeout(shown, 900); // never leave it hidden if the photo is slow
    show3d(p);
    await wait(380);
    view.busy = false;
  }

  $("#prev").addEventListener("click", () => go(-1));
  $("#next").addEventListener("click", () => go(1));
  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea, select, .drawer")) return;
    const r = root.getBoundingClientRect();
    if (r.bottom < innerHeight * 0.4 || r.top > innerHeight * 0.4) return; // only while the hero is on screen
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  });

  // Swipe across the bottle on touch screens
  let startX = null;
  const visual = $(".sp-visual");
  visual.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") startX = e.clientX;
  });
  visual.addEventListener("pointerup", (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  });

  el.add.addEventListener("click", async () => {
    const p = product();
    const v = variantOf(p);
    el.add.disabled = true;
    try {
      await V.addToCart(v.id, 1, el.svg.querySelector("svg"), `${p.name} (${v.sizeLabel})`);
      el.add.classList.add("added");
      el.addLabel.textContent = "Added";
      setTimeout(() => {
        el.add.classList.remove("added");
        renderInfo(product());
      }, 1400);
    } catch (err) {
      V.toast(err.message || "Couldn't add to cart. Try again.", { error: true });
      renderInfo(product());
    }
  });

  /* ---------- Fit the hero to the screen ---------- */

  // The hero fills the screen below the bars and the header, and reaches up behind
  // the (transparent) header so the background runs to the top.
  function fitStage() {
    const parts = [...(document.getElementById("site-header")?.children || [])].filter((n) => !/absolute|fixed/.test(getComputedStyle(n).position));
    root.style.setProperty("--nav-h", `${parts.reduce((h, n) => h + n.offsetHeight, 0)}px`);
    const header = document.querySelector(".site-header");
    root.style.setProperty("--head-h", `${header ? header.offsetHeight : 0}px`);
  }
  let raf = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(fitStage);
  });

  // Mark the hero as on screen (the floating Call / WhatsApp buttons step aside meanwhile)
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => root.classList.toggle("in-view", entry.isIntersecting), { threshold: 0.35 }).observe(root);
  }

  /* ---------- Start ---------- */

  async function start() {
    await V.ready();
    fitStage();
    const freeAbove = V.state?.settings?.freeDeliveryThreshold;
    if (freeAbove) $("#strip-free").textContent = `on orders above ${V.inr(freeAbove)}`;
    const { products } = await V.loadCatalog();
    // Oils first (those with printed labels), then ghee and honey
    view.products = [...products].sort((a, b) => Number(!a.labelFront) - Number(!b.labelFront));
    const wanted = new URLSearchParams(location.search).get("oil");
    const at = view.products.findIndex((p) => p.slug === wanted);
    view.i = at >= 0 ? at : 0;

    const p = product();
    renderInfo(p);
    renderProp(p);
    renderSvgBottle(p);
    root.classList.remove("is-loading");
    root.classList.add("is-intro");
    await wait(900);
    show3d(p);
  }

  start().catch((err) => {
    console.error(err);
    root.classList.remove("is-loading");
    el.announce.textContent = "The oils couldn't load. Open the shop instead.";
  });
})();
