/* Two small faults the area by area numbers can't see.
   Smudge: a soft blue or purple patch on a plain pale wall that is not in the camera shot.
   Rainbow: pink or purple right beside green or teal on something seen through a window, such as a roof.
   Both are only ever a question: each limit was set from one real case, 1 Jan 2027, and marks nothing else in 22 sets of saved photos.
   Stripes: strong colours that cancel out to grey across a patch of window, as blue and orange bands do, where a fence or screen has clashed with the camera (2 Jan 2027, also from one real case).
   Zooms: the places an editor should look at close up, because nothing here can judge them. */
(function (root) {
  "use strict";
  var LIM = { smudge: 4, cool: -2.5, wall: 1500, rainbow: 0.075, stripes: 0.6 };
  function smudge(m, blur) {
    if (!m.rw || !m.fLab) return null;
    var w = m.w, h = m.h, n = w * h, f = m.fLab, P = m.rw.d, ok = m.rw.ok, i, x, y, k, L = new Float32Array(n), d = new Float32Array(n);
    for (i = 0; i < n; i++) L[i] = f[i * 3];
    var Ls = blur(L, w, h, 2); for (i = 0; i < n; i++) d[i] = Math.abs(L[i] - Ls[i]); d = blur(d, w, h, 3);
    /* a third of the size is plenty for a soft patch. A wall = one joined up, smooth, pale area */
    var W = (w / 3) | 0, H = (h / 3) | 0, N = W * H, on = new Uint8Array(N), lg = function (a, b) { return Math.log(Math.max(1e-4, a) / Math.max(1e-4, b)); }, V = [0, 1, 2, 3].map(function () { return new Float32Array(N); });
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var good = 0, e = [0, 0, 0], r = [0, 0, 0]; for (var v = 0; v < 3; v++) for (var u = 0; u < 3; u++) { i = (y * 3 + v) * w + x * 3 + u; var C = Math.sqrt(f[i * 3 + 1] * f[i * 3 + 1] + f[i * 3 + 2] * f[i * 3 + 2]), hi = Math.max(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), lo = Math.min(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); if (ok[i] && L[i] > 65 && L[i] < 97 && C < 14 && d[i] < 0.9 && hi < 0.7 && lo > 0.003) good++; for (k = 0; k < 3; k++) { e[k] += m.fl3[i * 3 + k]; r[k] += P[i * 3 + k]; } }
      i = y * W + x; if (good === 9) { on[i] = 1; V[0][i] = lg(e[2], e[1]); V[1][i] = lg(r[2], r[1]); V[2][i] = lg(e[0], e[1]); V[3][i] = lg(r[0], r[1]); } }
    var seen = new Uint8Array(N), best = null;
    for (var s = 0; s < N; s++) { if (!on[s] || seen[s]) continue; var st = [s], g = []; seen[s] = 1;
      while (st.length) { i = st.pop(); g.push(i); x = i % W; [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W].forEach(function (j) { if (j >= 0 && j < N && on[j] && !seen[j]) { seen[j] = 1; st.push(j); } }); }
      if (g.length < 1200) continue;
      var K = new Float32Array(N); g.forEach(function (j) { K[j] = 1; }); var n1 = blur(K, W, H, 2), n2 = blur(K, W, H, 14), S = V.map(function (a) { var t = new Float32Array(N); g.forEach(function (j) { t[j] = a[j]; }); return [blur(t, W, H, 2), blur(t, W, H, 14)]; }), z = new Float32Array(N), top = 0, at = 0;
      g.forEach(function (j) { if (n1[j] < 0.6 || n2[j] < 0.3) return; var q = S.map(function (o) { return o[0][j] / n1[j] - o[1][j] / n2[j]; }); z[j] = 100 * (Math.sqrt((q[0] - q[1]) * (q[0] - q[1]) + (q[2] - q[3]) * (q[2] - q[3])) - Math.sqrt(q[1] * q[1] + q[3] * q[3])); if (z[j] > top) { top = z[j]; at = j; } });
      var at3 = (((at / W) | 0) * 3 * w + (at % W) * 3) * 3, mb = g.map(function (j) { return f[(((j / W) | 0) * 3 * w + (j % W) * 3) * 3 + 2]; }).sort(function (p, q) { return p - q; })[g.length >> 1];
      /* blue on a wall that is not blue itself. Warm patches are lamp light and timber, and a blue "wall" is sky */
      if (top && f[at3 + 2] < LIM.cool && mb > LIM.cool && (!best || top > best.x)) { best = blob(z, W, H, at, top, top * 0.5); best.px = best.px.map(function (c) { return c * 3; }); best.c = [f[(((at / W) | 0) * 3 * w + (at % W) * 3) * 3 + 1], f[(((at / W) | 0) * 3 * w + (at % W) * 3) * 3 + 2]]; best.wall = g.length; } }
    return best; }
  function blob(v, w, h, at, best, lim) { /* size and box of the patch round the strongest point */
    if (!best) return { x: 0, n: 0 }; var s = new Uint8Array(w * h), st = [at], c = 0, x0 = w, y0 = h, x1 = 0, y1 = 0; s[at] = 1;
    while (st.length) { var i = st.pop(), x = i % w, y = (i / w) | 0; c++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w].forEach(function (j) { if (j >= 0 && j < v.length && !s[j] && v[j] > lim) { s[j] = 1; st.push(j); } }); }
    return { x: best, n: c, px: [x0, y0, x1, y1] }; }
  function rainbow(m, blur) {
    var w = m.w, h = m.h, n = w * h, f = m.fLab, a = new Float32Array(n), b = new Float32Array(n), i, p = new Float32Array(n), t = new Float32Array(n);
    /* only views through a window, which are burnt out in the main camera shot: curtains, rugs and toys can really be these colours */
    var hot = null; if (m.rw) { hot = new Float32Array(n); for (i = 0; i < n; i++) hot[i] = Math.max(m.rw.d[i * 3], m.rw.d[i * 3 + 1], m.rw.d[i * 3 + 2]) > 0.9 ? 1 : 0; hot = blur(hot, w, h, 4); for (i = 0; i < n; i++) hot[i] = hot[i] > 0.5 ? 1 : 0; }
    for (i = 0; i < n; i++) { a[i] = f[i * 3 + 1]; b[i] = f[i * 3 + 2]; } a = blur(a, w, h, 1); b = blur(b, w, h, 1);
    for (i = 0; i < n; i++) { var C = Math.sqrt(a[i] * a[i] + b[i] * b[i]), L = f[i * 3], u = Math.atan2(b[i], a[i]) * 57.2958; if (u < 0) u += 360; if (C < 6 || C > 40 || L < 30 || L > 93 || (hot && !hot[i])) continue; if (u > 285 && u < 350) p[i] = 1; else if (u > 150 && u < 225) t[i] = 1; }
    p = blur(p, w, h, 14); t = blur(t, w, h, 14); var best = 0, at = 0; for (i = 0; i < n; i++) { var z = Math.min(p[i], t[i]); if (z > best) { best = z; at = i; } p[i] = z; }
    return blob(p, w, h, at, best, best * 0.5); }
  /* a window is where the edit was pulled down much more than the room was, on something bright in the camera shot */
  function pulled(m) {
    var n = m.w * m.h, f = m.fLab, a = new Float32Array(n), g = [], e = [], i, Y = function (d, i) { return Math.max(1e-4, d[i * 3] * 0.21 + d[i * 3 + 1] * 0.72 + d[i * 3 + 2] * 0.07); }, mid = function (v) { v.sort(function (p, q) { return p - q; }); return v[v.length >> 1]; };
    for (i = 0; i < n; i += 41) if (m.rw.ok[i]) { g.push(Y(m.fl3, i) / Y(m.rw.d, i)); e.push(Y(m.rw.d, i)); } if (!g.length) return null; g = mid(g); e = mid(e);
    for (i = 0; i < n; i++) { var c = Math.sqrt(f[i * 3 + 1] * f[i * 3 + 1] + f[i * 3 + 2] * f[i * 3 + 2]), r = Y(m.rw.d, i); if (m.rw.ok[i] && r > 0.9 * e && r * g > 2.2 * Y(m.fl3, i) && (f[i * 3] < 80 || c > 8)) a[i] = 1; }
    return a; }
  function stripes(m, blur) {
    var w = m.w, h = m.h, n = w * h, f = m.fLab, a = new Float32Array(n), b = new Float32Array(n), C = new Float32Array(n), o = new Float32Array(n), u = new Float32Array(n), i, q = m.rw && pulled(m); if (!q) return { x: 0, n: 0 };
    for (i = 0; i < n; i++) { a[i] = f[i * 3 + 1]; b[i] = f[i * 3 + 2]; C[i] = Math.sqrt(a[i] * a[i] + b[i] * b[i]); if (C[i] < 8) continue; var t = Math.atan2(b[i], a[i]) * 57.2958; if (t < 0) t += 360; if (t > 40 && t < 100) o[i] = 1; else if (t > 225 && t < 290) u[i] = 1; }
    q = blur(q, w, h, 10); C = blur(C, w, h, 7); a = blur(a, w, h, 7); b = blur(b, w, h, 7); o = blur(o, w, h, 7); u = blur(u, w, h, 7);
    for (i = 0; i < n; i++) C[i] = q[i] > 0.4 && C[i] > 11 && Math.min(o[i], u[i]) > 0.2 && Math.sqrt(a[i] * a[i] + b[i] * b[i]) < 0.35 * C[i] ? 1 : 0; C = blur(C, w, h, 17);
    var best = 0, at = 0; for (i = 0; i < n; i++) if (C[i] > best) { best = C[i]; at = i; } return blob(C, w, h, at, best, best * 0.5); }
  /* joined up areas of a yes or no map, biggest first, as boxes */
  function parts(on, w, h, min) {
    var seen = new Uint8Array(w * h), o = []; for (var s = 0; s < on.length; s++) { if (!on[s] || seen[s]) continue; var st = [s], c = 0, x0 = w, y0 = h, x1 = 0, y1 = 0; seen[s] = 1;
      while (st.length) { var i = st.pop(), x = i % w, y = (i / w) | 0; c++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (x && on[i - 1] && !seen[i - 1]) { seen[i - 1] = 1; st.push(i - 1); } if (x < w - 1 && on[i + 1] && !seen[i + 1]) { seen[i + 1] = 1; st.push(i + 1); } if (y && on[i - w] && !seen[i - w]) { seen[i - w] = 1; st.push(i - w); } if (y < h - 1 && on[i + w] && !seen[i + w]) { seen[i + w] = 1; st.push(i + w); } }
      if (c >= min) o.push({ c: c, x0: x0, y0: y0, x1: x1, y1: y1 }); }
    return o.sort(function (p, q) { return q.c - p.c; }); }
  /* where to look close up: every window inside; the whole sky, then two spots where leaves meet it, outside */
  function zooms(m, blur, inside) {
    var w = m.w, h = m.h, n = w * h, f = m.fLab, a = new Float32Array(n), b = new Float32Array(n), i, o = [], R = 75, x, y; if (!f) return o;
    var cut = function (k, p, pad, down) { var X = Math.max(0, p.x0 - pad), Y = Math.max(0, p.y0 - pad), X1 = Math.min(w, p.x1 + pad), Y1 = Math.min(h, p.y1 + (down || pad)); return { k: k, x: X / w, y: Y / h, w: (X1 - X) / w, h: (Y1 - Y) / h }; };
    if (inside) { if (!m.rw) return o;
      a = pulled(m); if (!a) return o;
      a = blur(a, w, h, 6); for (i = 0; i < n; i++) a[i] = a[i] > 0.3 ? 1 : 0;
      return parts(a, w, h, n * 0.004).slice(0, 5).map(function (p) { return cut("view", p, 12); }); }
    for (i = 0; i < n; i++) { var L = f[i * 3], A = f[i * 3 + 1], B = f[i * 3 + 2]; if (L > 60 && B < -3 && A < 8) a[i] = 1; else if (L < 62 && B > 6 && A < 6) b[i] = 1; }
    var sky = blur(a, w, h, 4); for (i = 0; i < n; i++) sky[i] = sky[i] > 0.5 && i < n * 0.75 ? 1 : 0;
    var P = parts(sky, w, h, n * 0.015).filter(function (p) { return p.y0 < h * 0.3; }).slice(0, 2); P.forEach(function (p) { o.push(cut("leaf", p, 12, 30)); });
    a = blur(a, w, h, 3); b = blur(b, w, h, 3); for (i = 0; i < n; i++) a[i] = Math.min(a[i], b[i]) > 0.15 ? 1 : 0; a = blur(a, w, h, 25);
    for (var k = 0, z = []; k < 2; k++) { var top = 0.12, at = -1; for (y = R; y < h - R; y += 3) for (x = R; x < w - R; x += 3) { i = y * w + x; if (a[i] > top && !z.some(function (q) { return Math.abs(q.x - x) < R * 2 && Math.abs(q.y - y) < R * 2; })) { top = a[i]; at = i; } } if (at < 0) break; z.push({ x: at % w, y: (at / w) | 0 }); }
    return o.concat(z.map(function (q) { return { k: "leaf", x: (q.x - R) / w, y: (q.y - R) / h, w: R * 2 / w, h: R * 2 / h }; })); }
  function add(J, m, blur) {
    J.zooms = zooms(m, blur, J.inside); if (!J.hasRaw || !J.inside || !m.rw) return J;
    var put = function (kind, r, t) { J.marks.push({ kind: kind, n: 5, box: [Math.max(0, Math.floor(r.px[0] / m.ts) - 1), Math.max(0, Math.floor(r.px[1] / m.ts) - 1), Math.min(m.gx, Math.ceil(r.px[2] / m.ts) + 1), Math.min(m.gy, Math.ceil(r.px[3] / m.ts) + 1)], fix: false, cost: 0, t: t }); };
    var s = smudge(m, blur), b = rainbow(m, blur), v = stripes(m, blur);
    if (s && s.x >= LIM.smudge) put("smudge", s, "There may be a blue smudge on this wall that is not in the camera shot. Zoom in, and make it the same colour as the wall around it.");
    if (b.x >= LIM.rainbow) put("rainbow", b, "Rainbow colours through the window: purple beside green. A roof or wall should be one plain colour. Zoom in and take the extra colour out.");
    if (v.x >= LIM.stripes) put("stripes", v, "Blue and orange stripes here that are not real. They come from the camera and a fence or screen. Take the colour out so it is one plain colour.");
    return J; }
  root.PhotoSpots = { stripes: stripes, add: add, zooms: zooms, smudge: smudge, rainbow: rainbow, LIM: LIM };
})(typeof self !== "undefined" ? self : globalThis);
