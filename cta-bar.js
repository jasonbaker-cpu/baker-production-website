/* Baker Production — sticky mobile booking bar.
   Phones only. Appears once the visitor scrolls past the first screen, hides near the footer
   and while the mobile menu is open. Self-contained: injects its own CSS and markup.

   iPhone Safari (iOS 26) shows the page behind the clock and behind its floating address pill.
   Nothing we draw there is ever shown. Safari fills those two areas itself, with the plain
   background-color of the fixed element it finds 4px inside the middle of each screen edge
   (WebKit: LocalFrameView::fixedContainerEdges). So on small screens:
   - the full-screen .grain layer is off, because Safari found that first and gave up;
   - .bp-edge strips (12px, Safari ignores anything 10px or less) carry the colour at each edge;
   - a strip or bar that is off uses display:none, otherwise Safari keeps its old colour;
   - the see-through header at the top of a page is not fixed, so the photo runs up behind the clock. */
(function () {
  if (window.__bakerCtaBar) return; window.__bakerCtaBar = true;
  var TEL = 'tel:+61466789522';
  var BOOK = 'https://portal.bakerproduction.com/book';

  var css = '' +
    '.bp-cta{position:fixed;left:0;right:0;bottom:0;z-index:900;display:none;gap:10px;padding:8px 14px calc(8px + env(safe-area-inset-bottom));' +
    'background:#0e0e0e;border-top:1px solid rgba(255,255,255,.08)}' +
    '@keyframes bpIn{from{opacity:0;transform:translateY(8px)}}' +
    '.bp-edge{display:none;position:fixed;left:0;right:0;height:12px;z-index:1001;pointer-events:none}' +
    '.bp-edge-t{top:0}.bp-edge-b{bottom:0}' +
    '.bp-cta a{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;height:44px;animation:bpIn .25s ease-out;font:600 12px/1 var(--font-body,Inter,system-ui,sans-serif);' +
    'letter-spacing:2px;text-transform:uppercase;text-decoration:none;border-radius:0}' +
    '.bp-cta .bp-call{flex:0 0 38%;color:#fff;border:1px solid rgba(255,255,255,.35)}' +
    '.bp-cta .bp-book{color:#111;background:var(--color-accent,#b8975a)}' +
    '.bp-cta svg{width:15px;height:15px;flex:none}' +
    '@media (max-width:760px){.bp-cta.on{display:flex}}' +
    '@media (max-width:1180px){.navbar.scrolled,.navbar.scrolled.menu-open{background:#fff!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}' +
    '.navbar.g-dark{background:#0b0b0b!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}' +
    '.navbar:not(.scrolled):not(.g-dark):not(.menu-open){position:absolute}' +
    '.mobile-menu:not(.open){visibility:hidden}' +
    '.grain::after{display:none}.bp-edge.on{display:block}}' +
    '@media (prefers-reduced-motion:reduce){.bp-cta a{animation:none}}' +
    '@media print{.bp-cta{display:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var bar = document.createElement('div');
  bar.className = 'bp-cta'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Book or call Baker Production');
  bar.innerHTML =
    '<a class="bp-call" href="' + TEL + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>Call</a>' +
    '<a class="bp-book" href="' + BOOK + '">Book Now</a>';
  document.body.appendChild(bar);

  function strip(side) {
    var e = document.createElement('div');
    e.className = 'bp-edge bp-edge-' + side; e.setAttribute('aria-hidden', 'true');
    return document.body.appendChild(e);
  }
  function paint(e, colour) { e.classList.toggle('on', !!colour); if (colour) e.style.backgroundColor = colour; }
  var topEdge = strip('t'), bottomEdge = strip('b');
  var nav = document.querySelector('.navbar');

  var footer = document.querySelector('footer, .footer');
  var menu = document.getElementById('mobileMenu');
  var menuColour = menu ? getComputedStyle(menu).backgroundColor : '';
  var ticking = false;
  function update() {
    ticking = false;
    var y = window.pageYOffset || document.documentElement.scrollTop;
    var past = y > window.innerHeight * 0.6;
    var nearFoot = footer ? footer.getBoundingClientRect().top < window.innerHeight - 40 : false;
    var menuOpen = menu && menu.classList.contains('open');
    var show = past && !nearFoot && !menuOpen;
    bar.classList.toggle('on', show);
    var open = menuOpen && (menu.classList.contains('light') ? '#fff' : menuColour);
    var head = nav && (nav.classList.contains('g-dark') ? '#0b0b0b' : nav.classList.contains('scrolled') ? '#fff' : open);
    paint(topEdge, head);
    paint(bottomEdge, open);
    bar.setAttribute('aria-hidden', show ? 'false' : 'true');
    [].forEach.call(bar.querySelectorAll('a'), function (a) { a.tabIndex = show ? 0 : -1; });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  if ('MutationObserver' in window) [menu, nav].forEach(function (el) {
    if (el) new MutationObserver(onScroll).observe(el, { attributes: true, attributeFilter: ['class'] });
  });
  update();
})();
