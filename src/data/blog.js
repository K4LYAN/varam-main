"use strict";

/**
 * Blog posts. Each post is rendered on the server (src/render.js) at /blog/<slug>.html,
 * listed on /blog.html, added to the sitemap and published as BlogPosting data.
 *
 * To add a post: add an object to the top of this list (seoTitle is optional: a shorter
 * title for search results, under ~65 characters). `body` is trusted HTML written
 * here (h2, h3, p, ul, ol, blockquote, a). Keep it factual — no health or medical claims.
 */
module.exports = [
  {
    slug: "cold-pressed-vs-refined-oil",
    title: "Cold-pressed vs refined oil: what really changes in your bottle",
    seoTitle: "Cold-Pressed vs Refined Oil: What's the Difference? | Varam's",
    description: "How cold-pressed (wood-pressed, gaanuga) oil is made, how refined oil is made, and what that means for colour, aroma, taste and the way you cook.",
    date: "2026-12-03",
    minutes: 5,
    tag: "Know your oil",
    cover: { src: "https://images.unsplash.com/photo-1768689033119-c3ac1e437d20", alt: "Fresh oil flowing from the press" },
    body: `
<p>Walk down any supermarket aisle and most cooking oils look the same: clear, pale and almost without smell. Fresh oil from a wooden ghani looks and smells very different. The reason is not the seed — it is what happens after the seed is crushed.</p>

<h2>How cold-pressed oil is made</h2>
<p>In a traditional wooden ghani — <i>gaanuga</i> in Telugu, <i>mara chekku</i> in Tamil, <i>kachi ghani</i> in Hindi — a wooden pestle turns slowly inside a mortar and crushes the seeds. Because it turns slowly, the oil does not heat up much. The fresh oil is then left to rest so the fine seed particles settle, and it is filtered and bottled.</p>
<p>That is the whole process: seed, slow pressing, settling, filtering. Nothing is added and nothing is removed.</p>

<h2>How refined oil is made</h2>
<p>Most refined oils are extracted with high-speed expellers and, often, chemical solvents such as hexane, which pull out more oil from the same seed. The crude oil is then <b>refined</b> (to remove free fatty acids and impurities), <b>bleached</b> (to lighten the colour) and <b>deodorised</b> at high temperatures (to remove the smell).</p>
<p>The result is an oil that is cheap to produce, keeps for a long time and tastes of very little.</p>

<h2>What you notice in the kitchen</h2>
<ul>
  <li><b>Colour:</b> cold-pressed groundnut oil is golden, sesame oil ranges from pale gold to deep amber, mustard oil is a strong yellow. Refined oils are pale and uniform.</li>
  <li><b>Aroma:</b> open a bottle of fresh ghani oil and you smell the seed — roasted groundnut, toasted sesame, sharp mustard. Deodorising removes this from refined oil.</li>
  <li><b>Taste:</b> a simple tadka in cold-pressed oil tastes fuller. Many families use less oil because the flavour carries further.</li>
  <li><b>Sediment:</b> a little natural sediment at the bottom of the bottle is normal in unrefined oil. It simply means the oil was settled and filtered rather than chemically cleared.</li>
</ul>

<h2>Is cold-pressed oil good for frying?</h2>
<p>Yes — South Indian kitchens have fried in ghani oil for generations. Groundnut oil in particular handles high heat well, which is why it is the everyday choice for vadas, bajji and stir-fries. Sesame oil is the traditional choice for tamarind dishes and pickles, and coconut oil for coastal cooking.</p>

<h2>How to tell if an oil is really cold-pressed</h2>
<ol>
  <li><b>Smell it.</b> Real cold-pressed oil smells of its seed.</li>
  <li><b>Look at the colour.</b> It should look natural for its seed, and can vary a little from batch to batch.</li>
  <li><b>Check the price.</b> A wooden ghani gets less oil out of each kilo of seed, so genuine cold-pressed oil costs more than refined oil.</li>
  <li><b>Ask how it is made.</b> A good maker will happily tell you — or show you.</li>
</ol>

<blockquote>At our store on BRTS Road in Vijayawada you can smell and taste the oils before you buy. <a href="process.html">See how we make them</a>.</blockquote>
`,
  },
  {
    slug: "which-cold-pressed-oil-for-which-dish",
    title: "Which cold-pressed oil for which dish? An Andhra kitchen guide",
    seoTitle: "Which Cold-Pressed Oil for Which Dish? | Varam's",
    description: "Groundnut for everyday tadka, sesame for pickles and pulusu, coconut for coastal curries, mustard for achar — a simple guide to choosing the right ghani oil.",
    date: "2026-12-03",
    minutes: 4,
    tag: "In the kitchen",
    cover: { src: "https://images.unsplash.com/photo-1785619564649-658675821809", alt: "Raw groundnuts in their shells" },
    body: `
<p>Every traditional oil has a job it does best. Old kitchens kept two or three oils on the shelf and reached for the right one without thinking. Here is a simple guide.</p>

<h2>Groundnut oil — the everyday oil</h2>
<p><i>Palli nune / verusenaga nune.</i> Golden, nutty and steady at high heat. Use it for daily tadka for dal, sambar and rasam, for curries and fries, and for deep-frying vadas and mirchi bajji. If you keep only one oil, keep this one.</p>
<p><a href="products/wood-pressed-groundnut-oil.html">Cold-Pressed Groundnut Oil →</a></p>

<h2>Sesame (gingelly) oil — pickles, podis and pulusu</h2>
<p><i>Nuvvula nune.</i> White sesame oil has a gentle, sweet aroma and keeps well, which is why it is the classic choice for avakaya and other pickles. It also suits tamarind dishes — pulusu, pulihora — and a spoon over idli podi.</p>
<p>Black sesame oil (<i>nalla nuvvula nune</i>) is darker and earthier, and is the traditional oil for weekly oil baths.</p>
<p><a href="products/wood-pressed-white-sesame-oil.html">White Sesame Oil →</a> · <a href="products/wood-pressed-black-sesame-oil.html">Black Sesame Oil →</a></p>

<h2>Coconut oil — coastal cooking, hair and skin</h2>
<p><i>Kobbari nune.</i> Clear and fragrant. Use it for Kerala and coastal curries, poriyals and thorans — and, as many families do, as a hair and skin oil. In cool weather it turns white and solid; that is natural.</p>
<p><a href="products/wood-pressed-coconut-oil.html">Coconut Oil →</a></p>

<h2>Mustard oil (kachi ghani) — achar and bold curries</h2>
<p>Sharp and pungent, it is the oil of North and East Indian pickles, fish fry and curries. Heat it until it just begins to smoke before cooking, as is traditional, to mellow its sharpness.</p>
<p><a href="products/kachi-ghani-mustard-oil.html">Mustard Oil →</a></p>

<h2>Sunflower oil — when you want a neutral taste</h2>
<p>Light in colour and mild in flavour, wood-pressed sunflower oil lets the food speak — good for light everyday cooking, shallow frying and baking.</p>
<p><a href="products/wood-pressed-sunflower-oil.html">Sunflower Oil →</a></p>

<h2>And for the finishing touch</h2>
<ul>
  <li><b>Ghee (neyyi)</b> — hot rice with pappu, sweets, rotis and pongal. <a href="products/pure-ghee.html">Pure Ghee →</a></li>
  <li><b>Honey (tene)</b> — warm drinks, breakfast and desserts. <a href="products/pure-honey.html">Pure Honey →</a></li>
  <li><b>Castor oil (amudam)</b> — kept for hair care and lamps rather than cooking. <a href="products/pure-castor-oil.html">Castor Oil →</a></li>
</ul>

<blockquote>Not sure which to pick? Message us on WhatsApp and tell us what you cook — we will suggest the right oil.</blockquote>
`,
  },
  {
    slug: "how-to-store-cold-pressed-oil",
    title: "How to store cold-pressed oil so it stays fresh",
    description: "Simple ways to keep cold-pressed oil, ghee and honey fresh at home: light, heat, air, dry spoons — and why sediment, solid coconut oil and crystallised honey are normal.",
    date: "2026-12-03",
    minutes: 3,
    tag: "Care & storage",
    cover: { src: "https://images.unsplash.com/photo-1709293078197-370c804d610c", alt: "Golden oil resting in a vessel" },
    body: `
<p>Unrefined oil keeps its natural aroma because nothing has been stripped out of it. A little care at home keeps it tasting that way until the last spoon.</p>

<h2>The four enemies of fresh oil</h2>
<ul>
  <li><b>Light</b> — keep bottles in a cupboard, not on a sunny window sill.</li>
  <li><b>Heat</b> — store them away from the stove and the oven.</li>
  <li><b>Air</b> — close the cap tightly after every use.</li>
  <li><b>Water</b> — always use a dry spoon or ladle; a drop of water inside the bottle shortens its life.</li>
</ul>

<h2>Buy the size you will use</h2>
<p>Fresh oil tastes best within a few months of opening. If you cook with a particular oil only now and then, a smaller bottle is the better buy — which is why we offer every oil in 500 ml as well as 1 litre.</p>

<h2>Things that look wrong but are perfectly normal</h2>
<h3>Sediment at the bottom</h3>
<p>Cold-pressed oil is settled and filtered, not chemically cleared, so fine seed particles can gather at the bottom over time. Store the bottle upright and pour gently.</p>
<h3>Coconut oil turned white and solid</h3>
<p>Pure coconut oil solidifies below about 24 °C. Stand the bottle in warm water for a few minutes and it turns clear again — its quality is unchanged.</p>
<h3>Grainy ghee</h3>
<p>Slow-cooked ghee forms a natural grainy texture as it cools. It does not need the fridge; keep the lid closed and use a dry spoon.</p>
<h3>Crystallised honey</h3>
<p>Natural honey can crystallise in cool weather. Stand the jar in warm (not boiling) water and stir, and it turns runny again.</p>

<blockquote>Questions about a bottle you have at home? Write to <a href="mailto:support@varams.in">support@varams.in</a> or message us on WhatsApp.</blockquote>
`,
  },
  {
    slug: "what-is-a-wooden-ghani",
    title: "What is a wooden ghani (gaanuga)? The traditional oil press explained",
    seoTitle: "What Is a Wooden Ghani (Gaanuga)? Oil Press Explained | Varam's",
    description: "The wooden ghani — gaanuga, mara chekku, kachi ghani — is India's traditional oil press. How it works, why it turns slowly, and why ghani oil tastes different.",
    date: "2026-12-03",
    minutes: 4,
    tag: "Know your oil",
    cover: { src: "https://images.unsplash.com/photo-1709294707971-43949c5f8387", alt: "Fresh golden oil being poured into a steel vessel" },
    body: `
<p>Long before oil mills and supermarket bottles, every town in India had its ghani — a simple press that turned seeds into oil, one batch at a time. The same idea is behind every bottle of cold-pressed oil today.</p>

<h2>Many names, one press</h2>
<p>It is called <i>gaanuga</i> in Telugu, <i>mara chekku</i> in Tamil, <i>chakku</i> in Malayalam and <i>kolhu</i> or <i>kachi ghani</i> in Hindi. The names change; the press is the same.</p>

<h2>How a ghani works</h2>
<ol>
  <li><b>The mortar.</b> A deep, sturdy vessel holds the seeds.</li>
  <li><b>The pestle.</b> A heavy wooden pestle sits inside, leaning against the wall of the mortar.</li>
  <li><b>The turn.</b> The pestle is turned slowly around the mortar — traditionally by bullocks walking in a circle, today usually by a motor at a similarly gentle speed.</li>
  <li><b>The oil.</b> As the seeds are ground and squeezed, oil collects and flows out, leaving behind the seed cake.</li>
</ol>

<h2>Why slow matters</h2>
<p>High-speed machines build up heat through friction. A ghani turns slowly, so the oil stays cool. That is where the word <b>cold-pressed</b> comes from: the oil is pressed without being heated, so it keeps the natural aroma and flavour of the seed.</p>

<h2>Why wood?</h2>
<p>Wood is the traditional material for the pestle and mortar. It does not heat up the way metal does under friction, which helps keep the pressing gentle.</p>

<h2>After the press</h2>
<p>Fresh ghani oil is cloudy with fine seed particles. It is left to rest so they settle on their own, then filtered and bottled — with no refining, bleaching or deodorising.</p>

<h2>The seed cake</h2>
<p>What is left after pressing — the oil cake, <i>pinnakku</i> or <i>khal</i> — has long been used as cattle feed and as a natural fertiliser, so very little of the seed goes to waste.</p>

<blockquote>Our oils are pressed this way in Vijayawada. <a href="process.html">Follow a seed from sack to bottle</a>.</blockquote>
`,
  },
];
