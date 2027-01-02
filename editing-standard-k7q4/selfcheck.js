/* Baker Production web checker: runs entirely in the browser. Photos and raws are never uploaded.
   v20 (31 Dec 2026): checks on a picked property are also sent to Baker, for the team page /photo-checks in Studio.
   v19 (31 Dec 2026): pick a property and its raws are already there, saved overnight by workers/raws in the Studio repo.
   v17 (30 Dec 2026): lines every finished photo up with its camera raw, compares them area by area and numbers the problem areas.
   The area checks live in checker/ (engine = measuring, judge = limits and words, raw = reading the .ARW, lean = straight walls).
   Red numbers are clear faults and lower the score. Amber "look at this" boxes never lower it.
   v39 (2 Jan 2027): twilight mode finds dusk photos without raws, and asks about skies that are not blue at the top, purple, or full of pink cloud (twilight guide). A job with clear faults in more than 1 in 10 photos is sent back whole (Jason's rule).
   Day photos by default. Twilight mode (v34, checker/photo-twilight.js) judges the outside dusk photos by their own rules. The whole-photo checks below (whites, blown areas, blacks, sky, sizes) are from v16. */
(function () {
  var VER = "v41 · 2 Jan 2027"; /* bump on every rule change */
  /* v16 (30 Dec 2026): every house is judged by its own whites, blacks and clipping, not by average brightness or colour.
     Average brightness depends on what is in the room: a white empty house and a dark timber house can both be right.
     Tested on 10 real jobs (285 finals) plus copies made 0.35 stop darker, 0.35 and 0.6 stop brighter, and with lifted blacks.
     Set medians: whites real 213-233, darker copies 188-209, a first edit Baker sent back as grey 207. Clipping real up to 0.6%, brighter copies 1.1%+.
     Darkest quarter of the set: blacks real 5-34, washed copies 48+. */
  var B = { whiteLo: 212, whiteMin: 195, setClip: 1, clipFix: 5, clip: 1.5, blackSet: 42, washed: 57, washN: 4, paleSky: 15.5, crunch: 6000, darkRoom: 95,
    skySat: 0.45, skyLum: 170, skyPale: 0.05, extDark: 100, glow: 7, extHot: 240, extCast: 10, flatP5: 75, flatRng: 150,
    setCastLo: -2, setCastHi: 11, setSd: 9, orangeSet: 30 };
  var $ = function (id) { return document.getElementById(id); };
  var twi = false; /* Day or Twilight, picked on the page */
  var drop = $("scDrop"), input = $("scInput"), out = $("scOut"), jobEl = $("scJob");
  if (!drop) return;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); };

  ["dragenter", "dragover"].forEach(function (e) { drop.addEventListener(e, function (ev) { ev.preventDefault(); drop.classList.add("over"); }); });
  ["dragleave", "drop"].forEach(function (e) { drop.addEventListener(e, function (ev) { ev.preventDefault(); drop.classList.remove("over"); }); });
  /* folders can be dropped too */
  function walk(en) { return new Promise(function (ok) { if (!en) return ok([]); if (en.isFile) return en.file(function (f) { ok([f]); }, function () { ok([]); }); var rd = en.createReader(), all = []; (function more() { rd.readEntries(function (es) { if (!es.length) return Promise.all(all.map(walk)).then(function (a) { ok([].concat.apply([], a)); }); all = all.concat(Array.prototype.slice.call(es)); more(); }, function () { ok([]); }); })(); }); }
  drop.addEventListener("drop", function (ev) { var it = ev.dataTransfer.items, en = it && it.length && it[0].webkitGetAsEntry ? Array.prototype.map.call(it, function (i) { return i.webkitGetAsEntry(); }).filter(Boolean) : null; if (en && en.some(function (e) { return e.isDirectory; })) Promise.all(en.map(walk)).then(function (a) { run([].concat.apply([], a)); }); else run(ev.dataTransfer.files); });
  if (input && input.accept) input.accept = input.accept + ",.arw,.ARW";
  var dirBtn = $("scDir"), dirIn = $("scDirIn"); if (dirBtn && dirIn) { dirBtn.addEventListener("click", function () { dirIn.click(); }); dirIn.addEventListener("change", function () { run(dirIn.files); dirIn.value = ""; }); }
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

  /* ---- area checks against the raw, done in background workers ---- */
  var BASE = (document.currentScript && document.currentScript.src || "").replace(/[^\/]*$/, "") || "", pool = [], wait = {}, nid = 0, hints = [];
  function worker() { var free = pool.filter(function (p) { return !p.busy; })[0]; if (free) return free; var w = { w: new Worker(BASE + "checker/worker.js?v=28"), busy: false }; w.w.onmessage = function (e) { var f = wait[e.data.id]; delete wait[e.data.id]; w.busy = false; if (f) f(e.data); }; w.w.onerror = function () { w.busy = false; Object.keys(wait).forEach(function (k) { if (wait[k].owner === w) { var f = wait[k]; delete wait[k]; f({ error: "The area check could not start in this browser" }); } }); }; pool.push(w); return w; }
  function areas(im, W, H, kind, rawFiles, more) {
    return new Promise(function (ok) {
      var c = document.createElement("canvas"); c.width = W; c.height = H; var x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0); var px = x.getImageData(0, 0, W, H).data.buffer; c.width = c.height = 1;
      var w = worker(), id = ++nid; w.busy = true; wait[id] = ok; wait[id].owner = w; w.w.postMessage({ id: id, px: px, W: W, H: H, kind: kind, raws: rawFiles || [], more: more || [], hint: lens(), twilight: twi }, [px]);
    }).then(function (r) { if (r.hint) hints.push({ q: r.q, k: kind, M: r.hint }); return r; }).catch(function (e) { return { error: String(e && e.message || e) }; });
  }
  /* close-ups at close to full size, for the look by eye */
  function zoomPics(im, zs) { return (zs || []).map(function (z) { var W = im.naturalWidth, H = im.naturalHeight, c = document.createElement("canvas"), w = Math.min(760, Math.round(z.w * W)); c.width = w; c.height = Math.round(w * (z.h * H) / (z.w * W)); var x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(im, z.x * W, z.y * H, z.w * W, z.h * H, 0, 0, c.width, c.height); return { k: z.k, src: c.toDataURL("image/jpeg", 0.86) }; }); }
  /* the finished photo with its numbered boxes, and the camera shot under or beside it */
  function drawMarks(im, r) {
    var w = 1100, h = Math.round(w * r.h / r.w), c = document.createElement("canvas"); if (r.h > r.w) { h = 1000; w = Math.round(h * r.w / r.h); } var K = Math.max(1, Math.min(1.6, im.naturalWidth / w)); /* big enough to open full screen */ c.width = Math.round(w * K); c.height = Math.round(h * K); var x = c.getContext("2d"); x.scale(K, K); x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, w, h);
    var n = 0, sx = w / r.gx, sy = h / r.gy;
    r.judge.marks.forEach(function (m) { m.no = m.fix ? ++n : 0; }); r.judge.marks.forEach(function (m) { if (!m.fix) m.no = ++n; if (!m.box) return;
      var col = m.fix ? "#E5003C" : "#F5A300", b = [m.box[0] * sx + 3, m.box[1] * sy + 3, (m.box[2] - m.box[0]) * sx - 6, (m.box[3] - m.box[1]) * sy - 6]; x.lineWidth = 7; x.strokeStyle = "rgba(255,255,255,.85)"; x.setLineDash(m.fix ? [] : [16, 10]); x.strokeRect(b[0], b[1], b[2], b[3]); x.lineWidth = 4; x.strokeStyle = col; x.strokeRect(b[0], b[1], b[2], b[3]); x.setLineDash([]); });
    r.judge.marks.forEach(function (m) { if (!m.box) return; var X = Math.min(w - 20, m.box[0] * sx + 22), Y = Math.min(h - 20, m.box[1] * sy + 22); while (r.judge.marks.some(function (q) { return q !== m && q.px && Math.abs(q.px[0] - X) < 36 && Math.abs(q.px[1] - Y) < 36; })) X += 38; m.px = [X, Y]; x.beginPath(); x.arc(X, Y, 18, 0, 7); x.fillStyle = m.fix ? "#E5003C" : "#F5A300"; x.fill(); x.lineWidth = 2.5; x.strokeStyle = "#fff"; x.stroke(); x.fillStyle = m.fix ? "#fff" : "#1a1a1a"; x.font = "700 21px system-ui,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(m.no, X, Y + 1); });
    r.pic = c.toDataURL("image/jpeg", 0.84);
    if (r.shot) { var a = document.createElement("canvas"); a.width = r.w; a.height = r.h; a.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(r.shot), r.w, r.h), 0, 0); var sw = Math.min(r.w, Math.round(w * K)), sh = Math.round(sw * r.h / r.w); c.width = sw; c.height = sh; x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(a, 0, 0, sw, sh); r.raw = c.toDataURL("image/jpeg", 0.82); r.shot = null; }
  }

  /* the photos that lined up best with their raw: two inside, one outside. Hard ones learn the lens from them. */
  function lens() { var top = function (k, n) { return hints.filter(function (x) { return x.k === k; }).sort(function (a, b) { return b.q - a.q; }).slice(0, n); }; var l = top("INT", 2).concat(top("EXT", 1)); return l.length ? l.map(function (x) { return x.M; }) : null; }

  /* v40: how blue the top of the day sky is. Our 8 approved day skies come out at 18 to 24, the old pale ones at 9 to 15.
     Sky = pale blue that joins the top edge. Null when there is not enough open sky at the top to judge. */
  function skyBlue(d, w, h) {
    var n = w * h, B1 = new Float32Array(n), ok = new Uint8Array(n), lin = function (v) { v /= 255; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; }, f = function (t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; }, T = []; for (var q = 0; q < 256; q++) T.push(lin(q));
    for (var i = 0; i < n; i++) { var r = T[d[i * 4]], g = T[d[i * 4 + 1]], b = T[d[i * 4 + 2]], Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), Z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.0888); B1[i] = 200 * (Y - Z); ok[i] = 116 * Y - 16 > 72 && d[i * 4 + 2] >= d[i * 4] - 2 && B1[i] < 1 ? 1 : 0; }
    var st = [], seen = new Uint8Array(n); for (var x = 0; x < w; x++) if (ok[x + 2 * w]) { st.push(x + 2 * w); seen[x + 2 * w] = 1; }
    while (st.length) { var k = st.pop(), kx = k % w; if (kx && ok[k - 1] && !seen[k - 1]) { seen[k - 1] = 1; st.push(k - 1); } if (kx < w - 1 && ok[k + 1] && !seen[k + 1]) { seen[k + 1] = 1; st.push(k + 1); } if (k >= w && ok[k - w] && !seen[k - w]) { seen[k - w] = 1; st.push(k - w); } if (k < n - w && ok[k + w] && !seen[k + w]) { seen[k + w] = 1; st.push(k + w); } }
    var v = [], third = 0; for (var j = 0; j < n / 3; j++) if (seen[j]) { third++; if (j < n * 0.2) v.push(-B1[j]); }
    if (third < n / 3 * 0.15 || v.length < n * 0.012) return null; v.sort(function (m, o) { return m - o; }); return v[v.length >> 1];
  }

  function analyse(file, rawFiles, more) {
    return loadImg(file).then(function (o) {
      var im = o.im, W = im.naturalWidth, H = im.naturalHeight;
      var w = 800, h = Math.max(1, Math.round(800 * H / W));
      var c = document.createElement("canvas"); c.width = w; c.height = h;
      var x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
      var d = x.getImageData(0, 0, w, h).data, n = w * h;
      var hist = new Uint32Array(256), sumL = 0, sumL2 = 0, clip = 0, darkN = 0, satSum = 0, glowN = 0;
      for (var i = 0; i < d.length; i += 4) { var L = (d[i] + d[i + 1] + d[i + 2]) / 3; hist[L | 0]++; sumL += L; sumL2 += L * L; if (L < 100) darkN++; if (L >= 252) clip++; }
      var pct = function (p) { var t = n * p, a = 0; for (var k = 0; k < 256; k++) { a += hist[k]; if (a >= t) return k; } return 255; };
      var p55 = pct(0.55), p5 = pct(0.05), black = pct(0.005), p95 = pct(0.95);
      var botN = 0, orangeN = 0, wr = 0, wg = 0, wb = 0, wc = 0, topBlue = 0, rough = 0, prev = 0, skyS = 0, topN = 0, topRows = Math.floor(h / 3), top5 = Math.floor(h / 5), warmSky = 0, top5N = 0, green = 0, greenS = 0, ceil = 0, skyL = 0, whH = new Uint32Array(256), whN = 0;
      for (var y = 0; y < h; y++) for (var xx = 0; xx < w; xx++) {
        var j = (y * w + xx) * 4, r = d[j], g = d[j + 1], b = d[j + 2], LL = (r + g + b) / 3, mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = (mx - mn) / (mx + 1);
        satSum += sat;
        if (mx > 115 && (mx - mn) > 0.45 * mx) { var hue = mx === r ? ((g - b) / (mx - mn)) * 60 : mx === g ? 120 + ((b - r) / (mx - mn)) * 60 : 240 + ((r - g) / (mx - mn)) * 60; if (hue >= 5 && hue <= 40) glowN++; }
        if (LL > p55 && LL < 250 && sat < 0.1) { wr += r; wg += g; wb += b; wc++; }
        if (y < topRows) { topN++; if (b > r + 15 && b > 120 && b > g + 8) { topBlue++; skyS += sat; skyL += LL; if (xx && Math.abs(LL - prev) > 6) rough++; } if (LL > 175 && sat < 0.07) ceil++; if (LL > 140 && sat < 0.08) { whH[LL | 0]++; whN++; } prev = LL; }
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
      var s = document.createElement("canvas"); s.width = 9; s.height = 8; var sx = s.getContext("2d"); sx.drawImage(im, 0, 0, 9, 8);
      var sd = sx.getImageData(0, 0, 9, 8).data, gray = [];
      for (var q = 0; q < sd.length; q += 4) gray.push(0.299 * sd[q] + 0.587 * sd[q + 1] + 0.114 * sd[q + 2]);
      var hash = []; for (var ry = 0; ry < 8; ry++) for (var rx = 0; rx < 8; rx++) hash.push(gray[ry * 9 + rx + 1] > gray[ry * 9 + rx] ? 1 : 0);
      var t = document.createElement("canvas"); t.width = 320; t.height = Math.round(320 * H / W); t.getContext("2d").drawImage(im, 0, 0, t.width, t.height);
      var thumb = t.toDataURL("image/jpeg", 0.7);
      /* over-sharpening: Laplacian variance at 1500px wide (same as the QC gate) */
      var cw = 1500, chh = Math.max(1, Math.round(1500 * H / W)), cc = document.createElement("canvas"); cc.width = cw; cc.height = chh;
      var ccx = cc.getContext("2d", { willReadFrequently: true }); ccx.imageSmoothingQuality = "high"; ccx.drawImage(im, 0, 0, cw, chh);
      var cd = ccx.getImageData(0, 0, cw, chh).data, gy = new Float32Array(cw * chh); for (var ci = 0; ci < cw * chh; ci++) gy[ci] = 0.299 * cd[ci * 4] + 0.587 * cd[ci * 4 + 1] + 0.114 * cd[ci * 4 + 2];
      /* v36: how dark the darkest parts are, leaving the sky out. Lifted shadows make an outside photo look washed out */
      var dh = new Uint32Array(256), dn = 0; for (var di = 0; di < cw * chh; di++) { if (cd[di * 4 + 2] > cd[di * 4] + 10 && gy[di] > 130) continue; dh[gy[di] | 0]++; dn++; } var deep = 0; for (var dk = 0, ds = 0; dk < 256; dk++) { ds += dh[dk]; if (ds >= dn * 0.05) { deep = dk; break; } }
      var ls = 0, ls2 = 0, ln = 0; for (var cy = 1; cy < chh - 1; cy++) for (var cx = 1; cx < cw - 1; cx++) { var q0 = cy * cw + cx, lv = gy[q0 - 1] + gy[q0 + 1] + gy[q0 - cw] + gy[q0 + cw] - 4 * gy[q0]; ls += lv; ls2 += lv * lv; ln++; }
      var crunch = ls2 / ln - Math.pow(ls / ln, 2);
      var lw = 240, lh = Math.max(1, Math.round(240 * H / W)), lc = document.createElement("canvas"); lc.width = lw; lc.height = lh; var lcx = lc.getContext("2d", { willReadFrequently: true }); lcx.drawImage(im, 0, 0, lw, lh);
      var la = lcx.getImageData(0, 0, lw, lh).data, sm = document.createElement("canvas"); sm.width = 16; sm.height = Math.max(1, Math.round(16 * H / W)); var smx = sm.getContext("2d"); smx.imageSmoothingQuality = "high"; smx.drawImage(lc, 0, 0, sm.width, sm.height);
      lcx.imageSmoothingQuality = "high"; lcx.drawImage(sm, 0, 0, lw, lh); var lb = lcx.getImageData(0, 0, lw, lh).data, locS = 0;
      for (var li = 0; li < la.length; li += 4) locS += Math.abs((la[li] + la[li + 1] + la[li + 2]) - (lb[li] + lb[li + 1] + lb[li + 2])) / 3;
      var local = locS / (lw * lh);
      var base = { orange: botN ? orangeN / botN * 100 : 0, local: local, sat: satSum / n * 100, dark: darkN / n, sd: Math.sqrt(Math.max(0, sumL2 / n - Math.pow(sumL / n, 2))), glow: glowN / n * 100, crunch: crunch, cmp: null, hasRaw: !!(rawFiles && rawFiles.length) };
      /* a floor plan is mostly plain white paper. A washed-out white room is not, and a photo with a raw never is. */
      var paper = 0; for (var pk = 250; pk < 256; pk++) paper += hist[pk]; var isPlan = !(rawFiles && rawFiles.length) && !/DSC_?\d/i.test(file.name) && sumL / n > 215 && paper / n > 0.45 && satSum / n * 100 < 8;
      /* a thin strip left along an edge after cropping: 8 lines or less at full size, and different along nearly the whole edge */
      var strips = ["top", "bottom", "left", "right"].filter(function (side) {
        var tb = side === "top" || side === "bottom", sc = document.createElement("canvas"); sc.width = tb ? 100 : 30; sc.height = tb ? 30 : 100; var sq = sc.getContext("2d", { willReadFrequently: true }); sq.imageSmoothingQuality = "high";
        if (tb) sq.drawImage(im, 0, side === "top" ? 0 : H - 30, W, 30, 0, 0, 100, 30); else sq.drawImage(im, side === "left" ? 0 : W - 30, 0, 30, H, 0, 0, 30, 100);
        var e = sq.getImageData(0, 0, sc.width, sc.height).data, at = function (line, k) { if (side === "bottom" || side === "right") line = 29 - line; var i = (tb ? line * 100 + k : k * 30 + line) * 4; return (e[i] + e[i + 1] + e[i + 2]) / 3; };
        var share = function (line) { var c = 0; for (var k = 0; k < 100; k++) { var lo = 255, hi = 0, m = 0; for (var u = 14; u < 28; u++) { var v = at(u, k); m += v / 14; lo = Math.min(lo, v); hi = Math.max(hi, v); } if (Math.abs(at(line, k) - m) > Math.max(14, 1.5 * (hi - lo))) c++; } return c / 100; };
        if (share(0) < 0.93) return false; for (var z = 1; z <= 8; z++) if (share(z) < 0.5) return true; return false; });
      var fin = function (cmp) { base.cmp = cmp; URL.revokeObjectURL(o.url); return Object.assign(base, { strips: strips, name: file.name, size: file.size, W: W, H: H, kind: isPlan ? "PLAN" : cmp && cmp.judge && cmp.judge.twilight ? "EXT" : isExt ? "EXT" : "INT", dusk: !!(cmp && cmp.judge && cmp.judge.twilight), L: sumL / n, wallW: (wall[0] + wall[1] + wall[2]) / 3,
               cast: wall[0] - wall[2], p5: p5, rng: p95 - p5, p95: p95, greenF: greenF, greenSat: green ? greenS / green : 0, clip: clip / n * 100, skySat: topBlue ? skyS / topBlue : 0, skyLum: topBlue ? skyL / topBlue : 0, blueFrac: blueFrac, skyRough: topBlue ? rough / topBlue : 0, size: file.size, hash: hash, skyB: isExt ? skyBlue(d, w, h) : null, thumb: thumb, white: white, black: black, deep: deep }); };
      var kind = isPlan ? "PLAN" : isExt ? "EXT" : "INT"; if (kind === "PLAN") return fin(null);
      return areas(im, W, H, kind, rawFiles, more).then(function (r) { if (!r.error) { drawMarks(im, r); r.zoom = zoomPics(im, r.judge.zooms); } return fin(r); });
    });
  }

  /* the checker can't measure these well, so a person looks, with close-ups, and the score waits for the ticks (v37; every window and sky since v38) */
  var EYE = [{ z: "leaf", t: "Leaves, roofs and poles against the sky: no white outlines, no missing leaves, no grey ghosts. Nothing left in the sky, such as a hand or a flare." },
    { z: "view", t: "Windows: the view looks natural. Not orange or grey, and no rainbow colours or coloured stripes on roofs, fences or frames." },
    { t: "Floors and walls: carpet, timber and tiles look real, not gritty. No smudges or patches of colour on walls." },
    { t: "Colours look real next to something white. Small things count: cupboards, cushions, curtains, plants." },
    { t: "Nothing warped, smeared or doubled. No blank strip on any edge. Reflections in TVs and glass are soft." }];
  var EYE_TWI = [{ t: "Windows and lamps have a soft warm glow. Walls, paths and grass do not turn yellow." },
    { t: "The sky is one of our approved twilight skies, the same sky in every photo of the house, and not the sky from the last twilight job." },
    { t: "No halo or light line around the roof or trees, and no noise in the dark areas." },
    { t: "The light on the house suits the sky: no hard sun shadows on the ground. Pool and garden lights are on." }];
  function flags(r) {
    var f = [];
    if (r.kind === "PLAN") return f; /* floor plans / graphics: not checked */
    if (r.kind === "INT") {
      if (r.white != null && r.white < B.whiteMin) f.push({ m: r.white < 178 ? 2 : 1, k: "dark", t: "Room too dark: the whites are grey (" + r.white + ", target 213-233). Lift the exposure until ceilings and trims are clean white." });
      else if (r.white == null && r.L < B.darkRoom) f.push({ k: "dark", t: "Dark photo with no white ceiling to judge by. Compare it with the raw." });
      if (r.crunch > B.crunch) f.push({ m: 1, k: "crunch", t: "Over-sharpened / crunchy (detail " + r.crunch.toFixed(0) + ", target under " + B.crunch + "). Remove extra sharpening, clarity and texture." });
    } else {
      if (!r.dusk && r.blueFrac > 0.15 && r.skyRough < 0.15 /* a real sky is smooth; blue beams and patio sheets are not */ && (r.skyLum < B.skyLum || r.skySat > B.skySat)) f.push({ m: 1, k: "sky", t: "Sky too dark or too strong (sky brightness " + r.skyLum.toFixed(0) + ", target 195 to 230). Use a natural clear blue, lighter near the horizon." });
      if (!r.dusk && r.blueFrac > 0.15 && r.skySat < B.skyPale) f.push({ k: "pale", t: "Sky is grey or white with no blue. Use a natural clear blue sky with light clouds." });
      if (!r.dusk && r.L > 182) f.push({ k: "washed", t: "Exterior washed out (brightness " + r.L.toFixed(0) + ", target 135-180). Bring it back to the natural light in the raw." });
      if (r.L < (r.dusk ? 80 : B.extDark)) f.push({ k: "dark", t: "Exterior darker than usual (brightness " + r.L.toFixed(0) + "). Check it against the raw and match the raw's sunlit areas. Do not add HDR or lift shadows flat." });
      if (!r.dusk && r.glow > B.glow) f.push({ k: "glow", t: "Glowing orange/red (" + r.glow.toFixed(0) + "% of the photo). Pavers, brick and roof tiles must be no brighter or more orange than the raw." });
      if (!r.dusk && r.p95 > B.extHot) f.push({ k: "hot", t: "Bright areas too hot (" + r.p95 + ", target 240 or less). Pull highlights back on ground, paths and walls." });
      if (r.p5 > B.flatP5 && r.rng < B.flatRng) f.push({ k: "flat", t: "Flat HDR look, no depth (blacks lifted to " + r.p5 + ", tonal range " + r.rng + "). Let the shadows be shadows: set a true black point." });
      if (!r.dusk && r.cast > B.extCast) f.push({ k: "orange", t: "Yellow/orange cast on the exterior (warmth +" + r.cast.toFixed(1) + "). Match the white balance of the raw." });
    }
    if (r.strips && r.strips.length) f.push({ m: 0.5, k: "strip", t: "Thin strip along the " + r.strips.join(" and ") + " edge. Crop it off." });
    if (r.clip > (r.kind === "INT" || r.dusk ? B.clipFix : B.clip)) f.push({ m: r.clip > 15 ? 3 : 1, k: "clip", t: "Blown highlights (" + r.clip.toFixed(1) + "% is pure white with no detail). Bring the exposure down and recover the windows and whites." });
    else if (r.clip > B.clip) f.push({ k: "clip", t: "Small blown areas (" + r.clip.toFixed(1) + "%). Fine on a light or a sheer curtain. Fix it if it is a wall, tile or window view." });
    return f;
  }

  var numOf = function (n) { var m = n.replace(/\.[^.]+$/, "").match(/(\d{4,6})(?!.*\d{4})/); return m ? m[1] : null; };
  /* ---- saved raws: type the access code once, pick the property, drop in only the finished photos ---- */
  var API = window.__scApi || "https://baker-raws.jasonbaker.workers.dev", box = $("scPick"), sel = $("scProp"), codeEl = $("scCode"), pmsg = $("scPickMsg"), saved = null, jobs = {}, token = null, KEEPS = $("scDropE") && $("scDropE").textContent, WHOLE = $("scDropS") && $("scDropS").textContent;
  var keep = function (t) { token = t; try { t ? localStorage.setItem("sc-token", t) : localStorage.removeItem("sc-token"); } catch (e) { } };
  var api = function (path, opt) { opt = opt || {}; if (token) opt.headers = Object.assign({ Authorization: "Bearer " + token }, opt.headers); return fetch(API + path, opt).then(function (r) { return r.json().then(function (j) { if (!r.ok) { var e = new Error(j.error || "Try again."); e.status = r.status; throw e; } return j; }); }); };
  var dayName = function (d) { return new Date(d + "T12:00:00").toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long" }); };
  function askCode(m) { keep(null); saved = null; $("scCodeRow").hidden = false; $("scPropRow").hidden = true; pmsg.textContent = m || ""; }
  function loadJobs() {
    return api("/jobs").then(function (r) {
      $("scCodeRow").hidden = true; $("scPropRow").hidden = false; var last = "", h = '<option value="">Pick the property</option>';
      jobs = {}; r.jobs.forEach(function (j) { jobs[j.id] = j; if (j.day !== last) { h += (last ? "</optgroup>" : "") + '<optgroup label="Shot ' + esc(dayName(j.day)) + '">'; last = j.day; } h += '<option value="' + esc(j.id) + '">' + esc(j.address) + (j.ready < j.total ? " (still loading, " + j.ready + " of " + j.total + ")" : "") + "</option>"; });
      sel.innerHTML = h + (last ? "</optgroup>" : ""); pmsg.textContent = r.jobs.length ? "" : "No raws saved yet. Drop the raw folder in with the photos.";
    }).catch(function (e) { if (e.status === 401) askCode(token ? "Type the access code again." : ""); else pmsg.textContent = "The property list did not load. Drop the raw folder in with the photos instead."; });
  }
  if (box && window.DecompressionStream) {
    try { token = localStorage.getItem("sc-token"); } catch (e) { }
    api("/health").then(function (h) { if (!h.ready) return; box.hidden = false; return token ? loadJobs() : askCode(); }).catch(function () { }); /* not set up or offline: the page works as before */
    $("scCodeForm").addEventListener("submit", function (ev) { ev.preventDefault(); pmsg.textContent = "Checking the code."; keep(null); api("/login", { method: "POST", body: JSON.stringify({ code: codeEl.value }) }).then(function (r) { keep(r.token); codeEl.value = ""; pmsg.textContent = ""; return loadJobs(); }).catch(function (e) { pmsg.textContent = e.status ? e.message : "No connection. Try again."; }); });
    sel.addEventListener("change", function () {
      var id = sel.value; saved = null; $("scDropT").textContent = id ? "Drop the finished photos here" : "Drop the whole job here"; if ($("scDropE")) $("scDropE").textContent = id ? "Baker gets the score and small copies of any marked photos. The full photos stay on your computer." : KEEPS; $("scDropS").textContent = id ? "Only the finished JPGs. The raws are already loaded" : WHOLE; jobEl.value = id ? sel.options[sel.selectedIndex].text.replace(/ \(still loading.*/, "") : ""; pmsg.textContent = ""; if (!id) return;
      saved = { id: id, wait: api("/jobs/" + id).then(function (r) { var m = {}; r.raws.forEach(function (x) { m[+x.n] = { url: API + "/raw/" + id + "/" + x.n, token: token, light: x.light }; }); if (sel.value === id) pmsg.textContent = r.raws.length + " raws ready. Now drop in only the finished photos."; var j = jobs[id]; if (sel.value === id && j && r.raws.length < j.total) pmsg.textContent = "Still loading: " + r.raws.length + " of " + j.total + " raws are in. Wait until they are all in, or some photos will say they have no raw."; return m; }).catch(function (e) { if (e.status === 401) askCode("Type the access code again."); else if (sel.value === id) pmsg.textContent = "The raws did not load. Pick the property again."; return null; }) };
    });
  }
  /* a picked property: send the score, the notes and the small numbered copies to Baker, so the team sees them too */
  function send(id, d) {
    var el = $("scSent"), tell = function (t) { if (el && el.isConnected) el.textContent = t; };
    return api("/results/" + id, { method: "POST", body: JSON.stringify(d.result) }).then(function (r) {
      return d.pics.reduce(function (p, x) { return p.then(function () { return fetch(x.url).then(function (b) { return b.blob(); }).then(function (b) { return api("/results/" + id + "/" + r.run + "/" + x.name, { method: "PUT", body: b }); }); }); }, Promise.resolve());
    }).then(function () { tell("Sent to Baker Production: the score, the notes and the numbered copies."); }, function (e) {
      el && el.isConnected && (el.innerHTML = '<span></span> <button type="button" class="linkbtn">Try again</button>', el.firstChild.textContent = e.status === 401 ? "Not sent to Baker. Type the access code again at the top, then run the checker again." : "Not sent to Baker.", el.lastChild.hidden = e.status === 401, el.lastChild.onclick = function () { tell("Sending the result to Baker."); send(id, d); }); });
  }
  function run(files) {
    var list = Array.prototype.slice.call(files); /* the file box empties itself, so keep our own list */
    var sid = saved && saved.id; if (saved) saved.wait.then(function (m) { if (m) check(list, m, sid); else out.innerHTML = '<p class="vd"><b>The saved raws did not load.</b> Pick the property again, or drop the raw folder in with the photos.</p>'; }); else check(list, {}, null);
  }
  function check(files, ready, sid) {
    var STAY = sid ? "Baker gets the score and small copies of any marked photos." : "They stay on your computer.";
    var raws = Object.assign({}, ready); Array.prototype.forEach.call(files, function (f) { if (/\.arw$/i.test(f.name)) { var k = numOf(f.name); if (k) raws[+k] = f; } });
    var all = Array.prototype.filter.call(files, function (f) { return /\.(jpe?g|png|webp)$/i.test(f.name) && f.name.charAt(0) !== "."; });
    files = all.filter(function (f) { return !/_(declutter|original)/i.test(f.name); }); /* Baker's own copies */
    if (!files.length) { if (all.length || Object.keys(raws).length) out.innerHTML = '<p class="vd"><b>No finished photos found.</b> Add the finished JPGs together with the raws.</p>'; return; }
    twi = !!($("scModeTwi") && $("scModeTwi").checked);
    files = files.slice().sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); });
    var near = function (f) { var k = numOf(f.name); return k ? [0, 1, 2].map(function (d) { return raws[+k - d]; }).filter(Boolean) : []; };
    /* the rest of the same bracket, up to the next finished photo */
    var nums = files.map(function (f) { return +numOf(f.name); }), rest = function (f) { var k = +numOf(f.name), o = []; if (k) for (var d = 1; d <= 6 && nums.indexOf(k + d) < 0; d++) if (raws[k + d]) o.push(raws[k + d]); return o; };
    var res = [], bad = [], i = 0, done = 0, lanes = Math.min(files.length, (navigator.deviceMemory || 8) < 8 ? 1 : Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)));
    hints = [];
    var say = function (t) { out.innerHTML = '<p class="meta" role="status">' + t + '</p><div class="scbar"><i style="width:' + Math.round(done / files.length * 100) + '%"></i></div>'; };
    var nr = Object.keys(raws).length, wr = files.filter(function (f) { return near(f).length; }).length, FOUND = !nr ? "<b>No raws found, so there will be no score.</b> Drop the raw folder in together with the photos. " : "<b>" + nr + " raws found, for " + wr + " of " + files.length + " photos.</b> "; STAY = FOUND + STAY;
    say("Checking " + files.length + " photos. " + STAY);
    var one = function (k) { return analyse(files[k], near(files[k]), rest(files[k])).then(function (r) { res[k] = r; r.src = k; }, function () { bad.push(files[k].name); }); };
    var lane = function () { if (i >= files.length) return Promise.resolve(); var k = i++; return one(k).then(function () { done++; say("Checked " + done + " of " + files.length + ". " + STAY); return lane(); }); };
    var ls = []; for (var q = 0; q < lanes; q++) ls.push(lane());
    Promise.all(ls).then(function () {
      /* plain rooms are hard to line up with the raw. Try those again with what the other photos taught us about the lens. */
      var again = hints.length ? res.filter(function (r) { return r && r.hasRaw && r.cmp && !r.cmp.error && r.cmp.q < 20; }).map(function (r) { return r.src; }) : [];
      return again.reduce(function (p, k) { return p.then(function () { say("Second look at " + esc(files[k].name)); return one(k); }); }, Promise.resolve());
    }).then(function () { report(res.filter(Boolean), bad, sid); }).catch(function (e) { out.innerHTML = '<p class="vd"><b>The checker stopped.</b> Reload the page and try again with fewer photos. (' + esc(e && e.message || e) + ')</p>'; });
  }

  var SHORT = { sharp: "Too sharp and gritty", leaves: "Leaves too sharp", added: "Extra colour", pink: "Pink tint", toored: "Door or timber too red", orange: "Red or orange tint", faded: "Washed out colour", pale: "Pale dark things", neon: "Green too strong", dark: "Too dark", deep: "Grey turned nearly black", floordark: "Floor too dark", viewblown: "Window blown out", vieworange: "Orange window view", viewdark: "Dark window view", lean: "Walls not straight", strip: "Thin strip on an edge", allsharp: "Whole photo too sharp", tint: "Whites have a tint", sky: "Sky too strong", clip: "Blown out", samesky: "Sky not switched", skypale: "Washed out sky", skyblue: "Sky not blue at the top", skylilac: "Purple sky", skypink: "Big pink clouds", skydark: "Sky too dark", noglow: "Lights gone white", toowarm: "Too orange", daylight: "Taken in daylight", early: "Taken a little early", plants: "Grass and plants too yellow", lawn: "Lawn a little too yellow", ghost: "Leaves cut off or ghosted", smudge: "Blue smudge on a wall", rainbow: "Rainbow colours through a window", stripes: "Coloured stripes through a window", grey: "Whites look grey", crunch: "Over-sharpened" };
  function report(rs, bad, sid) {
    var med = function (a) { a = a.slice().sort(function (x, y) { return x - y; }); return a.length ? a[a.length >> 1] : null; };
    rs.forEach(function (r) { r.f = flags(r); r.marks = r.cmp && r.cmp.judge ? r.cmp.judge.marks : []; r.lined = !!(r.cmp && r.cmp.raw);
      if (r.marks.some(function (m) { return m.fix && (m.kind === "sharp" || m.kind === "leaves"); })) r.f = r.f.filter(function (x) { return x.k !== "crunch"; });
      if (r.marks.some(function (m) { return m.fix && m.kind === "viewblown"; })) r.f = r.f.filter(function (x) { return x.k !== "clip"; }); });
    /* grey whites are judged on the whole set, because one room can really have grey walls. Needs 5+ interiors. */
    var wh = rs.filter(function (r) { return r.kind === "INT" && r.white != null; }), whMed = wh.length ? med(wh.map(function (r) { return r.white; })) : null, greySet = wh.length >= 5 && whMed < B.whiteLo;
    if (greySet) wh.forEach(function (r) { if (r.white < B.whiteLo && r.white >= B.whiteMin) r.f.unshift({ m: 1, k: "grey", t: "Whites look grey (" + r.white + ", target 213-233). Lift the exposure until ceilings and trims are clean white, without clipping." }); });
    var ph = rs.filter(function (r) { return r.kind !== "PLAN"; }), ints = ph.filter(function (r) { return r.kind === "INT"; });
    /* photo score: 9.5 with nothing to fix, 8.5 at best with a clear fault */
    ph.forEach(function (r) { r.maj = r.f.filter(function (x) { return x.m; }); r.fix = r.marks.filter(function (m) { return m.fix; }); r.look = r.marks.filter(function (m) { return !m.fix; });
      var c = (r.cmp && r.cmp.judge ? r.cmp.judge.cost : 0) + r.maj.reduce(function (s, x) { return s + x.m; }, 0); r.score = !r.lined ? null : c ? Math.max(4, Math.min(8.5, Math.floor((9.5 - c) * 2) / 2)) : 9.5; /* no number without the raw: it would only look like a pass */ r.bad = r.fix.length || r.maj.length; });
    var avg = function (a, f) { return a.length ? a.reduce(function (s, r) { return s + f(r); }, 0) / a.length : 0; };
    var toFix = ph.filter(function (r) { return r.bad; }), toLook = ph.filter(function (r) { return !r.bad && r.look.length; }), given = ph.filter(function (r) { return r.hasRaw; }), lined = ph.filter(function (r) { return r.lined; }), noRaw = ph.filter(function (r) { return !r.hasRaw; }), notLined = given.filter(function (r) { return !r.lined; });
    var setIssues = [], setFails = [], aw = avg(ints, function (r) { return r.wallW; }), ac = med(ints.map(function (r) { return r.cast; }));
    if (greySet) setFails.push("Whites look grey across the set (" + whMed + ", target 213-233). Lift the exposure on every inside photo until ceilings, doors and trims are clean white, without clipping.");
    if (ints.length) {
      var blacks = ints.map(function (r) { return r.black; }).sort(function (x, y) { return x - y; }), mBlack = blacks[blacks.length >> 2], mClip = med(ints.map(function (r) { return r.clip; })), many = ints.length >= 5, sd = Math.sqrt(avg(ints, function (r) { return Math.pow(r.wallW - aw, 2); }));
      if (many && mClip > B.setClip) setFails.push("Whole set too bright: whites are losing their detail (" + mClip.toFixed(1) + "% blown on a typical photo, target under 1%). Bring every inside photo down.");
      if (many && mBlack > B.blackSet) setIssues.push("Almost no photo has a real black (" + mBlack + ", target under " + B.blackSet + "). An empty, pale house can be like that. If the camera shots have darker blacks, set the black point.");
      if (ac < B.setCastLo) setIssues.push("Set looks cold or grey (warmth " + ac.toFixed(1) + "). Match the wall colour in the raws.");
      if (ac > B.setCastHi) setIssues.push("Set looks warm or cream (warmth +" + ac.toFixed(1) + "). Only fix it if the real walls are whiter.");
      if (sd > B.setSd) setIssues.push("Photos don't match each other (wall brightness varies by " + sd.toFixed(0) + ").");
    }
    /* whole job, not one photo: a sunny driveway with nothing dark in it is fine on its own. Typical good jobs 20 to 50, limit from 18 jobs and 9 homes by another company, 1 Jan 2027 */
    var outs = ph.filter(function (r) { return r.kind === "EXT" && !r.dusk; }), deepMed = outs.length >= B.washN && !twi ? med(outs.map(function (r) { return r.deep; })) : 0;
    if (deepMed >= B.washed) setIssues.push("Outside photos look washed out: the shadows are grey, not dark (" + Math.round(deepMed) + ", aim for about 40). Don't lift the shadows so much, and keep the colour in the leaves. Palest: " + outs.slice().sort(function (x, y) { return y.deep - x.deep; }).slice(0, 4).map(function (r) { return r.name.replace(/\.[^.]+$/, ""); }).join(", ") + ".");
    var skies = outs.filter(function (r) { return r.skyB != null && r.skyB > 4; }), skyMed = skies.length > 2 && !twi ? med(skies.map(function (r) { return r.skyB; })) : 99;
    if (skyMed < B.paleSky) setIssues.push("The skies look pale, like our old ones (blue " + Math.round(skyMed) + ", our current skies are about 20). Use one of the 8 day skies on the Day skies page, the same one for the whole house. Palest: " + skies.slice().sort(function (x, y) { return x.skyB - y.skyB; }).slice(0, 4).map(function (r) { return r.name.replace(/\.[^.]+$/, ""); }).join(", ") + ".");
    var sizes = {}, widths = {}, ars = ph.map(function (r) { sizes[r.W + "x" + r.H] = 1; widths[Math.max(r.W, r.H)] = 1; return Math.min(r.W, r.H) / Math.max(r.W, r.H); });
    if (Object.keys(widths).length > 1 || (ars.length && Math.max.apply(null, ars) - Math.min.apply(null, ars) > 0.0015)) setIssues.push("Photos are different sizes or crops: " + Object.keys(sizes).join(", ") + ". Export every photo full size at the same 3:2 crop.");
    for (var a = 0; a < ph.length; a++) for (var b = a + 1; b < ph.length; b++) if (ph[a].size === ph[b].size && ph[a].hash.join("") === ph[b].hash.join("")) setIssues.push("Same photo twice: " + ph[a].name + " and " + ph[b].name + ".");
    if (bad && bad.length) setIssues.push("Could not open: " + bad.join(", ") + ".");
    var dusky = ph.filter(function (r) { return r.cmp && r.cmp.judge && r.cmp.judge.looksTwilight; }), twN = ph.filter(function (r) { return r.dusk; }).length, eyes = twi && twN ? EYE_TWI.concat(EYE) : EYE;
    if (dusky.length) setIssues.push((dusky.length > 1 ? dusky.length + " photos may be twilight: " : "One photo may be twilight: ") + dusky.map(function (r) { return r.name.replace(/\.[^.]+$/, ""); }).join(", ") + (dusky.some(function (r) { return r.cmp.judge.duskSure; }) ? ". Choose Twilight at the top and run the checker again, because day rules do not suit them." : ". If they were shot at dusk, choose Twilight at the top and run the checker again. If they are daytime photos, ignore this."));
    if (twi && !twN) setIssues.push("No twilight photos found in this set, so the day rules were used. Twilight rules need a photo with some sky in it.");
    if (notLined.length) setIssues.push("Could not line up with the raw, so these have no score. Zoom in to 100% and check the floors and colour by eye: " + notLined.map(function (r) { return r.name.replace(/\.[^.]+$/, "") + (r.cmp && r.cmp.note ? " (" + r.cmp.note + ")" : ""); }).join(", ") + ".");
    var full = !noRaw.length && !!ph.length && !(bad && bad.length) && notLined.length <= Math.max(1, ph.length * 0.25), score = Math.max(4, avg(lined, function (r) { return r.score; }) - setFails.length); if (toFix.length || setFails.length) score = Math.min(8.9, score); var cooked = ph.filter(function (r) { return r.marks.some(function (m) { return m.kind === "plants" && m.fix; }); }).length; if (cooked) score = Math.min(cooked > 2 ? 7.5 : 8, score); /* cooked plants pull the whole job down (Jason, 1 Jan 2027) */ score = Math.round(score * 10) / 10;
    try { window.__scRes = ph.map(function (r) { return { n: r.name, k: r.kind, s: r.score, wh: r.white, bk: r.black, dp: r.deep, sb: r.skyB == null ? null : +r.skyB.toFixed(1), fl: r.f.map(function (x) { return (x.m ? "!" : "") + x.k; }).join(","), mk: r.marks.map(function (m) { return (m.fix ? "!" : "") + m.kind + ":" + m.n; }).join(","), q: r.cmp ? +(r.cmp.q || 0).toFixed(0) : null, err: r.cmp && r.cmp.error, sl: +r.skyLum.toFixed(0), ss: +r.skySat.toFixed(2), bf: +r.blueFrac.toFixed(2), cl: +r.clip.toFixed(2) }; }); window.__scScore = full ? score : null; } catch (e) { }
    /* the same fault in many photos: say it once, at the top */
    var by = {}; ph.forEach(function (r) { var s = {}; r.fix.forEach(function (m) { s[m.kind] = 1; }); r.maj.forEach(function (m) { s[m.k] = 1; }); Object.keys(s).forEach(function (k) { (by[k] = by[k] || []).push(r.name.replace(/\.[^.]+$/, "")); }); });
    var rep = Object.keys(by).sort(function (x, y) { return by[y].length - by[x].length; });
    var byLook = {}; ph.forEach(function (r) { var s = {}; r.look.forEach(function (m) { s[m.kind] = 1; }); Object.keys(s).forEach(function (k) { (byLook[k] = byLook[k] || []).push(r.name.replace(/\.[^.]+$/, "")); }); });
    var ask = Object.keys(byLook).filter(function (k) { return byLook[k].length >= 3; }).sort(function (x, y) { return byLook[y].length - byLook[x].length; });
    var verdict = setFails.length ? "Redo the set before you upload" : toFix.length * 10 > ph.length ? "Send the whole job back: " + toFix.length + " of " + ph.length + " photos have clear faults, more than 1 in 10" : toFix.length ? "Fix " + toFix.length + " photo" + (toFix.length > 1 ? "s" : "") + ", then run the checker again" : full ? (toLook.length ? "No clear faults, but not ready yet. Check the amber numbers in " + toLook.length + " photo" + (toLook.length > 1 ? "s" : "") + " first" : "No clear faults found. Now look at the close-ups and tick each line") : !lined.length ? "Not scored. Add the raws and run it again" : "Nothing found so far, but the check is not finished";
    var cls = setFails.length || (full && score < 7) ? "s-lo" : toFix.length || !full || toLook.length ? "s-mid" : "s-hi", job = (jobEl.value || "").trim() || "Untitled job", when = new Date().toLocaleString("en-AU", { dateStyle: "medium", timeStyle: "short" });
    var hold = full && !toFix.length && !setFails.length; /* nothing red: the score shows once a person has looked */
    var base = function (r) { return r.name.replace(/\.[^.]+$/, ""); };
    var mark = function (r) { return r.look.length && !r.bad && r.score != null ? "Check by eye" : r.score != null ? r.score + "/10" : r.hasRaw ? "Check by eye" : "No raw"; };
    var row = function (r) {
      var li = r.marks.map(function (m) { return '<li class="' + (m.fix ? "fix" : "look") + '"><i>' + m.no + "</i><span>" + (m.fix ? "" : "Look: ") + esc(m.t) + "</span></li>"; }).join("") + r.f.filter(function (x) { return x.m; }).map(function (x) { return '<li class="fix"><i>!</i><span>' + esc(x.t) + "</span></li>"; }).join("");
      return '<article class="scp"><header><b>' + esc(base(r)) + '</b><span class="score ' + (r.score == null || (r.look.length && !r.bad) ? "s-mid" : r.score >= 9 ? "s-hi" : r.score >= 7.5 ? "s-mid" : "s-lo") + '">' + mark(r) + '</span></header><div class="scpics' + (r.cmp && r.cmp.raw ? "" : " solo") + '"><figure><img src="' + (r.cmp && r.cmp.pic || r.thumb) + '" alt="' + esc(base(r)) + ', your edit with numbered areas"><figcaption>Your edit</figcaption></figure>' + (r.cmp && r.cmp.raw ? '<figure><img src="' + r.cmp.raw + '" alt="' + esc(base(r)) + ', camera shot"><figcaption>' + "Camera shot, brightened" + '</figcaption></figure>' : "") + '</div>' + (li ? '<ol class="scmarks">' + li + "</ol>" : '<p class="ok">Nothing to change.</p>') + "</article>"; };
    var html = '<div class="scr" id="scReport"><div class="scr-head"><div><div class="job">' + esc(job) + '</div><div class="meta">Web checker ' + VER + ' · ' + esc(when) + ' · ' + ph.length + ' photos' + (twi ? ", twilight mode, " + twN + " twilight photos" : "") + '</div>' + (sid ? '<div class="meta" id="scSent" role="status">Sending the result to Baker.</div>' : "") + '</div><span class="score big ' + (hold ? "s-mid" : cls) + '" id="scBig">' + (hold ? "Look first" : full ? score + "/10" : lined.length ? "Not finished" : "Not scored") + '</span></div><p class="vd"><b>' + verdict + '.</b></p>' + (full ? '<p class="meta">The score only counts clear faults (red). Amber numbers do not lower it. The checker cannot see everything, so <a href="#scLook">look at the close-ups</a> too.</p>' : "") +
      (noRaw.length ? '<p class="scwarn"><b>' + (lined.length ? noRaw.length + " photos have no raw." : "No raws added.") + '</b> Without the raw there is no score, because the checker cannot see a gritty carpet, a wrong colour or a dark corner. Drop the raw folder in together with the photos and run it again.</p>' : "") +
      '<div class="scr-stats"><div><b>' + toFix.length + '</b><span>Photos to fix</span></div><div><b>' + toLook.length + '</b><span>Photos to look at</span></div><div><b>' + (ph.length - toFix.length - toLook.length) + '</b><span>Nothing found</span></div><div><b>' + lined.length + " of " + ph.length + '</b><span>Compared with the raw</span></div></div>';
    if (setFails.length) html += '<h4>Fix on the whole set</h4><ul>' + setFails.map(function (s) { return "<li><b>" + esc(s) + "</b></li>"; }).join("") + "</ul>";
    if (rep.length) html += '<h4>What to fix</h4><ul class="screp">' + rep.map(function (k) { return "<li><b>" + esc(SHORT[k] || k) + "</b> in " + by[k].length + (by[k].length > 1 ? " photos: " : " photo: ") + esc(by[k].join(", ")) + "</li>"; }).join("") + "</ul>";
    if (ask.length) html += '<h4>Same question in many photos</h4><ul class="screp">' + ask.map(function (k) { return "<li><b>" + esc(SHORT[k] || k) + "</b> may be in " + byLook[k].length + " photos: " + esc(byLook[k].join(", ")) + "</li>"; }).join("") + "</ul>";
    if (setIssues.length) html += '<h4>Check these too</h4><ul>' + setIssues.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>";
    if (toFix.length) html += '<h4>Photos to fix</h4><p class="meta">Red numbers are clear faults. Amber numbers are areas to look at.</p>' + toFix.slice().sort(function (x, y) { return (x.score || 0) - (y.score || 0); }).map(row).join("");
    if (toLook.length) html += '<h4>Photos to look at</h4><p class="meta">Compare each number with the camera shot. The camera colour can be wrong in bracketed shots or under yellow lights, so check it next to something white. If your colour is right, leave it.</p>' + toLook.map(row).join("");
    var clean = ph.filter(function (r) { return !r.bad && !r.look.length; }); if (clean.length) html += '<h4>Nothing found</h4><div class="scr-grid">' + clean.map(function (r) { return '<div class="note"><img src="' + r.thumb + '" alt="' + esc(base(r)) + '"><p class="meta">' + esc(base(r)) + "</p></div>"; }).join("") + "</div>";
    html += '<h4 id="scLook">Look at these yourself</h4><p class="meta">The checker misses these often. Look, fix what is wrong, then tick each line.' + (hold ? " The score shows when every line is ticked." : "") + ' Leave people, clutter, bins, readable number plates and marks on glass: send Baker the photo numbers and we remove them.</p><ul class="scr-eye">' + eyes.map(function (e) {
      var zs = e.z ? [].concat.apply([], ph.map(function (r) { return (r.cmp && r.cmp.zoom || []).filter(function (z) { return z.k === e.z; }).map(function (z) { return '<figure><img loading="lazy" src="' + z.src + '" alt="Close-up of ' + esc(base(r)) + '"><figcaption>' + esc(base(r)) + "</figcaption></figure>"; }); })) : [];
      return '<li><label><input type="checkbox"><span>' + esc(e.t) + "</span></label>" + (zs.length ? '<div class="scz">' + zs.join("") + "</div>" : "") + "</li>"; }).join("") + "</ul>";
    var notes = ph.filter(function (r) { return r.f.some(function (x) { return !x.m; }); });
    html += '<details class="scr-all"><summary>All photo numbers</summary>' + (notes.length ? "<ul>" + notes.map(function (r) { return "<li><b>" + esc(base(r)) + "</b>: " + r.f.filter(function (x) { return !x.m; }).map(function (x) { return esc(x.t); }).join(" ") + "</li>"; }).join("") + "</ul>" : "") + '<table><thead><tr><th>File</th><th>Score</th><th>Type</th><th>Whites</th><th>Blown</th><th>Raw match</th><th>Size</th></tr></thead><tbody>' +
      ph.map(function (r) { return "<tr" + (r.bad ? ' class="flag"' : "") + "><td>" + esc(r.name) + "</td><td>" + (r.score == null ? "–" : r.score) + "</td><td>" + (r.kind === "INT" ? "Inside" : "Outside") + "</td><td>" + (r.white == null ? "–" : r.white) + "</td><td>" + r.clip.toFixed(1) + "%</td><td>" + (!r.hasRaw ? "No raw" : !r.lined ? "By eye" : r.cmp.q > 40 ? "Good" : "Rough") + "</td><td>" + r.W + "×" + r.H + "</td></tr>"; }).join("") + "</tbody></table></details>" +
      '<p class="meta" style="margin-top:12px">The checker is a second pair of eyes, not the last word. If a red number is wrong, tell us the photo number and why.</p><div class="scr-btns"><button type="button" id="scCopy">Copy report text</button><button type="button" id="scPrint">Print or save PDF</button></div></div>';
    out.innerHTML = html;
    if (hold) { var ticks = out.querySelectorAll(".scr-eye input"), done = function () { var left = Array.prototype.filter.call(ticks, function (t) { return !t.checked; }).length, big = $("scBig"); big.textContent = left ? "Look first" : score + "/10"; big.className = "score big " + (left ? "s-mid" : cls); var v = out.querySelector(".vd b"); v.textContent = left ? verdict + "." : toLook.length ? "Looked at by eye. Upload once the amber numbers are right." : "Looked at by eye. Ready to upload."; };
      Array.prototype.forEach.call(ticks, function (t) { t.addEventListener("change", done); }); }
    if (sid) {
      var safe = function (r) { return base(r).replace(/[^\w-]/g, "_").slice(0, 60); }, pics = [];
      ph.forEach(function (r) { if (!(r.bad || r.look.length)) return; var e = r.cmp && r.cmp.pic || r.thumb; if (e) pics.push({ name: safe(r) + ".edit.jpg", url: e }); if (r.cmp && r.cmp.raw) pics.push({ name: safe(r) + ".raw.jpg", url: r.cmp.raw }); });
      send(sid, { pics: pics, result: { version: VER.split(" ")[0], score: full ? score : null, full: full, set: setFails.map(function (t) { return { fix: true, t: t }; }).concat(setIssues.map(function (t) { return { fix: false, t: t }; })), photos: ph.map(function (r) { return { name: safe(r), size: r.size, inside: r.kind === "INT", score: r.score, compared: !!r.lined, marks: r.marks.map(function (m) { return { no: m.no, fix: !!m.fix, k: m.kind, t: m.t }; }).concat(r.maj.map(function (x) { return { no: null, fix: true, k: x.k, t: x.t }; })) }; }) } });
    }
    var ln = function (r) { return "- " + base(r) + " (" + mark(r) + "): " + r.fix.map(function (m) { return m.t; }).concat(r.maj.map(function (m) { return m.t; })).join(" "); };
    var txt = "BAKER WEB CHECKER " + VER + ": " + job + "\n" + when + ", " + ph.length + " photos, " + lined.length + " compared with the raw\n" + (full ? "Score " + score + "/10. " : "Not finished: " + noRaw.length + " photos have no raw, so there is no score. ") + verdict + ".\n" + (setFails.length ? "\nWHOLE SET:\n- " + setFails.join("\n- ") + "\n" : "") + (setIssues.length ? "\nCHECK THESE TOO:\n- " + setIssues.join("\n- ") + "\n" : "") + "\nPHOTOS TO FIX:\n" + (toFix.length ? toFix.map(ln).join("\n") : "- None") + (toLook.length ? "\n\nPHOTOS TO LOOK AT:\n" + toLook.map(function (r) { return "- " + base(r) + ": " + r.look.map(function (m) { return m.t; }).join(" "); }).join("\n") : "");
    $("scCopy").onclick = function () {
      var bx = out.querySelectorAll(".scr-eye input"), fullT = txt + "\n\nEYE CHECKS:\n" + eyes.map(function (e, i) { return (bx[i] && bx[i].checked ? "[done] " : "[not done] ") + e.t; }).join("\n"), btn = this;
      (navigator.clipboard ? navigator.clipboard.writeText(fullT) : Promise.reject()).then(function () { btn.textContent = "Copied"; }, function () {
        var ta = document.createElement("textarea"); ta.value = fullT; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); btn.textContent = "Copied"; } catch (e) { } ta.remove(); });
    };
    $("scPrint").onclick = function () { document.body.classList.add("printing"); window.print(); setTimeout(function () { document.body.classList.remove("printing"); }, 500); };
  }
})();
