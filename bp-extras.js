/* Baker Production — site-wide extras: Google Ads tag and click conversions.
   Loaded on every public page. */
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
})();
