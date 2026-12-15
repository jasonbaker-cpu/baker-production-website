/* Baker Reflection Fix: core image maths.
 * Runs in the page's Web Worker and in Node (for tests). No network, no dependencies.
 * Images are RGBA Uint8ClampedArray (canvas ImageData layout). Masks are Uint8Array, 1 = selected.
 *
 *   detectGlare(img, w, h, box, sens)  -> mask of bright, colourless reflection lines in a box
 *   liftHaze(img, w, h, mask)          -> removes a soft see-through reflection, keeps real detail
 *   fill(img, w, h, mask, opts)        -> rebuilds masked pixels from the surrounding texture
 *                                          (multi-scale PatchMatch, Wexler-style)
 */
(function (root) {
  'use strict';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function maskBBox(mask, w, h) {
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) {
      const o = y * w;
      for (let x = 0; x < w; x++) if (mask[o + x]) {
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  // Separable box sum over a float plane, radius r (clamped window).
  function boxBlur(src, w, h, r) {
    const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const o = y * w; let s = 0;
      for (let x = -r; x <= r; x++) s += src[o + clamp(x, 0, w - 1)];
      for (let x = 0; x < w; x++) {
        tmp[o + x] = s;
        s += src[o + clamp(x + r + 1, 0, w - 1)] - src[o + clamp(x - r, 0, w - 1)];
      }
    }
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let y = -r; y <= r; y++) s += tmp[clamp(y, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) {
        out[y * w + x] = s;
        s += tmp[clamp(y + r + 1, 0, h - 1) * w + x] - tmp[clamp(y - r, 0, h - 1) * w + x];
      }
    }
    return out;
  }

  // Square dilation by r using separable running max on 0/1 masks.
  function dilate(mask, w, h, r) {
    if (r <= 0) return Uint8Array.from(mask);
    const tmp = new Uint8Array(w * h), out = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      const o = y * w; let last = -1e9;
      for (let x = 0; x < w; x++) { if (mask[o + x]) last = x; if (x - last <= r) tmp[o + x] = 1; }
      last = 1e9;
      for (let x = w - 1; x >= 0; x--) { if (mask[o + x]) last = x; if (last - x <= r) tmp[o + x] = 1; }
    }
    for (let x = 0; x < w; x++) {
      let last = -1e9;
      for (let y = 0; y < h; y++) { if (tmp[y * w + x]) last = y; if (y - last <= r) out[y * w + x] = 1; }
      last = 1e9;
      for (let y = h - 1; y >= 0; y--) { if (tmp[y * w + x]) last = y; if (last - y <= r) out[y * w + x] = 1; }
    }
    return out;
  }

  // Chamfer distance (in pixels) from every pixel to the nearest pixel where mask == 0.
  function distInside(mask, w, h) {
    const d = new Float32Array(w * h), BIG = 1e9, a = 1, b = 1.4142;
    for (let k = 0; k < w * h; k++) d[k] = mask[k] ? BIG : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y * w + x; if (!d[k]) continue; let v = d[k];
      if (x > 0) v = Math.min(v, d[k - 1] + a);
      if (y > 0) { v = Math.min(v, d[k - w] + a); if (x > 0) v = Math.min(v, d[k - w - 1] + b); if (x < w - 1) v = Math.min(v, d[k - w + 1] + b); }
      d[k] = v;
    }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
      const k = y * w + x; if (!d[k]) continue; let v = d[k];
      if (x < w - 1) v = Math.min(v, d[k + 1] + a);
      if (y < h - 1) { v = Math.min(v, d[k + w] + a); if (x < w - 1) v = Math.min(v, d[k + w + 1] + b); if (x > 0) v = Math.min(v, d[k + w - 1] + b); }
      d[k] = v;
    }
    return d;
  }

  // ---------------------------------------------------------------- auto-detect
  // Finds pixels inside `box` that are much brighter than their surroundings and nearly colourless:
  // LED mirror frames, downlights and window glare reflected in glass. sens 0..100.
  function detectGlare(img, w, h, box, sens) {
    sens = sens == null ? 50 : sens;
    const bx = clamp(Math.round(box.x), 0, w - 1), by = clamp(Math.round(box.y), 0, h - 1);
    const bw = clamp(Math.round(box.w), 1, w - bx), bh = clamp(Math.round(box.h), 1, h - by);
    const r = Math.max(6, Math.round(Math.min(bw, bh) / 12));
    const m = r * 2;
    const cx = Math.max(0, bx - m), cy = Math.max(0, by - m);
    const cw = Math.min(w, bx + bw + m) - cx, ch = Math.min(h, by + bh + m) - cy;
    const Y = new Float32Array(cw * ch), S = new Float32Array(cw * ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const i = ((cy + y) * w + cx + x) * 4;
      const R = img[i], G = img[i + 1], B = img[i + 2];
      const mx = Math.max(R, G, B), mn = Math.min(R, G, B);
      Y[y * cw + x] = 0.299 * R + 0.587 * G + 0.114 * B;
      S[y * cw + x] = mx ? (mx - mn) / mx : 0;
    }
    const n = (2 * r + 1) * (2 * r + 1);
    const bl = boxBlur(Y, cw, ch, r);
    const lift = 60 - sens * 0.45;          // how much brighter than the neighbourhood (0..255)
    const satMax = 0.12 + sens * 0.0018;    // how colourless it must be
    const floorY = 200 - sens * 0.6;        // and bright in absolute terms
    let seed = new Uint8Array(cw * ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const X = cx + x, YY = cy + y;
      if (X < bx || X >= bx + bw || YY < by || YY >= by + bh) continue;
      const k = y * cw + x;
      if (Y[k] > floorY && S[k] < satMax && Y[k] - bl[k] / n > lift) seed[k] = 1;
    }
    // Grow into the soft glow that surrounds the hot line.
    const grow = Math.max(2, Math.round(r / 3));
    const near = dilate(seed, cw, ch, grow);
    const mask = new Uint8Array(w * h);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const k = y * cw + x;
      if (!near[k]) continue;
      const X = cx + x, YY = cy + y;
      if (X < bx || X >= bx + bw || YY < by || YY >= by + bh) continue;
      if (seed[k] || (Y[k] - bl[k] / n > lift * 0.25 && S[k] < satMax * 1.6)) mask[YY * w + X] = 1;
    }
    // Close tiny gaps and cover the anti-aliased edge.
    const d = dilate(mask, w, h, 2);
    return d;
  }

  // ---------------------------------------------------------------- haze lift
  // A see-through reflection lays a smooth veil of light over what is behind the glass.
  // 1. Guess the clean background colour inside the area from the clean pixels just outside it.
  // 2. Measure the veil as the median difference in small blocks (median, so taps, rails and grout
  //    lines behind the glass don't skew it).
  // 3. Smooth the veil and subtract it. Detail behind the glass stays.
  // `skip` (optional) marks pixels to ignore when measuring, e.g. the bright lines that get filled.
  function liftHaze(img, w, h, mask, skip, strength) {
    strength = strength == null ? 1 : strength;
    const bb = maskBBox(mask, w, h); if (!bb) return new Uint8ClampedArray(img);
    const R = 6, m = 24;
    const cx = Math.max(0, bb.x - m), cy = Math.max(0, bb.y - m);
    const cw = Math.min(w, bb.x + bb.w + m) - cx, ch = Math.min(h, bb.y + bb.h + m) - cy;
    const N = cw * ch;
    const inM = new Uint8Array(N), use = new Uint8Array(N), outW = new Float32Array(N);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const g = (cy + y) * w + cx + x, k = y * cw + x;
      inM[k] = mask[g] ? 1 : 0; outW[k] = mask[g] || (skip && skip[g]) ? 0 : 1;
      use[k] = inM[k] && !(skip && skip[g]) ? 1 : 0;
    }
    // Ring of clean pixels just outside the area.
    const grown = dilate(inM, cw, ch, 3);
    const ring = new Uint8Array(N);
    for (let k = 0; k < N; k++) if (grown[k] && !inM[k] && outW[k]) ring[k] = 1;
    const wsum = boxBlur(outW, cw, ch, R);
    const S = Math.max(12, Math.min(28, Math.round(Math.min(bb.w, bb.h) / 6)));
    const GW = Math.ceil(cw / S), GH = Math.ceil(ch / S);
    // Background estimate per channel, then block medians of picture and background.
    const Bs = [], mI = [], mB = [];
    const gOK = new Uint8Array(GW * GH);
    for (let c = 0; c < 3; c++) {
      const v = new Float32Array(N);
      for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) v[y * cw + x] = img[((cy + y) * w + cx + x) * 4 + c] * outW[y * cw + x];
      const bl = boxBlur(v, cw, ch, R);
      const ringVal = new Float32Array(N);
      for (let k = 0; k < N; k++) if (ring[k]) ringVal[k] = bl[k] / Math.max(1e-3, wsum[k]);
      Bs.push(pushPull(ringVal, ring, cw, ch));
      mI.push(new Float32Array(GW * GH)); mB.push(new Float32Array(GW * GH));
    }
    const bi = [], bb2 = [];
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const g = gy * GW + gx;
      for (let c = 0; c < 3; c++) {
        bi.length = 0; bb2.length = 0;
        for (let y = gy * S; y < Math.min(ch, gy * S + S); y++) for (let x = gx * S; x < Math.min(cw, gx * S + S); x++) {
          const k = y * cw + x; if (use[k]) { bi.push(img[((cy + y) * w + cx + x) * 4 + c]); bb2.push(Bs[c][k]); }
        }
        if (bi.length > S * S * 0.25) {
          bi.sort(function (a, b) { return a - b; }); bb2.sort(function (a, b) { return a - b; });
          mI[c][g] = bi[bi.length >> 1]; mB[c][g] = bb2[bb2.length >> 1]; gOK[g] = 1;
        }
      }
    }
    // Veil model per block: picture = (1-a)*background + a*L  ->  picture - background = v - a*background, v = a*L.
    // Least squares over the 3 channels, nudged towards a = 0 when the background is colourless.
    const ga = new Float32Array(GW * GH), gvv = new Float32Array(GW * GH), gk = new Uint8Array(GW * GH);
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
      const g = gy * GW + gx;
      if (!gOK[g]) {
        const k = Math.min(ch - 1, gy * S + (S >> 1)) * cw + Math.min(cw - 1, gx * S + (S >> 1));
        if (!grown[k]) { gk[g] = 1; } // outside: no veil
        continue;
      }
      let sb = 0, sbb = 0, sd = 0, sbd = 0;
      for (let c = 0; c < 3; c++) { const b = mB[c][g] / 255, d = (mI[c][g] - mB[c][g]) / 255; sb += b; sbb += b * b; sd += d; sbd += b * d; }
      const lam = 0.02;
      // minimise sum (d - v + a b)^2 + lam a^2 over a, v
      const A11 = sbb + lam, A12 = -sb, A22 = 3, r1 = -sbd, r2 = sd;
      const det = A11 * A22 - A12 * A12;
      let a = (r1 * A22 - A12 * r2) / det, vv = (A11 * r2 - A12 * r1) / det;
      if (a < 0) { a = 0; vv = sd / 3; }
      if (a > 0.5) { a = 0.5; vv = (sd + a * sb) / 3; }
      ga[g] = a; gvv[g] = vv * 255; gk[g] = 1;
    }
    const GA = pushPull(ga, gk, GW, GH), GV = pushPull(gvv, gk, GW, GH);
    function interp(G, x, y) {
      const fx = clamp(x / S - 0.5, 0, GW - 1), fy = clamp(y / S - 0.5, 0, GH - 1);
      const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(x0 + 1, GW - 1), y1 = Math.min(y0 + 1, GH - 1);
      const ax = fx - x0, ay = fy - y0;
      return (G[y0 * GW + x0] * (1 - ax) + G[y0 * GW + x1] * ax) * (1 - ay) + (G[y1 * GW + x0] * (1 - ax) + G[y1 * GW + x1] * ax) * ay;
    }
    const out = new Uint8ClampedArray(img);
    const fm = new Float32Array(N); for (let k = 0; k < N; k++) fm[k] = inM[k];
    const soft = boxBlur(fm, cw, ch, 3), sn = 49;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const k = y * cw + x; const a = inM[k] ? soft[k] / sn : 0; if (a <= 0) continue;
      const i = ((cy + y) * w + cx + x) * 4;
      const al = interp(GA, x, y) * strength * a, vv = interp(GV, x, y) * strength * a;
      for (let c = 0; c < 3; c++) out[i + c] = (img[i + c] - vv) / (1 - al);
    }
    return out;
  }

  // Smooth scattered-data interpolation: values where known=1, filled everywhere else.
  function pushPull(val, known, w, h) {
    if (w <= 1 && h <= 1) return Float32Array.from(val);
    const W2 = Math.ceil(w / 2), H2 = Math.ceil(h / 2);
    const v2 = new Float32Array(W2 * H2), k2 = new Uint8Array(W2 * H2), wsum = new Float32Array(W2 * H2);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y * w + x; if (!known[k]) continue;
      const j = (y >> 1) * W2 + (x >> 1); v2[j] += val[k]; wsum[j] += 1;
    }
    let any = false;
    for (let j = 0; j < v2.length; j++) if (wsum[j]) { v2[j] /= wsum[j]; k2[j] = 1; any = true; }
    if (!any) return new Float32Array(w * h);
    const c = (W2 === w && H2 === h) ? v2 : pushPull(v2, k2, W2, H2);
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y * w + x;
      if (known[k]) { out[k] = val[k]; continue; }
      // bilinear from coarse
      const fx = clamp((x - 0.5) / 2, 0, W2 - 1), fy = clamp((y - 0.5) / 2, 0, H2 - 1);
      const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(x0 + 1, W2 - 1), y1 = Math.min(y0 + 1, H2 - 1);
      const ax = fx - x0, ay = fy - y0;
      out[k] = (c[y0 * W2 + x0] * (1 - ax) + c[y0 * W2 + x1] * ax) * (1 - ay) + (c[y1 * W2 + x0] * (1 - ax) + c[y1 * W2 + x1] * ax) * ay;
    }
    return out;
  }

  // ---------------------------------------------------------------- PatchMatch fill
  function rng(seed) { let s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  function downLevel(L) {
    const W = Math.ceil(L.w / 2), H = Math.ceil(L.h / 2);
    const img = new Float32Array(W * H * 3), hole = new Uint8Array(W * H), cnt = new Float32Array(W * H);
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
      const k = y * L.w + x, j = (y >> 1) * W + (x >> 1);
      if (L.hole[k]) hole[j] = 1;
      img[j * 3] += L.img[k * 3]; img[j * 3 + 1] += L.img[k * 3 + 1]; img[j * 3 + 2] += L.img[k * 3 + 2]; cnt[j]++;
    }
    for (let j = 0; j < W * H; j++) { img[j * 3] /= cnt[j]; img[j * 3 + 1] /= cnt[j]; img[j * 3 + 2] /= cnt[j]; }
    return { w: W, h: H, img: img, hole: hole };
  }

  function fill(img, w, h, mask, opts) {
    opts = opts || {};
    const progress = opts.progress || function () {};
    const bb = maskBBox(mask, w, h); if (!bb) return new Uint8ClampedArray(img);
    const margin = opts.margin || Math.max(96, Math.round(Math.max(bb.w, bb.h) * 0.6));
    const cx = Math.max(0, bb.x - margin), cy = Math.max(0, bb.y - margin);
    const cw = Math.min(w, bb.x + bb.w + margin) - cx, ch = Math.min(h, bb.y + bb.h + margin) - cy;
    const base = { w: cw, h: ch, img: new Float32Array(cw * ch * 3), hole: new Uint8Array(cw * ch) };
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const k = y * cw + x, i = ((cy + y) * w + cx + x) * 4;
      base.img[k * 3] = img[i]; base.img[k * 3 + 1] = img[i + 1]; base.img[k * 3 + 2] = img[i + 2];
      base.hole[k] = mask[(cy + y) * w + cx + x] ? 1 : 0;
    }
    // Pyramid: stop when the image gets small.
    const levels = [base];
    while (Math.min(levels[levels.length - 1].w, levels[levels.length - 1].h) > 80 && levels.length < 8) levels.push(downLevel(levels[levels.length - 1]));
    // Only copy from near the hole: far-away things (glass edges, other rooms) must not be pulled in.
    const dIn = distInside(base.hole, cw, ch);
    let thick = 1; for (let k = 0; k < dIn.length; k++) if (dIn[k] > thick) thick = dIn[k];
    const reach = opts.reach || Math.max(48, Math.round(thick * 6));
    const rand = rng(opts.seed || 12345);
    let prev = null;
    const total = levels.length;
    for (let li = levels.length - 1; li >= 0; li--) {
      const L = levels[li];
      const coarse = li === levels.length - 1;
      if (coarse) smoothFillLevel(L); else upsampleInto(L, prev);
      const em = coarse ? 8 : (li === 0 ? 4 : 5);
      if (opts.debug) opts.debug('pre', li, L);
      prev = solveLevel(L, prev, rand, em, li === 0 ? 3 : 4, opts.patch || (li <= 1 ? 4 : 3), Math.max(8, reach >> li), function (f) { progress((total - 1 - li + f) / total); });
      if (opts.debug) opts.debug('post', li, L);
    }
    const out = new Uint8ClampedArray(img);
    const grain = opts.grain == null ? 0 : opts.grain;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const k = y * cw + x; if (!base.hole[k]) continue;
      const i = ((cy + y) * w + cx + x) * 4;
      const n = grain ? (rand() - 0.5) * grain : 0;
      out[i] = base.img[k * 3] + n; out[i + 1] = base.img[k * 3 + 1] + n; out[i + 2] = base.img[k * 3 + 2] + n;
    }
    return out;
  }

  function smoothFillLevel(L) {
    const known = new Uint8Array(L.w * L.h); for (let k = 0; k < known.length; k++) known[k] = L.hole[k] ? 0 : 1;
    for (let c = 0; c < 3; c++) {
      const v = new Float32Array(L.w * L.h); for (let k = 0; k < v.length; k++) v[k] = L.img[k * 3 + c];
      const f = pushPull(v, known, L.w, L.h);
      for (let k = 0; k < v.length; k++) if (L.hole[k]) L.img[k * 3 + c] = f[k];
    }
  }

  function upsampleInto(L, prevState) {
    const P = prevState.level;
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
      const k = y * L.w + x; if (!L.hole[k]) continue;
      const j = Math.min(y >> 1, P.h - 1) * P.w + Math.min(x >> 1, P.w - 1);
      L.img[k * 3] = P.img[j * 3]; L.img[k * 3 + 1] = P.img[j * 3 + 1]; L.img[k * 3 + 2] = P.img[j * 3 + 2];
    }
  }

  function solveLevel(L, prevState, rand, emIters, pmIters, r, reach, progress) {
    const W = L.w, H = L.h, img = L.img, hole = L.hole;
    const near = dilate(hole, W, H, r);
    // Source centres: whole patch inside the image and free of hole pixels.
    const src = new Uint8Array(W * H);
    const zone = dilate(hole, W, H, reach);
    for (let y = r; y < H - r; y++) for (let x = r; x < W - r; x++) if (!near[y * W + x] && zone[y * W + x]) src[y * W + x] = 1;
    const srcList = []; for (let k = 0; k < W * H; k++) if (src[k]) srcList.push(k);
    if (!srcList.length) return { level: L };
    const tgt = []; for (let k = 0; k < W * H; k++) if (near[k]) tgt.push(k);
    const T = tgt.length;
    const idx = new Int32Array(W * H).fill(-1); for (let t = 0; t < T; t++) idx[tgt[t]] = t;
    const nn = new Int32Array(T), nd = new Float32Array(T);
    const pw = 2 * r + 1;
    // Known pixels in the target patch count a bit more: they anchor the fill to the real edges.
    function dist(p, q, best) {
      const px = p % W, py = (p / W) | 0, qx = q % W, qy = (q / W) | 0;
      let s = 0;
      for (let dy = -r; dy <= r; dy++) {
        const ty = py + dy; if (ty < 0 || ty >= H) continue;
        const sy = qy + dy;
        for (let dx = -r; dx <= r; dx++) {
          const tx = px + dx; if (tx < 0 || tx >= W) continue;
          const a = (ty * W + tx) * 3, b = (sy * W + qx + dx) * 3;
          const d0 = img[a] - img[b], d1 = img[a + 1] - img[b + 1], d2 = img[a + 2] - img[b + 2];
          s += (d0 * d0 + d1 * d1 + d2 * d2) * (hole[ty * W + tx] ? 1 : 2);
        }
        if (s >= best) return s;
      }
      return s;
    }
    function randomSrc() { return srcList[(rand() * srcList.length) | 0]; }
    // Init NNF
    const P = prevState && prevState.nnMap ? prevState : null;
    for (let t = 0; t < T; t++) {
      const p = tgt[t]; let q = -1;
      if (P) {
        const px = p % W, py = (p / W) | 0;
        const j = Math.min(py >> 1, P.level.h - 1) * P.level.w + Math.min(px >> 1, P.level.w - 1);
        const m = P.nnMap[j];
        if (m >= 0) {
          const qx = (m % P.level.w) * 2 + (px & 1), qy = ((m / P.level.w) | 0) * 2 + (py & 1);
          if (qx < W && qy < H && src[qy * W + qx]) q = qy * W + qx;
        }
      }
      if (q < 0) q = randomSrc();
      nn[t] = q;
    }
    const maxR = Math.min(Math.max(W, H), reach * 2 + 2 * r);
    function vote() {
        const acc = new Float32Array(W * H * 3), ws = new Float32Array(W * H);
        const per = new Float32Array(T); for (let t = 0; t < T; t++) per[t] = nd[t] / (pw * pw);
        const sorted = Float32Array.from(per).sort(); const s2 = sorted[(sorted.length * 0.75) | 0] + 1;
        for (let t = 0; t < T; t++) {
          const p = tgt[t], q = nn[t];
          const px = p % W, py = (p / W) | 0, qx = q % W, qy = (q / W) | 0;
          const wgt = Math.exp(-per[t] / (2 * s2));
          for (let dy = -r; dy <= r; dy++) {
            const ty = py + dy; if (ty < 0 || ty >= H) continue;
            for (let dx = -r; dx <= r; dx++) {
              const tx = px + dx; if (tx < 0 || tx >= W) continue;
              const k = ty * W + tx; if (!hole[k]) continue;
              const b = ((qy + dy) * W + qx + dx) * 3;
              acc[k * 3] += wgt * img[b]; acc[k * 3 + 1] += wgt * img[b + 1]; acc[k * 3 + 2] += wgt * img[b + 2]; ws[k] += wgt;
            }
          }
        }
        for (let k = 0; k < W * H; k++) if (hole[k] && ws[k] > 0) {
          img[k * 3] = acc[k * 3] / ws[k]; img[k * 3 + 1] = acc[k * 3 + 1] / ws[k]; img[k * 3 + 2] = acc[k * 3 + 2] / ws[k];
        }
    }
    // Rebuild from the upsampled matches first, so the fine level starts sharp instead of blurry.
    if (P) { for (let t = 0; t < T; t++) nd[t] = dist(tgt[t], nn[t], Infinity); vote(); }
    for (let e = 0; e < emIters; e++) {
      for (let t = 0; t < T; t++) nd[t] = dist(tgt[t], nn[t], Infinity);
      for (let it = 0; it < pmIters; it++) {
        const fwd = (it & 1) === 0, step = fwd ? 1 : -1;
        for (let n = 0; n < T; n++) {
          const t = fwd ? n : T - 1 - n, p = tgt[t];
          const px = p % W, py = (p / W) | 0;
          let bq = nn[t], bd = nd[t];
          // propagation
          const nbs = [px - step, py, px, py - step];
          for (let a = 0; a < 4; a += 2) {
            const nx = nbs[a], ny = nbs[a + 1]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
            const ti = idx[ny * W + nx]; if (ti < 0) continue;
            const m = nn[ti]; const qx = m % W + (px - nx), qy = ((m / W) | 0) + (py - ny);
            if (qx < 0 || qy < 0 || qx >= W || qy >= H) continue;
            const q = qy * W + qx; if (!src[q] || q === bq) continue;
            const d = dist(p, q, bd); if (d < bd) { bd = d; bq = q; }
          }
          // random search
          let rad = maxR; const bx = bq % W, by = (bq / W) | 0;
          while (rad >= 1) {
            const qx = Math.round(bx + (rand() * 2 - 1) * rad), qy = Math.round(by + (rand() * 2 - 1) * rad);
            if (qx >= 0 && qy >= 0 && qx < W && qy < H) {
              const q = qy * W + qx;
              if (src[q] && q !== bq) { const d = dist(p, q, bd); if (d < bd) { bd = d; bq = q; } }
            }
            rad >>= 1;
          }
          nn[t] = bq; nd[t] = bd;
        }
      }
      vote();
      progress((e + 1) / emIters);
    }
    const nnMap = new Int32Array(W * H).fill(-1);
    for (let t = 0; t < T; t++) nnMap[tgt[t]] = nn[t];
    return { level: L, nnMap: nnMap };
  }

  const RF = { detectGlare: detectGlare, liftHaze: liftHaze, fill: fill, dilate: dilate, maskBBox: maskBBox };
  if (typeof module !== 'undefined' && module.exports) module.exports = RF; else root.RF = RF;
})(typeof self !== 'undefined' ? self : this);
