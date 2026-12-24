// Runs the cutout model in its own process, so its memory (about 7 GB for the best model) is given back when it finishes.
import * as ort from 'onnxruntime-node';
const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225]; let session = null, loaded = '';
process.on('message', async ({ id, file, size, rgb }) => {
  try {
    if (loaded !== file) { session = await ort.InferenceSession.create(file, { enableCpuMemArena: false, enableMemPattern: false, graphOptimizationLevel: 'all' }); loaded = file; }
    const px = Buffer.from(rgb, 'base64'), n = size * size, x = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (px[i * 3 + c] / 255 - MEAN[c]) / STD[c];
    const out = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, size, size]) }); const sig = !file.includes('u2net'), y = out[session.outputNames[sig ? session.outputNames.length - 1 : 0]].data; let lo = Infinity, hi = -Infinity; if (!sig) for (const v of y) { if (v < lo) lo = v; if (v > hi) hi = v; }
    const m = Buffer.alloc(n); for (let i = 0; i < n; i++) m[i] = 255 * (sig ? 1 / (1 + Math.exp(-y[i])) : (y[i] - lo) / (hi - lo + 1e-6)); process.send({ id, mask: m.toString('base64') });
  } catch (e) { process.send({ id, error: String(e?.message ?? e) }); }
});
