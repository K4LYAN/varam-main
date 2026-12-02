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
    sizes: $("#sizes"), price: $("#price"), card: $(".sp-card"), add: $("#add"), addLabel: $("#add-label"),
    cname: $("#cname"), cstock: $("#cstock"), packs: $("#packs"),
    idx: $("#idx"), total: $("#total"), pname: $("#pname"), picker: $(".sp-picker"), announce: $("#announce"),
  };
  const view = { products: [], i: 0, busy: false, amount: 1 }; // amount: litres (or kg) in half steps
  const product = () => view.products[view.i];
  // The pack shown on the drawn bottle: the 1-litre (1 kg) one when there is one
  const variantOf = (p) => p.variants.find((v) => v.stockQty > 0) || p.variants[0];
  const DROP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c4 5.5 6 8.6 6 11.5a6 6 0 0 1-12 0C6 11.6 8 8.5 12 3Z" fill="currentColor"/></svg>';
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
  // The flat SVG bottle stays hidden (spotlight.css) and is shown only as the fallback
  // when the 3D bottle can't run here — so visitors never see one bottle swap for another.
  const useFlatBottle = () => el.bottle.classList.add("no-3d");
  async function show3d(p) {
    const token = ++mountToken;
    const B = await loadBottle3d();
    if (token !== mountToken) return;
    if (!B) return useFlatBottle();
    let next = null;
    try {
      next = await B.mount(el.bottle, p, { hint: false, idleSpin: false, pour: true });
    } catch (err) {
      console.warn("3D bottle unavailable:", err);
    }
    if (!next) return useFlatBottle();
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
    const plan = V.amountPlan(p, view.amount);
    const step = V.amountStep(p);
    const max = V.amountMax(p);
    el.sizes.innerHTML = `<button type="button" data-amt="-1" aria-label="Less"${view.amount <= step ? " disabled" : ""}>−</button>
      <output aria-live="polite">${DROP}${plan.label}</output>
      <button type="button" data-amt="1" aria-label="More"${view.amount >= max ? " disabled" : ""}>+</button>`;
    el.price.textContent = V.inr(plan.price);
    if (el.cname) el.cname.textContent = p.name.replace(/^Cold-Pressed\s+/i, "").replace(/\s*\(.*\)$/, "");
    if (el.cstock) {
      el.cstock.textContent = plan.ok ? "In stock" : "Sold out";
      el.cstock.classList.toggle("out", !plan.ok);
    }
    if (el.packs) el.packs.textContent = plan.ok ? plan.packs : "Try a smaller amount";
    el.add.disabled = !plan.ok;
    el.addLabel.textContent = plan.ok ? "Add to Cart" : "Sold out";
    el.add.title = plan.ok ? plan.packs : "";
    el.idx.textContent = pad(view.i + 1);
    el.total.textContent = pad(view.products.length);
    el.pname.textContent = SHORT[p.slug] || p.name;
    el.caption.textContent = `${p.name}, ${plan.label}`;
    el.announce.textContent = `${p.name}, ${plan.label} for ${V.inr(plan.price)}`;
  }
  function renderProp(p) {
    const prop = V.ingredient(p.slug);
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
    view.amount = 1;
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

  // − / + change the amount by half a litre (or half a kilo)
  el.sizes.addEventListener("click", (e) => {
    const b = e.target.closest("[data-amt]");
    if (!b || b.disabled) return;
    const p = product();
    const step = V.amountStep(p);
    view.amount = Math.min(V.amountMax(p), Math.max(step, view.amount + Number(b.dataset.amt) * step));
    renderInfo(p);
    restart(el.card, "swap");
    el.sizes.querySelector(`[data-amt="${b.dataset.amt}"]:not(:disabled)`)?.focus();
  });
  $("#prev").addEventListener("click", () => go(-1));
  $("#next").addEventListener("click", () => go(1));
  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea, select, .drawer")) return;
    const r = root.getBoundingClientRect();
    if (r.bottom < innerHeight * 0.4 || r.top > innerHeight * 0.4) return; // only while the hero is on screen
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  });

  // Swipe across the picture on touch screens to change oil — but a drag that starts on
  // the 3D bottle only turns the bottle
  let startX = null;
  const visual = $(".sp-visual");
  visual.addEventListener("pointerdown", (e) => {
    startX = e.pointerType !== "mouse" && !e.target.closest("canvas, .pdp-3d") ? e.clientX : null;
  });
  visual.addEventListener("pointercancel", () => (startX = null));
  visual.addEventListener("pointerup", (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  });

  el.add.addEventListener("click", async () => {
    const p = product();
    el.add.disabled = true;
    try {
      await V.addAmount(p, view.amount, el.svg.querySelector("svg"));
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
    loadBottle3d(); // fetch the 3D bottle while the loading screen is still up
    await V.ready();
    fitStage();
    const freeAbove = V.state?.settings?.freeDeliveryThreshold;
    if (freeAbove) $("#strip-free").innerHTML = `<span class="sp-long">on orders </span>above ${V.inr(freeAbove)}`;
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
    await window.VaramLoader?.done; // play the intro as the loading screen lifts, not behind it
    root.classList.remove("is-loading");
    root.classList.add("is-intro");
    // If 3D is slow to arrive (very slow network), fall back to the flat bottle rather than an empty slab
    setTimeout(() => !el.bottle.classList.contains("has-3d") && useFlatBottle(), 5000);
    await wait(350);
    show3d(p);
  }

  start().catch((err) => {
    console.error(err);
    root.classList.remove("is-loading");
    el.announce.textContent = "The oils couldn't load. Open the shop instead.";
  });
})();
