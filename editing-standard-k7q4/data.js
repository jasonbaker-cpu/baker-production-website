/* Baker Production editing standard: content file.
   To add an example: copy one line in GOOD, BAD or BEFORE_AFTER and change it.
   Put new images in the img/ folder next to this file (webp or jpg, ~1600px wide). */

window.UPDATED = "27 Nov 2026 (Version 1, locked to 27 Dec)";


/* EDITOR TOOLS: links the editors use every day. */
window.EDITOR_TOOLS = [
  { title: "Baker Aerial Editor (drone pins, boundaries, top-downs)", url: "https://www.bakerproduction.com/pins/", note: "Upload your finished drone photos here and press Send to Baker. Pins and lot lines go on automatically. Keep the original DJI file names." },
  { title: "Drone hand-back guide (step by step)", url: "https://www.bakerproduction.com/pins/guide/", note: "How to hand back drone jobs: sky, colour and horizon only. No pins, text, logos or crops from you." },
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
  { img: "https://images.listonce.com.au/custom/l/listings/131-canterbury-road-middle-park-vic-3206/290/01949290_img_05.jpg", job: "131 Canterbury Rd, Middle Park", file: "Kitchen", why: "Warm timber + marble like Burswood. Timber smooth, marble crisp." },
  { img: "https://images.listonce.com.au/custom/l/listings/131-canterbury-road-middle-park-vic-3206/290/01949290_img_09.jpg", job: "131 Canterbury Rd, Middle Park", file: "Living", why: "Dark wall and sofa still show detail. Lamps glowing." },
  { img: "https://images.listonce.com.au/custom/l/listings/31-edsall-street-malvern-vic-3144/616/01998616_img_02.jpg", job: "31 Edsall St, Malvern", file: "Living", why: "Very bright. Green garden pulled through every window." },
  { img: "https://images.listonce.com.au/custom/l/listings/26-alexandra-street-south-yarra-vic-3141/537/01995537_img_05.jpg", job: "26 Alexandra St, South Yarra", file: "Dining", why: "Rich timber floor, pendants on, crisp white walls." },
  { img: "https://images.listonce.com.au/custom/l/listings/317-richardson-street-middle-park-vic-3206/358/01822358_img_09.jpg", job: "317 Richardson St, Middle Park", file: "Bedroom", why: "Calm and even. White bedding not blown." },
  { img: "https://images.listonce.com.au/custom/l/listings/317-richardson-street-middle-park-vic-3206/358/01822358_img_12.jpg", job: "317 Richardson St, Middle Park", file: "Bathroom", why: "Clean whites, soft light, no grey cast." },
];
window.PREMIUM_GOLDEN = [ /* Jellis Craig reference photos (hotlinked, not copied), Premium Golden, added 1 Dec 2026 */
  { img: "https://images.listonce.com.au/custom/l/listings/28-oamaru-street-northcote-vic-3070/176/02000176_img_03.jpg", job: "28 Oamaru St, Northcote", file: "Front at dusk", why: "Natural sunset sky. Lights glowing inside." },
  { img: "https://images.listonce.com.au/custom/l/listings/28-oamaru-street-northcote-vic-3070/176/02000176_img_06.jpg", job: "28 Oamaru St, Northcote", file: "Living", why: "Soft warm-neutral light. Creamy, calm, low contrast." },
  { img: "https://images.listonce.com.au/custom/l/listings/28-oamaru-street-northcote-vic-3070/176/02000176_img_12.jpg", job: "28 Oamaru St, Northcote", file: "Lounge", why: "Warm light falls off gently. Detail kept everywhere." },
  { img: "https://images.listonce.com.au/custom/l/listings/28-oamaru-street-northcote-vic-3070/176/02000176_img_14.jpg", job: "28 Oamaru St, Northcote", file: "Bedroom", why: "Warm cream whites, soft glow, nothing heavy." },
  { img: "https://images.listonce.com.au/custom/l/listings/9-mills-street-albert-park-vic-3206/964/01992964_img_06.jpg", job: "9 Mills St, Albert Park", file: "Kitchen", why: "Dark kitchen still shows detail. Pendants glowing." },
  { img: "https://images.listonce.com.au/custom/l/listings/9-mills-street-albert-park-vic-3206/964/01992964_img_10.jpg", job: "9 Mills St, Albert Park", file: "Bathroom", why: "Wall light glowing warm. Rich colour, not saturated." },
  { img: "https://images.listonce.com.au/custom/l/listings/9-mills-street-albert-park-vic-3206/964/01992964_img_15.jpg", job: "9 Mills St, Albert Park", file: "Courtyard at dusk", why: "Warm interior light through the glass. Rich greens." },
  { img: "https://images.listonce.com.au/custom/l/listings/63-dundas-place-albert-park-vic-3206/049/01990049_img_04.jpg", job: "63 Dundas Pl, Albert Park", file: "Dining", why: "Warm timber, soft sun, crisp white walls." },
];
window.PREMIUM_CLEAN_LINKS = [
  { title: "Full listing: 317 Richardson St, Middle Park", url: "https://www.jelliscraig.com.au/property-details-317-richardson-street-middle-park/1822358", note: "Bright white, very low contrast." },
  { title: "Full listing: 131 Canterbury Rd, Middle Park", url: "https://www.jelliscraig.com.au/property-details-131-canterbury-road-middle-park/1949290", note: "Timber, stone and marble like Burswood." },
  { title: "Full listing: 31 Edsall St, Malvern", url: "https://www.jelliscraig.com.au/property-details-31-edsall-street-malvern/1998616", note: "Very bright, gardens pulled through windows." },
  { title: "Full listing: 26 Alexandra St, South Yarra", url: "https://www.jelliscraig.com.au/property-details-26-alexandra-street-south-yarra/1995537", note: "Crisp whites, pendants on." },
];
window.PREMIUM_GOLDEN_LINKS = [
  { title: "Full listing: 28 Oamaru St, Northcote", url: "https://www.jelliscraig.com.au/property-details-28-oamaru-street-northcote/2000176", note: "Top of the range. Warm, soft, glowing." },
  { title: "Full listing: 9 Mills St, Albert Park", url: "https://www.jelliscraig.com.au/property-details-9-mills-street-albert-park/1992964", note: "Lamps glowing, rich colour, open shadows." },
  { title: "Full listing: 63 Dundas Pl, Albert Park", url: "https://www.jelliscraig.com.au/property-details-63-dundas-place-albert-park/1990049", note: "Soft sun inside, dusk courtyard." },
];
