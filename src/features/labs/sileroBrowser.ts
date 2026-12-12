/// <reference types="vite/client" />

import { env, InferenceSession, Tensor } from 'onnxruntime-web/wasm';
import modelUrl from '../../../node_modules/@ricky0123/vad-web/dist/silero_vad_v5.onnx?url';
import wasmUrl from '../../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url';
import runtimeUrl from '../../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url&no-inline';
import { timelineFromSpans, type ActiveSpan } from './speech';

const frameSize = 512;
const contextSize = 64;
const frameMs = 32;

export async function detectSpeech(samples: Float32Array, signal?: AbortSignal) {
  signal?.throwIfAborted();
  env.wasm.numThreads = 1;
  env.wasm.wasmPaths = {
    wasm: new URL(wasmUrl, window.location.href),
    mjs: new URL(runtimeUrl, window.location.href),
  };
  const session = await InferenceSession.create(modelUrl, { executionProviders: ['wasm'] });
  const input = new Tensor('float32', new Float32Array(contextSize + frameSize), [1, contextSize + frameSize]);
  const rate = new Tensor('int64', BigInt64Array.of(16000n), [1]);
  let state: Tensor = new Tensor('float32', new Float32Array(256), [2, 1, 128]);
  let start = -1;
  let lastActive = -1;
  const spans: ActiveSpan[] = [];
  const close = () => {
    if (start >= 0) spans.push({ startMs: start, endMs: lastActive });
    start = lastActive = -1;
  };
  try {
    for (let offset = 0; offset < samples.length; offset += frameSize) {
      signal?.throwIfAborted();
      input.data.fill(0, contextSize);
      input.data.set(samples.subarray(offset, offset + frameSize), contextSize);
      const result = await session.run({ input, sr: rate, state });
      state.dispose();
      state = result.stateN;
      const probability = Number(result.output.data[0]);
      result.output.dispose();
      const at = offset / 16;
      if (probability >= (start < 0 ? 0.55 : 0.35)) {
        if (start < 0) start = at;
        lastActive = at + frameMs;
      } else if (start >= 0 && at - lastActive >= 160) close();
      input.data.copyWithin(0, frameSize);
      // Let the browser handle playback or a discarded take during long clips.
      if ((offset / frameSize) % 16 === 15) await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
    close();
    return timelineFromSpans(spans, Math.round(samples.length / 16), 'silero', 'v5-1');
  } finally {
    input.dispose();
    rate.dispose();
    state.dispose();
    await session.release();
  }
}
