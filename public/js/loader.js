/* Loading screen: "From seeds to pure oil"  (markup: src/loader-markup.js, styles: css/loader.css)

   Runs in <head>, before the first paint, so it can decide whether this visit shows it:
   - the first page of a visit plays the whole story; later pages skip it (instant);
   - progress is real: page parsed, then every image on the page, then the load event.
     The number can't run ahead of the animation (data-min) or finish before the page
     has loaded, and data-max is the fallback so nobody is ever stuck;
   - at 100% it shows "Pure Goodness, Naturally Extracted." and lifts away.

   One requestAnimationFrame loop writes two CSS variables and, only when they change,
   the percentage text, the step and the status line. Scrolling is locked meanwhile.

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
  var STEPS = [
    "Selecting Nature's Finest Seeds...",
    "Traditional Cold Pressing...",
    "Extracting Pure Natural Oil...",
    "Preparing Your Experience...",
  ];
  var DONE_TEXT = "Pure Goodness, Naturally Extracted.";
  var AT = [0, 0.25, 0.5, 0.8]; // where each step begins (share of progress)

  var start = performance.now();
  var min = 3600;
  var max = 8000;
  var el = null; // #vl, once the parser reaches it
  var parts = {};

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
  function updateImgTarget() {
    if (!loaded) target = Math.max(target, 0.25 + 0.65 * (imgsTotal ? imgsDone / imgsTotal : 1));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", trackImages);
  else trackImages();
  window.addEventListener("load", function () {
    loaded = true;
    target = 1;
  });
  var fallback = setTimeout(function () {
    forced = true;
    target = 1;
  }, max);

  // ---- the frame loop ----
  var shown = 0;
  var lastPct = -1;
  var lastStep = -1;
  var lastF = -1;
  var finished = false;

  function find() {
    el = document.getElementById("vl");
    if (!el) return false;
    min = Number(el.getAttribute("data-min")) || min;
    var newMax = Number(el.getAttribute("data-max"));
    if (newMax && newMax !== max) {
      clearTimeout(fallback);
      fallback = setTimeout(function () {
        forced = true;
        target = 1;
      }, Math.max(0, newMax - (performance.now() - start)));
      max = newMax;
    }
    if (reduce) min = 600;
    parts = {
      pct: el.querySelector(".vl-pct"),
      status: el.querySelector(".vl-status"),
      bar: el.querySelector(".vl-progress"),
    };
    return true;
  }

  function setStatus(text) {
    var s = parts.status;
    if (!s) return;
    if (reduce) {
      s.textContent = text;
      return;
    }
    s.classList.add("is-swapping");
    setTimeout(function () {
      s.textContent = text;
      s.classList.remove("is-swapping");
    }, 220);
  }

  var lastNow = 0;
  function frame(now) {
    if (finished) return;
    if (!el && !find()) return requestAnimationFrame(frame);

    // The shown value glides toward real progress, but never outruns the story's pace.
    // Time-based easing: the same smooth glide at 60, 90 or 120 Hz.
    var dt = lastNow ? Math.min(100, now - lastNow) : 16;
    lastNow = now;
    var pace = forced ? 1 : Math.min(1, (now - start) / min);
    var goal = Math.min(target, pace);
    if (!loaded && !forced) goal = Math.min(goal, 0.96);
    shown += (goal - shown) * (reduce ? 1 : 1 - Math.exp(-dt / 240));
    if (goal >= 1 && shown > 0.995) shown = 1;

    var pct = Math.round(shown * 100);
    if (pct !== lastPct) {
      lastPct = pct;
      el.style.setProperty("--vl-p", shown.toFixed(3));
      parts.pct.textContent = pct + "%";
      if (pct % 5 === 0 && parts.bar) parts.bar.setAttribute("aria-valuenow", String(pct));
    }
    // Bottle fills while the oil runs (from step 2 on)
    var f = Math.max(0, Math.min(1, (shown - AT[2]) / (1 - AT[2])));
    if (Math.abs(f - lastF) > 0.004) {
      lastF = f;
      el.style.setProperty("--vl-f", f.toFixed(3));
    }
    var step = shown >= AT[3] ? 3 : shown >= AT[2] ? 2 : shown >= AT[1] ? 1 : 0;
    if (step !== lastStep) {
      lastStep = step;
      el.setAttribute("data-step", String(step));
      if (step > 0) setStatus(STEPS[step]);
    }

    if (shown >= 1) return complete();
    requestAnimationFrame(frame);
  }

  function complete() {
    finished = true;
    clearTimeout(fallback);
    el.style.setProperty("--vl-f", "1");
    el.setAttribute("data-step", "done");
    if (parts.bar) parts.bar.setAttribute("aria-valuenow", "100");
    setStatus(DONE_TEXT);
    // Let the closing line be read, then lift the screen
    setTimeout(lift, reduce ? 500 : 1100);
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
