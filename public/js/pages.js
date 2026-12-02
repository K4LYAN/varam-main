/* Varam — Our Process and Contact & Store pages
   - fills [data-icon] placeholders with the site's icons
   - store map: a light placeholder; the Google map loads only on "Show map"
   - live "Open now" badge from the store hours (Vijayawada time)
   - WhatsApp buttons use the number from the store settings, with a ready message */
(function () {
  "use strict";
  const { $, $$, I, state } = window.Varam;

  $$("[data-icon]").forEach((el) => {
    if (I[el.dataset.icon]) el.innerHTML = I[el.dataset.icon];
  });

  // Store map on demand
  $("[data-load-map]")?.addEventListener("click", (e) => {
    const box = e.currentTarget.closest(".map-facade");
    const frame = document.createElement("iframe");
    frame.title = "Map showing the Varam store in Vijayawada";
    frame.referrerPolicy = "no-referrer-when-downgrade";
    frame.src = box.dataset.mapSrc;
    box.replaceWith(frame);
  });

  // "Open now" / "Closed" from 8:00 AM – 9:30 PM, every day, in India time
  const status = $("#open-status");
  if (status) {
    const OPEN = 8 * 60;
    const CLOSE = 21 * 60 + 30;
    const update = () => {
      const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
      const h = Number(parts.find((p) => p.type === "hour").value) % 24;
      const m = Number(parts.find((p) => p.type === "minute").value);
      const now = h * 60 + m;
      const open = now >= OPEN && now < CLOSE;
      status.className = `visit-status ${open ? "is-open" : "is-closed"}`;
      status.textContent = open ? "Open now · closes 9:30 PM" : now < OPEN ? "Closed · opens 8:00 AM" : "Closed · opens 8:00 AM tomorrow";
      status.hidden = false;
    };
    update();
    setInterval(update, 60 * 1000);
  }

  // WhatsApp links: number from settings, message from data-wa
  window.Varam.ready().then(() => {
    const n = state.settings?.whatsappNumber;
    if (!n) return;
    $$("a[data-wa]").forEach((a) => {
      a.href = `https://wa.me/${n}?text=${encodeURIComponent(a.dataset.wa)}`;
    });
  });
})();
