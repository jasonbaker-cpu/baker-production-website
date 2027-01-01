/* Twilight mode: outside photos taken at dusk. Runs on top of photo-judge.js. Rooms in a twilight job keep the day rules.
   Limits come from eight finished twilight homes checked against their raws, 1 January 2027. */
(function (root) {
  "use strict";
  var LIM = { skyShare: 0.05, paleL: 84, paleB: -9.5, darkL: 50, sameSky: 0.95, day: -1.5, early: -4.2, glowShare: 0.02, glowKeep: 0.17, glowB: 19, warm: 1.4, warmUp: 0.5, glowGone: 0.1, plants: 0.12, sharp: 5, cooked: 1.7, duskB: -18, greyB: -3, groundL: 66, lamps: 0.01, blueTop: -11, lilac: 2.5, sweep: 0.15 };
  function md(a, q) { if (!a.length) return NaN; a.sort(function (x, y) { return x - y; }); return a[Math.min(a.length - 1, Math.floor(a.length * (q == null ? 0.5 : q)))]; }
  /* smooth area joined to the top edge. A twilight sky turns from blue to pink or cream, a white ceiling does not */
  function sky(m) {
    var T = m.T, gx = m.gx, gy = m.gy, s = new Uint8Array(T.length), st = [];
    T.forEach(function (t, i) { if (t.y === 0 && t.fd < 1.6 && t.L > 40) { s[i] = 1; st.push(i); } });
    while (st.length) { var t = T[st.pop()]; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var x = t.x + d[0], y = t.y + d[1], p = y * gx + x; if (x < 0 || y < 0 || x >= gx || y >= gy || s[p]) return; var u = T[p]; if (u.fd < 1.6 && u.L > 40 && Math.sqrt(Math.pow(u.L - t.L, 2) + Math.pow(u.a - t.a, 2) + Math.pow(u.b - t.b, 2)) < 9) { s[p] = 1; st.push(p); } }); }
    var S = T.filter(function (t, i) { return s[i]; }), n = S.length, top = S.filter(function (t) { return t.y < gy * 0.15; });
    var blue = S.filter(function (t) { return t.b < -5; }).length / Math.max(1, n), pink = S.filter(function (t) { return t.a > 7; }).length / Math.max(1, n);
    return { on: s, list: S, share: n / T.length, L: md(top.map(function (t) { return t.L; })), a: md(top.map(function (t) { return t.a; })), b: md(top.map(function (t) { return t.b; })), blue: blue, pink: pink,
      is: n / T.length > LIM.skyShare && md(S.map(function (t) { return t.b; }), 0.1) < -5 && (blue > 0.2 || pink > 0.13 || (blue > 0.15 && md(S.map(function (t) { return t.b; }), 0.9) > 3)) }; }
  /* is it still the sky from the camera shot? Take the smooth fade out of both, and see if the clouds match */
  function same(S) {
    var q = S.filter(function (t) { return t.rL != null && t.rclip < 0.02; }); if (q.length < 60) return null;
    var left = function (key) { var A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], B = [0, 0, 0], i, j, k; q.forEach(function (t) { var v = [1, t.x / 50, t.y / 50]; for (i = 0; i < 3; i++) { B[i] += v[i] * t[key]; for (j = 0; j < 3; j++) A[i][j] += v[i] * v[j]; } });
      for (i = 0; i < 3; i++) { A[i][i] += 1e-6; for (j = 0; j < 3; j++) if (j !== i) { var f = A[j][i] / A[i][i]; for (k = 0; k < 3; k++) A[j][k] -= f * A[i][k]; B[j] -= f * B[i]; } } return q.map(function (t) { return t[key] - B[0] / A[0][0] - B[1] / A[1][1] * t.x / 50 - B[2] / A[2][2] * t.y / 50; }); };
    var cor = function (x, y) { var a = 0, b = 0, c = 0; x.forEach(function (v, i) { a += v * v; b += y[i] * y[i]; c += v * y[i]; }); return { r: c / Math.sqrt(a * b + 1e-9), sd: Math.sqrt(a / x.length) }; };
    var l = cor(left("L"), left("rL")), a = cor(left("a"), left("ra")); return { r: l.r, ra: a.r, sd: l.sd }; }
  /* lamps and lit windows: how much warmer than the rest of the photo they are, in the camera shot and in the edit */
  function glow(m, on) {
    var ts = Math.floor(m.w / m.gx), P = [], i, W = 0; if (!m.rw) return null;
    for (i = 0; i < m.w * m.h; i += 3) { if (!m.rw.ok[i]) continue; var o = i * 3, R = m.rw.d[o], G = m.rw.d[o + 1], B = m.rw.d[o + 2], Y = 0.2126 * R + 0.7152 * G + 0.0722 * B, x = Math.min(m.gx - 1, Math.floor(i % m.w / ts)), y = Math.min(m.gy - 1, Math.floor(Math.floor(i / m.w) / ts)); W++; if (Y < 0.002 || on[y * m.gx + x]) continue;
      P.push([Y, Math.log2((R + 0.001) / (B + 0.001)), Math.log2((m.fl3[o] + 0.004) / (m.fl3[o + 2] + 0.004)), m.fLab[o + 2], Math.max(R, G, B), y * m.gx + x]); }
    var col = function (a, k) { return md(a.map(function (p) { return p[k]; })); }, y0 = col(P, 0), r0 = col(P, 1), e0 = col(P, 2), w = P.filter(function (p) { return p[0] > y0 * 4 && p[1] > r0 + 0.7 && p[4] < 0.95; });
    var hit = {}, tiles = []; w.forEach(function (p) { hit[p[5]] = (hit[p[5]] || 0) + 1; }); Object.keys(hit).forEach(function (k) { if (hit[k] > ts * ts / 3 * 0.35) tiles.push(+k); });
    return { share: w.length / Math.max(1, W), keep: (col(w, 2) - e0) / (col(w, 1) - r0), b: col(w, 3), raw: r0, edit: e0, tiles: tiles }; }
  function box(T, g) { var xs = g.map(function (i) { return T[i].x; }), ys = g.map(function (i) { return T[i].y; }), c = Math.floor(g.length * 0.08), n = function (a, b) { return a - b; }; xs.sort(n); ys.sort(n); return [xs[c], ys[c], xs[g.length - 1 - c] + 1, ys[g.length - 1 - c] + 1]; }
  /* trees can hide the whole sky: then a dark scene with plenty of plants still counts as outside */
  function garden(m, scene) { return scene != null && scene < LIM.early && m.T.filter(function (t) { return t.L > 12 && t.b > 6 && t.a < 0.5 && Math.sqrt(t.a * t.a + t.b * t.b) > 12 && t.fd > 1.5; }).length > m.T.length * LIM.plants; }
  /* no raw to say how light it was: a dusk photo has a soft, lightly blue sky (our twilight skies sit near b -16 at the top, day skies near -23),
     and a house darker than its sky or with lamps and windows glowing. Tested on 46 dusk and 56 day photos, 1 January 2027 */
  function duskLook(m, s) { if (!s.is || !(s.b > LIM.duskB && s.b < LIM.greyB)) return false; var g = m.T.filter(function (t, i) { return !s.on[i]; });
    var lit = g.filter(function (t) { return t.L > 70 && t.b > 22 && t.a > -2; }).length / m.T.length; return md(g.map(function (t) { return t.L; })) < LIM.groundL || lit > LIM.lamps; }
  /* scene = how light it really was, from the raw (log scale: sunny day about 3, dusk below -4) */
  function judge(m, lean, scene) {
    var s = sky(m); if (!s.is && !garden(m, scene)) return null; /* a room, or a covered patio with no sky: day rules */
    if (s.is && s.pink < 0.08 && (scene != null ? scene > LIM.day : !duskLook(m, s))) return null; /* an ordinary day photo in the same job */
    m.dusk = true; m.kind = "EXT"; var J = root.PhotoJudge.judge(m, lean), add = [], has = J.hasRaw, sk = []; s.on.forEach(function (v, i) { if (v) sk.push(i); });
    /* dusk shade, lamp light and brightened night shots make these look worse than they are, so they are questions here unless they are far over */
    var SOFT = { dark: "Very dark here. Lighten it if detail is lost.", allsharp: "Whole photo may be too sharp. Compare it with the camera shot, and soften it if it looks crunchy.", leaves: "Leaves may be too sharp. Compare them with the camera shot, and soften them if they look crunchy.", plants: "Grass and plants may be too yellow or too strong. Compare them with the camera shot.", sharp: "May be too sharp. Compare it with the camera shot, and soften it a little if it looks crunchy." };
    J.marks.forEach(function (o) { if (!o.fix || !SOFT[o.kind] || (o.kind === "sharp" && o.x >= LIM.sharp) || (o.kind === "plants" && o.x >= LIM.cooked)) return; o.t = SOFT[o.kind]; o.fix = false; J.cost = Math.max(0, J.cost - o.cost); o.cost = 0; });
    var put = function (kind, t, fix, cost, bx, n) { add.push({ kind: kind, t: t, fix: fix, cost: cost, box: bx, n: n || 50 }); };
    var sm = has && s.is ? same(s.list) : null, g = has ? glow(m, s.on) : null;
    if (sm && sm.r > LIM.sameSky && sm.ra > 0.75 && sm.sd > 0.8) put("samesky", "Still the camera's own sky. Twilight photos always get one of our twilight skies.", true, 1, box(m.T, sk));
    if (s.is && s.L >= LIM.paleL && s.b > LIM.paleB) put("skypale", "Sky looks washed out at the top. Use a twilight sky with a clearer blue at the top, going to pale cream near the roof.", false, 0, box(m.T, sk));
    else if (s.is && s.b > LIM.blueTop) put("skyblue", "Top of the sky is grey, pink or pale, not blue. Use one of our twilight skies: clear soft blue at the top, cream only low down.", false, 0, box(m.T, sk));
    else if (s.is && s.a >= LIM.lilac) put("skylilac", "Sky leans purple or lilac. Use one of our twilight skies, which are clear blue at the top with no purple.", false, 0, box(m.T, sk));
    if (s.is && s.pink > LIM.sweep) put("skypink", "Big pink or orange clouds across the sky. Our twilight skies are mostly clear blue with a few small coral clouds.", false, 0, box(m.T, sk));
    if (s.is && s.L < LIM.darkL) put("skydark", "Sky may be too dark. Twilight should be soft blue, not night.", false, 0, box(m.T, sk));
    if (g && g.share > LIM.glowShare && g.keep < LIM.glowKeep && g.b < LIM.glowB && g.tiles.length > 3) put("noglow", "Lights and lit windows have gone white. They are warm in the camera shot, so put the soft warm glow back in the windows and lamps only.", g.keep < LIM.glowGone, g.keep < LIM.glowGone ? 1 : 0, box(m.T, g.tiles));
    if (g && g.edit > LIM.warm && g.edit - g.raw > LIM.warmUp) put("toowarm", "Ground and walls look too orange. Keep the warm glow in the windows and lamps, and make the rest natural.", false, 0, null);
    if (has && scene != null && scene > LIM.day) put("daylight", "This was taken in daylight, so a twilight sky will not look real. Use a day sky, or ask Baker.", false, 0, null);
    else if (has && scene != null && scene > LIM.early) put("early", "Taken a little early, so the house lights hardly show. Not the editor's fault. Tell Baker.", false, 0, null);
    J.twilight = { L: s.L, b: s.b, same: sm, glow: g && { share: g.share, keep: g.keep, b: g.b, raw: g.raw, edit: g.edit }, scene: scene };
    J.marks = add.concat(J.marks).sort(function (a, b) { return (b.fix - a.fix) || (b.cost - a.cost); }).slice(0, 6); J.cost += add.reduce(function (q, o) { return q + o.cost; }, 0); return J; }
  root.PhotoTwilight = { judge: judge, duskLook: duskLook, sky: sky, same: same, glow: glow, LIM: LIM };
})(typeof self !== "undefined" ? self : globalThis);
