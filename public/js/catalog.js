/* =====================================================================
   Varam — shared product cards (home bestsellers + /shop)
   - amount stepper in half steps (− 1.5 L +), live price, stock badge, wishlist heart
   - "Add" puts that amount in the cart (made of the real packs); an "In cart"
     note keeps every card in sync with the cart drawer
   ===================================================================== */
(function () {
  "use strict";
  const { $, $$, esc, inr, I, Cart, state, productVisual, toast } = window.Varam;

  const amounts = new Map(); // productId -> chosen amount (litres or kg)
  const V = window.Varam;

  const minPrice = (p) => Math.min(...p.variants.map((v) => v.price));
  const inStock = (p) => p.variants.some((v) => v.stockQty > 0);

  // The pack drawn on the card's bottle (the 1-litre / 1 kg one when it is in stock)
  function pickVariant(p) {
    return p.variants.find((v) => v.stockQty > 0) || p.variants[0];
  }
  const amountOf = (p) => amounts.get(p.id) || Math.max(V.amountStep(p), 1);

  const stockBadge = (v) =>
    v.stockStatus === "out"
      ? '<span class="badge badge-out"><i class="dot"></i>Sold out</span>'
      : v.stockStatus === "low"
        ? `<span class="badge badge-low"><i class="dot"></i>Only ${v.stockQty} left</span>`
        : '<span class="badge badge-in"><i class="dot"></i>In stock</span>';

  /** The buy area of a card: "Add" for the chosen amount (or "Sold out"). */
  function ctaHtml(p) {
    const plan = V.amountPlan(p, amountOf(p));
    if (!plan.ok) return `<button class="btn btn-outline add-btn" type="button" disabled>Sold out</button>`;
    return `<button class="btn btn-primary add-btn" type="button" data-add-amount="${p.id}" aria-label="Add ${esc(p.name)}, ${esc(plan.label)}, to cart">${I.plus}<span class="lbl">Add</span></button>`;
  }
  /** "In cart · 1.5 L" under the price once some of this product is in the cart. */
  function inCartHtml(p) {
    const have = V.amountInCart(p);
    return have ? `In cart · ${esc(V.formatAmount(have, V.amountPlan(p, 1).unit))}` : "";
  }

  /** The ingredient photo behind the bottle (decorative: the card already names the product). */
  function cardIngredient(p) {
    const it = window.Varam.ingredient && window.Varam.ingredient(p.slug, 480);
    return it ? `<img class="card-ing ${it.kind}" src="${esc(it.src)}" alt="" aria-hidden="true" loading="lazy" decoding="async" width="480" height="360">` : "";
  }

  function amountStepperHtml(p) {
    const a = amountOf(p);
    const step = V.amountStep(p);
    const max = V.amountMax(p);
    const plan = V.amountPlan(p, a);
    return `<div class="sizes amount" role="group" aria-label="Amount of ${esc(p.name)}">
      <button type="button" data-card-amt="-1" aria-label="Less" ${a <= step ? "disabled" : ""}>−</button>
      <output aria-live="polite">${esc(plan.label)}</output>
      <button type="button" data-card-amt="1" aria-label="More" ${a >= max ? "disabled" : ""}>+</button>
    </div>`;
  }

  function cardHtml(p) {
    const v = pickVariant(p);
    return `<article class="card" data-product="${p.id}" id="p-${esc(p.slug)}">
      <a class="card-link" href="products/${esc(p.slug)}.html" aria-label="View ${esc(p.name)}"></a>
      <div class="card-media">
        <div class="badges"><span>${p.badgeText ? `<span class="badge badge-brand">${esc(p.badgeText)}</span>` : ""}</span>${stockBadge(v)}</div>
        <button class="heart" type="button" data-wish="${p.id}" aria-pressed="${window.Varam.Wishlist.has(p.id)}" aria-label="Save ${esc(p.name)} to wishlist">${I.heart}</button>
        ${cardIngredient(p)}
        ${productVisual(p, v.sizeLabel)}
      </div>
      <div class="card-body">
        <span class="card-cat">${esc(p.category?.name || "")}</span>
        <h3>${esc(p.name)}</h3>
        <p class="tagline">${esc(p.tagline)}</p>
        ${amountStepperHtml(p)}
        <div class="price-row">
          <div class="price">${inr(V.amountPlan(p, amountOf(p)).price)}
            <small class="in-cart" data-in-cart="${p.id}">${inCartHtml(p)}</small></div>
          <div class="card-cta" data-cta="${p.id}">${ctaHtml(p)}</div>
        </div>
      </div>
    </article>`;
  }

  /** Re-draw only the buy buttons (cheap — runs on every cart change). */
  function refreshCtas(root = document) {
    if (!state.catalog) return;
    $$("[data-cta]", root).forEach((el) => {
      const p = state.catalog.products.find((x) => x.id === Number(el.dataset.cta));
      if (!p) return;
      if (!el.querySelector(":focus")) el.innerHTML = ctaHtml(p);
      const note = el.closest(".card")?.querySelector("[data-in-cart]");
      if (note) note.innerHTML = inCartHtml(p);
    });
  }

  function animateIn(grid) {
    const M = window.VaramMotion;
    if (!M || M.reduce) return;
    $$(".card", grid).forEach((card, i) =>
      M.animate(card, [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], { duration: 500, delay: Math.min(i, 8) * 50 }),
    );
  }

  /**
   * Wire a product grid: size chips, add, steppers. `onReset` (optional) runs for [data-reset] buttons.
   */
  function bindGrid(grid, { onReset } = {}) {
    grid.addEventListener("click", async (e) => {
      if (e.target.closest("[data-reset]")) return onReset && onReset();

      const amtBtn = e.target.closest("[data-card-amt]");
      if (amtBtn) {
        const card = amtBtn.closest("[data-product]");
        const productId = Number(card.dataset.product);
        const p = state.catalog.products.find((x) => x.id === productId);
        const step = V.amountStep(p);
        amounts.set(productId, Math.min(V.amountMax(p), Math.max(step, amountOf(p) + Number(amtBtn.dataset.cardAmt) * step)));
        card.outerHTML = cardHtml(p);
        const fresh = grid.querySelector(`[data-product="${productId}"]`);
        window.VaramMotion?.animate(fresh.querySelector(".price"), [{ opacity: 0.3, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 300 });
        (fresh.querySelector(`[data-card-amt="${amtBtn.dataset.cardAmt}"]:not(:disabled)`) || fresh.querySelector("[data-card-amt]:not(:disabled)"))?.focus();
        return;
      }

      const addBtn = e.target.closest("[data-add-amount]");
      if (addBtn) {
        addBtn.disabled = true;
        const card = addBtn.closest(".card");
        const p = state.catalog.products.find((x) => x.id === Number(addBtn.dataset.addAmount));
        try {
          await V.addAmount(p, amountOf(p), card.querySelector(".card-media .bottle-svg, .card-media img.photo"));
        } catch (err) {
          toast(err.message, { error: true });
        }
        addBtn.disabled = false;
        refreshCtas(card);
        return;
      }
    });
  }

  // Any cart change (drawer, other cards, undo) updates every card's buttons
  Cart.listeners.add(() => refreshCtas());
  window.addEventListener("varam:wishlist", () => window.Varam.Wishlist.paint());

  window.VaramCatalog = { cardHtml, bindGrid, refreshCtas, animateIn, minPrice, inStock, pickVariant };
})();
