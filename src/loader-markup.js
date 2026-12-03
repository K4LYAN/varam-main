"use strict";

/**
 * The loading screen as a reusable component: markup only.
 * Styles live in public/css/loader.css and behaviour in public/js/loader.js.
 *
 * Use it on any server-rendered page with withLoader(html): it adds the stylesheet
 * and script to <head> (they must run before the first paint) and the screen right
 * after <body>. Options travel as data attributes on #vl:
 *   data-min  shortest time on screen in ms, so the brand reads (default 1200)
 *   data-max  fallback: never keep visitors waiting longer than this (default 5000)
 *
 * Brand only: the Varam logo inside a gold ring that fills with the real loading
 * progress, the wordmark with a gold sheen, and the tagline.
 */

const HEAD = `<link rel="stylesheet" href="/css/loader.css">\n  <script src="/js/loader.js"></script>`;

const BODY = `<div class="vl" id="vl" data-step="0" data-min="1200" data-max="5000">
    <div class="vl-inner">
      <div class="vl-mark">
        <span class="vl-glow" aria-hidden="true"></span>
        <svg class="vl-ring" viewBox="0 0 120 120" aria-hidden="true">
          <defs><linearGradient id="vl-ring-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3cf79"/><stop offset=".55" stop-color="#d9a23a"/><stop offset="1" stop-color="#8a6420"/></linearGradient></defs>
          <circle class="vl-ring-track" cx="60" cy="60" r="56"/>
          <circle class="vl-ring-bar" cx="60" cy="60" r="56" pathLength="100"/>
        </svg>
        <img class="vl-logo" src="/img/varam-logo-sm.jpg" alt="" width="120" height="120">
      </div>
      <p class="vl-name" aria-label="Varam Organic Oils"><span class="vl-word">VARAM</span><span class="vl-sub">ORGANIC OILS</span></p>
      <p class="vl-tagline">Nature's Purity in Every Drop.</p>
      <p class="vl-status" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="vl-pct">0%</span></p>
    </div>
  </div>`;

/** Add the loading screen to a page (once). */
function withLoader(html) {
  if (html.includes('id="vl"')) return html;
  html = html.replace(/(<meta name="viewport"[^>]*>)/, (m) => `${m}\n  ${HEAD}`);
  return html.replace(/<body[^>]*>/, (m) => `${m}\n  ${BODY}`);
}

module.exports = { withLoader, HEAD, BODY };
