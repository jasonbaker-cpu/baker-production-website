// External Areas — lets the page open with no signal.
// The page itself: try the network first (so updates arrive), fall back to the saved copy.
const CACHE = "external-areas-v16";
const PAGE = "/external-areas/";
const ASSETS = [PAGE, "/favicon.png", "/apple-touch-icon.png"];
const GUIDE = "/shooting-standard-m3x8/external-areas-setup/";   // the setup guide pop-up
const GUIDE_PICS = ["jobs", "area", "dropbox", "after"].map(n => GUIDE + n + ".webp");

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS).then(() => c.addAll([GUIDE, ...GUIDE_PICS]).catch(() => {}))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;                       // uploads go straight to the network
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;             // Google script calls are handled by the page
  if (req.mode === "navigate" || url.pathname === PAGE || url.pathname === PAGE + "index.html") {
    e.respondWith(
      fetch(req, { cache: "no-cache" }).then(res => {   // skip the phone's HTTP cache so updates show straight away
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(PAGE, copy));
        return res;
      }).catch(() => caches.match(PAGE))
    );
    return;
  }
  if (url.pathname === GUIDE) {                           // newest guide first, saved copy with no signal
    e.respondWith(
      fetch(req, { cache: "no-cache" }).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(GUIDE, copy)); }
        return res;
      }).catch(() => caches.match(GUIDE).then(r => r || Response.error()))
    );
    return;
  }
  if (ASSETS.includes(url.pathname) || GUIDE_PICS.includes(url.pathname)) e.respondWith(caches.match(req).then(r => r || fetch(req)));
});
