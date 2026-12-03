"use strict";

/**
 * Gallery photos — rendered on the server at /gallery.html and in the home page's
 * gallery strip (first six with `home: true`).
 *
 * `src`: a local file under public/ (e.g. "img/shop/counter.jpg") or an Unsplash photo id
 *        ("photo-…"), which is served from images.unsplash.com at the right size.
 * `own`: true for Varam's own photos. Stock photos (Unsplash License — free for commercial
 *        use, credit appreciated) are captioned for what they show, never as our store.
 * `topic`: one of TOPICS below (the filter chips).
 *
 * To add photos of the store: put the files in public/img/shop/ and add entries at the top
 * with own: true and topic "Our store" — the "Our store" chip appears automatically.
 */
const TOPICS = ["Our store", "Our bottles", "Seeds", "Pressing", "From the fields", "In the kitchen"];

const photos = [
  // Varam's own bottle photos
  { src: "img/labels/wood-pressed-groundnut-oil-front.jpg", own: true, topic: "Our bottles", alt: "Varam's Cold-Pressed Groundnut Oil bottle", caption: "Cold-Pressed Groundnut Oil", home: true },
  { src: "img/labels/wood-pressed-white-sesame-oil-front.jpg", own: true, topic: "Our bottles", alt: "Varam's Cold-Pressed White Sesame Oil bottle", caption: "Cold-Pressed White Sesame Oil" },
  { src: "img/labels/wood-pressed-coconut-oil-front.jpg", own: true, topic: "Our bottles", alt: "Varam's Cold-Pressed Coconut Oil bottle", caption: "Cold-Pressed Coconut Oil", home: true },
  { src: "img/labels/kachi-ghani-mustard-oil-front.jpg", own: true, topic: "Our bottles", alt: "Varam's Kachi Ghani Mustard Oil bottle", caption: "Kachi Ghani Mustard Oil" },
  { src: "img/labels/wood-pressed-black-sesame-oil-front.jpg", own: true, topic: "Our bottles", alt: "Varam's Cold-Pressed Black Sesame Oil bottle", caption: "Cold-Pressed Black Sesame Oil" },
  { src: "img/labels/wood-pressed-sunflower-oil-front.jpg", own: true, topic: "Our bottles", alt: "Varam's Cold-Pressed Sunflower Oil bottle", caption: "Cold-Pressed Sunflower Oil" },
  { src: "img/labels/pure-castor-oil-front.jpg", own: true, topic: "Our bottles", alt: "Varam's Cold-Pressed Castor Oil bottle", caption: "Cold-Pressed Castor Oil" },

  // Stock photos (Unsplash License)
  { src: "photo-1768689033119-c3ac1e437d20", topic: "Pressing", alt: "Golden oil pouring from a metal spout", caption: "Fresh oil from the press", home: true },
  { src: "photo-1709293287084-544575bb1398", topic: "Pressing", alt: "Oil being poured into a bowl", caption: "Golden and unrefined" },
  { src: "photo-1709293078197-370c804d610c", topic: "Pressing", alt: "A metal bowl of golden oil", caption: "Left to settle naturally" },
  { src: "photo-1785619564649-658675821809", topic: "Seeds", alt: "Raw groundnuts in their shells", caption: "Groundnuts, before pressing", home: true },
  { src: "photo-1549978113-29eb25c8177f", topic: "Seeds", alt: "A pile of groundnuts", caption: "Good seed makes good oil" },
  { src: "photo-1778048840964-d221d23b86ee", topic: "Seeds", alt: "A close-up of toasted sesame seeds", caption: "Sesame — nuvvulu", home: true },
  { src: "photo-1610012063609-bb63f427f11c", topic: "From the fields", alt: "A field of yellow flowers under a blue sky", caption: "Mustard in bloom" },
  { src: "photo-1771690633777-55ba534e5cb7", topic: "From the fields", alt: "Green coconuts hanging from a palm tree", caption: "Coconuts on the palm" },
  { src: "photo-1720468750623-39e9a09f5067", topic: "In the kitchen", alt: "Bottles of golden oil", caption: "Golden oil, bottled" },
  { src: "photo-1709294707971-43949c5f8387", topic: "In the kitchen", alt: "Golden oil being poured into a steel vessel", caption: "For dosa, tadka and pulusu", home: true },
  { src: "photo-1573812461383-e5f8b759d12e", topic: "In the kitchen", alt: "A jar of golden ghee with a spoon", caption: "Ghee for hot rice and sweets" },
  { src: "photo-1613548058193-1cd24c1bebcf", topic: "In the kitchen", alt: "Golden honey dripping from a wooden dipper into a jar", caption: "Natural honey" },
  { src: "photo-1621958180509-74e9a29b3758", topic: "In the kitchen", alt: "A glass bottle of golden oil", caption: "Clear, fragrant, unrefined" },
];

module.exports = { TOPICS, photos };
