/* Does the heavy work away from the page, so the page never freezes. The finished photos never leave the computer. */
importScripts("photo-engine.js?v=28", "photo-raw.js?v=28", "photo-lean.js?v=28", "photo-judge.js?v=28", "photo-twilight.js?v=28", "photo-leaves.js?v=28", "photo-spots.js?v=28");
function shrink(px, W, H) { /* exact area average, so the limits mean the same on every computer */
  var w = W >= H ? 1200 : Math.round(1200 * W / H), h = W >= H ? Math.round(1200 * H / W) : 1200, d = new Uint8Array(w * h * 3), sx = W / w, sy = H / h, row = new Float32Array(w * 3), line = new Float32Array(w * 3), x, y, k, j;
  for (y = 0; y < h; y++) { row.fill(0); var a = y * sy, b = a + sy, j1 = Math.min(H, Math.ceil(b - 1e-6));
    for (j = Math.floor(a); j < j1; j++) { line.fill(0); var o = j * W * 4;
      for (x = 0; x < w; x++) { var p = x * sx, q = p + sx, i1 = Math.min(W, Math.ceil(q - 1e-6)), r = 0, g = 0, l = 0; for (var i = Math.floor(p); i < i1; i++) { var t = Math.min(q, i + 1) - Math.max(p, i), z = o + i * 4; r += px[z] * t; g += px[z + 1] * t; l += px[z + 2] * t; } line[x * 3] = r / sx; line[x * 3 + 1] = g / sx; line[x * 3 + 2] = l / sx; }
      var wy = (Math.min(b, j + 1) - Math.max(a, j)) / sy; for (k = 0; k < w * 3; k++) row[k] += line[k] * wy; }
    for (k = 0; k < w * 3; k++) d[y * w * 3 + k] = Math.round(row[k]); }
  return { w: w, h: h, d: d }; }
/* exposure from the raw's own header: how much light, and whether the flash fired */
function light(buf) {
  var v = new DataView(buf); if (v.getUint16(0) !== 0x4949) return null;
  var ifd = function (o) { var r = {}, n = v.getUint16(o, true); for (var i = 0; i < n; i++) r[v.getUint16(o + 2 + i * 12, true)] = o + 10 + i * 12; return r; }, num = function (o) { o = v.getUint32(o, true); return v.getUint32(o, true) / Math.max(1, v.getUint32(o + 4, true)); };
  var x = ifd(v.getUint32(ifd(v.getUint32(4, true))[0x8769], true)); return { ev: num(x[0x829a]) * v.getUint16(x[0x8827], true) / Math.pow(num(x[0x829d]), 2), flash: !!(v.getUint16(x[0x9209], true) & 1) }; }
/* a raw is either a file the editor dropped in, or one Baker saved overnight ({ url, token, light }) */
function lightOf(b, rd) { return b.url ? b.light : light(rd.readAsArrayBuffer(b.slice(0, 400000))); }
async function open1200(b, rd) {
  if (!b.url) return PhotoRaw.read(rd.readAsArrayBuffer(b), 1200);
  for (var go = 0; ; go++) { try { var r = await fetch(b.url, { headers: { Authorization: "Bearer " + b.token } }); if (!r.ok) throw new Error("the saved raw did not load"); return await PhotoRaw.unpack(await r.arrayBuffer()); } catch (e) { if (go === 2) throw new Error("the saved raw did not load"); await new Promise(function (ok) { setTimeout(ok, 1000 * (go + 1)); }); } } }
function middle(rw) { var a = []; for (var i = 0; i < rw.ok.length; i += 13) if (rw.ok[i]) a.push(0.2126 * rw.d[i * 3] + 0.7152 * rw.d[i * 3 + 1] + 0.0722 * rw.d[i * 3 + 2]); return a.sort(function (p, q) { return p - q; })[a.length >> 1] || 0.001; }
/* inside rooms: the main frame is dark, so show the brighter frame from the same bracket, the one that comes out nearest to a normally lit room */
async function brighter(m, main, more, rd) {
  try {
    var base = lightOf(main, rd), mid = middle(m.rw), pick = null, far = 9; if (!base) return null;
    more.forEach(function (b) { var l = null; try { l = lightOf(b, rd); } catch (e) { } if (!l || l.flash !== base.flash || l.ev < base.ev * 1.5) return; var off = Math.abs(Math.log(Math.min(1, mid * l.ev / base.ev) / 0.24)); if (off < far) { far = off; pick = b; } });
    if (!pick || far >= Math.abs(Math.log(mid / 0.24))) return null;
    var R = await open1200(pick, rd), f = new Float32Array(R.d.length); for (var i = 0; i < f.length; i++) f[i] = R.d[i] / 65535;
    return PhotoEngine.warp(f, R.w, R.h, 3, m.reg.M, m.w, m.h);
  } catch (e) { return null; } }
/* the camera shot, brightened to the level a finished photo should have (Jason, 31 Dec 2026), with only the lamp tint taken off.
   Inside, white walls and ceilings land where our standard wants them, whatever the edit did. One gain for the whole frame, for show only: nothing is scored on it. */
function mid(a) { a.sort(function (p, q) { return p - q; }); return a[a.length >> 1]; }
function level(m, rw, inside) {
  var n = m.w * m.h, a = [], all = [], i, Y, L; for (i = 0; i < n; i += 5) { if (!rw.ok[i] || !m.rw.ok[i]) continue; var o = i * 3; if (Math.max(rw.d[o], rw.d[o + 1], rw.d[o + 2]) > 0.9) continue; Y = 0.2126 * rw.d[o] + 0.7152 * rw.d[o + 1] + 0.0722 * rw.d[o + 2]; if (Y < 0.003) continue; L = m.fLab[o]; all.push(Y);
    if (inside ? L > 76 && L < 93 : L > 35 && L < 75) a.push(inside ? Y : (0.2126 * m.fl3[o] + 0.7152 * m.fl3[o + 1] + 0.0722 * m.fl3[o + 2]) / Y); }
  if (inside) { if (a.length < n / 5 * 0.05) { all.sort(function (p, q) { return p - q; }); a = all.length ? [all[Math.floor(all.length * 0.8)]] : [0.3]; } return Math.min(9, Math.max(0.85, 0.64 / mid(a))); }
  return a.length > 200 ? Math.min(6, Math.max(1.9, mid(a))) : 1.9; }
function shot(m, br, inside) {
  var n = m.w * m.h, s = [0, 0, 0], q = [0, 0, 0], c = 0, i, k, out = new Uint8ClampedArray(n * 4), rw = br || m.rw, gain = level(m, rw, inside);
  for (i = 0; i < n; i += 7) { if (!m.rw.ok[i]) continue; var L = m.fLab[i * 3], C = Math.hypot(m.fLab[i * 3 + 1], m.fLab[i * 3 + 2]), mx = Math.max(m.rw.d[i * 3], m.rw.d[i * 3 + 1], m.rw.d[i * 3 + 2]); if (L > 62 && L < 97 && C < 6 && mx < 0.9 && mx > 0.01) { c++; for (k = 0; k < 3; k++) { s[k] += m.fl3[i * 3 + k]; q[k] += m.rw.d[i * 3 + k]; } } }
  var g = [1, 1, 1]; if (c > n / 7 * 0.03) { g = [s[0] / q[0], s[1] / q[1], s[2] / q[2]]; var gm = g[1]; g = g.map(function (v) { return v / gm; }); }
  for (i = 0; i < n; i++) { var hot = Math.min(1, Math.max(0, (Math.max(rw.d[i * 3], rw.d[i * 3 + 1], rw.d[i * 3 + 2]) - 0.8) / 0.18)); /* blown areas stay white, not tinted */
    for (k = 0; k < 3; k++) { var v = Math.max(0, rw.d[i * 3 + k] * (g[k] + (1 - g[k]) * hot) * gain); v = v < 0.72 ? v : 0.72 + 0.28 * (1 - Math.exp(-(v - 0.72) / 0.28)); out[i * 4 + k] = 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); } out[i * 4 + 3] = 255; if (!rw.ok[i]) out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = 40; }
  return out; }
/* how light it really was outside, whatever the exposure: log scale, sunny day about 3, dusk below -4 */
function scene(m, raw, rd) { try { var l = lightOf(raw, rd); return l && !l.flash ? Math.log2(middle(m.rw) / l.ev) : null; } catch (e) { return null; } }
self.onmessage = async function (ev) {
  var d = ev.data, note = null;
  try {
    var F = shrink(new Uint8ClampedArray(d.px), d.W, d.H), best = null, used = 0, qual = function (m) { return m && m.reg ? m.reg.n * m.reg.share : 0; };
    var L = new Float32Array(F.w * F.h); for (var i = 0; i < L.length; i++) L[i] = (F.d[i * 3] * 0.3 + F.d[i * 3 + 1] * 0.59 + F.d[i * 3 + 2] * 0.11) / 2.55;
    var rd = new FileReaderSync(), rs = d.raws || []; for (var k = 0; k < rs.length && qual(best) <= 40; k++) { var R; try { R = await open1200(rs[k], rd); } catch (e) { note = note || e.message; continue; } var t = PhotoEngine.measure(F, R, d.hint || null); if (!best || qual(t) > qual(best) * 1.2) { best = t; used = k; } }
    var m = best || PhotoEngine.measure(F, null, null); m.kind = d.kind;
    var ln = PhotoLean.lean(L, F.w, F.h), sc = m.rw && rs[used] ? scene(m, rs[used], rd) : null, j = d.twilight ? PhotoTwilight.judge(m, ln, sc) : null; if (!j) j = PhotoSpots.add(PhotoLeaves.add(PhotoJudge.judge(m, ln), m, PhotoEngine.blur), m, PhotoEngine.blur);
    if (!d.twilight && (sc != null ? sc < -4 : true)) { var ts = PhotoTwilight.sky(m); j.looksTwilight = sc != null ? ts.is && ts.pink > 0.02 : PhotoTwilight.duskLook(m, ts); j.duskSure = sc != null; }
    var ok = j.hasRaw && m.rw, br = ok && j.inside && (d.more || []).length ? await brighter(m, d.raws[used], d.more, rd) : null, px = ok ? shot(m, br, j.inside) : null;
    self.postMessage({ id: d.id, w: m.w, h: m.h, gx: m.gx, gy: m.gy, judge: j, hint: qual(m) > 40 ? m.reg.M : null, q: qual(m), frame: used, bright: !!br, note: note, rawGiven: !!(d.raws && d.raws.length), shot: px ? px.buffer : null }, px ? [px.buffer] : []);
  } catch (e) { self.postMessage({ id: d.id, error: String(e && e.message || e) }); }
};
