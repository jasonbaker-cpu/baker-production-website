/* Aerial editor Remove brush: fills one 512x512 crop per message with LaMa, off the page's main thread. */
importScripts('ort.wasm.min.js');
const CACHE = 'baker-erase-1', PARTS = ['lama-i8.onnx.part0', 'lama-i8.onnx.part1'], TOTAL = 65128918, N = 512;
ort.env.wasm.numThreads = 1;   // GitHub Pages can't send the headers that threads need
ort.env.wasm.wasmPaths = new URL('./', self.location.href).href;
let session = null;

async function getPart(name, onBytes) {
  const url = new URL(name, self.location.href).href;
  let cache = null; try { cache = await caches.open(CACHE); } catch (e) {}
  const hit = cache && await cache.match(url);
  if (hit) { const b = new Uint8Array(await hit.arrayBuffer()); onBytes(b.length); return b; }
  const r = await fetch(url); if (!r.ok) throw new Error('download failed (' + r.status + ')');
  const chunks = [], rd = r.body.getReader(); let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); n += value.length; onBytes(value.length); }
  const out = new Uint8Array(n); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
  if (cache) try { await cache.put(url, new Response(out, { headers: { 'Content-Type': 'application/octet-stream' } })); } catch (e) {}
  return out;
}
function load() {
  if (!session) session = (async () => {
    let got = 0; const tick = n => { got += n; self.postMessage({ type: 'load', p: Math.min(1, got / TOTAL) }); };
    const parts = await Promise.all(PARTS.map(p => getPart(p, tick)));
    const all = new Uint8Array(parts.reduce((a, b) => a + b.length, 0)); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
    if (all.length !== TOTAL) { try { await caches.delete(CACHE); } catch (e) {} throw new Error('download incomplete'); }
    const s = await ort.InferenceSession.create(all, { executionProviders: ['wasm'] });
    self.postMessage({ type: 'ready' }); return s;
  })().catch(e => { session = null; throw e; });
  return session;
}
let chain = Promise.resolve();
self.onmessage = e => { const m = e.data; chain = chain.then(async () => {
  try {
    const s = await load(); if (m.type !== 'fill') return;
    const px = new Uint8ClampedArray(m.img), mk = new Uint8Array(m.mask), n = N * N, im = new Float32Array(3 * n), ms = new Float32Array(n);
    for (let i = 0; i < n; i++) { im[i] = px[i * 4] / 255; im[n + i] = px[i * 4 + 1] / 255; im[2 * n + i] = px[i * 4 + 2] / 255; ms[i] = mk[i] ? 1 : 0; }
    const r = await s.run({ image: new ort.Tensor('float32', im, [1, 3, N, N]), mask: new ort.Tensor('float32', ms, [1, 1, N, N]) });
    const d = r[s.outputNames[0]].data;
    for (let i = 0; i < n; i++) { px[i * 4] = d[i]; px[i * 4 + 1] = d[n + i]; px[i * 4 + 2] = d[2 * n + i]; px[i * 4 + 3] = 255; }
    self.postMessage({ type: 'done', id: m.id, img: px.buffer }, [px.buffer]);
  } catch (err) { self.postMessage({ type: 'error', id: m.id, message: String(err && err.message || err) }); }
}); };
