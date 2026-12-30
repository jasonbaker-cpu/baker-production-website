/* Are the walls and door frames upright? Finds the angle at which the long vertical edges line up, in the left, middle and right of the photo. */
(function (root) {
  "use strict";
  function lean(L, w, h) { /* L = lightness plane */
    var e = [[], [], []], x, y, y0 = Math.round(h * 0.06), y1 = Math.round(h * 0.94);
    for (y = y0; y < y1; y++) for (x = 6; x < w - 6; x++) { var i = y * w + x, gx = L[i + 1] - L[i - 1] + 0.5 * (L[i + 1 - w] - L[i - 1 - w] + L[i + 1 + w] - L[i - 1 + w]), gy = L[i + w] - L[i - w] + 0.5 * (L[i + w - 1] - L[i - w - 1] + L[i + w + 1] - L[i - w + 1]); gx = Math.abs(gx); if (gx > 8 && gx > 5 * Math.abs(gy)) e[Math.min(2, Math.floor(x / w * 3))].push(x, y - h / 2, Math.min(gx, 40)); }
    var st = 0.15, N = 33, out = e.map(function (p) { if (p.length < 1500) return null; var best = 0, ba = 0, sc = [];
      for (var a = -N; a <= N; a++) { var t = Math.tan(a * st / 57.2958), H = new Float32Array(w + 200); for (var q = 0; q < p.length; q += 3) { var u = p[q] + p[q + 1] * t + 100, f = Math.floor(u), r = u - f; if (f < 0 || f > w + 198) continue; H[f] += p[q + 2] * (1 - r); H[f + 1] += p[q + 2] * r; } var s = 0; for (q = 0; q < H.length; q++) s += H[q] * H[q]; sc.push(s); if (s > best) { best = s; ba = a; } }
      var m = sc.slice().sort(function (c, d) { return c - d; })[sc.length >> 1]; return { deg: ba * st, sure: best / m }; });
    return out; }
  root.PhotoLean = { lean: lean };
})(typeof self !== "undefined" ? self : globalThis);
