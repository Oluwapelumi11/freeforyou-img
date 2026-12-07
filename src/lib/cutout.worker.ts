import * as ort from 'onnxruntime-web/wasm';
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';

ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = { wasm: new URL(wasm, self.location.origin).href };
let session: Promise<ort.InferenceSession> | undefined;

/** MODNet (Apache 2.0): finds the person in a portrait. Input sides must be multiples of 32. */
self.onmessage = async ({ data: { id, image } }: MessageEvent<{ id: number; image: ImageData }>) => {
  try {
    session ??= ort.InferenceSession.create(new URL('/models/modnet.onnx', self.location.origin).href, { executionProviders: ['wasm'] });
    const model = await session;
    const { width, height, data } = image, n = width * height, input = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) input[c * n + i] = data[i * 4 + c] / 127.5 - 1;
    const out = await model.run({ [model.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, height, width]) });
    const mask = Float32Array.from(out[model.outputNames[0]].data as Float32Array);
    self.postMessage({ id, mask }, { transfer: [mask.buffer] });
  } catch (e) {
    session = undefined; // a dropped download can be tried again
    self.postMessage({ id, error: String(e) });
  }
};
