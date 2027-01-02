/* Turns the measurements from photo-engine.js into numbered problem areas. Every limit is in LIM. */
(function (root) {
  "use strict";
  var LIM = { sharpRatio: 4.2, sharpFd: 3.2, crunchFd: 9.5, crunchRatio: 1.9, turn: 4.5, fadeC: 0.66, neon: 70, fade: 8, dark: 18, deep: 12, minDeep: 40, darkRed: 9.5, floorDrop: 11, minFloorDrop: 50, floorGrey: 47, minTiles: 5, minSharp: 12, minColour: 4, minDark: 9, minQuality: 11, floorFd: 1.6, floorRatio: 3.4, floorLook: 3.9, floorFix: 4.1, woodFix: 5.8, redThing: 25, redder: 1.7, minRed: 12, minFloor: 30, bigFloor: 100, leafLook: 2.6, leafFix: 2.4, leafBad: 3.2, blotch: 150, soft: 1.05, plantB: 38, plantUp: 1.42, minPlant: 60, plantHue: 113, surePlant: 100, plantBad: 1.55, plantWorst: 1.8, lawnB: 48, lawnUp: 1.25, minLawn: 20, greyOk: 4, minSoft: 20, smallX: 4.7, tinyFloor: 20, tinyX: 5, col: { added: 16, faded: 999, pink: 999, orange: 999, pale: 999 }, askDark: 18, askOut: 40, askIn: 25, askInX: 5, askFloor: 70, askFloorX: 5 };
  function hyp(a, b) { return Math.sqrt(a * a + b * b); }
  function groups(T, gx, gy, key, min, loose) { /* connected tiles with the same key */
    var seen = new Uint8Array(T.length), out = [];
    for (var i = 0; i < T.length; i++) { if (seen[i] || !key[i]) continue; var st = [i], g = []; seen[i] = 1;
      while (st.length) { var q = st.pop(), t = T[q]; g.push(q); for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var x = t.x + dx, y = t.y + dy, p = y * gx + x; if (x < 0 || y < 0 || x >= gx || y >= gy || seen[p] || key[p] !== key[i]) continue; seen[p] = 1; st.push(p); } }
      if (g.length >= min) out.push({ k: key[i], t: g }); }
    return out; }
  function box(T, g) { var xs = g.map(function (i) { return T[i].x; }).sort(function (a, b) { return a - b; }), ys = g.map(function (i) { return T[i].y; }).sort(function (a, b) { return a - b; }), c = Math.floor(g.length * 0.06), e = g.length - 1 - c; return [xs[c], ys[c], xs[e] + 1, ys[e] + 1]; }
  function mean(T, g, k) { var s = 0; g.forEach(function (i) { s += T[i][k]; }); return s / g.length; }
  function hue(a, b) { var h = Math.atan2(b, a) * 57.2958; return h < 0 ? h + 360 : h; }
  function name(L, a, b) { var C = hyp(a, b), h = hue(a, b); if (C < 5) return L < 25 ? "black" : L < 45 ? "charcoal" : L < 78 ? "grey" : "white"; if (h < 20 || h >= 345) return L > 55 ? "pink" : "red"; if (h < 42) return C > 28 ? "red" : "red-brown"; if (h < 78) return C > 38 && L > 45 ? "orange" : L > 65 ? "warm beige" : "warm brown"; if (h < 105) return L > 70 && C < 22 ? "cream" : "tan"; if (h < 190) return "green"; if (h < 285) return "blue"; return "purple"; }
  function words(o) {
    /* bracketed camera shots can have their own colour cast, so colour is always a question, never a fault */
    var was = o.from ? " The camera shot looks " + o.from + " here, but its colour can be off." : "", white = " Check it next to something white.";
    switch (o.kind) {
      case "sharp": return "Too sharp and gritty. Make it smoother.";
      case "allsharp": return "Whole photo too sharp. Take off the extra sharpening and clarity.";
      case "tint": return "Whites look " + o.tint + ". Check them next to something you know is white.";
      case "leaves": return "Leaves too sharp and crunchy. Make them softer.";
      case "added": return "May have extra colour: it looks " + o.now + "." + was + white;
      case "pink": return "May be too pink." + was + white;
      case "toored": return "Looks redder than the camera shot. If the door or timber is brown in real life, take some red out." + was;
      case "orange": return "May be too red or orange." + was + white;
      case "faded": return "Colour may be washed out." + was + white;
      case "pale": return "May be too pale. Compare how dark it is in the camera shot.";
      case "blotch": return "Blue or green blotches in the shade. Zoom in and clean the colour.";
      case "smear": return "Leaves look soft or doubled here, maybe from wind. Zoom in, and use one camera shot for this part.";
      case "lawn": return "Lawn is a little too yellow, about " + o.x.toFixed(1) + " times the colour of the camera shot. Turn the yellow down slightly, but keep the green rich. Don't fade it.";
      case "plants": return o.sure ? (o.x >= LIM.plantBad ? "Grass and plants way too yellow, they look cooked, about " : "Grass and plants too yellow and strong, about ") + o.x.toFixed(1) + " times the colour of the camera shot. Turn the yellow and green down on the plants only." : "Grass and plants may be too yellow or too strong, about " + o.x.toFixed(1) + " times the colour of the camera shot. Compare them, and turn the yellow and green down if they look brighter than real life.";
      case "neon": return "Green too strong. Tone it down.";
      case "floordark": return "This floor is much darker than in the camera shot. Compare them beside the walls, and lift it until it looks like the camera shot.";
      case "deep": return "Nearly black here, but it is a lighter grey in the camera shot. Lift the shadows a little until the carpet, bench or cupboards look like the camera shot.";
      case "dark": return "Too dark, almost black. Lighten it until detail shows.";
      case "vieworange": return "View outside may be too orange. Make it natural.";
      case "viewdark": return "View outside may be too dark. Lighten it a little.";
      case "viewblown": return "Window blown out to pure white. Bring the brightness down.";
      case "lean": return o.conv ? "Walls lean in or out by about " + o.deg.toFixed(1) + " degrees. Make them straight." : "Photo leans by about " + o.deg.toFixed(1) + " degrees. Make the walls straight.";
    } return ""; }
  /* a room with pink or green walls has little white in it, but unlike a garden most of it is smooth and light */
  function smooth(T) { return T.filter(function (t) { return t.fd < 1 && t.clip < 0.3 && t.L > 45 && t.b >= -4; }).length / Math.max(1, T.length); }
  function judge(m, lean) {
    var T = m.T, gx = m.gx, gy = m.gy, out = [], n = T.length, i;
    var q = m.reg ? m.reg.n * m.reg.share : 0, hasRaw = q >= LIM.minQuality, inside = m.dusk ? false : hasRaw ? (m.neutral || 0) > 0.25 || smooth(T) > 0.45 : m.kind === "INT";
    /* outside, lifting deep shade makes ordinary paving and leaves look crisper on its own, so compare at the same brightness
       (31 Dec 2026: shaded paving was marked and the editors softened the trees for nothing) */
    var crisp = function (t) { return t.fd / Math.max(0.35, t.rd * (inside ? 1 : Math.max(1, (t.L + 16) / (t.rL + 16)))); };
    var win = new Uint8Array(n); if (hasRaw) for (i = 0; i < n; i++) { var t = T[i]; if (t.rL != null && (t.rclip > 0.12 || t.rL > 93)) win[i] = 1; }
    var near = new Uint8Array(n); for (i = 0; i < n; i++) for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var x = T[i].x + dx, y = T[i].y + dy; if (x >= 0 && y >= 0 && x < gx && y < gy && win[y * gx + x]) near[i] = 1; }
    /* what this photo does overall to colour and brightness, so only the odd areas out are marked */
    var sa = [], sb = [], ss = [], sl = []; if (hasRaw) T.forEach(function (t, i) { if (t.rL == null || near[i] || t.L < 12 || t.L > 90 || t.rL < 10 || t.rL > 90) return; var R = hyp(t.ra, t.rb); if (R < 12) { sa.push(t.a - t.ra); sb.push(t.b - t.rb); } if (R > 10) ss.push(hyp(t.a, t.b) / R); sl.push(t.L - t.rL); });
    function md(a, d, min) { if (a.length < (min || 15)) return d; a.sort(function (x, y) { return x - y; }); return a[a.length >> 1]; }
    var ga = inside ? 0 : md(sa, 0), gb = inside ? 0 : md(sb, 0), gs = Math.max(0.85, Math.min(1.35, md(ss, 1))), gl = Math.max(-3, Math.min(6, md(sl, 0)));
    /* rule from the studio: yellow lamps and window light can tint the camera shot. If white or grey things nearby carry the same tint, take it off first */
    var dr = [], cn = []; if (hasRaw) T.forEach(function (t) { if (t.rL != null && t.rclip < 0.05 && t.clip < 0.05 && hyp(t.a, t.b) < 5 && t.L > 25 && t.rL > 15 && t.rL < 97) cn.push(t); });
    T.forEach(function (t, i) { var w = 0.15, x = 0, y = 0; if (inside) cn.forEach(function (c) { var d = (c.x - t.x) * (c.x - t.x) + (c.y - t.y) * (c.y - t.y); if (d > 64 || Math.abs(c.L - t.L) > 60) return; var k = Math.exp(-d / 14); w += k; x += k * (c.ra - c.a); y += k * (c.rb - c.b); }); dr[i] = [x / w, y / w]; });
    var ks = [], kc = [], kd = [], kw = [];
    for (i = 0; i < n; i++) { t = T[i]; ks[i] = kc[i] = kd[i] = kw[i] = 0; var has = hasRaw && t.rL != null;
      if (has) { var sr = crisp(t); if (sr > LIM.sharpRatio && t.fd > LIM.sharpFd && !win[i]) ks[i] = "sharp"; }
      if (t.fd > LIM.crunchFd && !win[i] && (!has || crisp(t) > LIM.crunchRatio)) ks[i] = ks[i] || "sharp";
      if (has && (!near[i] || (!win[i] && t.rclip < 0.01 && t.rL < 75)) && t.L > 10 && t.L < 90 && t.rL > 8 && t.rL < 90 && t.clip < 0.05) {
        var a1 = t.a - ga, b1 = t.b - gb, ra = t.ra - dr[i][0], rb = t.rb - dr[i][1], C = hyp(a1, b1), R = hyp(ra, rb), hr = hue(ra, rb), hf = hue(a1, b1), dh = ((hf - hr + 540) % 360) - 180, mc = Math.min(C, R), turn = 2 * mc * Math.sin(Math.abs(dh) / 114.6), cool = hr > 185 && hr < 345, dark = t.rL < 62;
        if (!cool) {
          if (R < 6 && hyp(t.ra, t.rb) < 7 && C > 7 && dark && hyp(a1 - ra, b1 - rb) > 6 && (inside || t.rL > 25)) kc[i] = "added";
          else if (mc > 8 && Math.min(turn, 2 * Math.min(C, hyp(t.ra, t.rb)) * Math.sin(Math.abs(((hf - hue(t.ra, t.rb) + 540) % 360) - 180) / 114.6)) > LIM.turn && Math.abs(dh) > (mc > 24 ? 8 : 13)) kc[i] = dh < 0 ? (hf < 60 || hf > 330 ? "pink" : "orange") : (hr < 60 ? "orange" : 0);
          else if (R > 17 && t.rL < 72 && C / R < gs * LIM.fadeC) kc[i] = "faded";
          else if (R > 9 && dark && t.L - t.rL > LIM.fade + gl && C / R < gs * 0.95) kc[i] = "pale"; else if (inside && R > 5 && t.rL < 38 && t.L - t.rL > 11 + gl) kc[i] = "pale"; }
        if (!kc[i] && hf > 95 && hf < 160 && C > LIM.neon && C > R * 1.25) kc[i] = "neon"; }
      if (t.L < LIM.dark && t.p10 < 7 && (!has || t.rL - t.L > 5)) kd[i] = "dark";
    }
    /* what you see through the windows: the raw is burnt out there, so judge the edit on its own */
    var W = [], wo = [], wb = [], wd = []; if (inside && hasRaw) T.forEach(function (t, i) { if (t.rL == null || t.y < 3 || !(t.rclip > 0.3 || t.rL > 95)) return; W.push(i); var C = hyp(t.a, t.b), h = hue(t.a, t.b); if (C > 14 && h > 30 && h < 82) wo.push(i); if (t.clip > 0.5) wb.push(i); if (t.L < 45) wd.push(i); });
    function add(kind, g, f) { out.push(Object.assign({ kind: kind, box: box(T, g.t), n: g.t.length, L: mean(T, g.t, "L"), a: mean(T, g.t, "a"), b: mean(T, g.t, "b") }, f || {})); }
    groups(T, gx, gy, ks, LIM.minSharp).forEach(function (g) { add(g.k, g, { fd: mean(T, g.t, "fd"), rd: hasRaw ? mean(T, g.t, "rd") : 0, x: hasRaw ? md(g.t.filter(function (i) { return T[i].rd != null; }).map(function (i) { return crisp(T[i]); }), 0, 1) : 0 }); });
    /* smooth floors (tiles, timber, vinyl) never reach the grit limit above, so a big floor is judged on how much crisper it is than the camera shot */
    if (inside && hasRaw && !out.some(function (o) { return o.n >= 30; })) { var kf = T.map(function (t, i) { return t.rd != null && t.y >= gy * 0.4 && t.fd > LIM.floorFd && t.fd / Math.max(0.35, t.rd) > LIM.floorRatio && !win[i] && !(t.rclip > 0.12) ? "floor" : 0; }), fg = groups(T, gx, gy, kf, 12), ft = [].concat.apply([], fg.map(function (g) { return g.t; })), fr = md(ft.map(function (i) { return T[i].fd / Math.max(0.35, T[i].rd); }), 0);
      if (ft.length >= LIM.minFloor && fr >= LIM.floorLook) { out = []; fg.sort(function (x, y) { return y.t.length - x.t.length; }); add("sharp", { t: fg.length > 1 && fg[1].t.length > fg[0].t.length * 0.5 ? fg[0].t : ft }, { floor: ft.length, fr: fr }); } }
    /* small colour questions were almost never real faults when checked by eye on 329 photos, so only ask about bigger areas */
    /* a small strip of floor, as in a bathroom: too few tiles for the rule above, so ask only when it is far crisper than the camera shot */
    if (inside && hasRaw && !out.length) { var ky = T.map(function (t, i) { return t.rd != null && t.y >= gy * 0.55 && t.fd > LIM.floorFd && t.fd / Math.max(0.35, t.rd) > 4 && !win[i] && !(t.rclip > 0.12) ? "floor" : 0; });
      groups(T, gx, gy, ky, LIM.tinyFloor).forEach(function (g) { var x = md(g.t.map(function (i) { return T[i].fd / Math.max(0.35, T[i].rd); }), 0, 1); if (x >= LIM.tinyX) add("sharp", g, { floor: g.t.length, fr: x }); }); }
    groups(T, gx, gy, kc, LIM.minColour).forEach(function (g) { var rr = mean(T, g.t, "ra"), rs = hyp(rr, mean(T, g.t, "rb")); /* small but strongly red things (cushions, rugs) that came back pink are worth asking about */ if (g.t.length < (LIM.col[g.k] || 0) && !(g.k === "pink" && rr > LIM.redThing && rs > 35)) return; add(g.k, g, { rL: mean(T, g.t, "rL"), ra: mean(T, g.t, "ra"), rb: mean(T, g.t, "rb") }); });
    /* brown doors and timber that came back red: far more colour than the camera shot, with any cast taken off */
    if (inside && hasRaw && !out.some(function (o) { return o.kind === "pink" || o.kind === "orange"; })) { var kr = T.map(function (t, i) { if (t.rL == null || t.rclip > 0.05 || t.L < 12 || t.L > 85 || t.rL < 12) return 0; var C = hyp(t.a, t.b), h = hue(t.a, t.b); return C > 36 && h < 52 && t.a > 24 && C / Math.max(5, hyp(t.ra - dr[i][0], t.rb - dr[i][1])) > LIM.redder ? "toored" : 0; });
      groups(T, gx, gy, kr, LIM.minRed).forEach(function (g) { add("toored", g, { rL: mean(T, g.t, "rL"), ra: mean(T, g.t, "ra"), rb: mean(T, g.t, "rb") }); }); }
    groups(T, gx, gy, kd, LIM.minDark).forEach(function (g) { var ds = g.t.map(function (i) { return T[i].rL == null ? null : T[i].rL - T[i].L; }).filter(function (x) { return x != null; }); add("dark", g, { d: ds.length ? md(ds, 0, 1) : 0 }); });
    /* v40: grey carpet or a dark bench pushed nearly to black. A question, because a dark carpet can be real: it only asks when the camera shot, matched to the same walls, is clearly lighter. Bare rooms line up on few points, so it needs less proof than the other raw checks */
    if (inside && q >= 7) { var kb = T.map(function (t) { return t.rL != null && t.y >= gy * 0.5 && t.rclip < 0.05 && (t.L < 38 && t.rL >= 36 && t.rL - t.L >= 9.5 || t.L < 24 && t.rL >= 26 && t.rL - t.L >= 9.5) && t.ra < 8 && t.rb < 9 && t.rb > -28 ? "deep" : 0; });
      groups(T, gx, gy, kb, LIM.minDeep).forEach(function (g) { var d = md(g.t.map(function (i) { return T[i].rL - T[i].L; }), 0, 1); if (d >= LIM.deep && mean(T, g.t, "L") < 33 && g.t.some(function (i) { return T[i].y >= gy - 2; }) && !out.some(function (o) { return o.kind === "dark" && o.n >= LIM.askDark; })) add("deep", g, { d: d }); });
      /* v41: a grey floor or carpet that is not black but far darker than the camera shot while the walls match. Dark carpets are left out, because a deeper dark carpet looks natural */
      var wl = T.filter(function (t) { return t.y < gy * 0.5 && t.rL != null && t.rL > 75 && t.rclip < 0.05; }).map(function (t) { return t.rL - t.L; });
      if (wl.length >= 20 && Math.abs(md(wl, 0, 1)) < 3 && T.filter(function (t) { return t.a < -8 && t.b > 8; }).length < 30 /* a patio with lawn beside it */ && !out.some(function (o) { return o.kind === "deep"; })) {
        var kf = T.map(function (t) { return t.rL != null && t.y >= gy * 0.55 && t.rclip < 0.05 && t.rL >= 38 && t.rL <= 75 && t.rL - t.L >= 9 && Math.abs(t.ra) < 8 && t.rb < 14 && t.rb > -28 ? "floordark" : 0; });
        groups(T, gx, gy, kf, LIM.minFloorDrop).forEach(function (g) { var d = md(g.t.map(function (i) { return T[i].rL - T[i].L; }), 0, 1); if (d >= LIM.floorDrop && md(g.t.map(function (i) { return T[i].rL; }), 0, 1) >= LIM.floorGrey && g.t.filter(function (i) { return T[i].y >= gy * 0.75; }).length >= g.t.length * 0.75 /* a floor sits low in the photo, a fence through a door does not */ && g.t.some(function (i) { return T[i].y >= gy - 2; })) add("floordark", g, { d: d }); }); } }
    if (wo.length >= 9 && wo.length > W.length * 0.18) add("vieworange", { t: wo });
    if (wb.length >= 8 && wb.length > W.length * 0.35) add("viewblown", { t: wb });
    if (wd.length >= 9 && wd.length > W.length * 0.25) add("viewdark", { t: wd });
    if (!inside) { var lv = [], lr = [], gn = 0, tot = 0; T.forEach(function (t, i) { var C = hyp(t.a, t.b), h = hue(t.a, t.b); if (t.clip > 0.1) return; tot++; if (C > 12 && h > 85 && h < 150 && t.L > 12) gn++; if (t.fd > 6) lv.push(i); if (hasRaw && t.rL != null && t.rclip < 0.02 && t.rL < 96 && C > 12 && h > 85 && h < 150 && t.fd > 4) lr.push(crisp(t)); });
      var sh = tot ? lv.length / tot : 0, lx = md(lr, 0); /* leaves are busy by nature: with the raw there, only mark them when the edit made them crisper */
      if (gn >= 60 && sh > 0.36 && (!lx || lx >= LIM.leafLook || (sh > 0.7 && lx >= LIM.leafFix))) { add("leaves", { t: lv }, { x: lx, bad: lr.length >= 60 && lx >= LIM.leafBad }); out[out.length - 1].share = sh; } }
    /* plants that were already green and got a lot stronger. A normal lift is about 1.35 times, so it has to be both strong and well above the camera shot */
    if (hasRaw && !inside) { var pi = [], pr = [], pb = [], ph0 = [], gy0 = []; T.forEach(function (t, i) { if (t.rL == null || t.rclip > 0.03 || t.clip > 0.05 || t.L < 20 || t.L > 88) return; var C = hyp(t.a, t.b), R = hyp(t.ra, t.rb), h = hue(t.a, t.b); if (C < 6 && R < 12 && t.L > 40) gy0.push(t.b - t.rb); /* greys that match show the camera shot has no colour cast */ if (!(t.fd > 1.5)) return; if (C > 14 && h > 75 && h < 150 && R > 6) { pi.push(i); pr.push(C / R); pb.push(t.b); ph0.push(h); } });
      var pu = md(pr.slice(), 0), ph = pb.slice().sort(function (x, y) { return y - x; })[pb.length >> 2]; if (pi.length >= LIM.minPlant && pu >= LIM.plantUp && ph >= LIM.plantB) { var pg = pi.filter(function (i) { return T[i].b >= ph * 0.85; }); out.push({ kind: "plants", n: pi.length, box: box(T, pg), x: pu, sure: pi.length >= LIM.surePlant && md(ph0, 0) <= LIM.plantHue /* cooked means yellow. A lawn that stayed a true green is only a question (2 Jan 2027) */ && gy0.length >= 15 && Math.abs(md(gy0, 0)) <= LIM.greyOk }); }
      /* a sunny lawn that is only a bit too yellow. Jason likes a rich lawn with slightly less yellow (1 Jan 2027), so this is a question, never a fault */
      else { var li = [], lx = [], lb = [], lh = []; T.forEach(function (t, i) { if (t.rL == null || t.rclip > 0.03 || t.clip > 0.05 || t.L < 45 || t.L > 88 || !(t.fd > 1) || t.y < gy * 0.45) return; var C = hyp(t.a, t.b), h = hue(t.a, t.b); if (C < 30 || h < 92 || h > 135) return; li.push(i); lx.push(C / Math.max(6, hyp(t.ra, t.rb))); lb.push(t.b); lh.push(h); });
        if (li.length >= LIM.minLawn && md(lb, 0) >= LIM.lawnB && md(lh, 0) <= 118 && md(lx.slice(), 0) >= LIM.lawnUp) { var lk = new Uint8Array(T.length); li.forEach(function (i) { lk[i] = 1; }); var lg = groups(T, gx, gy, lk, 1).sort(function (p, q) { return q.t.length - p.t.length; })[0].t; /* draw the box round the biggest patch of lawn, not hedges elsewhere */ out.push({ kind: "lawn", n: li.length, box: box(T, lg), x: md(lx, 0) }); } } }
    if (hasRaw && !inside && m.blotch && m.blotch.n >= LIM.blotch && m.blotch.box) out.push({ kind: "blotch", n: 30, box: m.blotch.box });
    /* wind between brackets: one part of the leaves softer than the camera shot */
    if (hasRaw && !inside && q >= 60) { var soft = function (clip, from) { return T.map(function (t) { if (t.rL == null || t.rclip > clip || t.rL > 96 || !(t.rd > 3)) return 0; var C = hyp(t.a, t.b), h = hue(t.a, t.b); return C > 12 && h > from && h < 150 && crisp(t) < LIM.soft ? "smear" : 0; }); };
      /* strict test decides, looser test only places the boxes (glossy sunny leaves would be marked by mistake otherwise) */
      if (groups(T, gx, gy, soft(0.02, 80), LIM.minSoft).length) groups(T, gx, gy, soft(0.06, 75), LIM.minSoft).forEach(function (g) { add("smear", g); }); }
    /* the whole photo pushed too sharp, judged on the photo as one (real sets measure 1.5 to 3.5) */
    if (hasRaw && !inside) { var sr0 = []; T.forEach(function (t) { if (t.rd > 0.6 && t.fd > 1.2 && t.clip < 0.05) sr0.push(crisp(t)); }); if (sr0.length > 40 && md(sr0, 0) >= 4) out.push({ kind: "allsharp", n: 60, box: null }); }
    /* white ceilings and walls with a tint, judged on the edit alone */
    if (m.kind === "INT") { var wa = [], wh = []; T.forEach(function (t) { if (t.L > 76 && t.clip < 0.3 && t.y < gy * 0.4 && hyp(t.a, t.b) < 24) { wa.push(t.a); wh.push(t.b); } }); if (wa.length > 25) { var ta = md(wa, 0), tb = md(wh, 0), tn = ta > 5 ? "pink" : ta < -5 ? "green" : tb < -5 ? "blue" : tb > 13 ? "yellow" : ""; if (tn) out.push({ kind: "tint", n: 60, box: null, tint: tn }); } }
    if (lean) { var z = lean.filter(function (q) { return q && q.sure >= 1.3; }), off = z.filter(function (q) { return Math.abs(q.deg) >= 0.7 && Math.abs(q.deg) < 4.8; });
      var L0 = lean[0], L2 = lean[2], conv = L0 && L2 && L0.sure >= (Math.abs(L0.deg) > 4.8 ? 2 : 1.2) && L2.sure >= (Math.abs(L2.deg) > 4.8 ? 2 : 1.2) && L0.deg * L2.deg < 0 && Math.min(Math.abs(L0.deg), Math.abs(L2.deg)) >= 0.7, same = off.length >= 2 && z.every(function (q) { return q.deg * off[0].deg > 0 && Math.abs(q.deg) >= 0.5; });
      if (conv || same) { var use = conv && !same ? [L0, L2] : z; out.push({ kind: "lean", n: 40, box: null, deg: use.reduce(function (s, q) { return s + Math.abs(q.deg); }, 0) / use.length, conv: conv }); } }
    out.forEach(function (o) {
      o.from = o.rL != null ? name(o.rL, o.ra, o.rb) : null; o.now = name(o.L || 0, o.a || 0, o.b || 0); o.t = words(o);
      /* fix = clear fault. Not fix = look at it, no marks lost. Colour is not a fix (Jason, 31 Dec 2026), except cooked plants when the greys prove the camera shot has no cast (1 Jan 2027) */
      o.fix = o.floor ? o.floor >= LIM.bigFloor && o.fr >= (hyp(o.a, o.b) > 9 ? LIM.woodFix : LIM.floorFix) /* wood grain still looks natural a bit crisper than carpet or tiles */ : o.kind === "sharp" ? hasRaw && o.n >= (inside ? 30 : 50) && !(inside && hasRaw && o.n < 60 && o.x < LIM.smallX) /* small and only just over */ : o.kind === "leaves" ? o.bad || (o.share > 0.7 && (!o.x || o.x >= LIM.leafFix)) : o.kind === "plants" ? o.sure : o.kind === "neon" ? o.n >= 15 : o.kind === "dark" ? hasRaw && o.n >= 25 && o.d >= LIM.darkRed /* black shelves and dark purple trees are nearly as dark in the camera shot */ : /* without the raw a black sofa looks like a crushed shadow */ o.kind === "allsharp" ? true : o.kind === "lean" ? o.deg >= 0.9 : o.kind === "viewblown" ? o.n >= 14 : false;
      o.cost = !o.fix ? 0 : o.kind === "plants" ? (o.x >= LIM.plantWorst ? 4.5 : o.x >= LIM.plantBad ? 3.5 : 2.5) /* harsher the worse they are (Jason, 1 Jan 2027): 7, 6 or 5 out of 10 */ : o.kind === "sharp" ? (o.n >= 80 ? 1 : 0.5) : o.kind === "viewblown" || o.kind === "allsharp" ? 1 : 0.5; });
    if (out.some(function (o) { return o.kind === "leaves"; })) out = out.filter(function (o) { return o.kind !== "sharp" || o.fd < 6; });
    out.forEach(function (o) { if (!o.floor && o.fix && o.x && (o.kind === "sharp" || o.kind === "leaves")) o.t += " It is about " + o.x.toFixed(1) + " times as crisp as the camera shot." + (o.kind === "leaves" ? " Aim for under 2.3." : ""); });
    out.forEach(function (o) { if (!o.fix && (o.kind === "sharp" || o.kind === "leaves")) o.t = o.floor && o.fr ? "Floor looks too sharp, about " + o.fr.toFixed(1) + " times as crisp as the camera shot. Open the photo full screen beside the camera shot. If it looks gritty, soften it. If it looks natural, leave it." : hasRaw && !inside && o.x >= 2 ? (o.x < 3 ? "Slightly too sharp here" : "Too sharp here") + ", about " + o.x.toFixed(1) + " times as crisp as the camera shot. Compare them at normal size. If it looks crunchy, soften it a little." : "May be too sharp. Zoom in to 100% and compare."; if (!o.fix && o.kind === "dark") o.t = hasRaw ? "Very dark here. Lighten it if detail is lost." : "Very dark here. If it is a black sofa or bench, leave it. If detail is lost, lighten it."; });
    out = out.filter(function (o) { return o.kind !== "added" || o.from !== o.now; });
    /* twilight: house lamps and the dusk light make the camera shot's colours useless to compare with, and deep shade is normal */
    if (m.dusk) out = out.filter(function (o) { return ["added", "pink", "orange", "faded", "pale", "toored", "blotch"].indexOf(o.kind) < 0 && (o.kind !== "dark" || o.n >= 25); });
    /* 1 Jan 2027: a "have a look" note must be worth the editor's time. These limits come from 573 photos checked by eye, where most smaller notes were on photos that were fine */
    out = out.filter(function (o) { if (o.fix) return true;
      if (o.kind === "sharp") return o.floor ? o.floor >= LIM.askFloor && o.fr >= LIM.askFloorX : inside ? o.n >= LIM.askIn && o.x >= LIM.askInX : o.n >= LIM.askOut;
      return o.kind !== "dark" || o.n >= LIM.askDark; });
    /* same fault in several places: keep the two biggest boxes, count it once */
    var seen = {}; out.sort(function (a, b) { return (b.fix - a.fix) || (b.cost - a.cost) || (b.n - a.n); });
    out = out.filter(function (o) { var s = seen[o.kind] = (seen[o.kind] || 0) + 1; if (s > 1) { o.cost = 0; o.again = true; } return s <= 2; }).slice(0, 6);
    return { marks: out, inside: inside, q: q, hasRaw: hasRaw, cost: Math.min(Math.max(3.5, out.reduce(function (a, o) { return o.kind === "plants" ? o.cost : a; }, 0)), out.reduce(function (a, o) { return a + o.cost; }, 0)) };
  }
  root.PhotoJudge = { judge: judge, LIM: LIM, name: name };
})(typeof self !== "undefined" ? self : globalThis);
