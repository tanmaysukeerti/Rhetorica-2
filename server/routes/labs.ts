import express, { Router, type Request, type Response, type NextFunction } from 'express';
import { requireAuth } from '../middleware/requireAuth.ts';
import { pilotAllowed } from '../learningPolicy.ts';
import { commitRecords, readRecord, StoreConflict } from '../learningStore.ts';
import { evaluateLab, labsAI, labsVoice, transcribeLab } from '../labsFeedback.ts';
import { signSpeech, timedSpeechEnabled, transcribeTimed, verifySpeech, waveformReview } from '../labsSpeech.ts';
import { addLabAttempt, emptyLabs, isDiagnosticReply, isSparring, LAB_AUDIO_TYPES, labExercise, labReady, MAX_LAB_AUDIO_BYTES, openingFor, replyTask, RUBRIC_VERSION, sparringLevel, sparringReady, type LabAttempt, type LabState } from '../../src/features/labs/model.ts';
import { REFLECTIONS, type Reflection, type SpeechTranscript } from '../../src/features/labs/speech.ts';
import { forLabFocus, isLabFocus } from '../../src/features/labs/focus.ts';

export const labsRouter = Router();
labsRouter.use(requireAuth);
const labPath = (req: Request) => `rhetoricaLabs/${req.firebaseIdentity!.uid}`;
const notice = () => [
  process.env.LABS_PROCESSING_NOTICE?.trim(),
  'Labs saves your submitted answers, rubric feedback, available speech measurements, and optional practice check-ins. We don’t store raw audio or infer stammering or anxiety.',
  labsVoice() ? process.env.LABS_AUDIO_NOTICE?.trim() : '',
  labsVoice() && timedSpeechEnabled() ? process.env.LABS_TIMED_SPEECH_NOTICE?.trim() : '',
].filter(Boolean).join(' ');
labsRouter.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'DELETE' && req.firebaseIdentity!.emailVerified) return next();
  if (process.env.LABS_PILOT_ENABLED !== 'true' || !process.env.LABS_PROCESSING_NOTICE?.trim() || !pilotAllowed(req.firebaseIdentity!)) {
    return void res.status(403).json({ error: 'Labs is available in the invited adult pilot. The rest of Rhetorica is unchanged.' });
  }
  next();
});
const load = async (req: Request) => {
  const record = await readRecord<LabState>(labPath(req));
  return { state: record?.data ?? emptyLabs(), updateTime: record?.updateTime };
};
const view = (state: LabState) => ({ state, capabilities: { voice: labsVoice(), feedback: labsAI(), notice: notice(), preview: false } });
const save = (req: Request, state: LabState, updateTime?: string) => commitRecords([{ path: labPath(req), data: state, ...(updateTime ? { updateTime } : { create: true }) }]);
const conflict = (res: Response) => res.status(409).json({ error: 'Labs changed in another tab. Reload Labs and retry.' });

async function reserve(req: Request, res: Response) {
  const path = `rhetoricaLabsUsage/${req.firebaseIdentity!.uid}`;
  const day = new Date().toISOString().slice(0, 10);
  const usage = await readRecord<{ day: string; count: number }>(path);
  const count = usage?.data.day === day ? usage.data.count : 0;
  if (count >= 30) {
    res.status(429).json({ error: 'Today’s Labs processing allowance is used. Your saved work is still available.' });
    return false;
  }
  await commitRecords([{ path, data: { day, count: count + 1 }, ...(usage ? { updateTime: usage.updateTime } : { create: true }) }]);
  return true;
}
labsRouter.get('/', async (req, res) => {
  try { res.json(view((await load(req)).state)); }
  catch { res.status(503).json({ error: 'Labs could not load your saved work. Please retry.' }); }
});
labsRouter.put('/preferences', async (req, res) => {
  try {
    const { state, updateTime } = await load(req);
    if (state.consent !== notice() && (req.body?.adult !== true || req.body?.consent !== notice())) return void res.status(400).json({ error: 'Confirm your adult eligibility and current Labs processing notice first.' });
    const dailyMinutes = req.body?.dailyMinutes;
    if (![2, 5, 10].includes(dailyMinutes)) return void res.status(400).json({ error: 'Choose a 2-, 5-, or 10-minute goal.' });
    const focus = req.body?.focus;
    if (focus !== undefined && !isLabFocus(focus)) return void res.status(400).json({ error: 'Choose one of the listed practice goals.' });
    const next = { ...state, dailyMinutes, ...(isLabFocus(focus) ? { focus } : {}), consent: notice() };
    await save(req, next, updateTime);
    res.json(view(next));
  } catch (err) {
    if (err instanceof StoreConflict) return void conflict(res);
    res.status(503).json({ error: 'Could not save Labs preferences. Please retry.' });
  }
});
labsRouter.post('/attempt', async (req, res) => {
  try {
    const { state, updateTime } = await load(req);
    if (state.consent !== notice()) return void res.status(403).json({ error: 'Review the current Labs processing notice before submitting.' });
    const { id, exercise, parent } = req.body ?? {};
    const response = typeof req.body?.response === 'string' ? req.body.response.trim() : '';
    if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id) || response.length < 15 || response.length > 3500) return void res.status(400).json({ error: 'Enter an answer between 15 and 3,500 characters.' });
    const existing = state.attempts.find(a => a.id === id);
    if (existing) {
      if (existing.exercise !== exercise || existing.response !== response || existing.parent !== parent) return void conflict(res);
      return void res.json({ ...view(state), attempt: existing });
    }
    let task;
    try { task = forLabFocus(labExercise(exercise), state.focus); } catch { return void res.status(400).json({ error: 'Choose a known Labs challenge.' }); }
    if ((task.kind !== 'diagnostic' && !labReady(state)) || (isDiagnosticReply(task.id) && !state.attempts.some(a => a.exercise === openingFor(task.id) && a.focus === state.focus)) || (isSparring(task) && !sparringReady(state))) return void res.status(409).json({ error: 'Complete the earlier Labs activities first.' });
    const first = typeof parent === 'string' ? state.attempts.find(a => a.id === parent && a.exercise === exercise && a.phase === 'first') : undefined;
    if (parent !== undefined && (!isSparring(task) || !first || state.attempts.some(a => a.parent === parent))) return void res.status(409).json({ error: 'Open a new sparring challenge to reply again.' });
    if (task.choices && !task.choices.includes(response)) return void res.status(400).json({ error: 'Choose one of the listed answers.' });
    if (!task.choices && labsAI() && !await reserve(req, res)) return;
    const speech = !task.choices && labsVoice() ? verifySpeech(req.body.speechReceipt, req.firebaseIdentity!.uid, notice()) : undefined;
    const reflection = typeof req.body.reflection === 'string' && Object.hasOwn(REFLECTIONS, req.body.reflection) ? req.body.reflection as Reflection : undefined;
    const feedback = await evaluateLab(first ? replyTask(task, first) : task, response, sparringLevel(state), speech);
    const attempt: LabAttempt = { ...feedback, id, exercise: task.id, phase: first ? 'reply' : 'first', ...(state.focus ? { focus: state.focus } : {}), ...(first ? { parent: first.id } : {}), ...(speech ? { speech } : {}), ...(reflection ? { reflection } : {}), response, at: new Date().toISOString(), version: RUBRIC_VERSION };
    const next = addLabAttempt(state, attempt);
    await save(req, next, updateTime);
    res.json({ ...view(next), attempt });
  } catch (err) {
    if (err instanceof StoreConflict) return void conflict(res);
    res.status(503).json({ error: 'The answer could not be saved. Keep this page open and retry.' });
  }
});
labsRouter.post('/transcribe', (req, res, next) => {
  if (!labsVoice() || req.header('x-labs-recording-consent') !== 'yes') return void res.status(403).json({ error: 'Voice transcription is not enabled or recording consent was not given.' });
  if (!LAB_AUDIO_TYPES.includes(req.headers['content-type']?.split(';')[0] ?? '')) return void res.status(415).json({ error: 'This audio format is unsupported. Try another browser or type your answer.' });
  next();
}, express.raw({ type: () => true, limit: MAX_LAB_AUDIO_BYTES, inflate: false }), async (req, res) => {
  try {
    const { state } = await load(req);
    if (state.consent !== notice()) return void res.status(403).json({ error: 'Review the current Labs recording and processing notice first.' });
    if (!Buffer.isBuffer(req.body) || req.body.length < 256) return void res.status(400).json({ error: 'The recording is empty. Record again or type your answer.' });
    if (!await reserve(req, res)) return;
    const mediaType = req.headers['content-type']!.split(';')[0];
    const speech = mediaType === 'audio/wav' ? waveformReview(req.body) : undefined;
    const result: SpeechTranscript = timedSpeechEnabled() && mediaType === 'audio/wav'
      ? await transcribeTimed(req.body, speech)
      : { transcript: await transcribeLab(req.body, mediaType), ...(speech ? { speech } : {}) };
    if (!result.transcript) return void res.status(422).json({ error: 'No clear speech was transcribed. Listen back, retry, or type what you said.' });
    res.json({ ...result, ...(result.speech ? { receipt: signSpeech(result.speech, req.firebaseIdentity!.uid, notice()) } : {}) });
  } catch (err) {
    if (err instanceof StoreConflict) return void conflict(res);
    res.status(503).json({ error: 'Transcription is unavailable. Your recording is still on this screen; retry or type your answer.' });
  }
});
labsRouter.delete('/', async (req, res) => {
  try {
    const { updateTime } = await load(req);
    if (updateTime) await commitRecords([{ path: labPath(req), remove: true, updateTime }]);
    res.json(view(emptyLabs()));
  } catch (err) {
    if (err instanceof StoreConflict) return void conflict(res);
    res.status(503).json({ error: 'Labs data could not be deleted. Please retry.' });
  }
});
labsRouter.use((err: { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  res.status(err.status === 413 ? 413 : 400).json({ error: 'This recording could not be accepted. Try a shorter clip or type your answer.' });
});
