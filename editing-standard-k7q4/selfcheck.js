/* Baker Production self-check: runs entirely in the browser. Photos are never uploaded.
   Same measurements as Baker's internal QC gate (qc_gate.py v5): brightness, haze, real blacks,
   colour kept, glowing orange/red, over-sharpening, clipped highlights, sky, near-duplicates, sizes.
   v12 (18 Nov 2026) LOCKED STANDARD: true to the raw first, bright second. Reference = Crib Creative.
   The tool never asks for more processing (no "add vibrance", "lift shadows", "brighten walls to 215").
   Optional: drop the same-named 0EV raws (.ARW) with the photos and each one is compared with the
   camera preview inside its raw. */
(function () {
  var VER = "v15 · 30 Dec 2026"; /* bump on every rule change */
  /* STRICT 9.5 standard (6 Nov 2026): every photo must be inside the targets. One miss = not ready. */
  /* 18 Nov 2026: 31 Tokay Ln seller rejected a set (bleached floors, HDR exteriors). Targets now follow Crib Creative's measured numbers. */
  var B = { wallLo: 207, wallHi: 226, castLo: -3, castHi: 14, hazeL: 180, hazeSd: 38, flatInt: 95, stripL: 188, stripSat: 5, glow: 7, crunch: 6000, keep: 0.48, lLo: 150, lHi: 190, clip: 1.5, skySat: 0.45, skyLum: 170, skyPale: 0.05, extDark: 100, extShadow: 34, greenSat: 0.40, extHot: 240, keepHi: 1.1, setP5: 85, orangeSet: 30,
    extCast: 10, flatP5: 75, flatRng: 150,
    setCastLo: -2, setCastHi: 11, setSat: 7, setLLo: 155, setLHi: 180, setSd: 5, setFlat: 70 };
  /* Empty-house mode: calibrated on Crib's empty 149 Cammillo Rd (avg 181, rooms to 196, blacks 76-108) + our Yokine Views / Shrike Ct. White empty rooms have no furniture to hold the blacks down. */
  var B0 = B, EMPTY = { lHi: 196, setLHi: 185, setP5: 110, flatInt: 110, hazeL: 188 }, isEmpty = false;
  var $ = function (id) { return document.getElementById(id); };
  var drop = $("scDrop"), input = $("scInput"), out = $("scOut"), jobEl = $("scJob");
  if (!drop) return;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); };

  ["dragenter", "dragover"].forEach(function (e) { drop.addEventListener(e, function (ev) { ev.preventDefault(); drop.classList.add("over"); }); });
  ["dragleave", "drop"].forEach(function (e) { drop.addEventListener(e, function (ev) { ev.preventDefault(); drop.classList.remove("over"); }); });
  drop.addEventListener("drop", function (ev) { run(ev.dataTransfer.files); });
  if (input && input.accept) input.accept = input.accept + ",.arw,.ARW";
  drop.addEventListener("click", function () { input.click(); });
  drop.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); input.click(); } });
  input.addEventListener("change", function () { run(input.files); input.value = ""; });

  function loadImg(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () { res({ im: im, url: url }); };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error("Can't read " + file.name)); };
      im.src = url;
    });
  }

  /* ---- raw comparison: the camera's own preview inside the .ARW is the "real house" reference ---- */
  function rawPreview(file) {
    return file.slice(0, 131072).arrayBuffer().then(function (buf) {
      var v = new DataView(buf), le = v.getUint16(0) === 0x4949; if (!le && v.getUint16(0) !== 0x4d4d) throw new Error("not a raw");
      var ifd = v.getUint32(4, le), n = v.getUint16(ifd, le), off = 0, len = 0;
      for (var i = 0; i < n; i++) { var e = ifd + 2 + i * 12, tag = v.getUint16(e, le), val = v.getUint32(e + 8, le); if (tag === 0x201) off = val; if (tag === 0x202) len = val; }
      if (!off || !len) throw new Error("no preview");
      return loadImg(new File([file.slice(off, off + len)], "p.jpg", { type: "image/jpeg" }));
    });
  }
  function labOf(d, n, gain) {
    var L = new Float32Array(n), A = new Float32Array(n), Bb = new Float32Array(n);
    var lin = function (c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    var f = function (t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; };
    for (var i = 0; i < n; i++) {
      var r = Math.min(1, lin(d[i * 4]) * gain), g = Math.min(1, lin(d[i * 4 + 1]) * gain), b = Math.min(1, lin(d[i * 4 + 2]) * gain);
      var X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089;
      var fx = f(X), fy = f(Y), fz = f(Z); L[i] = 116 * fy - 16; A[i] = 500 * (fx - fy); Bb[i] = 200 * (fy - fz);
    }
    return [L, A, Bb];
  }
  function medianLin(d, n) {
    var h = new Uint32Array(1001), lin = function (c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    for (var i = 0; i < n; i++) h[Math.round((0.2126 * lin(d[i * 4]) + 0.7152 * lin(d[i * 4 + 1]) + 0.0722 * lin(d[i * 4 + 2])) * 1000)]++;
    var a = 0; for (var k = 0; k <= 1000; k++) { a += h[k]; if (a >= n / 2) return k / 1000; } return 0.5;
  }
  function rawKeep(finalIm, rawFile) {
    return rawPreview(rawFile).then(function (o) {
      var w = 480, h = 320, n = w * h, get = function (im) { var c = document.createElement("canvas"); c.width = w; c.height = h; var x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
      var fd = get(finalIm), rd = get(o.im); URL.revokeObjectURL(o.url);
      var mf = Math.max(0.033, medianLin(fd, n)), mr = Math.max(0.0001, medianLin(rd, n));
      var F = labOf(fd, n, 1), R = labOf(rd, n, mf / mr), i, wa = [], wb = [];
      for (i = 0; i < n; i++) if (F[0][i] > 78 && Math.hypot(F[1][i], F[2][i]) < 7 && R[0][i] > 35 && R[0][i] < 97) { wa.push(R[1][i]); wb.push(R[2][i]); }
      var sa = 0, sb = 0; if (wa.length > n * 0.15) { wa.sort(function (p, q) { return p - q; }); wb.sort(function (p, q) { return p - q; }); sa = wa[wa.length >> 1]; sb = wb[wb.length >> 1]; }
      var cf = 0, nf = 0, cr = 0, nr = 0;
      for (i = 0; i < n; i++) { if (F[0][i] > 8 && F[0][i] < 97) { cf += Math.hypot(F[1][i], F[2][i]); nf++; } if (R[0][i] > 8 && R[0][i] < 97) { cr += Math.hypot(R[1][i] - sa, R[2][i] - sb); nr++; } }
      return nf && nr && cr > 0 ? (cf / nf) / (cr / nr) : null;
    }).catch(function () { return null; });
  }

  function analyse(file, rawFile) {
    return loadImg(file).then(function (o) {
      var im = o.im, W = im.naturalWidth, H = im.naturalHeight;
      var w = 800, h = Math.max(1, Math.round(800 * H / W));
      var c = document.createElement("canvas"); c.width = w; c.height = h;
      var x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
      var d = x.getImageData(0, 0, w, h).data, n = w * h;
      var hist = new Uint32Array(256), sumL = 0, sumL2 = 0, clip = 0, darkN = 0, satSum = 0, glowN = 0, ch = [new Float32Array(512), new Float32Array(512)];
      for (var i = 0; i < d.length; i += 4) { var L = (d[i] + d[i + 1] + d[i + 2]) / 3; hist[L | 0]++; sumL += L; sumL2 += L * L; if (L < 100) darkN++; if (L >= 252) clip++;
        ch[(i / 4 / w) < h / 2 ? 0 : 1][(d[i] >> 5) * 64 + (d[i + 1] >> 5) * 8 + (d[i + 2] >> 5)]++; }
      var half = n / 2; for (var cb = 0; cb < 512; cb++) { ch[0][cb] /= half; ch[1][cb] /= half; }
      var pct = function (p) { var t = n * p, a = 0; for (var k = 0; k < 256; k++) { a += hist[k]; if (a >= t) return k; } return 255; };
      var p55 = pct(0.55), p5 = pct(0.05), p95 = pct(0.95);
      var botN = 0, orangeN = 0, wr = 0, wg = 0, wb = 0, wc = 0, topBlue = 0, skyS = 0, topN = 0, topRows = Math.floor(h / 3), top5 = Math.floor(h / 5), warmSky = 0, top5N = 0, green = 0, greenS = 0, ceil = 0, skyL = 0;
      for (var y = 0; y < h; y++) for (var xx = 0; xx < w; xx++) {
        var j = (y * w + xx) * 4, r = d[j], g = d[j + 1], b = d[j + 2], LL = (r + g + b) / 3, mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = (mx - mn) / (mx + 1);
        satSum += sat;
        if (mx > 115 && (mx - mn) > 0.45 * mx) { var hue = mx === r ? ((g - b) / (mx - mn)) * 60 : mx === g ? 120 + ((b - r) / (mx - mn)) * 60 : 240 + ((r - g) / (mx - mn)) * 60; if (hue >= 5 && hue <= 40) glowN++; }
        if (LL > p55 && LL < 250 && sat < 0.1) { wr += r; wg += g; wb += b; wc++; }
        if (y < topRows) { topN++; if (b > r + 15 && b > 120) { topBlue++; skyS += sat; skyL += LL; } if (LL > 175 && sat < 0.07) ceil++; }
        if (y < top5) { top5N++; if (LL > 140 && r > b + 12 && sat > 0.08 && sat < 0.55) warmSky++; }
        if (g > r + 8 && g > b + 8 && sat > 0.18) { green++; greenS += sat; }
        if (y > h * 0.7) { botN++; if (mx > 110 && sat > 0.35 && mx === r && b < g) { var hu = ((g - b) / (mx - mn)) * 60; if (hu >= 10 && hu <= 40) orangeN++; } }
      }
      var wall = wc ? [wr / wc, wg / wc, wb / wc] : [0, 0, 0];
      var blueFrac = topBlue / topN, ceilF = ceil / topN, warmF = warmSky / Math.max(1, top5N), greenF = green / n;
      /* Exterior = blue sky, or sunset/dusk sky + garden, or lots of garden. Interiors have a white ceiling in the top third. */
      var isExt = (blueFrac > 0.15 && ceilF < 0.5) || greenF > 0.15 || (greenF > 0.03 && (ceilF < 0.12 || (ceilF < 0.45 && warmF > 0.08)));
      var skySat0 = topBlue ? skyS / topBlue : 0;
      /* Dusk/twilight: warm clouds in the sky, or soft blue-violet sky with pink/orange clouds (premium dusk). */
      var twiBox = document.getElementById("scTwi");
      var dusk = isExt && twiBox && twiBox.checked && ((warmF > 0.08 && blueFrac < 0.3) || (warmF > 0.06 && skySat0 < 0.2 && topBlue && skyL / topBlue < 200));
      var s = document.createElement("canvas"); s.width = 9; s.height = 8; var sx = s.getContext("2d"); sx.drawImage(im, 0, 0, 9, 8);
      var sd = sx.getImageData(0, 0, 9, 8).data, gray = [];
      for (var q = 0; q < sd.length; q += 4) gray.push(0.299 * sd[q] + 0.587 * sd[q + 1] + 0.114 * sd[q + 2]);
      var hash = []; for (var ry = 0; ry < 8; ry++) for (var rx = 0; rx < 8; rx++) hash.push(gray[ry * 9 + rx + 1] > gray[ry * 9 + rx] ? 1 : 0);
      var lg = document.createElement("canvas"); lg.width = 24; lg.height = 16; var lgx = lg.getContext("2d"); lgx.drawImage(im, 0, 0, 24, 16);
      var ld = lgx.getImageData(0, 0, 24, 16).data, lay = []; for (var z = 0; z < ld.length; z += 4) lay.push(0.299 * ld[z] + 0.587 * ld[z + 1] + 0.114 * ld[z + 2]);
      var t = document.createElement("canvas"); t.width = 320; t.height = Math.round(320 * H / W); t.getContext("2d").drawImage(im, 0, 0, t.width, t.height);
      var thumb = t.toDataURL("image/jpeg", 0.7);
      /* over-sharpening: Laplacian variance at 1500px wide (same as the QC gate) */
      var cw = 1500, chh = Math.max(1, Math.round(1500 * H / W)), cc = document.createElement("canvas"); cc.width = cw; cc.height = chh;
      var ccx = cc.getContext("2d", { willReadFrequently: true }); ccx.imageSmoothingQuality = "high"; ccx.drawImage(im, 0, 0, cw, chh);
      var cd = ccx.getImageData(0, 0, cw, chh).data, gy = new Float32Array(cw * chh); for (var ci = 0; ci < cw * chh; ci++) gy[ci] = 0.299 * cd[ci * 4] + 0.587 * cd[ci * 4 + 1] + 0.114 * cd[ci * 4 + 2];
      var ls = 0, ls2 = 0, ln = 0; for (var cy = 1; cy < chh - 1; cy++) for (var cx = 1; cx < cw - 1; cx++) { var q0 = cy * cw + cx, lv = gy[q0 - 1] + gy[q0 + 1] + gy[q0 - cw] + gy[q0 + cw] - 4 * gy[q0]; ls += lv; ls2 += lv * lv; ln++; }
      var crunch = ls2 / ln - Math.pow(ls / ln, 2);
      var lw = 240, lh = Math.max(1, Math.round(240 * H / W)), lc = document.createElement("canvas"); lc.width = lw; lc.height = lh; var lcx = lc.getContext("2d", { willReadFrequently: true }); lcx.drawImage(im, 0, 0, lw, lh);
      var la = lcx.getImageData(0, 0, lw, lh).data, sm = document.createElement("canvas"); sm.width = 16; sm.height = Math.max(1, Math.round(16 * H / W)); var smx = sm.getContext("2d"); smx.imageSmoothingQuality = "high"; smx.drawImage(lc, 0, 0, sm.width, sm.height);
      lcx.imageSmoothingQuality = "high"; lcx.drawImage(sm, 0, 0, lw, lh); var lb = lcx.getImageData(0, 0, lw, lh).data, locS = 0;
      for (var li = 0; li < la.length; li += 4) locS += Math.abs((la[li] + la[li + 1] + la[li + 2]) - (lb[li] + lb[li + 1] + lb[li + 2])) / 3;
      var local = locS / (lw * lh);
      var base = { orange: botN ? orangeN / botN * 100 : 0, local: local, sat: satSum / n * 100, dark: darkN / n, sd: Math.sqrt(Math.max(0, sumL2 / n - Math.pow(sumL / n, 2))), glow: glowN / n * 100, crunch: crunch, keep: null, hasRaw: !!rawFile };
      var fin = function (keep) { base.keep = keep; URL.revokeObjectURL(o.url); return Object.assign(base, { name: file.name, W: W, H: H, kind: (sumL / n > 232 && satSum / n * 100 < 5) ? "PLAN" : isExt ? "EXT" : "INT", dusk: dusk, L: sumL / n, wallW: (wall[0] + wall[1] + wall[2]) / 3,
               cast: wall[0] - wall[2], p5: p5, rng: p95 - p5, p95: p95, greenF: greenF, greenSat: green ? greenS / green : 0, clip: clip / n * 100, skySat: topBlue ? skyS / topBlue : 0, skyLum: topBlue ? skyL / topBlue : 0, blueFrac: blueFrac, hash: hash, ch: ch, lay: lay, thumb: thumb }); };
      return rawFile ? rawKeep(im, rawFile).then(fin) : fin(null);
    });
  }

  var EYE = ["People, reflections, clutter, stickers or glass smears: do not remove them. Send Baker the photo numbers and we remove them.",
    "No HDR look: furniture must not look muddy or grey, no crunchy textures (books, cushions, brick), no halos. Natural, soft contrast.",
    "Timber floors the real colour from the raw: never red, never orange, never bleached.",
    "Compare at least three rooms and one exterior with the raw, next to something white: floor, wall, bench, paver, brick and garden colour must match the real house. Accurate beats punchy.",
    "No halos or bright edges around trees, roofs or poles against the sky (sky replacement / over-sharpening).",
    "No pink/green/purple colour fringing in window views or on roofs and gutters.",
    "Window views clean and natural: no grey or glowing pulls, no ghosting.",
    "Verticals dead straight on every photo (walls, door frames, cabinets).",
    "Sky on every exterior: soft pale blue fading to near-white at the horizon, light wispy clouds, never deep or saturated blue. Edges masked cleanly, no cut-off hills or trees.",
    "Grass natural green and even, never lime or neon.",
    "White ceilings, doors and trims clean white, not grey. Single items (chairs, rugs, vanities, plants) keep their own colour.",
    "No strips or blank edges on any side of the photo.",
    "No AI artefacts: warped lines, smeared textures, melted objects.",
    "Only one photo per angle: drop near-duplicates and older versions of redone files.",
    "Every photo same size and crop, sharp, no noise in shadows.",
    "Dusk/twilight shots: soft natural sunset sky (no purple), every window and light glowing, lawn green, tight framing."];
  function flags(r) {
    var f = [];
    if (r.kind === "PLAN") return f; /* floor plans / graphics: not checked */
    if (r.kind === "INT") {
      if (r.wallW > B.wallHi) f.push({ k: "hot", t: "Walls blown too white (" + r.wallW.toFixed(0) + "). Pull back until the wall shows its real colour, as in the raw." });
      if (r.cast < B.castLo) f.push({ k: "cold", t: "Walls grey/blue (warmth " + r.cast.toFixed(1) + "). Match the wall colour in the raw." });
      if (r.cast > B.castHi) f.push({ k: "cream", t: "Walls cream/yellow (warmth +" + r.cast.toFixed(1) + "). Only fix if they are warmer than the raw: match the raw, do not force white." });
      if (r.L < B.lLo && r.wallW < 214) f.push({ m: r.wallW < 195 ? 1 : 0, k: "dark", t: "Room too dark (brightness " + r.L.toFixed(0) + ", target 160-180)." }); /* dark floors/joinery with good walls are fine */
      /* v15: approved white bathrooms average 194-195 with walls at 212-218 and nothing clipped, so small white rooms get more room */
      var lMax = r.wallW <= 220 && r.clip < 0.5 && r.sat < 8 ? Math.max(B.lHi, 197) : B.lHi;
      if (r.L > lMax) f.push({ m: 1, k: "bright", t: "Room too bright (brightness " + r.L.toFixed(0) + ", max " + lMax + "). Bring exposure down." });
      if (r.L >= B.hazeL && r.sd < B.hazeSd && r.dark >= 0.03) f.push({ k: "haze", t: "Hazy: blacks and shadows lifted (contrast " + r.sd.toFixed(0) + ", target 38+). Pull blacks and shadows back down, keep the exposure." });
      else if (r.p5 > B.flatInt && r.dark >= 0.03) f.push({ k: "flat", t: "Blacks lifted (darkest areas " + r.p5 + ", aim about 60, flag above " + B.flatInt + "). Only the darkest things (TV, black frames, deep shadow) should go this dark. If timber floors or furniture look too dark, lift shadows and midtones, not the blacks." });
      if (r.keep == null && r.L >= B.stripL && r.sat < B.stripSat) f.push({ k: "strip", t: "Very little colour left (" + r.sat.toFixed(1) + ", target 8+)." + (r.dark >= 0.03 ? " Floors and walls look bleached: put the real colour back from the raw." : " If this room has a timber floor or coloured walls in the raw, put that colour back. Add the raw file to check.") });
      if (r.keep != null && r.keep < B.keep) f.push({ m: 1, k: "raw", t: "Colour stripped compared with the raw: keeps only " + Math.round(r.keep * 100) + "% of the real colour (good jobs keep 55%+). Put the floor and wall colour back." });
      if (r.keep != null && r.keep > B.keepHi) f.push({ m: 1, k: "pushed", t: "Colour pushed beyond the raw (" + Math.round(r.keep * 100) + "% of the camera colour, max " + Math.round(B.keepHi * 100) + "%). Timber, bench and wall colour must match the raw: no orange floors." });
      if (r.crunch > B.crunch) f.push({ m: 1, k: "crunch", t: "Over-sharpened / crunchy (detail " + r.crunch.toFixed(0) + ", target under " + B.crunch + "). Remove extra sharpening, clarity and texture." });
    } else {
      if (!r.dusk && r.blueFrac > 0.15 && (r.skyLum < B.skyLum || r.skySat > B.skySat)) f.push({ m: 1, k: "sky", t: "Sky too deep/dark blue (sky brightness " + r.skyLum.toFixed(0) + ", target 170+). Soft pale blue, near-white at the horizon, no dark gradient at the top." });
      if (!r.dusk && r.blueFrac > 0.15 && r.skySat < B.skyPale) f.push({ k: "pale", t: "Sky is grey/white with no blue (" + r.skySat.toFixed(2) + ", target 0.15-0.30). Add a soft pale blue sky." });
      if (!r.dusk && r.L > 182) f.push({ k: "washed", t: "Exterior washed out (brightness " + r.L.toFixed(0) + ", target 135-180). Bring it back to the natural light in the raw." });
      if (r.L < (r.dusk ? 100 : B.extDark)) f.push({ k: "dark", t: "Exterior darker than usual (brightness " + r.L.toFixed(0) + "). Check it against the raw and match the raw's sunlit areas. Do not add HDR or lift shadows flat." });
      if (!r.dusk && r.glow > B.glow) f.push({ k: "glow", t: "Glowing orange/red (" + r.glow.toFixed(0) + "% of the photo). Pavers, brick and roof tiles must be no brighter or more orange than the raw." });
      if (!r.dusk && r.p95 > B.extHot) f.push({ k: "hot", t: "Bright areas too hot (" + r.p95 + ", target 240 or less). Pull highlights back on ground, paths and walls." });
      if (r.p5 > B.flatP5 && r.rng < B.flatRng) f.push({ k: "flat", t: "Flat HDR look, no depth (blacks lifted to " + r.p5 + ", tonal range " + r.rng + "). Let the shadows be shadows: set a true black point." });
      if (!r.dusk && r.cast > B.extCast) f.push({ k: "orange", t: "Yellow/orange cast on the exterior (warmth +" + r.cast.toFixed(1) + "). Match the white balance of the raw." });
    }
    if (r.clip > B.clip) f.push({ m: 1, k: "clip", t: "Blown highlights (" + r.clip.toFixed(1) + "% clipped). Recover windows/whites." });
    return f;
  }

  function run(files) {
    var eb = document.getElementById("scEmpty"); isEmpty = !!(eb && eb.checked); B = isEmpty ? Object.assign({}, B0, EMPTY) : B0;
    var raws = {}; Array.prototype.forEach.call(files, function (f) { if (/\.(arw|dng)$/i.test(f.name)) raws[f.name.replace(/\.[^.]+$/, "").toLowerCase()] = f; });
    files = Array.prototype.filter.call(files, function (f) { return /^image\/(jpeg|png|webp)$/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name); });
    if (!files.length) return;
    files.sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); });
    out.innerHTML = '<p class="meta">Checking ' + files.length + ' photos… (stays on your computer)</p>';
    var res = [], i = 0;
    (function next() {
      if (i >= files.length) return report(res);
      out.innerHTML = '<p class="meta">Checking ' + (i + 1) + ' of ' + files.length + ': ' + esc(files[i].name) + '</p>';
      analyse(files[i], raws[files[i].name.replace(/\.[^.]+$/, "").toLowerCase()]).then(function (r) { res.push(r); }, function () { }).then(function () { i++; setTimeout(next, 0); });
    })();
  }

  function report(rs) {
    rs.forEach(function (r) { r.f = flags(r); });
    try { window.__scRes = rs.map(function (r) { return { n: r.name, k: r.kind, L: +r.L.toFixed(1), p5: r.p5, p95: r.p95, sd: +r.sd.toFixed(1), dark: +r.dark.toFixed(3), sat: +r.sat.toFixed(1), or: +r.orange.toFixed(1), lc: +r.local.toFixed(1), ww: +r.wallW.toFixed(0), ca: +r.cast.toFixed(1), cr: Math.round(r.crunch), cl: +r.clip.toFixed(2), gl: +r.glow.toFixed(1), du: r.dusk ? 1 : 0, bf: +r.blueFrac.toFixed(2), sl: +r.skyLum.toFixed(0), ss: +r.skySat.toFixed(2), rng: r.rng }; }); } catch (e) { }
    var ints = rs.filter(function (r) { return r.kind === "INT"; });
    var avg = function (a, k) { return a.length ? a.reduce(function (s, r) { return s + r[k]; }, 0) / a.length : 0; };
    var aw = avg(ints, "wallW"), ac = avg(ints, "cast"), al = avg(ints, "L");
    var dk = ints.filter(function (r) { return r.dark >= 0.03; }), asat = avg(dk, "sat"), nRaw = rs.filter(function (r) { return r.keep != null; }).length;
    var sd = ints.length ? Math.sqrt(avg(ints.map(function (r) { return { v: Math.pow(r.wallW - aw, 2) }; }), "v")) : 0;
    var dupes = [];
    var corr = function (x, y) { var mx = 0, my = 0, m = x.length; for (var q = 0; q < m; q++) { mx += x[q]; my += y[q]; } mx /= m; my /= m;
      var sxy = 0, sxx = 0, syy = 0; for (q = 0; q < m; q++) { var u = x[q] - mx, v = y[q] - my; sxy += u * v; sxx += u * u; syy += v * v; } return sxy / Math.sqrt(sxx * syy + 1e-9); };
    for (var a = 0; a < rs.length; a++) for (var b = a + 1; b < rs.length; b++) {
      var dd = 0; for (var k = 0; k < 64; k++) if (rs[a].hash[k] !== rs[b].hash[k]) dd++;
      var hi = 0; for (var hb = 0; hb < 512; hb++) hi += Math.min(rs[a].ch[0][hb], rs[b].ch[0][hb]) + Math.min(rs[a].ch[1][hb], rs[b].ch[1][hb]); hi /= 2;
      var co = corr(rs[a].lay, rs[b].lay), bothExt = rs[a].kind === "EXT" && rs[b].kind === "EXT";
      if (dd <= 6 || (hi >= 0.88 && co >= 0.7) || (hi >= 0.84 && co >= 0.85) || (bothExt && hi >= 0.8 && co >= 0.75)) dupes.push([rs[a].name, rs[b].name, dd]);
    }
    var ph = rs.filter(function (r) { return r.kind !== "PLAN"; }); var sizes = {}; ph.forEach(function (r) { var key = r.W + "x" + r.H; sizes[key] = (sizes[key] || 0) + 1; });
    /* Portrait and landscape are both fine: compare long side and crop ratio regardless of orientation. */
    var ars = ph.map(function (r) { return Math.min(r.W, r.H) / Math.max(r.W, r.H); }), arSpread = ph.length ? Math.max.apply(null, ars) - Math.min.apply(null, ars) : 0;
    var widths = {}; ph.forEach(function (r) { widths[Math.max(r.W, r.H)] = 1; });
    var setIssues = [], setFails = [];
    if (ints.length) {
      var p5s = ints.map(function (r) { return r.p5; }).sort(function (x, y) { return x - y; }), mp5 = p5s[Math.floor(p5s.length / 2)];
      var aor = avg(ints, "orange");
      if (al > B.setLHi) setFails.push("Whole set too bright: average brightness " + al.toFixed(0) + " (target 160-" + B.setLHi + "). Bring every interior down.");
      if (mp5 > B.setP5) setFails.push("Whole set washed out: blacks lifted across the set (" + mp5 + ", aim about 60, max " + B.setP5 + "). Set a true black point on every photo.");
      if (ac < B.setCastLo) setIssues.push("Set cold/grey (warmth " + ac.toFixed(1) + "). Match the wall colour in the raws.");
      if (ac > B.setCastHi) setIssues.push("Set warm/cream (warmth +" + ac.toFixed(1) + "). Only fix if warmer than the real walls.");
      if (dk.length >= 3 && asat < B.setSat) setIssues.push("Colour flat across the set (" + asat.toFixed(1) + ", target 8+). Put the real floor and wall colour back.");
      if (al < B.setLLo && aw < 213) setIssues.push("Set on the dark side (" + al.toFixed(0) + "). Fine for Premium/moody jobs, otherwise lift to 160-180.");
      if (aor > B.orangeSet) setIssues.push("Floors strongly orange (" + aor.toFixed(0) + "% of the floor area). Check the timber against the raw: real jarrah is fine, pushed orange is not.");
      if (sd > B.setSd) setIssues.push("Photos don't match each other (wall brightness varies ±" + sd.toFixed(0) + ").");
    }
    if (Object.keys(widths).length > 1 || arSpread > 0.0015) setIssues.push((Object.keys(widths).length > 1 ? "Mixed resolutions (long side " + Object.keys(widths).join(" / ") + "px): " : "Inconsistent crops: ") + Object.keys(sizes).join(", ") + ". Export every photo full size at the same 3:2 crop.");
    var flagged = rs.filter(function (r) { return r.f.length; });
    var major = rs.filter(function (r) { return r.f.some(function (x) { return x.m; }); });
    var nMinor = rs.reduce(function (s, r) { return s + r.f.filter(function (x) { return !x.m; }).length; }, 0);
    /* Calibrated 9 Dec 2026: Crib Creative sets score 9-10, Beldon 8 (5 hot rooms), Foyle/Waterloo/Gracechurch fail. */
    var score = 10 - setFails.length * 1.5 - Math.min(3, major.length * 0.3) - Math.min(0.5, nMinor * 0.05) - Math.min(1, dupes.length * 0.3);
    if (setFails.length || major.length || nMinor || dupes.length || setIssues.length) score = Math.min(9.5, score);
    score = Math.max(4, Math.floor(score * 2) / 2);
    var verdict = setFails.length ? "REDO THE SET before you upload" : major.length > 3 ? "FIX " + major.length + " PHOTOS, then upload" : major.length ? "READY after " + major.length + " quick fix" + (major.length > 1 ? "es" : "") + ". Do the eye checks" : "READY. Do the eye checks, then upload";
    var cls = setFails.length ? "s-lo" : major.length > 3 ? "s-mid" : "s-hi";
    var job = (jobEl.value || "").trim() || "Untitled job";
    var when = new Date().toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" });

    var html = '<div class="scr" id="scReport"><div class="scr-head"><div><div class="job">' + esc(job) + '</div><div class="meta">Self-check ' + VER + ' · run ' + esc(when) + ' · ' + rs.length + ' photos (' + ints.length + ' interior, ' + rs.filter(function (r) { return r.kind === "EXT"; }).length + ' exterior)</div></div><span class="score ' + cls + '">' + score + '/10 est.</span></div>' +
      '<p class="vd"><b>' + verdict + '.</b></p>' +
      '<div class="scr-stats"><div><b>' + (dk.length ? asat.toFixed(1) : "–") + '</b><span>Colour (target 8+)</span></div><div><b>' + nRaw + '</b><span>Checked against raw</span></div><div><b>' + al.toFixed(0) + '</b><span>Brightness (160-180)</span></div><div><b>' + major.length + '</b><span>Photos to fix</span></div><div><b>' + dupes.length + '</b><span>Possible duplicates</span></div></div>';
    if (!nRaw) html += '<p class="vd">No raw files added. To check colour against the real house, drop the same-named 0EV raw (e.g. DSC01234.ARW for DSC01234.jpg) for at least three rooms together with the photos. Raws stay on your computer.</p>';
    if (setFails.length) html += '<h4>Must fix (whole set)</h4><ul>' + setFails.map(function (s) { return "<li><b>" + esc(s) + "</b></li>"; }).join("") + "</ul>";
    html += '<h4>Photos to fix</h4>' + (major.length ? '<div class="scr-grid">' + major.map(function (r) {
      return '<div class="note"><img src="' + r.thumb + '" alt=""><p><span class="tag bad">Fix</span> <span class="meta">' + esc(r.name) + ' · ' + r.kind + '</span></p><ul>' + r.f.filter(function (x) { return x.m; }).map(function (x) { return "<li>" + esc(x.t) + "</li>"; }).join("") + '</ul></div>';
    }).join("") + "</div>" : '<p>None.</p>');
    if (setIssues.length || nMinor || dupes.length) html += '<details class="scr-all"><summary>Notes to check (' + (setIssues.length + nMinor + dupes.length) + '), not deal-breakers</summary>' +
      (setIssues.length ? '<ul>' + setIssues.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>" : "") +
      (dupes.length ? '<p class="meta">Possible duplicates:</p><ul>' + dupes.map(function (p) { return "<li>" + esc(p[0]) + " ≈ " + esc(p[1]) + "</li>"; }).join("") + "</ul>" : "") +
      '<ul>' + rs.filter(function (r) { return r.f.some(function (x) { return !x.m; }); }).map(function (r) { return "<li><b>" + esc(r.name) + "</b>: " + r.f.filter(function (x) { return !x.m; }).map(function (x) { return esc(x.t); }).join(" ") + "</li>"; }).join("") + "</ul></details>";
    html += '<h4>Eye checks (zoom to 100% on every photo; tools can\'t catch these)</h4><ul class="scr-eye">' + EYE.map(function (e) { return '<li><label><input type="checkbox"><span>' + esc(e) + "</span></label></li>"; }).join("") + "</ul>";
    html += '<details class="scr-all"><summary>All photo numbers</summary><table><thead><tr><th>File</th><th>Type</th><th>Walls</th><th>Warmth</th><th>Brightness</th><th>Colour</th><th>Vs raw</th><th>Detail</th><th>Clipped</th><th>Size</th></tr></thead><tbody>' +
      rs.map(function (r) { return "<tr" + (r.f.length ? ' class="flag"' : "") + "><td>" + esc(r.name) + "</td><td>" + r.kind + "</td><td>" + r.wallW.toFixed(0) + "</td><td>" + r.cast.toFixed(1) + "</td><td>" + r.L.toFixed(0) + "</td><td>" + r.sat.toFixed(1) + "</td><td>" + (r.keep == null ? "–" : Math.round(r.keep * 100) + "%") + "</td><td>" + r.crunch.toFixed(0) + "</td><td>" + r.clip.toFixed(1) + "%</td><td>" + r.W + "×" + r.H + "</td></tr>"; }).join("") + "</tbody></table></details>" +
      '<p class="meta" style="margin-top:12px">Tested on Baker\'s approved reference photos (30 Dec 2026). The raw comparison uses the small preview inside the raw, which can make timber and reds look stronger, so treat it as a guide. Covered patios can read as "interior" and painted feature walls can trip the colour checks. The tool never asks for more HDR, saturation, sharpening or shadow lift: when unsure, match the raw; if a flag is wrong, tell us why when you upload. Baker checks every job by eye.</p>' +
      '<div class="scr-btns"><button type="button" id="scCopy">Copy report text</button><button type="button" id="scPrint">Print / save PDF</button></div></div>';
    out.innerHTML = html;

    var txt = "BAKER SELF-CHECK " + VER + ": " + job + "\n" + when + " · " + rs.length + " photos\nScore (est.): " + score + "/10, " + verdict +
      "\nColour " + (dk.length ? asat.toFixed(1) : "-") + " (target 8+) · Brightness " + al.toFixed(0) + " (160-180) · " + nRaw + " photos checked against raw\n" +
      (setFails.length ? "\nMUST FIX (WHOLE SET):\n- " + setFails.join("\n- ") + "\n" : "") + (setIssues.length ? "\nNOTES:\n- " + setIssues.join("\n- ") + "\n" : "") +
      (dupes.length ? "\nPOSSIBLE DUPLICATES:\n- " + dupes.map(function (p) { return p[0] + " ≈ " + p[1]; }).join("\n- ") + "\n" : "") +
      "\nPHOTOS TO FIX:\n" + (major.length ? major.map(function (r) { return "- " + r.name + ": " + r.f.filter(function (x) { return x.m; }).map(function (x) { return x.t; }).join(" "); }).join("\n") : "- None") +
      "";
    $("scCopy").onclick = function () {
      var bx = out.querySelectorAll(".scr-eye input"), full = txt + "\n\nEYE CHECKS:\n" + EYE.map(function (e, i) { return (bx[i] && bx[i].checked ? "[done] " : "[not done] ") + e; }).join("\n");
      var btn = this;
      (navigator.clipboard ? navigator.clipboard.writeText(full) : Promise.reject()).then(function () { btn.textContent = "Copied ✓"; }, function () {
        var ta = document.createElement("textarea"); ta.value = full; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); btn.textContent = "Copied ✓"; } catch (e) { } ta.remove();
      });
    };
    $("scPrint").onclick = function () { document.body.classList.add("printing"); window.print(); setTimeout(function () { document.body.classList.remove("printing"); }, 500); };
  }
})();
