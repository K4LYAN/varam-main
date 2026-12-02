"use strict";

/**
 * The cold-press loading screen as a reusable component: markup only.
 * Styles live in public/css/loader.css and behaviour in public/js/loader.js.
 *
 * Use it on any server-rendered page with withLoader(html): it adds the stylesheet
 * and script to <head> (they must run before the first paint) and the screen right
 * after <body>. Options travel as data attributes on #vl:
 *   data-min  shortest time on screen in ms, so the story can be read (default 3600)
 *   data-max  fallback: never keep visitors waiting longer than this (default 8000)
 *
 * The scene, left to right: a sack of groundnuts feeding a wooden chute, a wooden
 * ghani (iron-banded barrel, steel bowl, screw ram turned by a handwheel), a spout
 * pouring oil into a glass bottle that fills as the page loads.
 */

const HEAD = `<link rel="stylesheet" href="/css/loader.css">\n  <script src="/js/loader.js"></script>`;

// Seeds slide down the chute and drop into the bowl, one after another
const SEEDS = [
  ["vl-nut", 0],
  ["vl-sesame", 0.18],
  ["vl-nut", 0.36],
  ["vl-sesame vl-black", 0.5],
  ["vl-nut", 0.68],
  ["vl-sesame", 0.84],
  ["vl-nut", 1.02],
  ["vl-sesame vl-black", 1.2],
]
  .map(
    ([kind, delay]) =>
      // Outer group moves across (x), inner group falls (y) and rolls: two easings make a natural arc
      `<g class="vl-seed" style="animation-delay:${delay}s"><g class="vl-seed-y" style="animation-delay:${delay}s"><ellipse class="${kind}" cx="0" cy="0" rx="${kind.includes("nut") ? 4.2 : 1.7}" ry="${kind.includes("nut") ? 3 : 2.7}"/></g></g>`,
  )
  .join("");

// Kernels resting in the bowl, squashed each time the ram comes down
const PILE = [
  [168, 110, 5],
  [180, 108, 4.5],
  [193, 111, 5],
  [206, 108, 4.6],
  [219, 110, 5],
  [231, 108, 4.4],
  [186, 113, 4.4],
  [212, 113, 4.6],
  [174, 105, 4],
  [226, 105, 4],
  [199, 105, 4.2],
]
  .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r * 0.7).toFixed(1)}"/>`)
  .join("");

const WAVE = `M60 0 q5 -2.4 10 0${" t10 0".repeat(13)} V70 H60 Z`;

const SCENE = `<svg class="vl-scene" viewBox="0 0 360 290" role="img" aria-label="Groundnuts are pressed in a wooden ghani and golden oil pours into a bottle">
      <defs>
        <linearGradient id="vl-wood" x1="0" x2="1"><stop offset="0" stop-color="#b07444"/><stop offset=".45" stop-color="#94592f"/><stop offset="1" stop-color="#6c3f1f"/></linearGradient>
        <linearGradient id="vl-wood-v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a26638"/><stop offset="1" stop-color="#6e4120"/></linearGradient>
        <linearGradient id="vl-iron" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a6963"/><stop offset="1" stop-color="#3b3a36"/></linearGradient>
        <linearGradient id="vl-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f5f2"/><stop offset=".5" stop-color="#c8ccc7"/><stop offset="1" stop-color="#8e938e"/></linearGradient>
        <linearGradient id="vl-oil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7d473"/><stop offset=".5" stop-color="#e2a53c"/><stop offset="1" stop-color="#b47216"/></linearGradient>
        <linearGradient id="vl-stream" x1="0" x2="1"><stop offset="0" stop-color="#d8962e"/><stop offset=".45" stop-color="#fbe08f"/><stop offset="1" stop-color="#c98722"/></linearGradient>
        <linearGradient id="vl-glass" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset=".5" stop-color="#eef2e6" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity=".22"/></linearGradient>
        <linearGradient id="vl-sack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9bf8f"/><stop offset="1" stop-color="#b8975f"/></linearGradient>
        <clipPath id="vl-bottle-in"><path d="M109.5 200V215C97 220.5 91.5 230 91.5 243V262a6.5 6.5 0 0 0 6.5 6.5H132a6.5 6.5 0 0 0 6.5-6.5V243C138.5 230 133 220.5 120.5 215V200Z"/></clipPath>
        <clipPath id="vl-shaft"><rect x="194" y="46" width="12" height="60" rx="2"/></clipPath>
      </defs>

      <ellipse cx="186" cy="273" rx="164" ry="9" fill="#5a3c18" opacity=".1"/>

      <!-- press frame: posts and top beam (behind the chute) -->
      <rect x="126" y="40" width="12" height="198" rx="2" fill="url(#vl-wood)"/>
      <rect x="262" y="40" width="12" height="198" rx="2" fill="url(#vl-wood)"/>
      <rect x="112" y="30" width="176" height="18" rx="3" fill="url(#vl-wood-v)"/>
      <g fill="#3b3a36"><circle cx="132" cy="39" r="2"/><circle cx="268" cy="39" r="2"/></g>

      <!-- sack of groundnuts on a crate, feeding the chute -->
      <g class="vl-sackset">
        <rect x="16" y="150" width="62" height="120" rx="3" fill="url(#vl-wood-v)"/>
        <path d="M16 186h62M16 228h62" stroke="#5a341a" stroke-opacity=".35" stroke-width="1.5"/>
        <path d="M24 150c-6-18-4-44 6-60 8-12 30-14 42-4 10 9 12 30 8 46l-4 18Z" fill="url(#vl-sack)"/>
        <path d="M30 104c10 6 26 6 40 0M27 124c12 6 30 6 46 0" stroke="#8f7040" stroke-opacity=".35" stroke-width="1.2" fill="none"/>
        <ellipse cx="62" cy="86" rx="16" ry="6" fill="#a8864e"/>
        <g fill="#e2b77a" stroke="#b98544" stroke-width=".6"><ellipse cx="56" cy="84" rx="4" ry="2.8"/><ellipse cx="64" cy="83" rx="4" ry="2.8"/><ellipse cx="70" cy="86" rx="3.6" ry="2.6"/><ellipse cx="60" cy="88" rx="3.6" ry="2.6"/></g>
      </g>
      <!-- wooden chute from the sack to the bowl -->
      <path d="M66 90L160 104L159 111L65 97Z" fill="url(#vl-wood-v)"/>
      <path d="M66 90L160 104" stroke="#c88a52" stroke-width="1.4"/>

      <!-- screw shaft (threads roll while the ram turns) -->
      <rect x="194" y="46" width="12" height="60" rx="2" fill="url(#vl-iron)"/>
      <g clip-path="url(#vl-shaft)"><path class="vl-thread" d="M190 40l20 6M190 48l20 6M190 56l20 6M190 64l20 6M190 72l20 6M190 80l20 6M190 88l20 6M190 96l20 6M190 104l20 6M190 112l20 6" stroke="#9a9a92" stroke-width="2"/></g>

      <!-- barrel (the ghani body) -->
      <path d="M146 118H254L250 238H150Z" fill="url(#vl-wood)"/>
      <path d="M162 118l-1 120M178 118v120M194 118v120M210 118v120M226 118v120M241 118l-1 120" stroke="#4a2a12" stroke-opacity=".3" stroke-width="1.2"/>
      <rect x="151" y="120" width="6" height="116" fill="#fff" opacity=".1"/>
      <rect x="144" y="136" width="112" height="10" rx="2" fill="url(#vl-iron)"/>
      <rect x="148" y="212" width="105" height="10" rx="2" fill="url(#vl-iron)"/>
      <g fill="#a9a69c"><circle cx="156" cy="141" r="1.4"/><circle cx="178" cy="141" r="1.4"/><circle cx="200" cy="141" r="1.4"/><circle cx="222" cy="141" r="1.4"/><circle cx="244" cy="141" r="1.4"/><circle cx="160" cy="217" r="1.4"/><circle cx="200" cy="217" r="1.4"/><circle cx="240" cy="217" r="1.4"/></g>

      <!-- steel bowl: inside, kernels, ram, front rim -->
      <ellipse cx="200" cy="112" rx="72" ry="12" fill="#6f746f"/>
      <g class="vl-pile" fill="#dcae6f" stroke="#a8763b" stroke-width=".6">${PILE}</g>
      <g class="vl-seeds">${SEEDS}</g>
      <g class="vl-ram">
        <rect x="172" y="62" width="56" height="36" rx="4" fill="url(#vl-wood)"/>
        <rect x="172" y="62" width="56" height="7" rx="2" fill="url(#vl-iron)"/>
        <rect x="177" y="96" width="46" height="8" rx="2" fill="#5a341a"/>
        <g fill="#a9a69c"><circle cx="180" cy="65.5" r="1.3"/><circle cx="220" cy="65.5" r="1.3"/></g>
        <rect x="178" y="72" width="5" height="22" rx="2" fill="#fff" opacity=".12"/>
      </g>
      <path d="M128 112a72 12 0 0 0 144 0l-6 18a66 11 0 0 1-132 0Z" fill="url(#vl-steel)"/>
      <ellipse cx="200" cy="112" rx="72" ry="12" fill="none" stroke="#fbfcfa" stroke-width="1.6" opacity=".9"/>

      <!-- handwheel that turns the screw -->
      <rect x="272" y="146" width="22" height="8" rx="2" fill="url(#vl-iron)"/>
      <g class="vl-wheel">
        <circle cx="304" cy="150" r="30" fill="none" stroke="url(#vl-wood)" stroke-width="6"/>
        <circle cx="304" cy="150" r="30" fill="none" stroke="#4a2a12" stroke-opacity=".35" stroke-width="1"/>
        <path d="M304 122v56M279.8 136l48.4 28M279.8 164l48.4-28" stroke="#7a4a26" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="304" cy="150" r="6.5" fill="url(#vl-iron)"/>
        <rect x="300" y="112" width="8" height="12" rx="3" fill="#6e4120"/>
      </g>

      <!-- base -->
      <rect x="118" y="236" width="164" height="12" rx="2" fill="url(#vl-wood-v)"/>
      <rect x="128" y="248" width="14" height="23" fill="#6e4120"/>
      <rect x="258" y="248" width="14" height="23" fill="#6e4120"/>
      <rect x="142" y="256" width="116" height="5" fill="#5a341a" opacity=".7"/>

      <!-- spout -->
      <path d="M150 166L114 177L114 186L150 181Z" fill="url(#vl-wood-v)"/>
      <path d="M150 170L116 180" stroke="#3a2210" stroke-width="2" stroke-linecap="round" opacity=".55"/>

      <!-- oil: a stream from the spout into the bottle, with drops -->
      <g class="vl-pour">
        <path class="vl-stream" d="M114.2 184c-.7 7-.9 14-.8 84h3.6c.1-70-.1-77-.8-84Z" fill="url(#vl-stream)"/>
        <path class="vl-sheen" d="M115.6 186v82" stroke="#fff6d6" stroke-width=".9" stroke-linecap="round" stroke-dasharray="2.5 7"/>
      </g>
      <circle class="vl-drip" cx="115" cy="186" r="1.9" fill="#e9b04a"/>

      <!-- glass bottle filling up -->
      <g class="vl-bottle">
        <g clip-path="url(#vl-bottle-in)">
          <g class="vl-fill">
            <g class="vl-wave-move"><path d="${WAVE}" transform="translate(0 216)" fill="url(#vl-oil)"/></g>
            <ellipse class="vl-ripple" cx="115.6" cy="216" rx="5" ry="1.4" fill="none" stroke="#fff3c6" stroke-width=".9"/>
          </g>
        </g>
        <path d="M108 199h14v15c13 5.5 18 16 18 29v19a8 8 0 0 1-8 8H98a8 8 0 0 1-8-8V243c0-13 5-23.5 18-29Z" fill="url(#vl-glass)" stroke="#27421f" stroke-opacity=".45" stroke-width="1.4"/>
        <rect x="105" y="195" width="20" height="6" rx="2" fill="#f4f1e8" stroke="#27421f" stroke-opacity=".45" stroke-width="1.2"/>
        <path d="M97 236c-2 8-2 18 0 27" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>
      </g>

      <!-- greens and a bowl of sesame -->
      <g fill="#6f8a3a"><path d="M300 270c-6-10-4-22 4-30 4 10 2 22-4 30Z"/><path d="M306 270c2-12 10-20 22-22-2 12-10 20-22 22Z" fill="#58722b"/><path d="M296 270c-10-6-16-14-16-24 10 4 16 12 16 24Z" fill="#7d9845"/></g>
      <path d="M318 262h34a17 9 0 0 1-34 0Z" fill="#8a552c"/>
      <ellipse cx="335" cy="262" rx="17" ry="4" fill="#f0e2c0"/>
      <g fill="#2d2a26"><circle cx="330" cy="261" r=".9"/><circle cx="337" cy="262" r=".9"/><circle cx="342" cy="261" r=".9"/></g>
      <g fill="#58722b"><path d="M24 270c-4-9-1-18 6-23 2 9 0 17-6 23Z"/><path d="M30 270c3-9 10-14 19-14-3 9-10 14-19 14Z" fill="#6f8a3a"/></g>
    </svg>`;

const BODY = `<div class="vl" id="vl" data-step="0" data-min="3600" data-max="8000">
    <div class="vl-inner">
      <div class="vl-brand">
        <img class="vl-logo" src="/img/varam-logo.jpg" alt="" width="72" height="72">
        <p class="vl-name" aria-label="Varam Organic Oils"><span class="vl-word">VARAM</span><span class="vl-sub">ORGANIC OILS</span></p>
      </div>
      <p class="vl-tagline">Nature's Purity in Every Drop.</p>
      ${SCENE}
      <p class="vl-status" aria-live="polite">Selecting Nature's Finest Seeds...</p>
      <div class="vl-progress" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <span class="vl-track"><i class="vl-bar"></i></span>
        <span class="vl-pct">0%</span>
      </div>
    </div>
  </div>`;

/** Add the loading screen to a page (once). */
function withLoader(html) {
  if (html.includes('id="vl"')) return html;
  html = html.replace(/(<meta name="viewport"[^>]*>)/, (m) => `${m}\n  ${HEAD}`);
  return html.replace(/<body[^>]*>/, (m) => `${m}\n  ${BODY}`);
}

module.exports = { withLoader, HEAD, BODY };
