/* Does the heavy work away from the page, so the page never freezes. Nothing leaves the computer. */
importScripts("photo-engine.js?v=5", "photo-raw.js?v=5", "photo-lean.js?v=5", "photo-judge.js?v=5");
function shrink(px, W, H) { /* exact area average, so the limits mean the same on every computer */
  var w = W >= H ? 1200 : Math.round(1200 * W / H), h = W >= H ? Math.round(1200 * H / W) : 1200, d = new Uint8Array(w * h * 3), sx = W / w, sy = H / h, row = new Float32Array(w * 3), line = new Float32Array(w * 3), x, y, k, j;
  for (y = 0; y < h; y++) { row.fill(0); var a = y * sy, b = a + sy, j1 = Math.min(H, Math.ceil(b - 1e-6));
    for (j = Math.floor(a); j < j1; j++) { line.fill(0); var o = j * W * 4;
      for (x = 0; x < w; x++) { var p = x * sx, q = p + sx, i1 = Math.min(W, Math.ceil(q - 1e-6)), r = 0, g = 0, l = 0; for (var i = Math.floor(p); i < i1; i++) { var t = Math.min(q, i + 1) - Math.max(p, i), z = o + i * 4; r += px[z] * t; g += px[z + 1] * t; l += px[z + 2] * t; } line[x * 3] = r / sx; line[x * 3 + 1] = g / sx; line[x * 3 + 2] = l / sx; }
      var wy = (Math.min(b, j + 1) - Math.max(a, j)) / sy; for (k = 0; k < w * 3; k++) row[k] += line[k] * wy; }
    for (k = 0; k < w * 3; k++) d[y * w * 3 + k] = Math.round(row[k]); }
  return { w: w, h: h, d: d }; }
/* the camera shot as the camera shows it: its own exposure, only the lamp tint taken off. Never brightened to match the edit. */
function shot(m) {
  var n = m.w * m.h, s = [0, 0, 0], q = [0, 0, 0], c = 0, i, k, out = new Uint8ClampedArray(n * 4);
  for (i = 0; i < n; i += 7) { if (!m.rw.ok[i]) continue; var L = m.fLab[i * 3], C = Math.hypot(m.fLab[i * 3 + 1], m.fLab[i * 3 + 2]), mx = Math.max(m.rw.d[i * 3], m.rw.d[i * 3 + 1], m.rw.d[i * 3 + 2]); if (L > 62 && L < 97 && C < 6 && mx < 0.9 && mx > 0.01) { c++; for (k = 0; k < 3; k++) { s[k] += m.fl3[i * 3 + k]; q[k] += m.rw.d[i * 3 + k]; } } }
  var g = [1, 1, 1]; if (c > n / 7 * 0.03) { g = [s[0] / q[0], s[1] / q[1], s[2] / q[2]]; var gm = g[1]; g = g.map(function (v) { return v / gm; }); }
  for (i = 0; i < n; i++) { for (k = 0; k < 3; k++) { var v = Math.max(0, m.rw.d[i * 3 + k] * g[k] * 1.9); v = v < 0.6 ? v : 0.6 + 0.4 * (1 - Math.exp(-(v - 0.6) / 0.4)); out[i * 4 + k] = 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); } out[i * 4 + 3] = 255; if (!m.rw.ok[i]) out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = 40; }
  return out; }
self.onmessage = function (ev) {
  var d = ev.data, note = null;
  try {
    var F = shrink(new Uint8ClampedArray(d.px), d.W, d.H), best = null, used = 0, qual = function (m) { return m && m.reg ? m.reg.n * m.reg.share : 0; };
    var L = new Float32Array(F.w * F.h); for (var i = 0; i < L.length; i++) L[i] = (F.d[i * 3] * 0.3 + F.d[i * 3 + 1] * 0.59 + F.d[i * 3 + 2] * 0.11) / 2.55;
    var rd = new FileReaderSync(); (d.raws || []).some(function (b, k) { var R; try { R = PhotoRaw.read(rd.readAsArrayBuffer(b), 1200); } catch (e) { note = note || e.message; return false; } var m = PhotoEngine.measure(F, R, d.hint || null); if (!best || qual(m) > qual(best) * 1.2) { best = m; used = k; } return qual(best) > 40; });
    var m = best || PhotoEngine.measure(F, null, null); m.kind = d.kind;
    var j = PhotoJudge.judge(m, PhotoLean.lean(L, F.w, F.h)), ok = j.hasRaw && m.rw, px = ok ? shot(m) : null;
    self.postMessage({ id: d.id, w: m.w, h: m.h, gx: m.gx, gy: m.gy, judge: j, hint: qual(m) > 60 ? m.reg.M : null, q: qual(m), frame: used, note: note, rawGiven: !!(d.raws && d.raws.length), shot: px ? px.buffer : null }, px ? [px.buffer] : []);
  } catch (e) { self.postMessage({ id: d.id, error: String(e && e.message || e) }); }
};
