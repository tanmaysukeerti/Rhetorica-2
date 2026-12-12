import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { enrichSpeech, measureQuiet, type SpeechReview, type TimedWord } from '../src/features/labs/speech.ts';

type Receipt = { uid: string; expire: number; noticeHash: string; speech: SpeechReview };
const hashNotice = (notice: string) => createHash('sha256').update(notice).digest('hex');
const signature = (payload: string, secret: string) => createHmac('sha256', secret).update(payload).digest();
export function signSpeech(speech: SpeechReview, uid: string, notice: string, secret = process.env.LABS_SPEECH_SIGNING_SECRET, now = Date.now()) {
  if (!secret || secret.length < 32) return;
  const receipt: Receipt = { uid, expire: now + 60 * 60_000, speech, noticeHash: hashNotice(notice) };
  const payload = Buffer.from(JSON.stringify(receipt)).toString('base64url');
  return `${payload}.${signature(payload, secret).toString('base64url')}`;
}
export function verifySpeech(token: unknown, uid: string, notice: string, secret = process.env.LABS_SPEECH_SIGNING_SECRET, now = Date.now()): SpeechReview | undefined {
  if (!secret || secret.length < 32 || typeof token !== 'string' || token.length > 9000) return;
  const [payload, mac, ...rest] = token.split('.');
  if (!payload || !mac || rest.length) return;
  try {
    const expected = signature(payload, secret);
    const supplied = Buffer.from(mac, 'base64url');
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString()) as Receipt;
    if (data.uid === uid && data.expire >= now && data.noticeHash === hashNotice(notice)) return data.speech;
  } catch { /* Invalid evidence is never used. */ }
}

export const timedSpeechEnabled = () => Boolean(process.env.LABS_SPEECH_API_KEY && process.env.LABS_TIMED_SPEECH_NOTICE?.trim());
function waveSamples(bytes: Buffer): Float32Array | undefined {
  if (bytes.length < 46 || bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 16) !== 'WAVEfmt ' || bytes.toString('ascii', 36, 40) !== 'data') return;
  if (bytes.readUInt32LE(16) !== 16 || bytes.readUInt16LE(20) !== 1 || bytes.readUInt16LE(22) !== 1 || bytes.readUInt32LE(24) !== 16000 || bytes.readUInt16LE(34) !== 16) return;
  const size = bytes.readUInt32LE(40);
  if (size % 2 || size > 16000 * 2 * 60 || size !== bytes.length - 44) return;
  const samples = new Float32Array(size / 2);
  for (let i = 0; i < samples.length; i++) samples[i] = bytes.readInt16LE(44 + i * 2) / 32768;
  return samples;
}
export function waveformReview(bytes: Buffer) {
  const pcm = waveSamples(bytes);
  return pcm && measureQuiet(pcm, 16000);
}
type GoogleWord = { word?: string; startTime?: string; endTime?: string; confidence?: number };
const offsetMs = (value?: string) => typeof value === 'string' && /^\d+(\.\d+)?s$/.test(value) ? Math.round(Number(value.slice(0, -1)) * 1000) : -1;
export async function transcribeTimed(bytes: Buffer, audio?: SpeechReview): Promise<{ transcript: string; speech?: SpeechReview }> {
  if (!timedSpeechEnabled() || !waveSamples(bytes)) throw new Error('Timed transcription requires a supported PCM clip.');
  const result = await fetch('https://speech.googleapis.com/v1/speech:recognize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': process.env.LABS_SPEECH_API_KEY! },
    body: JSON.stringify({
      config: { encoding: 'LINEAR16', sampleRateHertz: 16000, languageCode: 'en-US', enableWordTimeOffsets: true, enableWordConfidence: true, enableAutomaticPunctuation: true },
      audio: { content: bytes.subarray(44).toString('base64') },
    }),
    signal: AbortSignal.timeout(24000),
  });
  if (!result.ok) throw new Error('Timed transcription is unavailable.');
  const data = await result.json() as { results?: Array<{ alternatives?: Array<{ transcript?: string; words?: GoogleWord[] }> }> };
  const parts = (data.results ?? []).flatMap(item => item.alternatives?.[0] ? [item.alternatives[0]] : []);
  const transcript = parts.map(part => part.transcript ?? '').join(' ').trim().slice(0, 3500);
  const tokens: TimedWord[] = parts.flatMap(part => (part.words ?? []).flatMap(item => typeof item.word === 'string' && item.word.length <= 90
    ? [{ text: item.word, startMs: offsetMs(item.startTime), endMs: offsetMs(item.endTime), confidence: typeof item.confidence === 'number' ? item.confidence : 0 }] : []));
  return { transcript, ...(audio ? { speech: enrichSpeech(audio, tokens, transcript) } : {}) };
}
