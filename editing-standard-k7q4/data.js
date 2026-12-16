/* Baker Production editing standard: content file.
   To add an example: copy one line in GOOD, BAD or BEFORE_AFTER and change it.
   Put new images in the img/ folder next to this file (webp or jpg, ~1600px wide). */

window.UPDATED = "27 Nov 2026 (Version 1, locked to 27 Dec)";


/* EDITOR TOOLS: links the editors use every day. */
window.EDITOR_TOOLS = [
  { title: "Baker Aerial Editor (drone pins, boundaries, top-downs)", url: "https://www.bakerproduction.com/pins/", note: "Upload your finished drone photos here and press Send to Baker. Pins and lot lines go on automatically. Keep the original DJI file names." },
  { title: "Drone hand-back guide (step by step)", url: "https://www.bakerproduction.com/pins/guide/", note: "How to hand back drone jobs: sky, colour and horizon only. No pins, text, logos or crops from you." },
  { title: "Reflection Fix (lights and mirror frames in shower glass)", url: "https://www.bakerproduction.com/tools/reflection-fix/", note: "Check every bathroom photo's glass at 100%. Paint reflected lights red and the glow blue, press Fix, then Save JPG with the same file name. Runs on your computer, nothing uploaded." },
  { title: "Reflection Fix guide (step by step, PDF)", url: "https://www.bakerproduction.com/tools/reflection-fix/Reflection-Fix-step-by-step-guide.pdf", note: "3-page guide with the 57 Brummels example: red and blue marks, Fix, Clone touch-ups, Save JPG, shortcuts." },
  { title: "Twilight skies: Perth dusk picks", url: "https://www.dropbox.com/scl/fo/kgzj8n98zt88pgv72t5re/AP6keDaxyRoggOF3DMujKJc?rlkey=rdeglkgv259msx2f3rxq3i4ka&dl=0", note: "Use these on twilight fronts. Natural sunset look, soft pink/purple OK, no dark fake purple. Use a different sky per job." }
];

window.REFERENCE_LINKS = []; /* cleared 27 Nov 2026: Version 1 uses only the 18 reference photos in index.html */

window.GOOD = []; /* cleared 27 Nov 2026: Version 1 uses only the 18 reference photos in index.html */

window.BAD = []; /* cleared 27 Nov 2026: Version 1 uses only the 18 reference photos in index.html */

window.BEFORE_AFTER = []; /* cleared 27 Nov 2026: Version 1 uses only the 18 reference photos in index.html */

/* JOB REVIEWS: newest first. Add a new block at the top when Jason says to post a review.
   kind: "bad" = needs fixing, "good" = example of what was right. drop = duplicate files to remove. */
window.REVIEWS = []; /* cleared 27 Nov 2026: old reviews used old targets. Add new reviews against Version 1 here, newest first */

/* PREMIUM DAY PHOTOGRAPHY: premium tier only. Standard jobs follow the normal rules above. */
window.PREMIUM_CLEAN = [ /* Jellis Craig reference photos (hotlinked, not copied), Premium Clean, added 1 Dec 2026 */
  { img: "https://images.listonce.com.au/custom/l/listings/317-richardson-street-middle-park-vic-3206/358/01822358_img_02.jpg", job: "317 Richardson St, Middle Park", file: "Living", why: "Bright white, very low contrast. Pure neutral whites." },
  { img: "https://images.listonce.com.au/custom/l/listings/317-richardson-street-middle-park-vic-3206/358/01822358_img_06.jpg", job: "317 Richardson St, Middle Park", file: "Kitchen", why: "Straight-on shot. Clean marble, soft even light." },
  { img: "https://images.listonce.com.au/custom/l/listings/31-edsall-street-malvern-vic-3144/616/01998616_img_02.jpg", job: "31 Edsall St, Malvern", file: "Living", why: "Very bright. Green garden pulled through every window." },
  { img: "https://images.listonce.com.au/custom/l/listings/26-alexandra-street-south-yarra-vic-3141/537/01995537_img_05.jpg", job: "26 Alexandra St, South Yarra", file: "Dining", why: "Rich timber floor, pendants on, crisp white walls." },
  { img: "https://images.listonce.com.au/custom/l/listings/317-richardson-street-middle-park-vic-3206/358/01822358_img_09.jpg", job: "317 Richardson St, Middle Park", file: "Bedroom", why: "Calm and even. White bedding not blown." },
  { img: "https://images.listonce.com.au/custom/l/listings/317-richardson-street-middle-park-vic-3206/358/01822358_img_12.jpg", job: "317 Richardson St, Middle Park", file: "Bathroom", why: "Clean whites, soft light, no grey cast." },
  { img: "https://images.listonce.com.au/custom/l/listings/37-stanhope-street-armadale-vic-3143/517/01975517_img_03.jpg", job: "37 Stanhope St, Armadale", file: "Kitchen", why: "Bright white joinery, flowers pop, soft even light." },
  { img: "https://images.listonce.com.au/custom/l/listings/37-stanhope-street-armadale-vic-3143/517/01975517_img_06.jpg", job: "37 Stanhope St, Armadale", file: "Living", why: "Garden pulled through glass. Low contrast, clean whites." },
  { img: "https://images.listonce.com.au/custom/l/listings/27-woodhouse-grove-box-hill-north-vic-3129/096/01982096_img_07.jpg", job: "27 Woodhouse Grove, Box Hill North", file: "Kitchen", why: "Pendants on. Crisp white marble and cabinetry." },
  { img: "https://images.listonce.com.au/custom/l/listings/27-woodhouse-grove-box-hill-north-vic-3129/096/01982096_img_09.jpg", job: "27 Woodhouse Grove, Box Hill North", file: "Living", why: "Straight-on, calm, very clean whites." },
  { img: "https://images.listonce.com.au/custom/l/listings/9a-hotham-street-mont-albert-vic-3127/816/01995816_img_04.jpg", job: "9A Hotham St, Mont Albert", file: "Living", why: "Symmetrical shot, fire glowing, pure white walls." },
  { img: "https://images.listonce.com.au/custom/l/listings/9a-hotham-street-mont-albert-vic-3127/816/01995816_img_08.jpg", job: "9A Hotham St, Mont Albert", file: "Dining", why: "Soft light from shutters, nothing blown." },
  { img: "https://images.listonce.com.au/custom/l/listings/9a-hotham-street-mont-albert-vic-3127/816/01995816_img_10.jpg", job: "9A Hotham St, Mont Albert", file: "Bedroom", why: "Straight-on bed, lamps on, clean and calm." },
  { img: "https://images.listonce.com.au/custom/l/listings/71-glyndon-road-camberwell-vic-3124/478/01994478_img_03.jpg", job: "71 Glyndon Rd, Camberwell", file: "Living", why: "Bright and airy, windows pulled." },
  { img: "https://images.listonce.com.au/custom/l/listings/15-khartoum-street-richmond-vic-3121/393/01997393_img_05.jpg", job: "15 Khartoum St, Richmond", file: "Kitchen", why: "Stone and white joinery, soft window light." },
  { img: "https://images.listonce.com.au/custom/l/listings/10-bowler-street-hawthorn-east-vic-3123/759/02005759_img_03.jpg", job: "10 Bowler St, Hawthorn East", file: "Living", why: "Bright family living, warm accents, clean whites." },
  { img: "https://images.listonce.com.au/custom/l/listings/439-clarke-street-northcote-vic-3070/105/01912105_img_05.jpg", job: "439 Clarke St, Northcote", file: "Dining", why: "Pool and garden visible through glass. Even daylight." },
  { img: "https://images.listonce.com.au/custom/l/listings/17a-egerton-road-armadale-vic-3143/338/01282338_img_04.jpg", job: "17A Egerton Rd, Armadale", file: "Dining", why: "Straight-on to the garden. Crisp whites, very clean." },
  { img: "https://images.listonce.com.au/custom/l/listings/17a-egerton-road-armadale-vic-3143/338/01282338_img_05.jpg", job: "17A Egerton Rd, Armadale", file: "Living", why: "Symmetrical, soft even light, pure white joinery." },
  { img: "https://images.listonce.com.au/custom/l/listings/17a-egerton-road-armadale-vic-3143/338/01282338_img_06.jpg", job: "17A Egerton Rd, Armadale", file: "Living", why: "Garden through glass. Low contrast, calm." },
  { img: "https://images.listonce.com.au/custom/l/listings/9-morelle-street-research-vic-3095/564/01265564_img_04.jpg", job: "9 Morelle St, Research", file: "Living", why: "Bright, airy, windows pulled to green." },
  { img: "https://images.listonce.com.au/custom/l/listings/9-morelle-street-research-vic-3095/564/01265564_img_07.jpg", job: "9 Morelle St, Research", file: "Dining", why: "Straight-on, white and timber, garden view." },
  { img: "https://images.listonce.com.au/custom/l/listings/11-kasouka-road-camberwell-vic-3124/201/01259201_img_07.jpg", job: "11 Kasouka Rd, Camberwell", file: "Living", why: "Heritage room, bright white walls, chandelier on." },
  { img: "https://images.listonce.com.au/custom/l/listings/11-kasouka-road-camberwell-vic-3124/201/01259201_img_09.jpg", job: "11 Kasouka Rd, Camberwell", file: "Kitchen", why: "Pendants on, bright and even end to end." },
  { img: "https://images.listonce.com.au/custom/l/listings/16-young-street-glen-iris-vic-3146/308/01279308_img_04.jpg", job: "16 Young St, Glen Iris", file: "Dining", why: "Soft daylight, clean whites, natural timber." },
  { img: "https://images.listonce.com.au/custom/l/listings/71-bastings-street-northcote-vic-3070/625/01446625_img_10.jpg", job: "71 Bastings St, Northcote", file: "Living", why: "Bright heritage living, fire surround crisp." },
  { img: "https://images.listonce.com.au/custom/l/listings/63-dundas-place-albert-park-vic-3206/049/01990049_img_04.jpg", job: "63 Dundas Pl, Albert Park", file: "Dining", why: "Warm timber, soft sun, crisp white walls." },
  { img: "https://images.listonce.com.au/custom/l/listings/57-deakin-street-essendon-vic-3040/836/02003836_img_03.jpg", job: "57 Deakin St, Essendon", file: "Living", why: "Soft creamy light through sheers. Warm timber, calm." },
  { img: "https://images.listonce.com.au/custom/l/listings/57-deakin-street-essendon-vic-3040/836/02003836_img_06.jpg", job: "57 Deakin St, Essendon", file: "Dining", why: "Warm timber joinery, gentle falloff, nothing heavy." },
  { img: "https://images.listonce.com.au/custom/l/listings/57-deakin-street-essendon-vic-3040/836/02003836_img_08.jpg", job: "57 Deakin St, Essendon", file: "Lounge", why: "Warm cream whites, soft glow, minimal styling." },
  { img: "https://images.listonce.com.au/custom/l/listings/71a-wheatley-road-mckinnon-vic-3204/130/02005130_img_05.jpg", job: "71A Wheatley Rd, McKinnon", file: "Living", why: "Warm lamp light against cool daylight." },
  { img: "https://images.listonce.com.au/custom/l/listings/71a-wheatley-road-mckinnon-vic-3204/130/02005130_img_08.jpg", job: "71A Wheatley Rd, McKinnon", file: "Bathroom", why: "LED strip glowing under the vanity. Warm and soft." },
  { img: "https://images.listonce.com.au/custom/l/listings/14-alfred-street-preston-vic-3072/745/01277745_img_03.jpg", job: "14 Alfred St, Preston", file: "Living", why: "Warm sun, timber floors, garden through glass." },
  { img: "https://images.listonce.com.au/custom/l/listings/14-alfred-street-preston-vic-3072/745/01277745_img_04.jpg", job: "14 Alfred St, Preston", file: "Kitchen / dining", why: "Rattan pendant glowing, warm timber, soft sun." },
  { img: "https://images.listonce.com.au/custom/l/listings/14-alfred-street-preston-vic-3072/745/01277745_img_06.jpg", job: "14 Alfred St, Preston", file: "Dining", why: "Golden light into a green garden. Warm, detailed." },
  { img: "https://images.listonce.com.au/custom/l/listings/28-oamaru-street-northcote-vic-3070/176/02000176_img_09.jpg", job: "28 Oamaru St, Northcote", file: "Kitchen", why: "Soft warm-neutral light on timber and stone." },
  { img: "https://images.listonce.com.au/custom/l/listings/63-dundas-place-albert-park-vic-3206/049/01990049_img_12.jpg", job: "63 Dundas Pl, Albert Park", file: "Bedroom", why: "Warm, soft, calm. Nothing heavy." },
];
window.PREMIUM_GOLDEN = [ /* Jellis Craig reference photos (hotlinked, not copied), Premium Golden, added 1 Dec 2026 */
  { img: "https://images.listonce.com.au/custom/l/listings/131-canterbury-road-middle-park-vic-3206/290/01949290_img_05.jpg", job: "131 Canterbury Rd, Middle Park", file: "Kitchen", why: "Warm timber + marble like Burswood. Timber smooth, marble crisp." },
  { img: "https://images.listonce.com.au/custom/l/listings/131-canterbury-road-middle-park-vic-3206/290/01949290_img_09.jpg", job: "131 Canterbury Rd, Middle Park", file: "Living", why: "Dark wall and sofa still show detail. Lamps glowing." },
  { img: "https://images.listonce.com.au/custom/l/listings/28-oamaru-street-northcote-vic-3070/176/02000176_img_03.jpg", job: "28 Oamaru St, Northcote", file: "Front at dusk", why: "Natural sunset sky. Lights glowing inside." },
  { img: "https://images.listonce.com.au/custom/l/listings/28-oamaru-street-northcote-vic-3070/176/02000176_img_06.jpg", job: "28 Oamaru St, Northcote", file: "Living", why: "Soft warm-neutral light. Creamy, calm, low contrast." },
  { img: "https://images.listonce.com.au/custom/l/listings/28-oamaru-street-northcote-vic-3070/176/02000176_img_12.jpg", job: "28 Oamaru St, Northcote", file: "Lounge", why: "Warm light falls off gently. Detail kept everywhere." },
  { img: "https://images.listonce.com.au/custom/l/listings/28-oamaru-street-northcote-vic-3070/176/02000176_img_14.jpg", job: "28 Oamaru St, Northcote", file: "Bedroom", why: "Warm cream whites, soft glow, nothing heavy." },
  { img: "https://images.listonce.com.au/custom/l/listings/9-mills-street-albert-park-vic-3206/964/01992964_img_06.jpg", job: "9 Mills St, Albert Park", file: "Kitchen", why: "Dark kitchen still shows detail. Pendants glowing." },
  { img: "https://images.listonce.com.au/custom/l/listings/9-mills-street-albert-park-vic-3206/964/01992964_img_10.jpg", job: "9 Mills St, Albert Park", file: "Bathroom", why: "Wall light glowing warm. Rich colour, not saturated." },
  { img: "https://images.listonce.com.au/custom/l/listings/9-mills-street-albert-park-vic-3206/964/01992964_img_15.jpg", job: "9 Mills St, Albert Park", file: "Courtyard at dusk", why: "Warm interior light through the glass. Rich greens." },
  { img: "https://images.listonce.com.au/custom/l/listings/58-pender-street-thornbury-vic-3071/976/02004976_img_03.jpg", job: "58 Pender St, Thornbury", file: "Living", why: "Golden sun through timber doors. Warm but detailed." },
  { img: "https://images.listonce.com.au/custom/l/listings/58-pender-street-thornbury-vic-3071/976/02004976_img_05.jpg", job: "58 Pender St, Thornbury", file: "Dining", why: "Doors open to the garden. Warm light, rich greens." },
  { img: "https://images.listonce.com.au/custom/l/listings/71a-wheatley-road-mckinnon-vic-3204/130/02005130_img_03.jpg", job: "71A Wheatley Rd, McKinnon", file: "Kitchen", why: "Dark kitchen with LED glow. Shadows still show detail." },
  { img: "https://images.listonce.com.au/custom/l/listings/439-clarke-street-northcote-vic-3070/105/01912105_img_09.jpg", job: "439 Clarke St, Northcote", file: "Pool at dusk", why: "Interior lights glowing. Natural dusk." },
  { img: "https://images.listonce.com.au/custom/l/listings/292-cotham-road-kew-vic-3101/819/01115819_img_04.jpg", job: "292 Cotham Rd, Kew", file: "Living", why: "Rich warm heritage. Chandelier and lamps glowing." },
  { img: "https://images.listonce.com.au/custom/l/listings/292-cotham-road-kew-vic-3101/819/01115819_img_06.jpg", job: "292 Cotham Rd, Kew", file: "Billiard room", why: "Warm timber, chandelier on, rich colour." },
  { img: "https://images.listonce.com.au/custom/l/listings/86-pigdon-street-carlton-north-vic-3054/293/01275293_img_09.jpg", job: "86 Pigdon St, Carlton North", file: "Living", why: "Warm timber stair, pendants glowing, moody but detailed." },
  { img: "https://images.listonce.com.au/custom/l/listings/86-pigdon-street-carlton-north-vic-3054/293/01275293_img_10.jpg", job: "86 Pigdon St, Carlton North", file: "Living", why: "Rich timber and green velvet. Low, warm light." },
  { img: "https://images.listonce.com.au/custom/l/listings/28-oamaru-street-northcote-vic-3070/176/02000176_img_18.jpg", job: "28 Oamaru St, Northcote", file: "Bedroom", why: "Warm cream and brown tones, soft glow." },
  { img: "https://images.listonce.com.au/custom/l/listings/28-oamaru-street-northcote-vic-3070/176/02000176_img_20.jpg", job: "28 Oamaru St, Northcote", file: "Bedroom", why: "Gentle falloff, warm whites, calm." },
  { img: "https://images.listonce.com.au/custom/l/listings/9-mills-street-albert-park-vic-3206/964/01992964_img_02.jpg", job: "9 Mills St, Albert Park", file: "Living", why: "Lamps glowing, rich colour, open shadows." },
  { img: "https://images.listonce.com.au/custom/l/listings/9-mills-street-albert-park-vic-3206/964/01992964_img_09.jpg", job: "9 Mills St, Albert Park", file: "Bedroom", why: "Warm plaster walls, soft window light." },
  { img: "https://images.listonce.com.au/custom/l/listings/9-mills-street-albert-park-vic-3206/964/01992964_img_11.jpg", job: "9 Mills St, Albert Park", file: "Bathroom", why: "Wall light glowing. Rich but not saturated." },
  { img: "https://images.listonce.com.au/custom/l/listings/63-dundas-place-albert-park-vic-3206/049/01990049_img_02.jpg", job: "63 Dundas Pl, Albert Park", file: "Living", why: "Soft sun shafts, warm timber, crisp whites." },
];
window.PREMIUM_CLEAN_LINKS = [
  { title: "Full listing: 317 Richardson St, Middle Park", url: "https://www.jelliscraig.com.au/property-details-317-richardson-street-middle-park/1822358", note: "Bright white, very low contrast." },
  { title: "Full listing: 31 Edsall St, Malvern", url: "https://www.jelliscraig.com.au/property-details-31-edsall-street-malvern/1998616", note: "Very bright, gardens pulled through windows." },
  { title: "Full listing: 26 Alexandra St, South Yarra", url: "https://www.jelliscraig.com.au/property-details-26-alexandra-street-south-yarra/1995537", note: "Crisp whites, pendants on." },
  { title: "Full listing: 37 Stanhope St, Armadale", url: "https://www.jelliscraig.com.au/property-details-37-stanhope-street-armadale/1975517", note: "Bright white, garden through glass." },
  { title: "Full listing: 27 Woodhouse Grove, Box Hill North", url: "https://www.jelliscraig.com.au/property-details-27-woodhouse-grove-box-hill-north/1982096", note: "Pendants on, crisp marble." },
  { title: "Full listing: 9A Hotham St, Mont Albert", url: "https://www.jelliscraig.com.au/property-details-9a-hotham-street-mont-albert/1995816", note: "Symmetrical, pure white, lamps on." },
  { title: "Full listing: 71 Glyndon Rd, Camberwell", url: "https://www.jelliscraig.com.au/property-details-71-glyndon-road-camberwell/1994478", note: "Bright, airy, windows pulled." },
  { title: "Full listing: 15 Khartoum St, Richmond", url: "https://www.jelliscraig.com.au/property-details-15-khartoum-street-richmond/1997393", note: "Stone and white joinery." },
  { title: "Full listing: 10 Bowler St, Hawthorn East", url: "https://www.jelliscraig.com.au/property-details-10-bowler-street-hawthorn-east/2005759", note: "Bright family home, clean whites." },
  { title: "Full listing: 439 Clarke St, Northcote", url: "https://www.jelliscraig.com.au/property-details-439-clarke-street-northcote/1912105", note: "Even daylight, pool view." },
  { title: "Full listing: 17A Egerton Rd, Armadale", url: "https://www.jelliscraig.com.au/property-details-17a-egerton-road-armadale/1282338", note: "Crisp, minimal, symmetrical." },
  { title: "Full listing: 9 Morelle St, Research", url: "https://www.jelliscraig.com.au/property-details-9-morelle-street-research/1265564", note: "Bright, pendants on, garden views." },
  { title: "Full listing: 11 Kasouka Rd, Camberwell", url: "https://www.jelliscraig.com.au/property-details-11-kasouka-road-camberwell/1259201", note: "Bright heritage, chandeliers on." },
  { title: "Full listing: 16 Young St, Glen Iris", url: "https://www.jelliscraig.com.au/property-details-16-young-street-glen-iris/1279308", note: "Soft daylight, clean whites." },
  { title: "Full listing: 71 Bastings St, Northcote", url: "https://www.jelliscraig.com.au/property-details-71-bastings-street-northcote/1446625", note: "Bright heritage living." },
  { title: "Full listing: 57 Deakin St, Essendon", url: "https://www.jelliscraig.com.au/property-details-57-deakin-street-essendon/2003836", note: "Soft creamy light, warm timber." },
  { title: "Full listing: 14 Alfred St, Preston", url: "https://www.jelliscraig.com.au/property-details-14-alfred-street-preston/1277745", note: "Warm sun, timber, rattan pendants." },
];
window.PREMIUM_GOLDEN_LINKS = [
  { title: "Full listing: 131 Canterbury Rd, Middle Park", url: "https://www.jelliscraig.com.au/property-details-131-canterbury-road-middle-park/1949290", note: "Timber, stone and marble like Burswood." },
  { title: "Full listing: 28 Oamaru St, Northcote", url: "https://www.jelliscraig.com.au/property-details-28-oamaru-street-northcote/2000176", note: "Top of the range. Warm, soft, glowing." },
  { title: "Full listing: 9 Mills St, Albert Park", url: "https://www.jelliscraig.com.au/property-details-9-mills-street-albert-park/1992964", note: "Lamps glowing, rich colour, open shadows." },
  { title: "Full listing: 63 Dundas Pl, Albert Park", url: "https://www.jelliscraig.com.au/property-details-63-dundas-place-albert-park/1990049", note: "Soft sun inside, dusk courtyard." },
  { title: "Full listing: 58 Pender St, Thornbury", url: "https://www.jelliscraig.com.au/property-details-58-pender-street-thornbury/2004976", note: "Golden sun, timber doors, garden." },
  { title: "Full listing: 71A Wheatley Rd, McKinnon", url: "https://www.jelliscraig.com.au/property-details-71a-wheatley-road-mckinnon/2005130", note: "LED and lamp glow, dark kitchen with detail." },
  { title: "Full listing: 292 Cotham Rd, Kew", url: "https://www.jelliscraig.com.au/property-details-292-cotham-road-kew/1115819", note: "Rich warm heritage, chandeliers glowing." },
  { title: "Full listing: 86 Pigdon St, Carlton North", url: "https://www.jelliscraig.com.au/property-details-86-pigdon-street-carlton-north/1275293", note: "Warm timber, moody pendant glow." },
];
