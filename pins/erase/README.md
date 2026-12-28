Object remover used by the Remove brush in the aerial editor (`/pins/`). Runs in the browser; no photo leaves the computer.

- `lama-i8.onnx.part0`, `.part1`: LaMa (Apache-2.0, github.com/advimman/lama), from the Carve/LaMa-ONNX export, batch fixed to 1,
  large 3x3 weights stored as int8 and the rest as float16. The page joins the two parts. Input 512x512.
- `ort*`: onnxruntime-web 1.20.1 (MIT), CPU build.
- `erase-worker.js`: loads the model once (kept in the browser's cache) and fills one 512x512 crop per message.

If the model changes, bump `CACHE` in `erase-worker.js` so browsers fetch the new one.
