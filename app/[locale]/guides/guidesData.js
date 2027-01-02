// app/[locale]/guides/guidesData.js
//
// Central content store for all /guides/[slug] articles.
//
// Restructured (2026-07) to be locale-aware, now that this route lives
// under app/[locale]/ instead of a flat app/guides/. All content below
// is still English-only for now -- GUIDES_DATA.en is the master list
// that defines which guides exist at all (its keys drive both
// generateStaticParams and the hub page's listing).
//
// To add a translation: add a new top-level key (e.g. `fr: { ... }`)
// containing only the slugs you've translated so far -- you do NOT
// need every slug translated before adding the key. getGuide() and
// getGuidesForLocale() below both fall back to the English version of
// any guide missing from a given locale, so a partially-translated
// locale works fine; nothing needs to be "all or nothing."

const EN_GUIDES = {
  "turn-photo-into-guangna-paint-by-number": {
    title: "How to Turn Any Photo Into a Custom Paint by Number",
    description:
      "A step-by-step look at converting your own photo into a paint by number, matched precisely to the Guangna and Languo marker set you already own.",
    intro:
      "If you already own a Guangna or Languo marker set, you don't have to settle for generic paint-by-number kits with colors you'll never use. Here's how converting your own photo into a custom Color by Number artwork actually works.",
    sections: [
      {
        heading: "1. Select and Upload Your Favorite Photo",
        body: "You can turn almost any digital photo or image into a color by number canvas pattern — a pet portrait, a favorite travel landscape, or a family photo. A pet, a portrait, a favorite landscape, your favorite memory — almost any photo works. Images with high contrast and distinct lighting convert into the cleanest line art patterns. While you don't need a professional studio photograph, avoiding heavy shadows ensures cleaner, highly defined numbered regions.",
      },
      {
        heading: "2. Match the Color-by Number to Your Specific Guangna and Languo Marker Set",
        body: "Unlike generic photo-to-coloring software that outputs random color codes, our line art conversion is built entirely around the Guangna and Languo color chart. Whether you own the 60-count starter pack, the medium 168 Classic Brush set or the popular Guangna 240 acrylic set, or the complete 488 brush pen collection, the generator restricts the color by number palette strictly to the marker numbers sitting on your art table. That's what makes the result paint-by-number ready instead of just a rough approximation - no more guessing.",
      },
      {
        heading: "3. Customize Your Detail and Difficulty Level",
        body: "You control the complexity of the final paint by number based on your skill level and how much time you want to invest. Beginner: Generates fewer total colors and larger, easier-to-fill numbered blocks. Advanced level: Maximizes your brush marker palette to produce finer detail, micro-shading regions, and hyper-realistic blending zones. More colors generally means more detail and smaller numbered regions.",
      },
      {
        heading: "4. Download Your Printable Numbered Outline and Start Coloring",
        body: "Once processed, your customized, printable paint-by-number PDF is sent straight to your email inbox, usually within 1 to 10 minutes. The template maps every single blank shape on the page to a specific Guangna and Languo marker cap number. Simply print it out on heavy cardstock or marker paper, match your pen numbers to the sheet, and start coloring with the markers you already have, matched number for number.",
      },
      {
        heading: "Frequently Asked Questions: Custom Color by Number.",
      },
      {
        heading: "Q: Can I use this generator with the Guangna 240 acrylic marker set?",
        body: "Yes. The custom generator is fully compatible with the Guangna 240 marker set, as well as the 60, 168, and 488-piece collections. The software strictly limits the generated template colors to the exact pen numbers included in your specific kit.",
      },
      {
        heading: "Q: Can I use this generator with the Guangna High Gloss Acrylic marker set?",
        body: "Yes. The custom generator is fully compatible with the Guangna High Gloss Acrylic marker set, both 168 and 288 High Gloss are included in the generator. You can combine both Guangna Brush with Guangna High Gloss Markers. The software strictly limits the generated template colors to the exact pen numbers included in your specific kit.",
      },
      {
        heading: "Q: I have Guangna Brush markers, and Languo Gel Pens - can I use this generator?",
        body: "Yes. You can use any combination of Guangna and Languo markers. You can combine brands and types of markers. If it's in the predefined selection list, you can confidently use them.",
      },
      {
        heading: "Q: Can I use metallic or glitter pens??",
        body: "Glitter and Metallic pens are not included, because it's difficult to capture their true color. You can use glitter and metallic pens to add extra details or highlights, but are not included in the generator.",
      },
      {
        heading: "Q: What kind of photos work best for photo-to-paint-by-number conversion?",
        body: "Photos with clear subjects, distinct lighting, and high contrast produce the cleanest line art outlines. Close-up pet portraits, bold landscapes, and well-lit logos convert beautifully, while blurry or deeply shadowed images may create confusing patterns.",
      },
      {
        heading: "Q: How do I print my custom paint-by-number template?",
        body: "Your custom blueprint is delivered as a scaleable PDF file. You can print it at home on heavy marker paper or mixed-media cardstock, or upload the file to a local print shop to have it printed directly onto an unmounted canvas sheet.",
      },
      {
        heading: "Q: Why do I have to choose paper size A4 or US Letter?",
        body: "To use paper optimally, we let you choose A4 or US Letter size so you have a little margin as possible.",
      },
      {
        heading: "Q: Will I need to mix colors or buy extra Guangna markers?",
        body: "No. Because the algorithm maps the image directly to your pre-selected palette, you will never have to manually mix inks or buy supplementary individual pens. Every numbered zone on your printable canvas corresponds exactly to a pen you already own.",
      },
      {
        heading: "Q: What happens if my photo has a color that isn't in my marker set?",
        body: "The software uses the dE2000 color delta formula to calculate the closest mathematical match from your inventory, ensuring the piece stays cohesive without needing new supplies. For critical shading areas, the template will often provide both the best technical match and a creative choice. This gives you the flexibility to choose a tone that enhances the depth, highlights, or fine details of your custom artwork.",
      },
      {
        heading: "Q: What is the benefit of a dedicated palette converter?",
        body: "Standard image-to-vector or coloring pages tools force you to guess which marker matches a generic printed color. This generator reverses the process, designing the artwork specifically for the physical tools you already own.",
      },
    ],
    cta: {
      href: "/create",
      label: "Convert my photo now →",
    },
  },

  "match-paint-color-to-guangna-markers": {
    title: "Color Converter: How to Match Any Color From a Photo",
    description:
      "Stop guessing which marker is closest. Upload a photo of any color — a paint chip, fabric, a wall, anything — and find the exact Guangna and Languo acrylic brush marker match in seconds.",
    intro:
      "Trying to figure out which Guangna and Languo acrylic brush marker is closest to a color you have in mind is normally trial and error — holding pens up next to a swatch, squinting under different lighting, hoping you picked right. Our color converter skips all of that. Take a photo of the color, upload it, and we'll tell you exactly which Guangna and Languo marker matches.",
    sections: [
      {
        heading: "1. Select the color you want to match",
        body: "It can be almost anything — a paint chip from the hardware store, a piece of fabric, a flower, a wall, your lipstick, even a screenshot. If it has a color in it, you can match it. The converter handles any visual source.",
      },
      {
        heading: "2. Upload Your Photo, RGB, or HEX Code",
        body: "No special lighting setup or equipment needed — just a clear, well-lit photo of the color you're trying to match. Upload it directly into the color converter. Alternatively, if you are a digital artist, you can type your exact HEX or RGB values directly into the input field.",
      },
      {
        heading: "3. Get your closest Guangna and Languo acrylic brush match",
        body: "The tool analyzes the color in your photo and returns the closest matching acrylic brush marker number across the full Guangna lineup, so you know exactly which marker to reach for.",
      },
      {
        heading: "4. Filter by Your Personal Marker Set (e.g., Guangna 240 Set)",
        body: "Don't waste time looking at pens you don't own. You can toggle the tool to match colors only within the specific Guangna and Languo marker set you have on your desk. So you always know your best option before you start coloring.",
      },
      {
        heading: "People Also Ask:",
      },
      {
        heading: "Q. Can I match HEX codes to Guangna and Languo markers?",
        body: "A: Yes! The converter allows you to input exact digital HEX or RGB values to find the perfect Guangna code.",
      },
      {
        heading: "Q. How do I find a match if I only own the Guangna 240 set?",
        body: "A: You can input your color, select the set you have, and the converter will show the closest available match and the closest match available in your specific collection.",
      },
    ],
    cta: {
      href: "/color-converter",
      label: "Try the Color Converter →",
    },
  },

  "guangna-by-number-faq": {
    title: "Custom Color by Number: Everything You Need to Know Before You Order",
    description:
      "From file delivery to refunds to which Guangna and Languo sets are supported — a complete walkthrough of how custom Color by Number ordering actually works.",
    intro:
      "Custom paint by number isn't a kit you grab off a shelf, so it's natural to have questions before you commit a photo and a few dollars to it. Here's a full walkthrough of how ordering actually works, beyond the quick-reference answers on our FAQ page.",
    sections: [
      {
        heading: "What exactly are you paying for?",
        body: "When you order, you're not buying a physical product — you're commissioning a digital conversion of your own photo. You receive two files: a printable Custom Color by Number Outline, a Custom Guangna or Languo Color Palette Guide matched to your exact marker set with a Finished Artwork Impression so you can see roughly where you're headed before you pick up a pen. Nothing physical ships, and nothing generic is reused — every file is generated from your specific photo and your specific markers.",
      },
      {
        heading: "How fast is 'fast,' really?",
        body: "Files arrive within 1-10 minutes after your payment is confirmed. There's no queue you're stuck behind and no separate shipping wait — the moment the conversion is done, it's in your inbox.",
      },
      {
        heading: "What if my markers don't perfectly match the guide?",
        body: "This is one of the most common worries, and it's almost never a sign anything went wrong. Ink batches vary slightly, paper absorbs color differently, and printer color calibration isn't identical screen to screen. Your guide gives you the best mathematical match for your exact set — small shade variation is normal and won't break the final piece.",
      },
      {
        heading: "Do you support every Guangna and Languo set size?",
        body: "Every set listed on the creation page is fully supported, from the small 12-color starter pack up through the full Languo 432 and Guangna 488-piece collections. If you own a set that isn't listed, email us — sets get added when there's demand, and it's a quick addition on our end.",
      },
      {
        heading: "Why CreaBeaStudio over a generic photo-to-coloring-page tool?",
        body: "Generic tools output colors that exist nowhere near your actual markers, leaving you guessing or mixing. Every palette here is built specifically around the Guangna lineup, which means the moment your file lands, you can start coloring with the pens already on your desk — no extra purchases, no approximating.",
      },
      {
        heading: "One more thing — if you came here from mystery coloring books",
        body: "If you're into mystery coloring books — the kind where a hidden image is revealed page by page — you'll recognize the appeal of Guangna by Number immediately, just flipped around. There's less mystery, since it's built from a photo you chose on purpose, but a lot more personal payoff: the picture that's revealed is one that actually means something to you.",
      },
    ],
    cta: {
      href: "/create",
      label: "Start your own Custom Color by Number →",
    },
  },

  "guangna-marker-techniques-guide": {
    title: "Getting the Most Out of Your Markers: A Technique Guide",
    description:
      "Layering, blending, highlights, and fixing mistakes — practical Guangna marker techniques that take your paint by number from flat to polished.",
    intro:
      "Owning the right markers is only half the equation — how you use them is what separates a flat, blocky result from something that actually looks intentional. Here's a closer look at the techniques behind a polished Guangna by Number piece.",
    sections: [
      {
        heading: "Build color in layers, not in one pass",
        body: "The single biggest jump in quality comes from resisting the urge to fully saturate an area in one stroke. Lay down a first thin layer, let it dry, then go back over it. Layering builds richer, more even tone than pressing hard once — and it gives you room to fix uneven spots on the second pass instead of living with them.",
      },
      {
        heading: "Light to dark, every time",
        body: "Work your lighter suggested colors into an area before the darker ones. It's much easier to deepen a shade on top of something light than to lighten an area that's already gone too dark.",
      },
      {
        heading: "The white base-layer trick for pastels",
        body: "Pale pinks, soft yellows, and whites can look slightly see-through straight onto paper, especially over a printed number. Tap a white acrylic marker over the number first, let it dry for a few seconds, then color over it. That opaque base is what makes pastel sections look clean instead of washed out.",
      },
      {
        heading: "Match your tip to the job",
        body: "A 3mm chisel or medium tip clears large background areas fast. Swap to a 0.7mm fine tip the moment you're working a small numbered region, a tight corner, or fine detail — trying to do both jobs with one tip is the most common cause of messy edges.",
      },
      {
        heading: "When two colors are suggested for one area, that's not an error",
        body: "Your palette guide sometimes offers a creative alternative alongside the technical best match — that's intentional, not a mistake to puzzle over. It's there so you can add subtle variation or depth in skin tones, shadows, or fine details rather than flattening everything to a single shade.",
      },
      {
        heading: "Damage control: fixing a stray line",
        body: "Caught it while still wet? A slightly damp cotton swab or tissue, used immediately, lifts most small mistakes cleanly. Once it's dried, your best option is usually layering over it rather than trying to lift it — acrylic ink sets fast.",
      },
      {
        heading: "Keep your markers performing between sessions",
        body: "Store them lying flat so ink stays evenly distributed, snap caps shut the second you're done, and if a tip feels dry, a gentle shake plus a few presses on scrap paper usually brings it back before you assume it's dead.",
      },
    ],
    cta: {
      href: "/tips",
      label: "See the full Tips & Tricks reference →",
    },
  },

  "convert-coloring-book-legend-to-guangna-markers": {
    title: "Already Have a Coloring Book? Convert Its Color Legend to Guangna Markers",
    description:
      "Got a color-by-number page from somewhere else, with its own numbered color legend? Here's how to turn that legend into a ready-to-use Guangna marker guide in minutes.",
    intro:
      "Not every color-by-number page in your house came from CreaBeaStudio — and that's fine. Most coloring books and printed color-by-number pages come with their own little color legend at the bottom: a row of swatches, each tied to a number. The Legend Converter takes that legend and tells you exactly which Guangna and Languo markers to use for each one, so you're not stuck guessing or buying a whole new set of pens to match someone else's color codes.",
    sections: [
      {
        heading: "1. Upload a Photo of the Legend",
        body: "Snap a clear, well-lit photo of the color legend printed on your page — the row or grid of numbered swatches, not the whole coloring page. Natural daylight works best; shadows and yellow indoor lighting can shift how the colors read and throw off the match. If you have access to a scanner, a scan will give you an even more accurate result than a phone photo.",
      },
      {
        heading: "2. Tell It How Many Colors to Convert",
        body: "Enter how many numbered swatches are in your legend. The tool will set up that many click targets for you to work through — you don't need to convert every single one in one sitting if you'd rather do it in batches.",
      },
      {
        heading: "3. Click Each Swatch on Your Photo",
        body: "Click the number below the photo to select which swatch you're working on, then click that exact color on the legend image itself. Repeat for each swatch. You don't have to go in order, and you can click any number again at any time to redo it if you misclick.",
      },
      {
        heading: "4. Optionally Narrow It to the Markers You Own",
        body: "If you select your specific Guangna and Languo set, the tool shows you the best match from markers you already own, alongside what the best possible match would be across the full Guangna and Languo lineup — so if a closer color exists outside your set, you'll see it and can decide whether it's worth picking up.",
      },
      {
        heading: "5. Match, Download, and Color",
        body: "Once every swatch is set, hit match and you'll get a clean, numbered palette guide on screen — and a downloadable PDF version styled the same way as the Guangna Color Palette Guide that comes with every custom order. Print it, set it next to your coloring page, and you're ready to go.",
      },
      {
        heading: "Frequently Asked Questions: Legend Converter",
      },
      {
        heading: "Q: Does this work with any color-by-number book, not just CreaBeaStudio pages?",
        body: "Yes. The Legend Converter doesn't care where the coloring page came from — it only needs a clear photo of the color legend itself. Any printed page with a numbered color key works, in fact it even works with all kind of images and pictures. You can also upload the finished preview image of your Mystery Coloring book.",
      },
      {
        heading: "Q: What if my legend has more than 70-something colors?",
        body: "You can convert up to 72 swatches in a single legend. For anything larger, you'll get the best results splitting it into a couple of passes.",
      },
      {
        heading: "Q: I only own a small marker set — will this still work?",
        body: "Yes. Select your set and the converter restricts its primary recommendation to markers you actually own, while still showing you anything closer available outside your set, so you always know your options. However, the matching may not be as accurate as if you had a bigger set.",
      },
      {
        heading: "Q: How is this different from the regular Color Converter?",
        body: "The Color Converter matches one single color at a time — great for checking a single paint chip or photo. The Legend Converter is built for when you have a whole legend of colors to convert at once, with each one numbered and tracked through to a finished, downloadable guide.",
      },
    ],
    cta: {
      href: "/legend-converter",
      label: "Try the Legend Converter →",
    },
  },

  "match-languo-markers-to-guangna-codes": {
    title: "Own Languo Markers? Here's How to Find Their Closest Guangna Match",
    description:
      "Working from a Guangna-coded design but only have Languo markers on hand? The Brand Converter finds the closest Guangna match for any Languo code - and vice versa, using real color-distance math instead of eyeballing swatches on a screen.",
    intro:
      "Languo and Guangna use completely different numbering systems, and neither publishes an official cross-reference between the two. If your painting guide calls for a Guangna code but your marker roll only has Languo codes printed on it, you're normally stuck guessing. The Languo to Guangna Converter removes the guesswork: type in a Languo code, and it tells you exactly which Guangna markers come closest — not by eye, but by measuring the actual color distance between them.",
    sections: [
      {
        heading: "1. Enter Your Guangna or Languo Code",
        body: "Type the code exactly as it's printed on your marker, in the format used across the Languo Art 288 line — for example, RY-06. If a code isn't recognized, the converter tells you directly rather than silently returning nothing.",
      },
      {
        heading: "2. Optionally Narrow It to Markers You Own",
        body: 'Under "My Markers," select the Guangna or Languo set(s) you actually have, or list extra individual codes. This adds a second result showing the closest match from markers you already own, alongside the best match available across the full Guangna and Languo lineup — so you can see both what\'s technically closest and what\'s actually usable right now.',
      },
      {
        heading: "3. Get Your Top 3 Matches",
        body: 'Rather than a single "best guess," you get the three closest Guangna and Languo codes, ranked nearest-first. Sometimes the top result is an obvious winner; other times it\'s a genuine toss-up between two or three very close options. Seeing all three lets you make that judgment call yourself instead of trusting a single number blindly.',
      },
      {
        heading: "How the Matching Actually Works",
        body: "Every marker's color starts as a measured RGB value, but RGB alone isn't a reliable way to judge how different two colors actually look to a human eye — two colors can be numerically far apart but look nearly identical, or the reverse. To fix that, the converter first converts every color into Lab color space, which is built specifically so numeric distance lines up with visual distance much more closely than RGB does. It then measures the distance between colors using Delta E (CIE 1976), a standard formula for expressing how different two colors look as a single number — the smaller the number, the closer the visual match.",
      },
      {
        heading: "I have Languo Gel Pens, can I use Brand converter to get Languo Paint codes?",
        body: "Yes! You can use the Brand Converter to compare any combination across brands and types. Click on Match Full Set and select the sets you want to compare. You can compare types within a brand or compare Guangna with Languo and even different types of different brands.",
      },
      {
        heading: "Frequently Asked Questions: Languo to Guangna Converter",
      },
      {
        heading: "Q: What is Delta E, in plain terms?",
        body: "It's a standard way of measuring how different two colors look to the human eye, expressed as one number. A lower Delta E means the colors are closer visually — it's the same math color scientists and printers use to judge color accuracy.",
      },
      {
        heading: "Q: Why do I get 3 matches instead of just 1?",
        body: "Because sometimes the single best match is an obvious standout, and sometimes two or three markers are all extremely close. Showing three lets you decide for yourself rather than trusting one number when the real answer is closer to a tie.",
      },
      {
        heading: "Q: Will the printed color match exactly?",
        body: "It'll be very close, but not guaranteed pixel-perfect. Screen colors and printed ink under real lighting are never perfectly identical, and ink batches, paper type, and marker age all introduce small variations. Always test on scrap paper before committing to a large area.",
      },
      {
        heading: "Q: What if I don't own any Guangna markers yet?",
        body: 'You\'ll still get the top 3 closest matches overall — the "My Markers" step is entirely optional and only adds a second, narrower result on top of that.',
      },
      {
        heading: "Q: How is this different from the Color Converter?",
        body: "The Color Converter matches a hex code, RGB value, or photographed color — any single color you give it. This tool is specifically for when you're starting from a Languo code and want its Guangna equivalent.",
      },
    ],
    cta: {
      href: "/languo-converter",
      label: "Try the Languo to Guangna Converter →",
    },
  },

  "create-custom-guangna-languo-swatch-cards": {
  "title": "Build Your Own Printable Swatch Cards for Guangna and Languo Markers",
  "description": "Combine your Guangna and Languo sets into printable swatch cards, sorted by color or arranged in your own order.",
  "intro": "A swatch card shows what each marker really looks like on your paper, so you can find the right shade without uncapping twenty markers. The Swatch Card Creator builds one collection from the sets you own.",
  "sections": [
    {
      "heading": "1. Choose your markers",
      "body": "Tick one or more Guangna or Languo sets. You can also add smaller sets and series, or single pens by code. A color you own twice is listed only once."
    },
    {
      "heading": "2. Keep our order or make your own",
      "body": "Your colors are sorted into color families, from light to dark. To change this, choose Customize / change order. Drag a marker to a new place, or on a phone tap it and then tap Move here. Metallic and glitter pens come at the end, per brand."
    },
    {
      "heading": "3. Try the free sample",
      "body": "The free download has printing instructions and a limited number of colors, with rectangle swatches."
    },
    {
      "heading": "4. Get the full set",
      "body": "The paid full set has all your swatch cards per color family and a reference overview with every code. You can choose rectangle, heart, star, cloud, flower, butterfly or cat swatches."
    },
    {
      "heading": "Printing and assembling",
      "body": "Print at 100% (Actual size) on A4 or US Letter. Use card stock of about 160 to 250 g/m2 for the cards. Cut out the cards, punch the circle in each swatch with a 6 mm hole punch, and color each swatch with the marker whose code is printed under it."
    },
    {
      "heading": "Frequently Asked Questions: Swatch Card Creator"
    },
    {
      "heading": "Q: Can I combine Guangna and Languo sets?",
      "body": "Yes. All selected sets are combined into one swatch card collection."
    },
    {
      "heading": "Q: What is the hole in each swatch for?",
      "body": "Lay the card on your colored page. The hole shows your work right next to the marker swatch, so you can compare them."
    },
    {
      "heading": "Q: Will the printed overview match my ink exactly?",
      "body": "No. Colors on screen and on paper are only a guide. Your own coloring on the blank cards shows the real color."
    }
  ],
  "cta": {
    "href": "/swatch-creator",
    "label": "Create your swatch cards →"
  }
},

"custom-mystery-decoder-guide": {
  "title": "Build Your Own Custom Mystery Decoder",
  "description": "Match a mystery coloring book to your own Guangna and Languo markers. Free first-page preview, full decoder for a flat price.",
  "intro": "Mystery coloring books have their own color codes, which rarely match the markers you own. The Mystery Decoder gives you a matching key built for your collection.",
  "sections": [
    {
      "heading": "How it works",
      "body": "Open the Mystery Decoder page and choose your book. Then select your Guangna and Languo sets. You can also type in the codes of loose markers you own."
    },
    {
      "heading": "See it before you buy it",
      "body": "Generate a free preview of the first page. No account and no payment needed."
    },
    {
      "heading": "One page, two codes",
      "body": "Each row shows the book's own code, with your best-matching marker code directly underneath."
    },
    {
      "heading": "Unlock the full book",
      "body": "Unlock the full decoder for a single flat price, however many sets you select."
    },
    {
      "heading": "Q: Which marker sets can I match against?",
      "body": "Any combination of Guangna and Languo sets, plus single codes you own."
    },
    {
      "heading": "Q: Will my matches change if I select more sets?",
      "body": "They can. Each book color is matched to the closest marker in everything you selected, so more sets can give you closer matches."
    },
    {
      "heading": "Q: Which books are available?",
      "body": "Pick from the list on the Mystery Decoder page. New books are added over time."
    }
  ],
  "cta": {
    "href": "/mystery-decoder",
    "label": "Decode your mystery book →"
  }
},
};

const FR_GUIDES = {
  "turn-photo-into-guangna-paint-by-number": {
    title: "Comment transformer n'importe quelle photo en peinture par numéro personnalisée",
    description:
      "Un guide étape par étape pour convertir votre propre photo en peinture par numéro, parfaitement adaptée au set de feutres Guangna et Languo que vous possédez déjà.",
    intro:
      "Si vous possédez déjà un set de feutres Guangna ou Languo, inutile de vous contenter de kits de peinture par numéro génériques avec des couleurs que vous n'utiliserez jamais. Voici comment fonctionne réellement la conversion de votre propre photo en une œuvre de coloriage par numéro personnalisée.",
    sections: [
      {
        heading: "1. Sélectionnez et téléchargez votre photo préférée",
        body: "Vous pouvez transformer presque n'importe quelle photo ou image numérique en modèle de toile à peindre par numéro — le portrait d'un animal, un paysage de voyage préféré ou une photo de famille. Un animal, un portrait, un paysage, votre souvenir favori — presque toutes les photos fonctionnent. Les images à fort contraste et à l'éclairage bien défini donnent les tracés les plus nets. Une photo de studio professionnelle n'est pas nécessaire, mais éviter les ombres marquées garantit des zones numérotées plus propres et mieux définies.",
      },
      {
        heading: "2. Adaptez le coloriage par numéro à votre set de feutres Guangna et Languo spécifique",
        body: "Contrairement aux logiciels génériques de conversion photo-coloriage qui génèrent des codes couleur aléatoires, notre conversion en dessin au trait est entièrement basée sur le nuancier Guangna et Languo. Que vous possédiez le pack de démarrage de 60 feutres, le set intermédiaire Classic Brush de 168 feutres, le populaire set acrylique Guangna 240 ou la collection complète de 488 feutres pinceaux, le générateur limite strictement la palette aux numéros de feutres présents sur votre bureau. C'est ce qui rend le résultat prêt à colorier plutôt qu'une simple approximation — fini les devinettes.",
      },
      {
        heading: "3. Personnalisez le niveau de détail et de difficulté",
        body: "Vous contrôlez la complexité de votre peinture par numéro selon votre niveau et le temps que vous souhaitez y consacrer. Débutant : génère moins de couleurs au total et des zones numérotées plus grandes, plus faciles à remplir. Niveau avancé : exploite au maximum votre palette de feutres pinceaux pour produire des détails plus fins, des zones d'ombrage subtiles et des dégradés hyper réalistes. Plus de couleurs signifie généralement plus de détails et des zones numérotées plus petites.",
      },
      {
        heading: "4. Téléchargez votre modèle numéroté à imprimer et commencez à colorier",
        body: "Une fois traitée, votre peinture par numéro personnalisée au format PDF est envoyée directement dans votre boîte mail, généralement en 1 à 10 minutes. Le modèle associe chaque zone vierge de la page à un numéro de capuchon Guangna ou Languo précis. Imprimez-le simplement sur du papier cartonné épais ou du papier spécial marqueurs, associez vos numéros de feutres à la feuille et commencez à colorier avec les feutres que vous possédez déjà, numéro par numéro.",
      },
      {
        heading: "Questions fréquentes : Coloriage par numéro personnalisé",
      },
      {
        heading: "Q : Puis-je utiliser ce générateur avec le set de feutres acryliques Guangna 240 ?",
        body: "Oui. Le générateur personnalisé est entièrement compatible avec le set Guangna 240, ainsi qu'avec les collections de 60, 168 et 488 pièces. Le logiciel limite strictement les couleurs du modèle généré aux numéros exacts inclus dans votre kit spécifique.",
      },
      {
        heading: "Q : Puis-je utiliser ce générateur avec le set de feutres acryliques Guangna High Gloss ?",
        body: "Oui. Le générateur personnalisé est entièrement compatible avec le set Guangna High Gloss Acrylic : les versions 168 et 288 High Gloss sont toutes deux incluses. Vous pouvez même combiner les feutres Guangna Brush et Guangna High Gloss. Le logiciel limite strictement les couleurs du modèle aux numéros exacts de votre kit.",
      },
      {
        heading: "Q : J'ai des feutres pinceaux Guangna et des stylos gel Languo — puis-je utiliser ce générateur ?",
        body: "Oui. Vous pouvez utiliser n'importe quelle combinaison de feutres Guangna et Languo, et mélanger les marques comme les types de feutres. Tant qu'ils figurent dans la liste de sélection prédéfinie, vous pouvez les utiliser en toute confiance.",
      },
      {
        heading: "Q : Puis-je utiliser des stylos métallisés ou à paillettes ?",
        body: "Les stylos à paillettes et métallisés ne sont pas inclus, car il est difficile de reproduire fidèlement leur rendu couleur. Vous pouvez les utiliser pour ajouter des détails ou des touches de lumière supplémentaires, mais ils ne sont pas pris en compte par le générateur.",
      },
      {
        heading: "Q : Quel type de photos fonctionne le mieux pour la conversion en peinture par numéro ?",
        body: "Les photos avec des sujets bien distincts, un éclairage clair et un fort contraste produisent les contours les plus propres. Les portraits d'animaux en gros plan, les paysages contrastés et les logos bien éclairés se convertissent très bien, tandis que les images floues ou très sombres peuvent créer des motifs confus.",
      },
      {
        heading: "Q : Comment imprimer mon modèle de peinture par numéro personnalisé ?",
        body: "Votre modèle est livré sous forme de fichier PDF redimensionnable. Vous pouvez l'imprimer chez vous sur du papier épais pour marqueurs ou du papier cartonné mixte, ou l'envoyer à une imprimerie locale pour le faire imprimer directement sur une feuille de toile.",
      },
      {
        heading: "Q : Pourquoi dois-je choisir le format A4 ou US Letter ?",
        body: "Pour utiliser le papier de façon optimale, nous vous laissons choisir entre A4 et US Letter afin d'avoir le moins de marge possible.",
      },
      {
        heading: "Q : Devrai-je mélanger des couleurs ou acheter des feutres Guangna supplémentaires ?",
        body: "Non. Comme l'algorithme associe l'image directement à votre palette présélectionnée, vous n'aurez jamais à mélanger des encres manuellement ni à acheter des feutres supplémentaires à l'unité. Chaque zone numérotée correspond exactement à un feutre que vous possédez déjà.",
      },
      {
        heading: "Q : Que se passe-t-il si ma photo contient une couleur absente de mon set ?",
        body: "Le logiciel utilise la formule de différence de couleur dE2000 pour calculer la correspondance mathématique la plus proche dans votre inventaire, garantissant un résultat harmonieux sans matériel supplémentaire. Pour les zones d'ombrage importantes, le modèle propose souvent à la fois la meilleure correspondance technique et un choix créatif, vous laissant libre d'accentuer la profondeur, les reflets ou les détails fins.",
      },
      {
        heading: "Q : Quel est l'avantage d'un convertisseur de palette dédié ?",
        body: "Les outils standard de vectorisation ou de pages à colorier vous obligent à deviner quel feutre correspond à une couleur générique imprimée. Ce générateur inverse le processus en concevant l'œuvre spécifiquement pour les feutres que vous avez déjà.",
      },
    ],
    cta: {
      href: "/create",
      label: "Convertir ma photo maintenant →",
    },
  },

  "match-paint-color-to-guangna-markers": {
    title: "Convertisseur de couleurs : comment associer n'importe quelle couleur depuis une photo",
    description:
      "Arrêtez de deviner quel feutre est le plus proche. Téléchargez une photo de n'importe quelle couleur — un nuancier, un tissu, un mur — et trouvez la correspondance exacte en feutres acryliques Guangna et Languo en quelques secondes.",
    intro:
      "Trouver quel feutre acrylique Guangna ou Languo se rapproche le plus d'une couleur en tête se fait habituellement par essais et erreurs — comparer les feutres à côté d'un échantillon, plisser les yeux sous différents éclairages, en espérant avoir choisi le bon. Notre convertisseur de couleurs évite tout cela. Prenez une photo de la couleur, téléchargez-la, et nous vous indiquons exactement quel feutre Guangna ou Languo correspond.",
    sections: [
      {
        heading: "1. Sélectionnez la couleur que vous souhaitez associer",
        body: "Cela peut être presque n'importe quoi — un échantillon de peinture, un morceau de tissu, une fleur, un mur, votre rouge à lèvres ou même une capture d'écran. Du moment qu'il y a une couleur, vous pouvez la comparer. Le convertisseur gère toute source visuelle.",
      },
      {
        heading: "2. Téléchargez votre photo, ou entrez un code RGB ou HEX",
        body: "Aucun éclairage ni équipement spécial n'est nécessaire — juste une photo claire et bien éclairée de la couleur à identifier. Importez-la directement dans le convertisseur. Si vous êtes artiste numérique, vous pouvez aussi saisir vos valeurs HEX ou RGB exactes directement dans le champ dédié.",
      },
      {
        heading: "3. Obtenez la correspondance Guangna et Languo la plus proche",
        body: "L'outil analyse la couleur de votre photo et renvoie le numéro de feutre pinceau acrylique le plus proche dans toute la gamme Guangna, pour savoir exactement quel feutre attraper.",
      },
      {
        heading: "4. Filtrez selon votre set personnel (ex. : set Guangna 240)",
        body: "Ne perdez pas de temps avec des feutres que vous ne possédez pas. Vous pouvez filtrer l'outil pour ne chercher des correspondances que dans le set Guangna et Languo présent sur votre bureau. Vous connaissez ainsi toujours la meilleure option avant de commencer.",
      },
      {
        heading: "Questions fréquentes :",
      },
      {
        heading: "Q. Puis-je associer des codes HEX à des feutres Guangna et Languo ?",
        body: "R : Oui ! Le convertisseur vous permet de saisir des valeurs numériques HEX ou RGB exactes pour trouver le code Guangna idéal.",
      },
      {
        heading: "Q. Comment trouver une correspondance si je possède uniquement le set Guangna 240 ?",
        body: "R : Entrez votre couleur, sélectionnez votre set, et le convertisseur affichera la meilleure correspondance globale ainsi que la plus proche disponible dans votre collection spécifique.",
      },
    ],
    cta: {
      href: "/color-converter",
      label: "Essayer le Convertisseur de couleurs →",
    },
  },

  "guangna-by-number-faq": {
    title: "Coloriage par numéro personnalisé : tout savoir avant de commander",
    description:
      "De la livraison des fichiers aux remboursements en passant par les sets Guangna et Languo pris en charge — un guide complet du fonctionnement d'une commande personnalisée.",
    intro:
      "Une peinture par numéro personnalisée n'est pas un kit que l'on prend en rayon : il est tout à fait normal d'avoir des questions avant d'envoyer une photo et de passer commande. Voici le fonctionnement détaillé, au-delà des réponses rapides de notre FAQ.",
    sections: [
      {
        heading: "Que payez-vous exactement ?",
        body: "Lorsque vous commandez, vous n'achetez pas un produit physique : vous commandez la conversion numérique de votre propre photo. Vous recevez deux fichiers : un tracé numéroté personnalisé prêt à imprimer, ainsi qu'un guide de palette Guangna ou Languo adapté à votre set exact avec un aperçu du résultat final pour visualiser votre œuvre avant même d'ouvrir un feutre. Rien n'est expédié physiquement et rien n'est générique : chaque fichier est généré à partir de votre photo et de vos feutres.",
      },
      {
        heading: "À quel point la livraison est-elle « rapide » ?",
        body: "Les fichiers arrivent dans les 1 à 10 minutes suivant la confirmation du paiement. Il n'y a ni file d'attente ni délai d'expédition : dès que la conversion est terminée, elle est dans votre boîte mail.",
      },
      {
        heading: "Et si mes feutres ne correspondent pas parfaitement au guide ?",
        body: "C'est l'une des inquiétudes les plus courantes, mais cela ne signifie presque jamais qu'il y a une erreur. Les lots d'encre varient légèrement, le papier absorbe la couleur différemment et le calibrage des écrans ou imprimantes n'est jamais identique. Votre guide vous donne la meilleure correspondance mathématique pour votre set exact : de légères variations de teinte sont normales et ne gâcheront pas le rendu final.",
      },
      {
        heading: "Prenez-vous en charge toutes les tailles de sets Guangna et Languo ?",
        body: "Chaque set listé sur la page de création est entièrement pris en charge, du petit pack de démarrage de 12 couleurs jusqu'aux collections complètes Languo 432 et Guangna 488. Si vous possédez un set non listé, écrivez-nous : nous ajoutons régulièrement des sets sur demande.",
      },
      {
        heading: "Pourquoi choisir CreaBeaStudio plutôt qu'un outil générique ?",
        body: "Les outils génériques génèrent des couleurs très éloignées de vos feutres réels, vous obligeant à deviner ou à mélanger. Ici, chaque palette est conçue spécifiquement autour de la gamme Guangna : dès réception du fichier, vous pouvez colorier avec les feutres que vous avez déjà, sans achats supplémentaires ni approximations.",
      },
      {
        heading: "Une dernière chose — si vous venez des livres de coloriage mystère",
        body: "Si vous aimez les coloriages mystères — où une image cachée se révèle case après case — vous reconnaîtrez tout de suite le plaisir du coloriage par numéro Guangna, mais inversé. Il y a moins de mystère puisque l'image vient d'une photo que vous avez choisie, mais beaucoup plus de satisfaction personnelle : l'illustration révélée a un vrai sens pour vous.",
      },
    ],
    cta: {
      href: "/create",
      label: "Créer mon Coloriage par numéro personnalisé →",
    },
  },

  "guangna-marker-techniques-guide": {
    title: "Tirer le meilleur de vos feutres : guide des techniques",
    description:
      "Superposition, dégradés, reflets et correction des erreurs — des techniques pratiques pour faire passer votre peinture par numéro d'un rendu plat à un fini soigné.",
    intro:
      "Avoir les bons feutres n'est que la moitié du travail : la façon dont vous les utilisez fait toute la différence entre un rendu plat et un résultat harmonieux et maîtrisé. Voici les techniques clés pour réussir votre coloriage par numéro Guangna.",
    sections: [
      {
        heading: "Construisez la couleur en couches, pas en un seul passage",
        body: "Le plus grand progrès de qualité vient du fait de résister à l'envie de saturer une zone d'un seul coup. Appliquez une première couche fine, laissez sécher, puis repassez par-dessus. La superposition donne une teinte plus riche et uniforme qu'une forte pression — et vous permet de corriger les irrégularités au second passage.",
      },
      {
        heading: "Du plus clair au plus foncé, à chaque fois",
        body: "Commencez par les couleurs claires suggérées avant de passer aux plus foncées. Il est beaucoup plus facile d'assombrir une teinte sur une base claire que d'éclaircir une zone déjà trop foncée.",
      },
      {
        heading: "L'astuce de la base blanche pour les pastels",
        body: "Les roses pâles, jaunes doux et blancs peuvent paraître légèrement transparents directement sur le papier, surtout au-dessus d'un chiffre imprimé. Tapotez d'abord un feutre acrylique blanc sur le chiffre, laissez sécher quelques secondes, puis coloriez par-dessus. Cette base opaque rend les zones pastel nettes au lieu de délavées.",
      },
      {
        heading: "Adaptez la pointe à la zone",
        body: "Une pointe biseautée ou moyenne de 3 mm couvre rapidement les grands fonds. Passez à une pointe fine de 0,7 mm dès que vous travaillez une petite zone numérotée, un coin serré ou un détail fin — essayer de tout faire avec une seule pointe est la cause la plus fréquente des bords qui débordent.",
      },
      {
        heading: "Si deux couleurs sont suggérées pour une même zone, ce n'est pas une erreur",
        body: "Votre guide de palette propose parfois une alternative créative en plus de la meilleure correspondance technique — c'est volontaire. Cela vous permet d'ajouter de légères variations ou de la profondeur dans les tons de peau, les ombres ou les petits détails plutôt que de tout aplatir en une seule teinte.",
      },
      {
        heading: "Contrôle des dégâts : corriger un trait qui déborde",
        body: "Vous l'avez vu tant que l'encre est humide ? Un coton-tige ou un mouchoir légèrement humide, utilisé immédiatement, efface proprement la plupart des petites erreurs. Une fois sec, le mieux est généralement de repasser une couche par-dessus plutôt que de frotter — l'encre acrylique sèche vite.",
      },
      {
        heading: "Gardez vos feutres performants entre deux sessions",
        body: "Rangez-les à plat pour une répartition uniforme de l'encre, refermez bien les capuchons dès que vous avez fini, et si une pointe semble sèche, secouez doucement le feutre et appuyez quelques fois sur un brouillon avant de le considérer comme vide.",
      },
    ],
    cta: {
      href: "/tips",
      label: "Voir tous les trucs et astuces →",
    },
  },

  "convert-coloring-book-legend-to-guangna-markers": {
    title: "Vous avez déjà un livre de coloriage ? Convertissez sa légende de couleurs en feutres Guangna",
    description:
      "Vous avez une page de coloriage par numéro venue d'ailleurs avec sa propre légende ? Voici comment transformer cette légende en guide de feutres Guangna prêt à l'emploi en quelques minutes.",
    intro:
      "Toutes les pages de coloriage par numéro ne viennent pas de CreaBeaStudio — et c'est très bien ainsi. La plupart des livres et pages imprimées incluent leur propre légende en bas de page : une rangée de pastilles de couleur associées à un chiffre. Le Convertisseur de légende analyse cette légende et vous indique exactement quels feutres Guangna et Languo utiliser pour chaque couleur, sans avoir à deviner ni à racheter un nouveau set.",
    sections: [
      {
        heading: "1. Téléchargez une photo de la légende",
        body: "Prenez une photo nette et bien éclairée de la légende imprimée sur votre page — la rangée ou la grille de pastilles numérotées, pas la page entière. La lumière naturelle est idéale ; les ombres et l'éclairage artificiel jaune peuvent fausser la perception des couleurs. Si vous avez un scanner, le résultat sera encore plus précis qu'avec un téléphone.",
      },
      {
        heading: "2. Indiquez le nombre de couleurs à convertir",
        body: "Saisissez le nombre de pastilles numérotées dans votre légende. L'outil créera autant de points de sélection à remplir — vous n'êtes pas obligé de tout convertir d'un coup si vous préférez avancer par lots.",
      },
      {
        heading: "3. Cliquez sur chaque pastille sur votre photo",
        body: "Cliquez sur le numéro sous la photo pour sélectionner la pastille en cours, puis cliquez sur cette couleur exacte dans l'image de la légende. Répétez pour chaque pastille. Vous n'avez pas besoin de suivre l'ordre et vous pouvez cliquer à nouveau sur n'importe quel numéro pour recommencer en cas d'erreur.",
      },
      {
        heading: "4. Optionnel : limitez la recherche aux feutres que vous possédez",
        body: "En sélectionnant votre set Guangna et Languo spécifique, l'outil affiche la meilleure correspondance parmi vos feutres, à côté de la meilleure correspondance possible dans toute la gamme — pour voir si une teinte plus proche existe hors de votre set.",
      },
      {
        heading: "5. Associez, téléchargez et coloriez",
        body: "Une fois toutes les pastilles définies, lancez la correspondance pour obtenir un guide de palette numéroté clair à l'écran — ainsi qu'une version PDF téléchargeable dans le même style que nos commandes personnalisées. Imprimez-la, posez-la à côté de votre page, et c'est parti.",
      },
      {
        heading: "Questions fréquentes : Convertisseur de légende",
      },
      {
        heading: "Q : Cela fonctionne-t-il avec n'importe quel livre de coloriage par numéro ?",
        body: "Oui. Peu importe la provenance de la page : l'outil a juste besoin d'une photo claire de la légende. Toute page imprimée avec un code couleur numéroté fonctionne, et cela marche même avec tout type d'image. Vous pouvez aussi télécharger l'image d'aperçu final de votre livre de coloriage mystère.",
      },
      {
        heading: "Q : Et si ma légende comporte plus de 70 couleurs ?",
        body: "Vous pouvez convertir jusqu'à 72 pastilles dans une même légende. Au-delà, les meilleurs résultats s'obtiennent en procédant en deux fois.",
      },
      {
        heading: "Q : Je n'ai qu'un petit set de feutres — cela fonctionnera-t-il quand même ?",
        body: "Oui. Sélectionnez votre set et le convertisseur limitera sa recommandation principale aux feutres que vous possédez, tout en vous montrant les options plus proches hors de votre set. Toutefois, la correspondance sera moins précise qu'avec un plus grand set.",
      },
      {
        heading: "Q : Quelle est la différence avec le Convertisseur de couleurs classique ?",
        body: "Le Convertisseur de couleurs associe une seule couleur à la fois — idéal pour vérifier un échantillon ou une photo. Le Convertisseur de légende est conçu pour convertir toute une légende en une seule fois, avec suivi par numéro jusqu'au guide téléchargeable.",
      },
    ],
    cta: {
      href: "/legend-converter",
      label: "Essayer le Convertisseur de légende →",
    },
  },

  "match-languo-markers-to-guangna-codes": {
    title: "Vous avez des feutres Languo ? Voici comment trouver leur équivalent Guangna le plus proche",
    description:
      "Vous utilisez un modèle codé en Guangna mais vous n'avez que des feutres Languo ? Le Convertisseur de marques trouve l'équivalent Guangna le plus proche de tout code Languo — et inversement — grâce à un vrai calcul de distance colorimétrique.",
    intro:
      "Languo et Guangna utilisent des systèmes de numérotation totalement différents et ne publient aucune table de correspondance officielle. Si votre guide demande un code Guangna alors que vos feutres affichent des codes Languo, vous êtes habituellement obligé de deviner. Le Convertisseur Languo vers Guangna supprime le hasard : saisissez un code Languo, et il vous indique exactement quels feutres Guangna s'en rapprochent le plus — non pas à l'œil nu, mais en mesurant la distance réelle entre les couleurs.",
    sections: [
      {
        heading: "1. Saisissez votre code Guangna ou Languo",
        body: "Tapez le code exactement comme il est imprimé sur votre feutre, dans le format utilisé par la gamme Languo Art 288 — par exemple RY-06. Si un code n'est pas reconnu, le convertisseur vous l'indique directement plutôt que de renvoyer un résultat vide.",
      },
      {
        heading: "2. Optionnel : filtrez selon les feutres que vous possédez",
        body: 'Dans « Mes feutres », sélectionnez le ou les sets Guangna ou Languo que vous possédez réellement, ou ajoutez des codes individuels. Cela ajoute un second résultat affichant la correspondance la plus proche parmi vos feutres, à côté du meilleur résultat disponible sur l\'ensemble des gammes Guangna et Languo.',
      },
      {
        heading: "3. Obtenez vos 3 meilleures correspondances",
        body: "Plutôt qu'une seule estimation, vous obtenez les trois codes Guangna ou Languo les plus proches, classés par ordre de proximité. Parfois le premier sort clairement du lot ; d'autres fois deux ou trois options se valent. Voir les trois vous permet de décider vous-même plutôt que de suivre aveuglément un seul numéro.",
      },
      {
        heading: "Comment fonctionne réellement la correspondance",
        body: "La couleur de chaque feutre commence sous forme de valeur RGB mesurée, mais le RGB seul n'est pas fiable pour juger ce que l'œil humain perçoit comme proche ou éloigné. Pour corriger cela, le convertisseur transforme d'abord chaque couleur dans l'espace colorimétrique Lab, conçu pour aligner la distance numérique sur la perception visuelle. Il calcule ensuite la distance avec la formule Delta E (CIE 1976), qui exprime la différence entre deux couleurs en un seul chiffre — plus le chiffre est bas, plus la correspondance visuelle est proche.",
      },
      {
        heading: "J'ai des stylos gel Languo, puis-je utiliser le Convertisseur de marques pour obtenir des codes Languo Paint ?",
        body: "Oui ! Vous pouvez utiliser le Convertisseur de marques pour comparer n'importe quelle combinaison entre marques et types. Cliquez sur « Match Full Set » et sélectionnez les sets à comparer. Vous pouvez comparer des gammes au sein d'une même marque, ou comparer Guangna et Languo, y compris entre différents types de feutres.",
      },
      {
        heading: "Questions fréquentes : Convertisseur Languo vers Guangna",
      },
      {
        heading: "Q : Que signifie Delta E, concrètement ?",
        body: "C'est une mesure standard qui indique à quel point deux couleurs paraissent différentes à l'œil humain, exprimée en un seul nombre. Plus le Delta E est faible, plus les couleurs sont proches visuellement — c'est le même calcul qu'utilisent les coloristes et les imprimeurs.",
      },
      {
        heading: "Q : Pourquoi afficher 3 correspondances au lieu d'une seule ?",
        body: "Parce que parfois un feutre se démarque nettement, et parfois deux ou trois teintes sont extrêmement proches. En afficher trois vous permet de choisir en toute connaissance de cause.",
      },
      {
        heading: "Q : La couleur imprimée sera-t-elle exactement identique ?",
        body: "Elle sera très proche, mais pas garantie au pixel près. Les couleurs à l'écran et l'encre sous un éclairage réel ne sont jamais totalement identiques, et les lots d'encre, le papier ou l'âge du feutre créent de petites variations. Testez toujours sur un brouillon avant une grande zone.",
      },
      {
        heading: "Q : Et si je ne possède encore aucun feutre Guangna ?",
        body: "Vous obtiendrez tout de même les 3 correspondances les plus proches au total — l'étape « Mes feutres » est entièrement optionnelle et ajoute simplement un second résultat filtré.",
      },
      {
        heading: "Q : Quelle est la différence avec le Convertisseur de couleurs ?",
        body: "Le Convertisseur de couleurs associe un code hex, une valeur RGB ou une photo — n'importe quelle couleur unique. Cet outil est conçu spécifiquement lorsque vous partez d'un code Languo pour trouver son équivalent Guangna.",
      },
    ],
    cta: {
      href: "/languo-converter",
      label: "Essayer le Convertisseur Languo vers Guangna →",
    },
  },

  "create-custom-guangna-languo-swatch-cards": {
    title: "Créez vos propres nuanciers imprimables pour feutres Guangna et Languo",
    description:
      "Combinez vos sets Guangna et Languo en cartes nuancier imprimables, triées par couleur ou organisées selon votre propre ordre.",
    intro:
      "Une carte nuancier montre ce que chaque feutre rend réellement sur votre papier, pour trouver la bonne teinte sans déboucher vingt feutres. Le Créateur de nuanciers réunit tous les sets que vous possédez en une seule collection.",
    sections: [
      {
        heading: "1. Choisissez vos feutres",
        body: "Cochez un ou plusieurs sets Guangna ou Languo. Vous pouvez aussi ajouter de plus petits sets, des séries ou des feutres à l'unité par code. Une couleur que vous possédez en double n'apparaît qu'une seule fois.",
      },
      {
        heading: "2. Gardez notre ordre ou créez le vôtre",
        body: "Vos couleurs sont triées par familles de couleurs, du plus clair au plus foncé. Pour modifier cela, choisissez Personnaliser / changer l'ordre. Glissez un feutre à un nouvel emplacement, ou sur téléphone touchez-le puis touchez Déplacer ici. Les stylos métallisés et à paillettes sont placés à la fin, par marque.",
      },
      {
        heading: "3. Essayez l'échantillon gratuit",
        body: "Le téléchargement gratuit comprend les instructions d'impression et un nombre limité de couleurs, avec des pastilles rectangulaires.",
      },
      {
        heading: "4. Obtenez le set complet",
        body: "Le set complet payant inclut toutes vos cartes nuancier par famille de couleurs ainsi qu'une vue d'ensemble de référence avec chaque code. Vous pouvez choisir des pastilles en forme de rectangle, cœur, étoile, nuage, fleur, papillon ou chat.",
      },
      {
        heading: "Impression et assemblage",
        body: "Imprimez à 100 % (taille réelle) sur du A4 ou US Letter. Utilisez du papier cartonné d'environ 160 à 250 g/m² pour les cartes. Découpez les cartes, percez le cercle de chaque pastille avec une perforatrice de 6 mm, puis coloriez chaque case avec le feutre correspondant au code imprimé en dessous.",
      },
      {
        heading: "Questions fréquentes : Créateur de nuanciers",
      },
      {
        heading: "Q : Puis-je combiner des sets Guangna et Languo ?",
        body: "Oui. Tous les sets sélectionnés sont réunis dans une seule collection de cartes nuancier.",
      },
      {
        heading: "Q : À quoi sert le trou dans chaque pastille ?",
        body: "Posez la carte sur votre page coloriée. Le trou permet de voir votre coloriage juste à côté de la pastille du feutre pour comparer les teintes.",
      },
      {
        heading: "Q : L'aperçu imprimé correspondra-t-il exactement à mon encre ?",
        body: "Non. Les couleurs à l'écran et imprimées servent uniquement de guide. C'est votre propre coloriage sur les cartes vierges qui montre la vraie couleur.",
      },
    ],
    cta: {
      href: "/swatch-creator",
      label: "Créer mes cartes nuancier →",
    },
  },

  "custom-mystery-decoder-guide": {
    title: "Créez votre propre décodeur de coloriage mystère",
    description:
      "Associez un livre de coloriage mystère à vos propres feutres Guangna et Languo. Aperçu gratuit de la première page, décodeur complet à prix fixe.",
    intro:
      "Les livres de coloriage mystère ont leurs propres codes couleur, qui correspondent rarement aux feutres que vous possédez. Le Décodeur Mystère génère une clé de correspondance sur mesure pour votre collection.",
    sections: [
      {
        heading: "Comment ça marche",
        body: "Ouvrez la page Décodeur Mystère et choisissez votre livre. Sélectionnez ensuite vos sets Guangna et Languo. Vous pouvez aussi saisir les codes des feutres à l'unité que vous possédez.",
      },
      {
        heading: "Voyez le résultat avant d'acheter",
        body: "Générez un aperçu gratuit de la première page. Sans compte et sans paiement.",
      },
      {
        heading: "Une page, deux codes",
        body: "Chaque ligne affiche le code d'origine du livre, avec la meilleure correspondance de votre collection directement en dessous.",
      },
      {
        heading: "Débloquez le livre complet",
        body: "Débloquez le décodeur complet pour un tarif unique, quel que soit le nombre de sets sélectionnés.",
      },
      {
        heading: "Q : Avec quels sets de feutres puis-je faire la correspondance ?",
        body: "N'importe quelle combinaison de sets Guangna et Languo, plus vos codes à l'unité.",
      },
      {
        heading: "Q : Mes correspondances changent-elles si je sélectionne plus de sets ?",
        body: "Oui, c'est possible. Chaque couleur du livre est associée au feutre le plus proche parmi toute votre sélection : plus vous ajoutez de sets, plus les correspondances peuvent être précises.",
      },
      {
        heading: "Q : Quels livres sont disponibles ?",
        body: "Choisissez parmi la liste sur la page Décodeur Mystère. De nouveaux livres sont ajoutés régulièrement.",
      },
    ],
    cta: {
      href: "/mystery-decoder",
      label: "Décoder mon livre mystère →",
    },
  },
};

export const GUIDES_DATA = {
  en: EN_GUIDES,
  fr: FR_GUIDES,
};

// Every guide slug that exists, based on the English master list. Used
// by generateStaticParams (so every locale gets a route for every
// guide, even before it's translated) and by the hub page's listing.
export function getAllSlugs() {
  return Object.keys(GUIDES_DATA.en);
}

// A single guide, honoring locale with an English fallback -- so a
// locale can have translations for only some slugs, and the rest just
// silently show English rather than 404ing or showing blank content.
export function getGuide(locale, slug) {
  return GUIDES_DATA[locale]?.[slug] ?? GUIDES_DATA.en[slug] ?? null;
}

// The full guide listing for a locale (English guide used per-slug
// wherever that locale doesn't have its own translated entry yet) --
// used by the hub page so it can list every guide regardless of how
// much of a given locale has been translated so far.
export function getGuidesForLocale(locale) {
  return getAllSlugs().map((slug) => [slug, getGuide(locale, slug)]);
}