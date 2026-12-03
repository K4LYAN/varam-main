/* Loading screen: the Varam brand  (markup: src/loader-markup.js, styles: css/loader.css)

   Runs in <head>, before the first paint, so it can decide whether this visit shows it:
   - the first page of a visit shows it; later pages skip it (instant);
   - progress is real: page parsed, then the page's visible images (or the load event,
     if it comes first). The ring can't fill faster than data-min, and data-max is the
     fallback so nobody is ever stuck;
   - at 100% it shows "Pure Goodness, Naturally Extracted." and lifts away.

   One requestAnimationFrame loop writes the --vl-p variable and, only when it changes,
   the percentage. Scrolling is locked meanwhile.

   window.VaramLoader.done resolves as the screen lifts (the home hero waits for it). */
(function () {
  "use strict";
  var html = document.documentElement;
  var resolveDone;
  var done = new Promise(function (r) {
    resolveDone = r;
  });
  window.VaramLoader = { done: done };

  var seen = false;
  try {
    seen = sessionStorage.getItem("varam-loaded") === "1";
    sessionStorage.setItem("varam-loaded", "1");
  } catch (e) {}
  if (seen) {
    html.classList.add("vl-skip");
    resolveDone();
    return;
  }
  html.classList.add("vl-loading");

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DONE_TEXT = "Pure Goodness, Naturally Extracted.";
  var start = performance.now();
  var min = 1200;
  var max = 5000;
  var el = null; // #vl, once the parser reaches it
  var pctEl = null;
  var statusEl = null;

  // Real progress: parsed 25%, images 25–90%, load event 100%
  var target = 0.06;
  var imgsTotal = 0;
  var imgsDone = 0;
  var loaded = false;
  var forced = false;

  function trackImages() {
    target = Math.max(target, 0.25);
    var imgs = document.images;
    for (var i = 0; i < imgs.length; i++) {
      if (imgs[i].loading === "lazy") continue; // below the fold: not needed to start
      imgsTotal++;
      if (imgs[i].complete) imgsDone++;
      else {
        imgs[i].addEventListener("load", onImg, { once: true });
        imgs[i].addEventListener("error", onImg, { once: true });
      }
    }
    updateImgTarget();
  }
  function onImg() {
    imgsDone++;
    updateImgTarget();
  }
  // Ready = the page is parsed and its visible images are in. Background downloads (like
  // the 3D bottle library) are deliberately not waited for — the load event would.
  function updateImgTarget() {
    if (loaded) return;
    target = Math.max(target, 0.25 + 0.75 * (imgsTotal ? imgsDone / imgsTotal : 1));
    if (imgsDone >= imgsTotal) loaded = true;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", trackImages);
  else trackImages();
  window.addEventListener("load", function () {
    loaded = true;
    target = 1;
  });
  function force() {
    forced = true;
    target = 1;
  }
  var fallback = setTimeout(force, max);

  function find() {
    el = document.getElementById("vl");
    if (!el) return false;
    min = Number(el.getAttribute("data-min")) || min;
    var newMax = Number(el.getAttribute("data-max"));
    if (newMax && newMax !== max) {
      clearTimeout(fallback);
      fallback = setTimeout(force, Math.max(0, newMax - (performance.now() - start)));
      max = newMax;
    }
    if (reduce) min = 400;
    pctEl = el.querySelector(".vl-pct");
    statusEl = el.querySelector(".vl-status");
    return true;
  }

  // ---- the frame loop ----
  var shown = 0;
  var lastPct = -1;
  var lastNow = 0;
  var finished = false;

  function frame(now) {
    if (finished) return;
    if (!el && !find()) return requestAnimationFrame(frame);

    // Glide toward real progress, never faster than data-min allows. Time-based easing:
    // the same smooth fill at 60, 90 or 120 Hz.
    var dt = lastNow ? Math.min(1000, now - lastNow) : 16; // catches up even if frames are throttled
    lastNow = now;
    var pace = forced ? 1 : Math.min(1, (now - start) / min);
    var goal = Math.min(target, pace);
    if (!loaded && !forced) goal = Math.min(goal, 0.96);
    shown += (goal - shown) * (reduce ? 1 : 1 - Math.exp(-dt / 150));
    if (goal >= 1 && shown > 0.97) shown = 1; // no slow crawl through the last few percent

    var pct = Math.round(shown * 100);
    el.style.setProperty("--vl-p", shown.toFixed(4));
    if (pct !== lastPct) {
      lastPct = pct;
      if (pctEl) pctEl.textContent = pct + "%";
      if (statusEl && pct % 10 === 0) statusEl.setAttribute("aria-valuenow", String(pct));
    }

    if (shown >= 1) return complete();
    requestAnimationFrame(frame);
  }

  function complete() {
    finished = true;
    clearTimeout(fallback);
    el.setAttribute("data-step", "done");
    if (statusEl) {
      statusEl.setAttribute("aria-valuenow", "100");
      if (reduce) statusEl.textContent = DONE_TEXT;
      else {
        statusEl.classList.add("is-swapping");
        setTimeout(function () {
          statusEl.textContent = DONE_TEXT;
          statusEl.classList.remove("is-swapping");
        }, 220);
      }
    }
    // A beat for the closing line, then lift the screen (kept short: the page is ready)
    setTimeout(lift, reduce ? 300 : 550);
  }

  function lift() {
    html.classList.add("vl-exit");
    setTimeout(resolveDone, reduce ? 0 : 300);
    setTimeout(
      function () {
        html.classList.remove("vl-loading", "vl-exit");
        if (el && el.parentNode) el.parentNode.removeChild(el);
      },
      reduce ? 260 : 1100
    );
  }

  requestAnimationFrame(frame);
})();
