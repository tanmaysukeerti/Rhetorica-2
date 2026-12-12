import { analyzeWaveform, type SpeechReview } from './speech';

export async function prepareSpeech(blob: Blob, experimental = false, signal?: AbortSignal): Promise<{ wav: Blob; review: SpeechReview }> {
  const buffer = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await blob.arrayBuffer());
  const rate = 16000;
  if (buffer.duration > 61 || buffer.duration <= 0) throw new Error('Unsupported clip duration');
  const rendering = new OfflineAudioContext(1, Math.ceil(buffer.duration * rate), rate);
  const source = rendering.createBufferSource();
  source.buffer = buffer;
  source.connect(rendering.destination);
  source.start();
  const mono = (await rendering.startRendering()).getChannelData(0);
  const samples = mono.subarray(0, rate * 60);
  const wav = new DataView(new ArrayBuffer(44 + samples.length * 2));
  for (const [offset, tag] of [[0, 'RIFF'], [8, 'WAVE'], [12, 'fmt '], [36, 'data']] as const) {
    for (let i = 0; i < tag.length; i++) wav.setUint8(offset + i, tag.charCodeAt(i));
  }
  wav.setUint32(4, wav.byteLength - 8, true);
  wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 1, true);
  wav.setUint32(24, rate, true); wav.setUint32(28, rate * 2, true); wav.setUint16(32, 2, true); wav.setUint16(34, 16, true);
  wav.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) wav.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true);
  signal?.throwIfAborted();
  let review = analyzeWaveform(samples, rate);
  if (experimental && review.timeline?.status !== 'unavailable' && review.timeline?.reason !== 'short' && review.timeline?.reason !== 'clipping') {
    try {
      const { detectSpeech } = await import('./sileroBrowser');
      review = await detectSpeech(samples, signal);
    } catch {
      signal?.throwIfAborted();
      // If the optional model can't run, keep the waveform result's original label.
    }
  }
  return { wav: new Blob([wav.buffer], { type: 'audio/wav' }), review };
}
