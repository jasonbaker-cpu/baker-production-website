/* Baker Production self-check: runs entirely in the browser. Photos are never uploaded.
   Same measurements as Baker's internal QC gate (qc_gate.py v5): brightness, haze, real blacks,
   colour kept, glowing orange/red, over-sharpening, clipped highlights, sky, near-duplicates, sizes.
   v12 (18 Nov 2026) LOCKED STANDARD: true to the raw first, bright second. Reference = Crib Creative.
   The tool never asks for more processing (no "add vibrance", "lift shadows", "brighten walls to 215").
   Optional: drop the same-named 0EV raws (.ARW) with the photos and each one is compared with the
   camera preview inside its raw. */
(function () {
  var VER = "v16 · 30 Dec 2026"; /* bump on every rule change */
  /* v16 (30 Dec 2026): every house is judged by its own whites, blacks and clipping, not by average brightness or colour.
     Average brightness depends on what is in the room: a white empty house and a dark timber house can both be right.
     Tested on 10 real jobs (285 finals) plus copies made 0.35 stop darker, 0.35 and 0.6 stop brighter, and with lifted blacks.
     Set medians: whites real 213-233, darker copies 188-209, a first edit Baker sent back as grey 207. Clipping real up to 0.6%, brighter copies 1.1%+.
     Darkest quarter of the set: blacks real 5-34, washed copies 48+. */
  var B = { whiteLo: 212, whiteMin: 195, setClip: 1, clipFix: 5, clip: 1.5, blackSet: 42, crunch: 6000, darkRoom: 95,
    skySat: 0.45, skyLum: 170, skyPale: 0.05, extDark: 100, glow: 7, extHot: 240, extCast: 10, flatP5: 75, flatRng: 150,
    setCastLo: -2, setCastHi: 11, setSd: 9, orangeSet: 30 };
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
  /* v16: a side by side picture instead of a "% of raw colour" number. Tested 30 Dec 2026: the number flagged two good photos and
     missed three carpets edited brown, while the picture shows them at once. The raw is balanced on the same whites as the edit. */
  function rawCompare(finalIm, rawFile) {
    return rawPreview(rawFile).then(function (o) {
      var w = 480, h = 320, n = w * h, get = function (im) { var c = document.createElement("canvas"); c.width = w; c.height = h; var x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h); };
      var fd = get(finalIm), rd = get(o.im), f = fd.data, q = rd.data, i, k, sf = [0, 0, 0], sr = [0, 0, 0], m = 0; URL.revokeObjectURL(o.url);
      for (i = 0; i < n * 4; i += 4) {
        var mx = Math.max(f[i], f[i + 1], f[i + 2]), mn = Math.min(f[i], f[i + 1], f[i + 2]);
        if (mn > 185 && mx < 250 && mx - mn < 18 && Math.max(q[i], q[i + 1], q[i + 2]) < 245) { for (k = 0; k < 3; k++) { sf[k] += f[i + k]; sr[k] += q[i + k]; } m++; }
      }
      if (m > n * 0.05) for (k = 0; k < 3; k++) { var g = Math.min(4, sf[k] / Math.max(1, sr[k])); for (i = k; i < n * 4; i += 4) q[i] = Math.min(255, q[i] * g); }
      var c = document.createElement("canvas"); c.width = w * 2 + 6; c.height = h; var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, h); x.putImageData(rd, 0, 0); x.putImageData(fd, w + 6, 0);
      return c.toDataURL("image/jpeg", 0.85);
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
      var p55 = pct(0.55), p5 = pct(0.05), black = pct(0.005), p95 = pct(0.95);
      var botN = 0, orangeN = 0, wr = 0, wg = 0, wb = 0, wc = 0, topBlue = 0, skyS = 0, topN = 0, topRows = Math.floor(h / 3), top5 = Math.floor(h / 5), warmSky = 0, top5N = 0, green = 0, greenS = 0, ceil = 0, skyL = 0, whH = new Uint32Array(256), whN = 0;
      for (var y = 0; y < h; y++) for (var xx = 0; xx < w; xx++) {
        var j = (y * w + xx) * 4, r = d[j], g = d[j + 1], b = d[j + 2], LL = (r + g + b) / 3, mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = (mx - mn) / (mx + 1);
        satSum += sat;
        if (mx > 115 && (mx - mn) > 0.45 * mx) { var hue = mx === r ? ((g - b) / (mx - mn)) * 60 : mx === g ? 120 + ((b - r) / (mx - mn)) * 60 : 240 + ((r - g) / (mx - mn)) * 60; if (hue >= 5 && hue <= 40) glowN++; }
        if (LL > p55 && LL < 250 && sat < 0.1) { wr += r; wg += g; wb += b; wc++; }
        if (y < topRows) { topN++; if (b > r + 15 && b > 120 && b > g + 8) { topBlue++; skyS += sat; skyL += LL; } if (LL > 175 && sat < 0.07) ceil++; if (LL > 140 && sat < 0.08) { whH[LL | 0]++; whN++; } }
        if (y < top5) { top5N++; if (LL > 140 && r > b + 12 && sat > 0.08 && sat < 0.55) warmSky++; }
        if (g > r + 8 && g > b + 8 && sat > 0.18) { green++; greenS += sat; }
        if (y > h * 0.7) { botN++; if (mx > 110 && sat > 0.35 && mx === r && b < g) { var hu = ((g - b) / (mx - mn)) * 60; if (hu >= 10 && hu <= 40) orangeN++; } }
      }
      var wall = wc ? [wr / wc, wg / wc, wb / wc] : [0, 0, 0];
      /* v16: how white the whites are = 80th percentile of the near-neutral bright pixels in the top third (ceiling, upper walls) */
      var white = null; if (whN > topN * 0.5) { var wa0 = 0; for (var wk = 0; wk < 256; wk++) { wa0 += whH[wk]; if (wa0 >= whN * 0.8) { white = wk; break; } } }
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
      var base = { orange: botN ? orangeN / botN * 100 : 0, local: local, sat: satSum / n * 100, dark: darkN / n, sd: Math.sqrt(Math.max(0, sumL2 / n - Math.pow(sumL / n, 2))), glow: glowN / n * 100, crunch: crunch, cmp: null, hasRaw: !!rawFile };
      var fin = function (cmp) { base.cmp = cmp; URL.revokeObjectURL(o.url); return Object.assign(base, { name: file.name, W: W, H: H, kind: (sumL / n > 232 && satSum / n * 100 < 5) ? "PLAN" : isExt ? "EXT" : "INT", dusk: dusk, L: sumL / n, wallW: (wall[0] + wall[1] + wall[2]) / 3,
               cast: wall[0] - wall[2], p5: p5, rng: p95 - p5, p95: p95, greenF: greenF, greenSat: green ? greenS / green : 0, clip: clip / n * 100, skySat: topBlue ? skyS / topBlue : 0, skyLum: topBlue ? skyL / topBlue : 0, blueFrac: blueFrac, hash: hash, ch: ch, lay: lay, thumb: thumb, white: white, black: black }); };
      return rawFile ? rawCompare(im, rawFile).then(fin) : fin(null);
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
      if (r.white != null && r.white < B.whiteMin) f.push({ m: 1, k: "dark", t: "Room too dark: the whites are grey (" + r.white + ", target 213-233). Lift the exposure until ceilings and trims are clean white." });
      else if (r.white == null && r.L < B.darkRoom) f.push({ k: "dark", t: "Dark photo with no white ceiling to judge by. Compare it with the raw." });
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
    if (r.clip > (r.kind === "INT" ? B.clipFix : B.clip)) f.push({ m: 1, k: "clip", t: "Blown highlights (" + r.clip.toFixed(1) + "% is pure white with no detail). Bring the exposure down and recover the windows and whites." });
    else if (r.clip > B.clip) f.push({ k: "clip", t: "Small blown areas (" + r.clip.toFixed(1) + "%). Fine on a light or a sheer curtain. Fix it if it is a wall, tile or window view." });
    return f;
  }

  function run(files) {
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
    /* grey whites are judged on the whole set, because one room can really have grey walls. Needs 5+ interiors. */
    var med = function (a) { a = a.slice().sort(function (x, y) { return x - y; }); return a.length ? a[a.length >> 1] : null; };
    var wh = rs.filter(function (r) { return r.kind === "INT" && r.white != null; }), whMed = wh.length ? med(wh.map(function (r) { return r.white; })) : null, greySet = wh.length >= 5 && whMed < B.whiteLo;
    if (greySet) wh.forEach(function (r) { if (r.white < B.whiteLo && r.white >= B.whiteMin) r.f.unshift({ m: 1, k: "grey", t: "Whites look grey (" + r.white + ", target 213-233). Lift the exposure until ceilings and trims are clean white, without clipping." }); });
    try { window.__scRes = rs.map(function (r) { return { n: r.name, k: r.kind, wh: r.white, bk: r.black, fl: r.f.map(function (x) { return (x.m ? "!" : "") + x.k; }).join(","), L: +r.L.toFixed(1), p5: r.p5, p95: r.p95, sd: +r.sd.toFixed(1), dark: +r.dark.toFixed(3), sat: +r.sat.toFixed(1), or: +r.orange.toFixed(1), lc: +r.local.toFixed(1), ww: +r.wallW.toFixed(0), ca: +r.cast.toFixed(1), cr: Math.round(r.crunch), cl: +r.clip.toFixed(2), gl: +r.glow.toFixed(1), du: r.dusk ? 1 : 0, bf: +r.blueFrac.toFixed(2), sl: +r.skyLum.toFixed(0), ss: +r.skySat.toFixed(2), rng: r.rng }; }); } catch (e) { }
    var ints = rs.filter(function (r) { return r.kind === "INT"; });
    var avg = function (a, k) { return a.length ? a.reduce(function (s, r) { return s + r[k]; }, 0) / a.length : 0; };
    var aw = avg(ints, "wallW"), ac = med(ints.map(function (r) { return r.cast; }));
    var nRaw = rs.filter(function (r) { return r.cmp; }).length;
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
    if (greySet) setFails.push("Whites look grey across the set (" + whMed + ", target 213-233). Lift the exposure on every interior until ceilings, doors and trims are clean white, without clipping.");
    if (ints.length) {
      var blacks = ints.map(function (r) { return r.black; }).sort(function (x, y) { return x - y; }), mBlack = blacks[blacks.length >> 2], mClip = med(ints.map(function (r) { return r.clip; })), aor = avg(ints, "orange"), many = ints.length >= 5;
      if (many && mClip > B.setClip) setFails.push("Whole set too bright: whites are losing their detail (" + mClip.toFixed(1) + "% blown on a typical photo, target under 1%). Bring every interior down.");
      if (many && mBlack > B.blackSet) setFails.push("Whole set washed out: almost no photo has a real black (" + mBlack + ", target under " + B.blackSet + "). Set a true black point on every photo.");
      if (ac < B.setCastLo) setIssues.push("Set cold/grey (warmth " + ac.toFixed(1) + "). Match the wall colour in the raws.");
      if (ac > B.setCastHi) setIssues.push("Set warm/cream (warmth +" + ac.toFixed(1) + "). Only fix if warmer than the real walls.");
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
    var verdict = setFails.length ? "REDO THE SET before you upload" : major.length > 3 ? "FIX " + major.length + " PHOTOS, then upload" : major.length ? "READY after " + major.length + " quick fix" + (major.length > 1 ? "es" : "") + ". Do the eye checks" : nRaw ? "Brightness, whites and sharpness PASSED. Now compare the colours below, then do the eye checks" : "Brightness, whites and sharpness PASSED. Colours are not checked yet: compare them with the raws, then do the eye checks";
    var cls = setFails.length ? "s-lo" : major.length > 3 ? "s-mid" : "s-hi";
    var job = (jobEl.value || "").trim() || "Untitled job";
    var when = new Date().toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" });

    var html = '<div class="scr" id="scReport"><div class="scr-head"><div><div class="job">' + esc(job) + '</div><div class="meta">Self-check ' + VER + ' · run ' + esc(when) + ' · ' + rs.length + ' photos (' + ints.length + ' interior, ' + rs.filter(function (r) { return r.kind === "EXT"; }).length + ' exterior)</div></div><span class="score ' + cls + '">' + score + '/10 ' + 'before colours' + '</span></div>' +
      '<p class="vd"><b>' + verdict + '.</b></p>' +
      '<div class="scr-stats"><div><b>' + (whMed == null ? "–" : whMed) + '</b><span>Whites (target 213-233)</span></div><div><b>' + nRaw + '</b><span>Raws to compare</span></div><div><b>' + (ints.length ? mClip.toFixed(1) + "%" : "–") + '</b><span>Blown (target under 1%)</span></div><div><b>' + major.length + '</b><span>Photos to fix</span></div><div><b>' + dupes.length + '</b><span>Possible duplicates</span></div></div>';
    if (!nRaw) html += '<p class="vd"><b>Colours not checked:</b> no raw files added. To check colour against the real house, drop the same-named 0EV raw (e.g. DSC01234.ARW for DSC01234.jpg) for at least three rooms together with the photos. Raws stay on your computer.</p>';
    if (setFails.length) html += '<h4>Must fix (whole set)</h4><ul>' + setFails.map(function (s) { return "<li><b>" + esc(s) + "</b></li>"; }).join("") + "</ul>";
    html += '<h4>Photos to fix</h4>' + (major.length ? '<div class="scr-grid">' + major.map(function (r) {
      return '<div class="note"><img src="' + r.thumb + '" alt=""><p><span class="tag bad">Fix</span> <span class="meta">' + esc(r.name) + ' · ' + r.kind + '</span></p><ul>' + r.f.filter(function (x) { return x.m; }).map(function (x) { return "<li>" + esc(x.t) + "</li>"; }).join("") + '</ul></div>';
    }).join("") + "</div>" : '<p>None.</p>');
    if (setIssues.length || nMinor || dupes.length) html += '<details class="scr-all"><summary>Notes to check (' + (setIssues.length + nMinor + dupes.length) + '), not deal-breakers</summary>' +
      (setIssues.length ? '<ul>' + setIssues.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>" : "") +
      (dupes.length ? '<p class="meta">Possible duplicates:</p><ul>' + dupes.map(function (p) { return "<li>" + esc(p[0]) + " ≈ " + esc(p[1]) + "</li>"; }).join("") + "</ul>" : "") +
      '<ul>' + rs.filter(function (r) { return r.f.some(function (x) { return !x.m; }); }).map(function (r) { return "<li><b>" + esc(r.name) + "</b>: " + r.f.filter(function (x) { return !x.m; }).map(function (x) { return esc(x.t); }).join(" ") + "</li>"; }).join("") + "</ul></details>";
    if (nRaw) html += '<h4>Compare the colours with the raw</h4><p class="vd">Left is the camera raw, balanced on the same whites. Right is your edit. Carpet, floor, timber, benches and walls must be the same colour on both. The raw is darker, so look at the colour, not the brightness.</p><div class="scr-cmp">' + rs.filter(function (r) { return r.cmp; }).map(function (r) { return '<div class="note"><img src="' + r.cmp + '" alt="' + esc(r.name) + ': raw on the left, edit on the right"><p class="meta">' + esc(r.name) + '</p></div>'; }).join("") + '</div>';
    html += '<h4>Eye checks (zoom to 100% on every photo; tools can\'t catch these)</h4><ul class="scr-eye">' + EYE.map(function (e) { return '<li><label><input type="checkbox"><span>' + esc(e) + "</span></label></li>"; }).join("") + "</ul>";
    html += '<details class="scr-all"><summary>All photo numbers</summary><table><thead><tr><th>File</th><th>Type</th><th>Whites</th><th>Warmth</th><th>Brightness</th><th>Colour</th><th>Vs raw</th><th>Detail</th><th>Clipped</th><th>Size</th></tr></thead><tbody>' +
      rs.map(function (r) { return "<tr" + (r.f.length ? ' class="flag"' : "") + "><td>" + esc(r.name) + "</td><td>" + r.kind + "</td><td>" + (r.white == null ? "–" : r.white) + "</td><td>" + r.cast.toFixed(1) + "</td><td>" + r.L.toFixed(0) + "</td><td>" + r.sat.toFixed(1) + "</td><td>" + (r.cmp ? "Compare" : "–") + "</td><td>" + r.crunch.toFixed(0) + "</td><td>" + r.clip.toFixed(1) + "%</td><td>" + r.W + "×" + r.H + "</td></tr>"; }).join("") + "</tbody></table></details>" +
      '<p class="meta" style="margin-top:12px">Tested on 10 real Baker jobs (30 Dec 2026), from white empty homes to dark timber ones. It checks whites, blown areas, blacks, sharpening, sky, sizes and duplicates. <b>It cannot see a wrong colour by itself</b>, such as a grey carpet edited brown: add the raws and compare by eye. The raw pictures come from the small preview inside the raw, so use them to spot a wrong colour, then check it in your editor. Covered patios can read as "interior". The tool never asks for more HDR, saturation, sharpening or shadow lift: when unsure, match the raw; if a flag is wrong, tell us why when you upload. Baker checks every job by eye.</p>' +
      '<div class="scr-btns"><button type="button" id="scCopy">Copy report text</button><button type="button" id="scPrint">Print / save PDF</button></div></div>';
    out.innerHTML = html;

    var txt = "BAKER SELF-CHECK " + VER + ": " + job + "\n" + when + " · " + rs.length + " photos\nScore (" + "before colours" + "): " + score + "/10, " + verdict +
      "\nWhites " + (whMed == null ? "-" : whMed) + " (target 213-233) · Blown " + (ints.length ? mClip.toFixed(1) + "%" : "-") + " (under 1%) · " + nRaw + " photos with a raw to compare\n" +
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
