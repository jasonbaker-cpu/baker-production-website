/* Runs the heavy maths off the page so the editor stays responsive. */
importScripts('rf-core.js?v=1');
self.onmessage = function (e) {
  const m = e.data;
  try {
    if (m.type === 'fix') {
      let img = new Uint8ClampedArray(m.img);
      const rem = new Uint8Array(m.rem), haze = new Uint8Array(m.haze);
      let anyR = false, anyH = false;
      for (let i = 0; i < rem.length; i++) { if (rem[i]) anyR = true; if (haze[i]) anyH = true; if (anyR && anyH) break; }
      if (anyH) { self.postMessage({ type: 'progress', p: 0.02, label: 'Lifting the glass haze' }); img = RF.liftHaze(img, m.w, m.h, haze, anyR ? rem : null, m.strength); }
      if (anyR) img = RF.fill(img, m.w, m.h, rem, { grain: 3, progress: function (p) { self.postMessage({ type: 'progress', p: 0.05 + 0.95 * p, label: 'Rebuilding the background' }); } });
      self.postMessage({ type: 'done', img: img.buffer, x: m.x, y: m.y, w: m.w, h: m.h }, [img.buffer]);
    } else if (m.type === 'detect') {
      const img = new Uint8ClampedArray(m.img);
      const mask = RF.detectGlare(img, m.w, m.h, { x: m.bx, y: m.by, w: m.bw, h: m.bh }, m.sens);
      self.postMessage({ type: 'detected', mask: mask.buffer, x: m.x, y: m.y, w: m.w, h: m.h }, [mask.buffer]);
    }
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err && err.message || err) });
  }
};
