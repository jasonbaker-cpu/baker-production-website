/* Baker photo engine: compares one finished photo with its camera raw, area by area.
   Pure maths on pixel arrays, no page code, so the same file runs in the web checker and in Node tests.
   F = finished photo  {w,h,d:Uint8 RGB sRGB}.   R = raw {w,h,d:Uint16 RGB linear}, camera white balance. */
(function (root) {
  "use strict";
  var LIN = new Float32Array(256); for (var i0 = 0; i0 < 256; i0++) { var v0 = i0 / 255; LIN[i0] = v0 <= 0.04045 ? v0 / 12.92 : Math.pow((v0 + 0.055) / 1.055, 2.4); }
  function fl(t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; }
  function lab(r, g, b, o, k) { /* linear in */
    var x = fl((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = fl(0.2126 * r + 0.7152 * g + 0.0722 * b), z = fl((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
    o[k] = 116 * y - 16; o[k + 1] = 500 * (x - y); o[k + 2] = 200 * (y - z);
  }
  function med(a) { if (!a.length) return null; a = Array.prototype.slice.call(a).sort(function (x, y) { return x - y; }); return a[a.length >> 1]; }
  /* area average resize, c channels, float out */
  function resize(s, w, h, c, W, H) {
    var tmp = new Float32Array(W * h * c), out = new Float32Array(W * H * c), x, y, k, i;
    function pass(src, n, N, lines, stride, lstride, dst, dstride, dl) {
      var sc = n / N;
      for (var j = 0; j < N; j++) { var a = j * sc, b = a + sc; if (sc < 1) { var m = (j + 0.5) * sc - 0.5, i1 = Math.max(0, Math.floor(m)), i2 = Math.min(n - 1, i1 + 1), t = Math.min(1, Math.max(0, m - i1)); for (var l = 0; l < lines; l++) for (k = 0; k < c; k++) dst[l * dl + j * dstride + k] = src[l * lstride + i1 * stride + k] * (1 - t) + src[l * lstride + i2 * stride + k] * t; continue; }
        var s0 = Math.floor(a), s1 = Math.min(n, Math.ceil(b - 1e-6));
        for (i = s0; i < s1; i++) { var wt = (Math.min(b, i + 1) - Math.max(a, i)) / sc; for (var l2 = 0; l2 < lines; l2++) for (k = 0; k < c; k++) dst[l2 * dl + j * dstride + k] += src[l2 * lstride + i * stride + k] * wt; } }
    }
    pass(s, w, W, h, c, w * c, tmp, c, W * c); pass(tmp, h, H, W, W * c, c, out, W * c, c); return out;
  }
  function blur(a, w, h, r) { /* 3 box passes on one channel */
    var b = new Float32Array(a), t = new Float32Array(w * h), p, x, y, s;
    for (p = 0; p < 3; p++) {
      for (y = 0; y < h; y++) { s = 0; var o = y * w; for (x = -r; x <= r; x++) s += b[o + Math.min(w - 1, Math.max(0, x))]; for (x = 0; x < w; x++) { t[o + x] = s / (2 * r + 1); s += b[o + Math.min(w - 1, x + r + 1)] - b[o + Math.max(0, x - r)]; } }
      for (x = 0; x < w; x++) { s = 0; for (y = -r; y <= r; y++) s += t[Math.min(h - 1, Math.max(0, y)) * w + x]; for (y = 0; y < h; y++) { b[y * w + x] = s / (2 * r + 1); s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
    }
    return b;
  }
  /* ---- line the raw up with the edit (lens correction, straightening and crop all move things) ---- */
  function basis(x, y, n) { return n === 3 ? [1, x, y] : n === 6 ? [1, x, y, x * x, x * y, y * y] : [1, x, y, x * x, x * y, y * y, x * x * x, x * x * y, x * y * y, y * y * y]; }
  function lsq(pts, n) { var A = [], bx = [], by = [], i, j, k; for (i = 0; i < n; i++) { A.push(new Float64Array(n)); bx.push(0); by.push(0); }
    pts.forEach(function (p) { var b = basis(p[0], p[1], n), w = p[4] == null ? 1 : p[4]; for (i = 0; i < n; i++) { bx[i] += w * b[i] * p[2]; by[i] += w * b[i] * p[3]; for (j = 0; j < n; j++) A[i][j] += w * b[i] * b[j]; } });
    for (i = 0; i < n; i++) A[i][i] += 1e-6 * pts.length;
    for (i = 0; i < n; i++) { var m = i; for (j = i + 1; j < n; j++) if (Math.abs(A[j][i]) > Math.abs(A[m][i])) m = j; var t = A[i]; A[i] = A[m]; A[m] = t; t = bx[i]; bx[i] = bx[m]; bx[m] = t; t = by[i]; by[i] = by[m]; by[m] = t; if (Math.abs(A[i][i]) < 1e-12) return null;
      for (j = 0; j < n; j++) if (j !== i) { var f = A[j][i] / A[i][i]; for (k = i; k < n; k++) A[j][k] -= f * A[i][k]; bx[j] -= f * bx[i]; by[j] -= f * by[i]; } }
    return { n: n, x: bx.map(function (v, q) { return v / A[q][q]; }), y: by.map(function (v, q) { return v / A[q][q]; }) }; }
  function ap(M, x, y) { if (M.pre) { var z = ap(M.pre, x, y); return ap(M.base, z[0], z[1]); } var b = basis(x, y, M.n), u = 0, v = 0; for (var i = 0; i < M.n; i++) { u += M.x[i] * b[i]; v += M.y[i] * b[i]; } return [u, v]; }
  function match(A, B, w, h, M, gx, gy, ps, sr, at) { /* M maps unit coords of A to unit coords of B; returns [x,y,X,Y,score] */
    var out = [], hp = ps >> 1, N = ps * ps, pa = new Float32Array(N);
    for (var j = 0; j < (at ? 1 : gy); j++) for (var i = 0; i < (at ? at.length : gx); i++) {
      var cx = at ? Math.round(at[i][0] * w) : Math.round((i + 0.5) / gx * w), cy = at ? Math.round(at[i][1] * h) : Math.round((j + 0.5) / gy * h); cx = Math.min(w - hp - 1, Math.max(hp, cx)); cy = Math.min(h - hp - 1, Math.max(hp, cy));
      var s = 0, s2 = 0, k = 0, x, y; for (y = -hp; y <= hp; y++) for (x = -hp; x <= hp; x++) { var v = A[(cy + y) * w + cx + x]; pa[k++] = v; s += v; s2 += v * v; }
      var ma = s / N, sa = Math.sqrt(Math.max(0, s2 / N - ma * ma)); if (sa < 2.5) continue;
      var q = ap(M, (cx + 0.5) / w - 0.5, (cy + 0.5) / h - 0.5), ox = Math.round((q[0] + 0.5) * w - 0.5), oy = Math.round((q[1] + 0.5) * h - 0.5), best = -2, bx = 0, by = 0;
      for (var dy = -sr; dy <= sr; dy++) for (var dx = -sr; dx <= sr; dx++) { var X = ox + dx, Y = oy + dy; if (X < hp || Y < hp || X >= w - hp || Y >= h - hp) continue;
        var t = 0, t2 = 0, c = 0; k = 0; for (y = -hp; y <= hp; y++) { var o = (Y + y) * w + X - hp; for (x = 0; x < ps; x++) { var z = B[o + x]; t += z; t2 += z * z; c += z * pa[k++]; } }
        var mb = t / N, sb = Math.sqrt(Math.max(0, t2 / N - mb * mb)); if (sb < 1) continue; var r = (c / N - ma * mb) / (sa * sb); if (r > best) { best = r; bx = X; by = Y; } }
      if (best > 0.55) out.push([(cx + 0.5) / w - 0.5, (cy + 0.5) / h - 0.5, (bx + 0.5) / w - 0.5, (by + 0.5) / h - 0.5, best]);
    } return out; }
  function robust(pts, n, tol, M) { var e = function (m, p) { var q = ap(m, p[0], p[1]); return Math.hypot(q[0] - p[2], q[1] - p[3]); };
    if (!M) { var bestN = -1, rnd = 7; for (var it = 0; it < 400; it++) { var s = []; for (var k = 0; k < 4; k++) { rnd = (rnd * 16807) % 2147483647; s.push(pts[rnd % pts.length]); } var m = lsq(s, 3); if (!m) continue; var sc = Math.abs(m.x[1] * m.y[2] - m.x[2] * m.y[1]); if (sc < 0.55 || sc > 1.3) continue; var c = 0; pts.forEach(function (p) { if (e(m, p) < tol * 2) c++; }); if (c > bestN) { bestN = c; M = m; } } if (!M) return null; }
    var inl = pts; for (var r = 0; r < 6; r++) { inl = pts.filter(function (p) { return e(M, p) < tol * (r < 2 ? 2 : 1); }); var nn = inl.length > n * 3 ? n : inl.length > 20 ? 6 : 3; if (inl.length < 6) return null; M = lsq(inl, nn) || M; }
    return { M: M, inl: inl, share: inl.length / pts.length }; }
  /* corners of the photo (door frames, cornices, switches), for plain rooms where a regular grid lands on bare wall */
  function corners(A, w, h, max) {
    var n = w * h, xx = new Float32Array(n), yy = new Float32Array(n), xy = new Float32Array(n), i, x, y;
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) { i = y * w + x; var u = (A[i + 1] - A[i - 1]) / 2, v = (A[i + w] - A[i - w]) / 2, m = Math.sqrt(u * u + v * v), k = m > 6 ? 6 / m : 1; u *= k; v *= k; xx[i] = u * u; yy[i] = v * v; xy[i] = u * v; }
    xx = blur(xx, w, h, 4); yy = blur(yy, w, h, 4); xy = blur(xy, w, h, 4); var c = [];
    for (y = 13; y < h - 13; y += 2) for (x = 13; x < w - 13; x += 2) { i = y * w + x; var tr = (xx[i] + yy[i]) / 2, s = tr - Math.sqrt(Math.max(0, (xx[i] - yy[i]) * (xx[i] - yy[i]) / 4 + xy[i] * xy[i])); if (s > 0.02) c.push([x, y, s]); }
    c.sort(function (p, q) { return q[2] - p[2]; }); var out = [], cell = {};
    for (i = 0; i < c.length && out.length < max; i++) { var q = c[i], id = ((q[0] / w * 8) | 0) + "," + ((q[1] / h * 6) | 0); if ((cell[id] || 0) >= 5 || out.some(function (o) { return Math.abs(o[0] - q[0]) + Math.abs(o[1] - q[1]) < 12; })) continue; cell[id] = (cell[id] || 0) + 1; out.push(q); }
    return out.map(function (q) { return [q[0] / w, q[1] / h]; }); }
  /* where a point of the raw sits before the lens: the lens map run backwards */
  function back(M, X, Y) { var x = X, y = Y; for (var i = 0; i < 12; i++) { var q = ap(M, x, y); x -= (q[0] - X) * 0.9; y -= (q[1] - Y) * 0.9; } return [x, y]; }
  /* the lens is the same all job, so take it from a photo that lined up well (hint) and only solve how this photo was straightened and cropped */
  function plain(FL, RL, w, h, hint) {
    var W2 = 300, H2 = Math.round(300 * h / w), a = resize(FL, w, h, 1, W2, H2), b = resize(RL, w, h, 1, W2, H2), W3 = 600, H3 = Math.round(600 * h / w), a3 = resize(FL, w, h, 1, W3, H3), b3 = resize(RL, w, h, 1, W3, H3), at = corners(a3, W3, H3, 90), lens = hint && hint.pre ? hint.base : hint;
    if (at.length < 14 || !lens) return null;
    var inLens = function (ps) { return ps.map(function (p) { var q = back(lens, p[2], p[3]); return [p[0], p[1], q[0], q[1], p[4]]; }); };
    var p1 = match(a, b, W2, H2, lens, 0, 0, 27, 34, at); if (p1.length < 12) return null; var r1 = robust(inLens(p1), 3, 0.012); if (!r1 || r1.inl.length < 10) return null;
    var p2 = match(a3, b3, W3, H3, { pre: r1.M, base: lens }, 0, 0, 25, 12, at); if (p2.length < 14) return null; var r2 = robust(inLens(p2), 6, 0.005, r1.M); if (!r2 || r2.inl.length < 14) return null;
    var p3 = match(a3, b3, W3, H3, { pre: r2.M, base: lens }, 0, 0, 19, 5, at), r3 = p3.length >= 14 && robust(inLens(p3), 6, 0.0035, r2.M); if (!r3 || r3.inl.length < 14 || r3.share < 0.5) return null;
    /* the matched corners must cover the room, not one door */
    var xs = r3.inl.map(function (p) { return p[0]; }), ys = r3.inl.map(function (p) { return p[1]; }); if (Math.max.apply(null, xs) - Math.min.apply(null, xs) < 0.5 || Math.max.apply(null, ys) - Math.min.apply(null, ys) < 0.4) return null;
    var M = { pre: r3.M, base: lens }, q = ap(M, -0.5, -0.5), q2 = ap(M, 0.5, 0.5); if (Math.abs(q[0] + 0.5) > 0.25 || Math.abs(q[1] + 0.5) > 0.25 || Math.abs(q2[0] - 0.5) > 0.25 || Math.abs(q2[1] - 0.5) > 0.25) return null;
    return { M: M, n: r3.inl.length, share: r3.share, plain: true }; }
  function register(FL, RL, w, h, hint) { /* luminance planes, same size, 0-100 */
    var W2 = 200, H2 = Math.round(200 * h / w), a = resize(FL, w, h, 1, W2, H2), b = resize(RL, w, h, 1, W2, H2), I = { n: 3, x: [0, 1, 0], y: [0, 0, 1] };
    var r1; if (hint) { var ph = match(a, b, W2, H2, hint, 18, 12, 27, 10); r1 = ph.length > 8 && robust(ph, 3, 0.02, hint); if (!r1) return null; }
    else { var p1 = match(a, b, W2, H2, I, 13, 9, 23, 24); if (p1.length < 12) return null; r1 = robust(p1, 6, 0.012); if (!r1 || r1.inl.length < 10) return null; }
    var W3 = 600, H3 = Math.round(600 * h / w), a3 = resize(FL, w, h, 1, W3, H3), b3 = resize(RL, w, h, 1, W3, H3);
    var p2 = match(a3, b3, W3, H3, r1.M, 20, 14, 25, 9); if (p2.length < 20) return null;
    var r2 = robust(p2, 10, 0.004, r1.M); if (!r2) return null;
    var q = ap(r2.M, -0.5, -0.5), q2 = ap(r2.M, 0.5, 0.5); if (r2.inl.length < 12 || r2.share < 0.25 || Math.abs(q[0] + 0.5) > 0.2 || Math.abs(q[1] + 0.5) > 0.2 || Math.abs(q2[0] - 0.5) > 0.2 || Math.abs(q2[1] - 0.5) > 0.2) return null;
    return { M: r2.M, n: r2.inl.length, share: r2.share };
  }
  function warp(src, w, h, c, M, W, H) { var out = new Float32Array(W * H * c), ok = new Uint8Array(W * H);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var q = ap(M, (x + 0.5) / W - 0.5, (y + 0.5) / H - 0.5), u = (q[0] + 0.5) * w - 0.5, v = (q[1] + 0.5) * h - 0.5; if (u < 0 || v < 0 || u >= w - 1 || v >= h - 1) continue;
      var x0 = u | 0, y0 = v | 0, fx = u - x0, fy = v - y0, o = (y0 * w + x0) * c, p = (y * W + x) * c; for (var k = 0; k < c; k++) out[p + k] = (src[o + k] * (1 - fx) + src[o + c + k] * fx) * (1 - fy) + (src[o + w * c + k] * (1 - fx) + src[o + w * c + c + k] * fx) * fy; ok[y * W + x] = 1; }
    return { d: out, ok: ok }; }

  var GX = 30; /* tiles across */
  /* measure(F,R): per tile numbers. Nothing is judged here. */
  function measure(F, R, hint) {
    var w = F.w, h = F.h, n = w * h, i, k;
    var fl3 = new Float32Array(n * 3), fL = new Float32Array(n), t = [0, 0, 0], fLab = new Float32Array(n * 3);
    for (i = 0; i < n; i++) { var r = LIN[F.d[i * 3]], g = LIN[F.d[i * 3 + 1]], b = LIN[F.d[i * 3 + 2]]; fl3[i * 3] = r; fl3[i * 3 + 1] = g; fl3[i * 3 + 2] = b; lab(r, g, b, fLab, i * 3); fL[i] = fLab[i * 3]; }
    var gx = GX, ts = w / gx, gy = Math.round(h / ts), T = [];
    var reg = null, P = null, ok = null, rw = null;
    if (R) {
      var m = R.w * R.h, rL = new Float32Array(m), rf = new Float32Array(m * 3); for (i = 0; i < m * 3; i++) rf[i] = R.d[i] / 65535;
      /* gentle shadow lift so dark raws still line up */
      var ys = []; for (i = 0; i < m; i += 97) ys.push(0.2126 * rf[i * 3] + 0.7152 * rf[i * 3 + 1] + 0.0722 * rf[i * 3 + 2]); var my = Math.max(0.002, med(ys)), ge = Math.min(24, 0.25 / my);
      for (i = 0; i < m; i++) { var Y = (0.2126 * rf[i * 3] + 0.7152 * rf[i * 3 + 1] + 0.0722 * rf[i * 3 + 2]) * ge; rL[i] = 116 * fl(Math.min(1, Y / (1 + Y) * 1.6)) - 16; }
      var same = resize(rL, R.w, R.h, 1, w, h); reg = register(fL, same, w, h, null); 
      /* hint: how one or more other photos of the job lined up. Inside and outside can be shot at a different zoom, so try each. */
      var better = function (t) { if (t && (!reg || t.n * t.share > reg.n * reg.share)) reg = t; }, hs = hint ? [].concat(hint) : [];
      hs.forEach(function (one) { if (!reg || reg.share < 0.5 || reg.n < 40) better(register(fL, same, w, h, one)); });
      hs.forEach(function (one) { if (!reg || reg.n * reg.share < 14) better(plain(fL, same, w, h, one)); });
      if (reg) { rw = warp(rf, R.w, R.h, 3, reg.M, w, h); ok = rw.ok; }
    }
    var out = { w: w, h: h, gx: gx, gy: gy, ts: ts, fLab: fLab, fl3: fl3, reg: reg, rw: rw };
    if (rw) { /* local light: how the raw must be scaled so that things that are neutral in the edit are neutral in the raw too */
      var q = 6, sw = Math.ceil(w / q), sh = Math.ceil(h / q), S = [0, 1, 2, 3].map(function () { return new Float32Array(sw * sh); }), all = [[], [], []], nn = 0, tot = 0;
      for (var y = 0; y < sh; y++) for (var x = 0; x < sw; x++) { i = Math.min(h - 1, y * q + 3) * w + Math.min(w - 1, x * q + 3); tot++; if (!ok[i]) continue; var L = fLab[i * 3], C = Math.hypot(fLab[i * 3 + 1], fLab[i * 3 + 2]); var R0 = rw.d[i * 3], G0 = rw.d[i * 3 + 1], B0 = rw.d[i * 3 + 2];
        if (L > 62 && L < 97 && C < 6 && Math.max(R0, G0, B0) < 0.92 && Math.min(R0, G0, B0) > 0.002) { nn++; for (k = 0; k < 3; k++) { var lg = Math.log(fl3[i * 3 + k] / rw.d[i * 3 + k]); S[k][y * sw + x] = lg; all[k].push(lg); } S[3][y * sw + x] = 1; } }
      out.neutral = nn / tot; var glob = null;
      if (nn > tot * 0.03) { glob = all.map(med); var rad = Math.max(4, Math.round(sw * 0.07)), bw = blur(S[3], sw, sh, rad), be = [0, 1, 2].map(function (kk) { return blur(S[kk], sw, sh, rad); }), eps = 0.02;
        P = new Float32Array(n * 3); for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var s = Math.min(sh - 1, (y / q) | 0) * sw + Math.min(sw - 1, (x / q) | 0); i = (y * w + x) * 3; for (k = 0; k < 3; k++) P[i + k] = rw.d[i + k] * Math.exp((be[k][s] + eps * glob[k]) / (bw[s] + eps)); }
      } else { var rt = []; for (i = 0; i < n; i += 53) if (ok[i] && fL[i] > 15 && fL[i] < 92) { var yy = 0.2126 * rw.d[i * 3] + 0.7152 * rw.d[i * 3 + 1] + 0.0722 * rw.d[i * 3 + 2]; if (yy > 0.002 && yy < 0.8) rt.push(Math.log((0.2126 * fl3[i * 3] + 0.7152 * fl3[i * 3 + 1] + 0.0722 * fl3[i * 3 + 2]) / yy)); } var gg = Math.exp(med(rt) || 0); P = new Float32Array(n * 3); for (i = 0; i < n * 3; i++) P[i] = rw.d[i] * gg; }
    }
    out.P = P;
    /* fine detail: how much pixel-level texture, edit against raw, measured on log light so exposure does not matter */
    function detail(get) { var a = new Float32Array(n), e = new Float32Array(n); for (var i = 0; i < n; i++) a[i] = get(i); var b = blur(a, w, h, 1); for (i = 0; i < n; i++) e[i] = a[i] - b[i]; return e; }
    var fd = detail(function (i) { return fL[i]; }), rd = P ? detail(function (i) { return 116 * fl(Math.min(1.2, 0.2126 * P[i * 3] + 0.7152 * P[i * 3 + 1] + 0.0722 * P[i * 3 + 2])) - 16; }) : null;
    var pl = [0, 0, 0];
    for (var ty = 0; ty < gy; ty++) for (var tx = 0; tx < gx; tx++) {
      var x0 = Math.round(tx * ts), x1 = Math.round((tx + 1) * ts), y0 = Math.round(ty * h / gy), y1 = Math.round((ty + 1) * h / gy), A = [[], [], []], B = [[], [], []], ef = [], er = [], cl = 0, cnt = 0, rc = 0, good = 0;
      for (y = y0; y < y1; y++) for (x = x0; x < x1; x++) { i = y * w + x; cnt++; if (F.d[i * 3] > 250 && F.d[i * 3 + 1] > 250 && F.d[i * 3 + 2] > 250) cl++; ef.push(Math.abs(fd[i])); if (rd && ok[i]) { er.push(Math.abs(rd[i])); good++; if (Math.max(rw.d[i * 3], rw.d[i * 3 + 1], rw.d[i * 3 + 2]) > 0.95) rc++; }
        if (((x + y) & 1) === 0) { for (k = 0; k < 3; k++) A[k].push(fLab[i * 3 + k]); if (P && ok[i]) { lab(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], pl, 0); for (k = 0; k < 3; k++) B[k].push(pl[k]); } } }
      var av = function (a) { a.sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor(a.length * 0.6)] : 0; };
      var o = { x: tx, y: ty, L: med(A[0]), a: med(A[1]), b: med(A[2]), clip: cl / cnt, fd: av(ef), sd: 0 };
      var mL = 0, mL2 = 0; A[0].forEach(function (v) { mL += v; mL2 += v * v; }); o.sd = Math.sqrt(Math.max(0, mL2 / A[0].length - Math.pow(mL / A[0].length, 2)));
      o.p10 = A[0].slice().sort(function (x, y) { return x - y; })[Math.floor(A[0].length * 0.1)];
      if (P && good > cnt * 0.8) { o.rL = med(B[0]); o.ra = med(B[1]); o.rb = med(B[2]); o.rd = av(er); o.rclip = rc / good; }
      T.push(o);
    }
    /* blue or green blotches: deep shade that was lifted, with strong cool colour the camera shot does not have */
    if (P) { var ba = new Float32Array(n), bb = new Float32Array(n), ca = new Float32Array(n), cb = new Float32Array(n), cL = new Float32Array(n), po = [0, 0, 0];
      for (i = 0; i < n; i++) { ba[i] = fLab[i * 3 + 1]; bb[i] = fLab[i * 3 + 2]; lab(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], po, 0); cL[i] = po[0]; ca[i] = po[1]; cb[i] = po[2]; }
      ba = blur(ba, w, h, 2); bb = blur(bb, w, h, 2); ca = blur(ca, w, h, 2); cb = blur(cb, w, h, 2); var bx = [], by = [];
      for (i = 0; i < n; i += 3) { if (!ok[i] || !(cL[i] < 20 && fL[i] > 8 && fL[i] - cL[i] > 6)) continue; var c1 = Math.hypot(ba[i], bb[i]), c0 = Math.hypot(ca[i], cb[i]); if (!(bb[i] < -6 || (ba[i] < -14 && bb[i] < 8)) || c1 <= 14 || c1 <= c0 * 2 + 4 || (ba[i] * ca[i] + bb[i] * cb[i]) / (c1 * Math.max(3, c0)) >= 0.6) continue; bx.push((i % w) / ts); by.push(((i / w) | 0) / h * gy); }
      out.blotch = { n: bx.length }; if (bx.length > 20) { var nu = function (a, b) { return a - b; }; bx.sort(nu); by.sort(nu); var e0 = Math.floor(bx.length * 0.05), e1 = bx.length - 1 - e0; out.blotch.box = [Math.floor(bx[e0]), Math.floor(by[e0]), Math.ceil(bx[e1] + 0.01), Math.ceil(by[e1] + 0.01)]; } }
    out.T = T; return out;
  }
  root.PhotoEngine = { measure: measure, register: register, plain: plain, warp: warp, resize: resize, blur: blur, med: med, lab: lab, LIN: LIN };
})(typeof self !== "undefined" ? self : globalThis);
