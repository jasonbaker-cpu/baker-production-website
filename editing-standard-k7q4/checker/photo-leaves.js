/* Leaves spoiled by a sky swap: places where the camera shot has dark leaves against the sky, but the finished photo shows plain sky
   (cut off), often with pale grey ghosts beside them. Only looks at a clear blue day sky, and only close to green leaves. */
(function (root) {
  "use strict";
  var LIM = { cut: 60, stops: 0.8, minSky: 0.04 };
  function find(m, blur) {
    if (!m.rw || !m.fLab) return null;
    var w = m.w, h = m.h, n = w * h, f = m.fLab, P = m.rw.d, ok = m.rw.ok, s = new Uint8Array(n), st = [], i, x, y;
    function sky(i) { return f[i * 3] > 60 && f[i * 3 + 2] < 6 && f[i * 3 + 1] < 8 && f[i * 3 + 1] > -12; }
    function go(j, i) { if (j >= 0 && j < n && !s[j] && sky(j) && (i < 0 || Math.abs(f[j * 3] - f[i * 3]) < 9)) { s[j] = 1; st.push(j); } }
    for (x = 0; x < w; x++) for (y = 0; y < 4; y++) go(y * w + x, -1);
    while (st.length) { i = st.pop(); x = i % w; if (x) go(i - 1, i); if (x < w - 1) go(i + 1, i); go(i - w, i); go(i + w, i); }
    var c = 0, bs = []; for (i = 0; i < n; i++) { c += s[i]; if (s[i] && i % 31 === 0) bs.push(f[i * 3 + 2]); }
    bs.sort(function (a, b) { return a - b; }); if (c < n * LIM.minSky || bs[bs.length >> 2] > -5) return null;
    var Y = new Float32Array(n), a0 = new Float32Array(n), a1 = new Float32Array(n), a2 = new Float32Array(n), gr = new Float32Array(n);
    for (i = 0; i < n; i++) { Y[i] = Math.log2(Math.max(1e-4, 0.2126 * P[i * 3] + 0.7152 * P[i * 3 + 1] + 0.0722 * P[i * 3 + 2])); if (s[i] && ok[i]) { a0[i] = 1; a1[i] = Y[i]; a2[i] = f[i * 3]; }
      var C = Math.sqrt(f[i * 3 + 1] * f[i * 3 + 1] + f[i * 3 + 2] * f[i * 3 + 2]), hu = Math.atan2(f[i * 3 + 2], f[i * 3 + 1]); if (C > 12 && hu > 1.4 && hu < 2.7) gr[i] = 1; }
    var b0 = blur(a0, w, h, 14), b1 = blur(a1, w, h, 14), b2 = blur(a2, w, h, 14), g = blur(gr, w, h, 5), B = new Uint8Array(n);
    for (i = 0; i < n; i++) if (ok[i] && b0[i] >= 0.12 && g[i] >= 0.04 && Y[i] <= b1[i] / b0[i] - LIM.stops && f[i * 3 + 2] < -4 && f[i * 3] >= b2[i] / b0[i] - 5) B[i] = 1;
    var xs = [], ys = [], k = 0; for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { i = y * w + x; if (B[i] && B[i - 1] && B[i + 1] && B[i - w] && B[i + w]) { k++; xs.push(x); ys.push(y); } }
    if (!k) return { n: 0 };
    var num = function (a, b) { return a - b; }, q = function (v, t) { return v[Math.floor((v.length - 1) * t)]; }; xs.sort(num); ys.sort(num);
    return { n: k, box: [Math.floor(q(xs, 0.1) / m.ts), Math.floor(q(ys, 0.1) / m.ts), Math.ceil(q(xs, 0.9) / m.ts) + 1, Math.ceil(q(ys, 0.9) / m.ts) + 1] };
  }
  /* always a question, never a fault: only a few photos with this problem have been tested so far */
  function add(J, m, blur) {
    if (J.inside || m.dusk) return J; var r = find(m, blur); if (!r || r.n < LIM.cut) return J;
    J.marks.push({ kind: "ghost", n: 30, box: r.box, fix: false, cost: 0, t: "Leaves against the sky may be cut off or turned into grey ghosts. Zoom in on the tree edge, and mask the sky again if it looks wrong." }); return J;
  }
  root.PhotoLeaves = { find: find, add: add, LIM: LIM };
})(typeof self !== "undefined" ? self : globalThis);
