/* Oil-drop loading screen.

   Runs in <head> (tiny, no dependencies) so it decides before the first paint:
   - the first page of a visit shows the drop filling with oil until the page has
     loaded (at least ~1.3 s so the animation reads, at most ~5 s);
   - later pages in the same visit skip it, so moving around the site stays instant.

   window.VaramLoader.done resolves when the screen has lifted; the home hero waits
   for it so its intro plays in view instead of behind the loader. */
(function () {
  var html = document.documentElement;
  var MIN = 1300;
  var MAX = 5000;
  var start = Date.now();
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
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (seen) {
    html.classList.add("vl-skip");
    resolveDone();
    return;
  }
  html.classList.add("vl-loading");

  var finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    var el = document.getElementById("vl");
    html.classList.add("vl-exit");
    // The hero starts its intro as the screen begins to lift
    setTimeout(resolveDone, reduce ? 0 : 260);
    setTimeout(
      function () {
        html.classList.remove("vl-loading", "vl-exit");
        if (el && el.parentNode) el.parentNode.removeChild(el);
      },
      reduce ? 200 : 900
    );
  }
  function whenReady() {
    var wait = Math.max(0, (reduce ? 300 : MIN) - (Date.now() - start));
    setTimeout(finish, wait);
  }
  if (document.readyState === "complete") whenReady();
  else window.addEventListener("load", whenReady);
  setTimeout(finish, MAX); // never hold the page longer than this
})();
