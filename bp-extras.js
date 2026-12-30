/* Baker Production — site-wide extras: Google Ads tag, click conversions, seasonal banner.
   Loaded on every public page. Safe to remove the banner block after the end date. */
(function () {
  'use strict';

  /* ---------- Google Ads tag ---------- */
  var AW_ID = 'AW-17609664330';
  var CONVERSION = 'AW-17609664330/IembCM3X38IdEMrO-MxB'; // Website - Book Now / Call / Email click
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + AW_ID;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', AW_ID);

  // Count a conversion when someone clicks Book Now (portal), calls or emails.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (/portal\.bakerproduction\.com|^tel:|^mailto:/i.test(href)) {
      window.gtag('event', 'conversion', { send_to: CONVERSION, value: 1.0, currency: 'AUD' });
    }
  }, true);

  /* ---------- Christmas banner (auto-hides after 31 Jan 2027) ---------- */
  var END = new Date('2027-02-01T00:00:00+08:00');
  if (new Date() >= END) return;
  var H = 38;
  var css = document.createElement('style');
  css.textContent =
    '.bp-xmas{position:fixed;top:0;left:0;right:0;height:' + H + 'px;z-index:1001;display:flex;align-items:center;justify-content:center;gap:10px;' +
    'background:#b8955a;color:#111;font-family:inherit;font-size:13px;font-weight:600;line-height:1.2;letter-spacing:1.2px;text-transform:uppercase;text-align:center;padding:0 16px}' +
    '.bp-xmas a{color:#111;text-decoration:underline;text-underline-offset:3px;white-space:nowrap}' +
    '.navbar{top:' + H + 'px!important}' +
    '.mobile-menu{top:' + H + 'px!important}' +
    '@media(max-width:600px){.bp-xmas{font-size:10.5px;letter-spacing:.6px}.bp-xmas .bp-x-hide{display:none}}';
  document.head.appendChild(css);
  var bar = document.createElement('div');
  bar.className = 'bp-xmas';
  bar.setAttribute('role', 'note');
  bar.innerHTML = '<span>Open every day over Christmas &amp; January<span class="bp-x-hide"> — last-minute shoots welcome</span></span>' +
    '<a href="https://portal.bakerproduction.com/book">Book now</a>';
  var add = function () { document.body.insertBefore(bar, document.body.firstChild); };
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();
