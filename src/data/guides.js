"use strict";

/**
 * Extra, product-specific reading for each product page: what it is called locally,
 * how it is used, how to store it, and a short FAQ. Rendered on the server under the
 * product details (src/render.js) and published as FAQPage structured data, so the
 * pages answer the questions people actually search for.
 *
 * Keep it factual: traditional uses and handling, no health or medical claims.
 */
const COLD_PRESSED_Q = {
  q: "What does cold-pressed (wood-pressed) mean?",
  a: "The seeds are crushed slowly in a traditional wooden ghani (gaanuga / chekku) at low speed, so the oil stays cool. It is then left to settle naturally and filtered through cloth. Nothing is refined, bleached or deodorised, so the oil keeps its natural colour, aroma and taste.",
};

module.exports = {
  "wood-pressed-groundnut-oil": {
    localNames: ["Gaanuga palli nune", "Verusenaga nune", "Kadalai ennai", "Mungfali tel", "Peanut oil"],
    uses: [
      "Everyday tadka and tempering for dal, sambar and rasam",
      "Curries, fries and stir-fries — it handles high heat well",
      "Chutneys, podis and pulihora",
      "Deep-frying snacks like vadas and mirchi bajji",
    ],
    about:
      "Groundnut oil is the everyday cooking oil of Andhra and Telangana kitchens. Pressed slowly in a wooden ghani, it keeps the warm, nutty smell of roasted groundnuts that refined oil loses. Its colour can vary slightly from batch to batch with the season's groundnuts — a sign that it has not been bleached.",
    storage: "Store in a cool, dark place with the cap closed. Natural sediment at the bottom is normal. Best used within a few months of opening.",
    faq: [
      COLD_PRESSED_Q,
      { q: "Is cold-pressed groundnut oil good for deep frying?", a: "Yes. Groundnut oil has a high smoke point, so it is widely used for deep frying and high-heat cooking in South Indian homes." },
      { q: "Why does the oil look cloudy or have sediment?", a: "Unrefined oil is filtered through cloth, not chemically clarified, so fine natural particles may settle at the bottom. This is normal and safe." },
    ],
  },
  "wood-pressed-white-sesame-oil": {
    localNames: ["Nuvvula nune", "Gingelly oil", "Nalla ennai", "Til ka tel", "Chekku sesame oil"],
    uses: [
      "Avakaya and other Andhra pickles",
      "Podis, pulusu and tamarind dishes",
      "Idli podi and dosa",
      "Traditional oil baths and massage",
    ],
    about:
      "Sesame (gingelly) oil is one of the oldest oils of South India. Wood-pressed white sesame oil has a gentle, sweet aroma and a light golden colour. It is the oil most families reach for when making pickles, because it keeps well and carries the flavour of the spices.",
    storage: "Keep away from sunlight in a closed bottle. Sesame oil naturally keeps well; Best used within a few months of opening.",
    faq: [
      COLD_PRESSED_Q,
      { q: "What is the difference between white and black sesame oil?", a: "White sesame oil is lighter in colour and milder in taste. Black sesame oil is darker, with a deeper, earthier flavour, and is often preferred for traditional oil baths." },
      { q: "Can I use sesame oil for everyday cooking?", a: "Yes. Many South Indian homes cook with sesame oil every day, especially for tamarind-based dishes, podis and pickles." },
    ],
  },
  "wood-pressed-black-sesame-oil": {
    localNames: ["Nalla nuvvula nune", "Black gingelly oil", "Kala til tel", "Black til oil"],
    uses: [
      "Traditional oil baths (abhyangam) and head massage",
      "Rich, earthy tempering for pulusu and tamarind rice",
      "Pickles and podis",
      "Deepam (lamp) oil for poojas",
    ],
    about:
      "Pressed from black sesame seeds in a wooden ghani, this oil is darker and more robust than white sesame oil, with a deep nutty aroma. It has long been part of weekly oil-bath rituals in Andhra and Tamil homes.",
    storage: "Store in a cool, dark place. Best used within a few months of opening.",
    faq: [
      COLD_PRESSED_Q,
      { q: "Can black sesame oil be used for cooking?", a: "Yes. It is edible and used for cooking, though its strong flavour suits tamarind dishes, podis and pickles best." },
      { q: "Is it the same as toasted sesame oil?", a: "No. Toasted sesame oil is pressed from roasted seeds and used in small amounts as a flavouring. Our black sesame oil is cold-pressed from raw seeds." },
    ],
  },
  "wood-pressed-coconut-oil": {
    localNames: ["Kobbari nune", "Thengai ennai", "Velichenna", "Nariyal tel", "Virgin coconut oil"],
    uses: [
      "Kerala and coastal cooking, poriyals and thorans",
      "Hair oil and scalp massage",
      "Skin moisturising and baby massage",
      "Baking and sweets",
    ],
    about:
      "Cold-pressed from mature coconuts in a wooden ghani, this oil is clear and naturally fragrant. It is used both in the kitchen and for hair and skin care, as it has been in South Indian homes for generations.",
    storage:
      "Coconut oil turns solid and white below about 24 °C — that is natural and a sign of purity. Keep the bottle in warm water for a few minutes to melt it.",
    faq: [
      COLD_PRESSED_Q,
      { q: "Why did my coconut oil turn white and solid?", a: "Pure coconut oil solidifies in cool weather (below about 24 °C). It melts back to a clear liquid when warmed and its quality is unchanged." },
      { q: "Can I use it on hair and for cooking?", a: "Yes. The same cold-pressed coconut oil is used for cooking and as a hair and skin oil." },
    ],
  },
  "kachi-ghani-mustard-oil": {
    localNames: ["Kachi ghani sarson ka tel", "Aavala nune", "Kadugu ennai", "Mustard oil"],
    uses: ["Pickles (achar) of every kind", "North Indian, Bengali and Odia curries", "Fish fry and marinades", "Traditional body massage"],
    about:
      "Kachi ghani means pressed slowly and cold. This mustard oil keeps the sharp, pungent kick that defines North and East Indian cooking. Heat it until it just starts to smoke before cooking, as is traditional, to mellow its sharpness.",
    storage: "Store in a cool, dark place with the cap closed. Best used within a few months of opening.",
    faq: [
      COLD_PRESSED_Q,
      { q: "Why is mustard oil so pungent?", a: "The pungency comes from natural compounds in mustard seeds. Cold pressing keeps them, which is why kachi ghani oil smells sharper than refined oil." },
      { q: "Is it good for pickles?", a: "Yes. Mustard oil is the traditional oil for North Indian pickles and keeps them well." },
    ],
  },
  "wood-pressed-sunflower-oil": {
    localNames: ["Poddu tirugudu puvvu nune", "Suryakanti nune", "Sooraj mukhi tel", "Sunflower oil"],
    uses: ["Light everyday cooking", "Shallow frying and sautéing", "Baking and salad dressings", "Dishes where you want a neutral taste"],
    about:
      "Wood-pressed sunflower oil is light in colour and mild in flavour, so it lets the taste of the food come through. Unlike refined sunflower oil, it is not bleached or deodorised and keeps a faint, natural seed aroma.",
    storage: "Keep away from heat and sunlight. Best used within a few months of opening.",
    faq: [
      COLD_PRESSED_Q,
      { q: "How is it different from refined sunflower oil?", a: "Refined sunflower oil is processed with heat and chemicals to remove colour and smell. Our oil is only pressed, settled and filtered, so it keeps its natural character." },
      { q: "Is it good for frying?", a: "It suits everyday cooking and shallow frying. For heavy deep frying, groundnut oil is a traditional choice." },
    ],
  },
  "pure-castor-oil": {
    localNames: ["Amudam", "Amudam nune", "Vilakkennai", "Arandi ka tel", "Castor oil"],
    uses: ["Hair oil, often mixed with coconut oil", "Eyebrow and beard care", "Traditional home remedies passed down in families", "Deepam (lamp) oil"],
    about:
      "Castor oil is thick, pale and slow-flowing. Cold-pressed from castor seeds, it is traditionally used in hair and skin care routines. Because it is so thick, many people mix a little with coconut or sesame oil before applying.",
    storage: "Store tightly closed in a cool place. It keeps well for a long time.",
    faq: [
      COLD_PRESSED_Q,
      { q: "How do I use castor oil for hair?", a: "Many people mix one part castor oil with two or three parts coconut oil, massage it into the scalp and wash it off after an hour." },
      { q: "What is castor oil mostly used for?", a: "Mostly for hair, skin and lamps. If you plan to use it any other way, message us on WhatsApp and we will help." },
    ],
  },
  "pure-ghee": {
    localNames: ["Neyyi", "Nei", "Desi ghee"],
    uses: ["Hot rice with dal and pappu", "Sweets like laddu, payasam and halwa", "Rotis, dosas and pongal", "Tempering and festive cooking"],
    about:
      "Our ghee is made the traditional way: butter is heated slowly until the water evaporates and the milk solids turn golden, then it is filtered. The result is a granular, aromatic ghee with the rich smell of home-made neyyi.",
    storage: "No need to refrigerate. Always use a dry spoon and keep the lid closed. Ghee may be grainy or semi-solid in cool weather — that is natural.",
    faq: [
      { q: "Why is the ghee grainy?", a: "Slow-cooked ghee forms a natural granular texture (danedar) as it cools. It is a sign of the traditional method." },
      { q: "Does ghee need to be refrigerated?", a: "No. Kept closed and handled with a dry spoon, ghee stays good at room temperature for months." },
      { q: "Can I order ghee from outside Vijayawada?", a: "Yes. Ghee is packed in sealed bottles and delivered across India and abroad, or you can pick it up from our Vijayawada store." },
    ],
  },
  "pure-honey": {
    localNames: ["Tene", "Then", "Shahad", "Natural honey"],
    uses: ["Warm water or lemon in the morning", "Tea, milk and drinks", "Breakfast — toast, dosa and pancakes", "Desserts and salad dressings"],
    about:
      "Golden natural honey with a rich, floral sweetness. It is packed as it is — just honey — for breakfast, warm drinks and desserts.",
    storage: "Store at room temperature, away from moisture, with the lid closed. Use a dry spoon.",
    faq: [
      { q: "Why has my honey crystallised?", a: "Natural honey can crystallise in cool weather. Stand the jar in warm (not boiling) water and stir — it will turn liquid again." },
      { q: "How should I use honey in hot drinks?", a: "Let tea, milk or water cool a little until it is warm, then stir the honey in. Very hot liquids dull its flavour." },
      { q: "Does honey expire?", a: "Kept closed and dry, honey keeps for a very long time. Use a dry spoon so no water gets in." },
    ],
  },
};
