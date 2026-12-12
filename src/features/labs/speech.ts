export interface TimedWord { text: string; startMs: number; endMs: number; confidence: number }
export type TimelineSource = 'waveform' | 'silero' | 'timed-transcript';
export interface ReplayMoment { kind: 'pause' | 'filler' | 'restart' | 'pace'; atMs: number; label: string; endMs?: number; after?: string; source?: TimelineSource }
export interface ActiveSpan { startMs: number; endMs: number }
export interface SpeechReview {
  durationMs: number;
  wordsPerMinute?: number;
  moments: ReplayMoment[];
  timeline?: {
    source: 'waveform' | 'silero';
    version: string;
    status: 'usable' | 'insufficient' | 'unavailable';
    reason?: 'short' | 'quiet' | 'clipping' | 'unclear' | 'decode';
    spans: ActiveSpan[];
  };
}
export type Reflection = 'rushed' | 'stuck' | 'nervous';
export const REFLECTIONS: Record<Reflection, string> = { rushed: 'I felt rushed', stuck: 'I got stuck on what to say', nervous: 'I felt nervous' };
export interface SpeechTranscript { transcript: string; speech?: SpeechReview; receipt?: string }

export const MIN_REPLAY_GAP_MS = 700;
export const unavailableReview = (): SpeechReview => ({
  durationMs: 0, moments: [], timeline: { source: 'waveform', version: 'rms-2', status: 'unavailable', reason: 'decode', spans: [] },
});

export function timelineFromSpans(spans: ActiveSpan[], durationMs: number, source: 'waveform' | 'silero', version: string): SpeechReview {
  const clean: ActiveSpan[] = [];
  for (const raw of spans) {
    if (!Number.isFinite(raw.startMs) || !Number.isFinite(raw.endMs)) continue;
    const startMs = Math.max(0, Math.round(raw.startMs));
    const endMs = Math.min(durationMs, Math.round(raw.endMs));
    if (endMs - startMs < 180) continue;
    const last = clean.at(-1);
    if (last && startMs < last.startMs) continue;
    if (last && startMs - last.endMs < 140) last.endMs = Math.max(last.endMs, endMs);
    else if (clean.length < 80) clean.push({ startMs, endMs });
  }
  if (clean.reduce((sum, span) => sum + span.endMs - span.startMs, 0) < 650) {
    return { durationMs, moments: [], timeline: { source, version, status: 'insufficient', reason: 'unclear', spans: [] } };
  }
  const moments: ReplayMoment[] = [];
  for (let i = 1; i < clean.length && moments.length < 12; i++) {
    const atMs = clean[i - 1].endMs;
    const endMs = clean[i].startMs;
    if (endMs - atMs >= MIN_REPLAY_GAP_MS) {
      moments.push({ kind: 'pause', atMs, endMs, source, label: `About ${((endMs - atMs) / 1000).toFixed(1)}s ${source === 'silero' ? 'possible pause' : 'quiet gap'}` });
    }
  }
  return { durationMs, moments, timeline: { source, version, status: 'usable', spans: clean } };
}

// Waveform activity is not speech detection. Do not label it as such.
export function analyzeWaveform(samples: Float32Array, rate: number): SpeechReview {
  if (!Number.isFinite(rate) || rate < 8000 || samples.length > rate * 61) return unavailableReview();
  const durationMs = Math.round(samples.length * 1000 / rate);
  const insufficient = (reason: 'short' | 'quiet' | 'clipping' | 'unclear'): SpeechReview => ({
    durationMs, moments: [], timeline: { source: 'waveform', version: 'rms-2', status: 'insufficient', reason, spans: [] },
  });
  if (samples.length < rate * 3) return insufficient('short');
  const frame = Math.round(rate * 0.02);
  const rms: number[] = [];
  let clipped = 0;
  for (let offset = 0; offset + frame <= samples.length; offset += frame) {
    let sq = 0;
    for (let i = offset; i < offset + frame; i++) {
      const x = samples[i];
      sq += x * x;
      if (Math.abs(x) >= 0.995) clipped++;
    }
    rms.push(Math.sqrt(sq / frame));
  }
  const sorted = [...rms].sort((a, b) => a - b);
  const soft = sorted[Math.floor(sorted.length * 0.15)];
  const loud = sorted[Math.floor(sorted.length * 0.85)];
  if (clipped > samples.length * 0.03) return insufficient('clipping');
  if (loud < 0.007) return insufficient('quiet');
  if (loud < soft * 3) return insufficient('unclear');
  const startLevel = Math.max(0.003, soft * 2.3, loud * 0.08);
  const endLevel = Math.max(0.002, soft * 1.7, startLevel * 0.7);
  const spans: ActiveSpan[] = [];
  let start = -1;
  for (let i = 0; i <= rms.length; i++) {
    if (start < 0 && rms[i] >= startLevel) start = i;
    if (start >= 0 && (i === rms.length || rms[i] < endLevel)) {
      spans.push({ startMs: start * frame * 1000 / rate, endMs: i * frame * 1000 / rate });
      start = -1;
    }
  }
  return timelineFromSpans(spans, durationMs, 'waveform', 'rms-2');
}
export function measureQuiet(samples: Float32Array, rate: number): SpeechReview | undefined {
  const result = analyzeWaveform(samples, rate);
  return result.timeline?.status === 'usable' ? result : undefined;
}

const word = (text: string) => text.toLowerCase().replace(/[^a-z']/g, '');
const FILLERS = new Set(['um', 'umm', 'uh', 'uhh', 'erm', 'er']);
export function enrichSpeech(audio: SpeechReview, tokens: TimedWord[], transcript: string): SpeechReview {
  const valid = tokens.filter(t => t.text.trim() && Number.isInteger(t.startMs) && Number.isInteger(t.endMs) && t.startMs >= 0 && t.endMs > t.startMs && t.endMs <= audio.durationMs);
  if (valid.some((t, i) => i > 0 && (t.startMs < valid[i - 1].startMs || t.endMs < valid[i - 1].endMs))) return audio;
  const reliable = valid.filter(t => Number.isFinite(t.confidence) && t.confidence >= 0.75 && t.confidence <= 1 && (!audio.timeline || audio.timeline.spans.some(span => t.endMs > span.startMs && t.startMs < span.endMs)));
  const moments = audio.moments.map(moment => {
    const end = moment.endMs ?? moment.atMs;
    const after = reliable.find(t => t.startMs >= end - 120 && t.startMs <= end + 650);
    if (after && moment.kind === 'pause') {
      const index = valid.indexOf(after);
      const phrase = valid.slice(index, index + 5).filter(t => reliable.includes(t)).map(t => t.text).join(' ');
      if (phrase.length > 8) return { ...moment, after: phrase.slice(0, 120) };
    }
    return moment;
  });
  const lexical = transcript.match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)?/gu)?.length ?? 0;
  const goodCoverage = reliable.length >= Math.max(tokens.length, lexical) * 0.8;
  if (reliable.length < 8 || !goodCoverage) return audio;
  const start = audio.timeline?.spans[0]?.startMs ?? reliable[0].startMs;
  const end = audio.timeline?.spans.at(-1)?.endMs ?? reliable.at(-1)!.endMs;
  const span = end - start;
  for (let i = 0; i < reliable.length && moments.length < 22; i++) {
    const t = reliable[i];
    if (FILLERS.has(word(t.text))) moments.push({ kind: 'filler', atMs: t.startMs, endMs: t.endMs, source: 'timed-transcript', label: `Possible “${t.text.slice(0, 15)}” filler` });
    const prev = reliable[i - 1];
    if (prev && t.startMs - prev.endMs < 500 && word(t.text).length > 1 && word(t.text) === word(prev.text) && !FILLERS.has(word(t.text))) moments.push({ kind: 'restart', atMs: prev.startMs, endMs: t.endMs, source: 'timed-transcript', label: `Repeated “${t.text.slice(0, 22)}” · listen back` });
  }
  const estimate = span >= 12000 && reliable.length >= 20 ? Math.round((reliable.length * 60_000 / span) / 5) * 5 : 0;
  const wpm = estimate >= 30 && estimate <= 500 ? estimate : undefined;
  if (wpm && span >= 16_000 && valid.length >= 30) {
    const windows = [0, 1, 2].map(i => {
      const low = start + span * i / 3;
      const high = start + span * (i + 1) / 3;
      const group = reliable.filter(t => t.startMs >= low && t.startMs < high);
      return { atMs: group[0]?.startMs ?? Math.round(low), count: group.length };
    });
    const fastest = windows.reduce((a, b) => a.count >= b.count ? a : b);
    if (fastest.count >= 8 && fastest.count >= Math.min(...windows.map(w => w.count)) * 1.45) moments.push({ kind: 'pace', atMs: fastest.atMs, source: 'timed-transcript', label: 'Denser stretch of words · listen back' });
  }
  return { ...audio, ...(wpm ? { wordsPerMinute: wpm } : {}), moments: moments.sort((a, b) => a.atMs - b.atMs).slice(0, 24) };
}
