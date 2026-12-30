/* Reads a Sony .ARW in the browser. No library and no upload: the file is decoded on the editor's own computer.
   Handles Sony compressed (a7S III, a7 IV, a7 III, a6400 and later) and uncompressed raws.
   Returns a small linear picture with the camera's white balance: {w,h,d:Uint16 RGB}. */
(function (root) {
  "use strict";
  /* XYZ to camera, from the public Adobe matrices */
  var MAT = { "ILCE-7M4": [7460, -2365, -588, -5687, 13442, 2474, -624, 1156, 6584], "ILCE-7SM3": [6912, -2127, -469, -4470, 12175, 2587, -398, 1478, 6492], "ILCE-7M3": [7374, -2389, -551, -5435, 13162, 2519, -1006, 1795, 6552], "ILCE-6400": [5973, -1695, -419, -3826, 11797, 2293, -639, 1398, 5789] };
  function camToRgb(m) {
    var x = [[0.412453, 0.357580, 0.180423], [0.212671, 0.715160, 0.072169], [0.019334, 0.119193, 0.950227]], a = [], i, j, k;
    for (i = 0; i < 3; i++) { a.push([0, 0, 0]); for (j = 0; j < 3; j++) for (k = 0; k < 3; k++) a[i][j] += m[i * 3 + k] / 10000 * x[k][j]; var s = a[i][0] + a[i][1] + a[i][2]; for (j = 0; j < 3; j++) a[i][j] /= s; }
    var c = function (p, q, r, t) { return a[p][q] * a[r][t] - a[p][t] * a[r][q]; }, D = a[0][0] * c(1, 1, 2, 2) - a[0][1] * c(1, 0, 2, 2) + a[0][2] * c(1, 0, 2, 1);
    return [c(1, 1, 2, 2) / D, -c(0, 1, 2, 2) / D, c(0, 1, 1, 2) / D, -c(1, 0, 2, 2) / D, c(0, 0, 2, 2) / D, -c(0, 0, 1, 2) / D, c(1, 0, 2, 1) / D, -c(0, 0, 2, 1) / D, c(0, 0, 1, 1) / D];
  }
  function read(buf, outW) {
    var v = new DataView(buf), u = new Uint8Array(buf), t0 = {}, t = {};
    if (v.getUint16(0) !== 0x4949) throw new Error("not a Sony raw");
    function ifd(o, into) { var n = v.getUint16(o, true); for (var i = 0; i < n; i++) { var e = o + 2 + i * 12; into[v.getUint16(e, true)] = { y: v.getUint16(e + 2, true), c: v.getUint32(e + 4, true), v: v.getUint32(e + 8, true), e: e + 8 }; } }
    ifd(v.getUint32(4, true), t0); if (!t0[0x14a]) throw new Error("not a Sony raw"); ifd(t0[0x14a].v, t);
    var sh = function (k) { var q = t[k]; return q.c === 1 ? v.getUint16(q.e, true) : v.getUint16(q.v, true); }, arr = function (k, d) { var q = t[k]; if (!q) return d; var o = []; for (var i = 0; i < q.c; i++) o.push(v.getInt16(q.v + i * 2, true)); return o; };
    var model = "", mt = t0[0x110]; if (mt) for (var i = 0; i < mt.c - 1; i++) model += String.fromCharCode(u[mt.v + i]);
    var num = function (k) { var q = t[k]; return q.y === 3 ? v.getUint16(q.e, true) : v.getUint32(q.e, true); };
    var W = num(0x100), H = num(0x101), comp = num(0x103), off = num(0x111), len = num(0x117), bl = arr(0x7310, [512, 512, 512, 512])[0], wh = t[0xc61d] ? sh(0xc61d) : 16383, wb = arr(0x7313, [2200, 1024, 1024, 1900]);
    if (!t[0x111] || t[0x111].c !== 1) throw new Error("raw type not supported"); 
    if (t[0x7313] && t[0x7313].c === 4) { /* R G G B */ }
    var hw = W >> 1, hh = H >> 1, half = [new Float32Array(hw), new Float32Array(hw), new Float32Array(hw)];
    var row = new Uint16Array(W + 32), curve = null, pix = new Uint16Array(16), y, x, k;
    if (comp === 32767 && len === W * H) { /* Sony compressed: 16 pixels in 16 bytes, through the tone curve */
      var pts = [0].concat(arr(0x7010, [8000, 10400, 12900, 14100])).concat([4095]).map(function (q, i) { return i && i < 5 ? (q & 0xffff) >> 2 & 0xfff : q; });
      curve = new Uint16Array(4096); for (i = 0; i < 4096; i++) curve[i] = i; for (i = 0; i < 5; i++) for (var j = pts[i] + 1; j <= pts[i + 1]; j++) curve[j] = curve[j - 1] + (1 << i);
    } else if (comp !== 1 || len < W * H * 2) throw new Error("raw type not supported");
    /* Sony's own picture area, without the masked columns */
    var useW = model === "ILCE-7SM3" ? W - 32 : W - 12; useW -= useW % 2; var X2 = useW >> 1;
    outW = Math.min(outW || 1200, X2); var outH = Math.round(outW * hh / X2), M = camToRgb(MAT[model] || MAT["ILCE-7M4"]), g0 = wb[1] || 1024, wr = wb[0] / g0, wbb = wb[3] / g0, mn = Math.min(wr, wbb, 1), sc = 1 / (wh - bl); wr /= mn; wbb /= mn; var wg = 1 / mn;
    var acc = new Float64Array(outW * outH * 3), out = new Uint16Array(outW * outH * 3), wsum = new Float32Array(outH), sx = X2 / outW, sy = hh / outH;
    function line(yy) { var p = off + yy * (comp === 1 ? W * 2 : W);
      if (comp === 1) { for (x = 0; x < W; x++) row[x] = u[p + x * 2] | u[p + x * 2 + 1] << 8; return; }
      for (var c = 0; c < W - 30; p += 16) {
        var val = (u[p] | u[p + 1] << 8 | u[p + 2] << 16 | u[p + 3] << 24) >>> 0, max = val & 0x7ff, min = val >>> 11 & 0x7ff, imax = val >>> 22 & 15, imin = val >>> 26 & 15, s = 0; while (s < 4 && 0x80 << s <= max - min) s++;
        for (var bit = 30, q = 0; q < 16; q++) { if (q === imax) pix[q] = max; else if (q === imin) pix[q] = min; else { var by = p + (bit >> 3); pix[q] = ((u[by] | u[by + 1] << 8) >> (bit & 7) & 0x7f) * (1 << s) + min; if (pix[q] > 0x7ff) pix[q] = 0x7ff; bit += 7; } }
        for (q = 0; q < 16; q++, c += 2) row[c] = curve[pix[q] << 1]; c -= c & 1 ? 1 : 31; } }
    var r0, rl = new Float32Array(X2 * 3);
    for (y = 0; y < hh; y++) {
      line(y * 2); for (x = 0; x < X2; x++) { rl[x * 3] = row[x * 2]; rl[x * 3 + 1] = row[x * 2 + 1]; } line(y * 2 + 1); for (x = 0; x < X2; x++) { rl[x * 3 + 1] = (rl[x * 3 + 1] + row[x * 2]) / 2; rl[x * 3 + 2] = row[x * 2 + 1]; }
      var a0 = y / sy, b0 = (y + 1) / sy, j0 = Math.floor(a0), j1 = Math.min(outH - 1, Math.floor(b0 - 1e-9));
      for (x = 0; x < X2; x++) { var R = Math.min(1, Math.max(0, (rl[x * 3] - bl) * sc) * wr), G = Math.min(1, Math.max(0, (rl[x * 3 + 1] - bl) * sc) * wg), Bb = Math.min(1, Math.max(0, (rl[x * 3 + 2] - bl) * sc) * wbb);
        var P = M[0] * R + M[1] * G + M[2] * Bb, Q = M[3] * R + M[4] * G + M[5] * Bb, S = M[6] * R + M[7] * G + M[8] * Bb; P = P < 0 ? 0 : P > 1 ? 1 : P; Q = Q < 0 ? 0 : Q > 1 ? 1 : Q; S = S < 0 ? 0 : S > 1 ? 1 : S;
        var ax = x / sx, bx = (x + 1) / sx, i0 = Math.floor(ax), i1 = Math.min(outW - 1, Math.floor(bx - 1e-9));
        for (var jj = j0; jj <= j1; jj++) { var wy = Math.min(b0, jj + 1) - Math.max(a0, jj); for (var ii = i0; ii <= i1; ii++) { var wt = wy * (Math.min(bx, ii + 1) - Math.max(ax, ii)), o = (jj * outW + ii) * 3; acc[o] += P * wt; acc[o + 1] += Q * wt; acc[o + 2] += S * wt; } } } }
    for (i = 0; i < acc.length; i++) out[i] = Math.min(65535, Math.round(acc[i] * 65535));
    var fl = t0[0x112] ? v.getUint16(t0[0x112].e, true) : 1; if (fl === 8 || fl === 6) { var rot = new Uint16Array(out.length); for (y = 0; y < outH; y++) for (x = 0; x < outW; x++) { var nx = fl === 6 ? outH - 1 - y : y, ny = fl === 6 ? x : outW - 1 - x; for (k = 0; k < 3; k++) rot[(ny * outH + nx) * 3 + k] = out[(y * outW + x) * 3 + k]; } return { w: outH, h: outW, d: rot, model: model }; }
    return { w: outW, h: outH, d: out, model: model };
  }
  /* a raw that Baker already shrunk to 1200 px overnight (see workers/raws/src/pack.js in the Studio repo): same picture, 5 times smaller file */
  async function unpack(buf) {
    var v = new DataView(buf), n = v.getUint32(4, true); if (v.getUint32(0) !== 0x42525731) throw new Error("saved raw is damaged");
    var h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), b = new Uint8Array(await new Response(new Blob([new Uint8Array(buf, 8 + n)]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()), c = b.length >> 1, w3 = h.w * 3, q = new Int32Array(c), d = new Uint16Array(c);
    if (c !== h.w * h.h * 3) throw new Error("saved raw is damaged");
    for (var i = 0; i < c; i++) { var z = b[i] | b[c + i] << 8, x = i % w3 >= 3, y = i >= w3, a = x ? q[i - 3] : 0, u = y ? q[i - w3] : 0, k = x && y ? q[i - w3 - 3] : 0, p = a + u - k, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - k);
      q[i] = (z & 1 ? -(z + 1) / 2 : z / 2) + (pa <= pb && pa <= pc ? a : pb <= pc ? u : k); d[i] = Math.round(q[i] * q[i] / 16769025 * 65535); }
    return { w: h.w, h: h.h, d: d, model: h.model };
  }
  root.PhotoRaw = { read: read, unpack: unpack };
})(typeof self !== "undefined" ? self : globalThis);
