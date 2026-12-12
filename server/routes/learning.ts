import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { requireAuth } from '../middleware/requireAuth.ts';
import { commitRecords, listRecords, readRecord, StoreConflict } from '../learningStore.ts';
import { accessFromRecord, assertSessionAccess, pilotAllowed } from '../learningPolicy.ts';
import { appendForecast, applyAttempt, buildDraft, completeDraft, localDay, validateGoal } from '../../src/features/learning/engine.ts';
import { emptyState, RUBRIC_VERSION, type Attempt, type Draft, type LearningState, type Mode } from '../../src/features/learning/model.ts';
import { getTask, promptFor } from '../../src/features/learning/curriculum.ts';
import { gradeLearningResponse } from '../learningScoring.ts';
import { introFeedback } from '../../src/features/learning/goals.ts';

export const learningRouter = Router();
learningRouter.use(requireAuth);
learningRouter.use((req, res, next) => {
  if (!pilotAllowed(req.firebaseIdentity!)) {
    res.status(403).json({ error: 'This is an invitation-only adult pilot. Your existing account and history are unchanged.' });
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  next();
});

async function load(uid: string) {
  const [summary, draft, entitlement] = await Promise.all([
    readRecord<LearningState>(`learning/${uid}`),
    readRecord<Draft>(`learning/${uid}/drafts/current`),
    readRecord<Record<string, unknown>>(`learningAccess/${uid}`),
  ]);
  const confirmed = await readRecord<LearningState>(`learning/${uid}`);
  if (confirmed?.updateTime !== summary?.updateTime) throw new StoreConflict('Progress changed in another tab. Reload and try again.');
  return { state: { ...emptyState(), ...summary?.data, draft: draft?.data ?? null }, updateTime: summary?.updateTime, access: accessFromRecord(entitlement?.data ?? null, true) };
}
async function save(uid: string, state: LearningState, updateTime?: string, attempt?: Attempt) {
  const writes: Parameters<typeof commitRecords>[0] = [
    { path: `learning/${uid}`, data: { ...state, draft: null }, ...(updateTime ? { updateTime } : { create: true }) },
    state.draft ? { path: `learning/${uid}/drafts/current`, data: state.draft } : { path: `learning/${uid}/drafts/current`, remove: true },
  ];
  if (attempt) writes.push({ path: `learning/${uid}/${attempt.mode === 'intro' ? 'introductions' : 'attempts'}/${attempt.id}`, data: attempt, create: true });
  await commitRecords(writes);
}
learningRouter.get('/', async (req, res) => {
  try {
    const loaded = await load(req.firebaseIdentity!.uid);
    const history = (await Promise.all(['attempts', 'introductions'].map(c => listRecords<Attempt>(`learning/${req.firebaseIdentity!.uid}/${c}`)))).flat();
    res.json({ state: loaded.state, access: loaded.access, attempts: history.map(r => r.data).sort((a, b) => a.at.localeCompare(b.at)) });
  } catch { res.status(503).json({ error: 'Learning storage is not available. Your existing account is unaffected.' }); }
});

learningRouter.post('/action', async (req, res) => {
  const uid = req.firebaseIdentity!.uid;
  const action = req.body?.action;
  try {
    const loaded = await load(uid);
    let state = loaded.state;
    if (state.deletionPending) { res.status(409).json({ error: 'History deletion is pending. Finish deleting from account settings before starting new work.' }); return; }
    if (state.draft && ['draft', 'submit', 'next', 'end', 'discard'].includes(action) && (req.body.sessionId !== state.draft.id || req.body.index !== state.draft.index || req.body.stage !== state.draft.stage)) throw new StoreConflict('This task changed in another tab. Reload before submitting or continuing.');
    const { access } = loaded;
    if (action !== 'goal' && !['end', 'discard', 'draft'].includes(action) && state.goal && state.goal.consent.notice !== access.providerNotice) throw new Error('The processing notice has changed. Open your goal settings and review the updated notice before submitting new work.');
    if (state.draft && ['submit', 'next'].includes(action)) assertSessionAccess(state, access, state.draft.mode);
    let attempt: Attempt | undefined;
    if (action === 'goal') {
      const goal = validateGoal(req.body.goal);
      if (goal.consent.notice !== access.providerNotice) throw new Error('Reload to review the current processing notice before saving your consent.');
      if (access.adultOnly && goal.ageBand !== '18+') { res.status(403).json({ error: 'Teen enrollment is not open until the privacy review is complete.' }); return; }
      if (state.draft && (state.goal?.track !== goal.track || state.goal?.goalId !== goal.goalId)) throw new Error('Finish or explicitly discard the paused session before changing goals.');
      const sameTrack = state.goal?.track === goal.track && state.goal?.goalId === goal.goalId;
      state = appendForecast({ ...state, goal, screeningComplete: sameTrack && state.screeningComplete, assessmentComplete: sameTrack && state.assessmentComplete }, state.goal ? 'You changed your goal or daily time commitment.' : 'Initial workload estimate; screening has not yet established your starting point.');
    } else if (action === 'start') {
      if (state.draft) { res.json({ ...loaded, attempts: [] }); return; }
      const mode = req.body.mode as Mode;
      if (!['intro', 'screening', 'assessment', 'practice', 'weekly', 'monthly'].includes(mode)) throw new Error('Choose a valid assessment or practice session.');
      assertSessionAccess(state, access, mode);
      state = { ...state, draft: buildDraft(state, mode, randomUUID(), new Date(), req.body.taskId) };
      if (access.tier === 'free' && mode === 'practice') state.sampleSessionId = state.draft.id;
    } else if (action === 'draft') {
      if (!state.draft || state.draft.id !== req.body.sessionId) throw new Error('This session is no longer active.');
      const answer = req.body.response;
      if (typeof answer !== 'string' || answer.length > 6000) throw new Error('Keep responses within 6,000 characters.');
      const key = `${state.draft.index}:${state.draft.stage}`;
      state = { ...state, draft: { ...state.draft, answers: { ...state.draft.answers, [key]: answer }, elapsedSeconds: Math.max(state.draft.elapsedSeconds, Math.min(86400, Number(req.body.elapsedSeconds) || 0)) } };
    } else if (action === 'submit') {
      const draft = state.draft;
      if (!draft || draft.id !== req.body.sessionId) throw new Error('This session is no longer active.');
      const ref = draft.tasks[draft.index];
      const task = getTask(ref.taskId);
      const variant = draft.stage === 'transfer' ? (ref.variant + 1) % 3 : ref.variant;
      const id = `${draft.id}-${draft.index}-${draft.stage}`;
      const existing = await readRecord<Attempt>(`learning/${uid}/${draft.mode === 'intro' ? 'introductions' : 'attempts'}/${id}`);
      if (existing) { res.json({ ...loaded, attempt: existing.data }); return; }
      const response = req.body.response;
      if (typeof response !== 'string' || response.trim().length < 15 || response.length > 6000) throw new Error('Write at least 15 characters, up to 6,000.');
      const today = localDay(new Date(), state.goal!.timezone);
      const usage = await readRecord<{ day: string; count: number }>(`learningUsage/${uid}`);
      const requestCount = usage?.data.day === today ? usage.data.count : 0;
      if (requestCount >= 40) { res.status(429).json({ error: 'You have reached the pilot’s 40-feedback-request daily limit. Your progress is saved; return tomorrow.' }); return; }
      // A create-only reservation prevents concurrent tabs/retries from duplicating provider calls.
      const reservationPath = `learning/${uid}/requests/${id}`;
      const reservation = await readRecord<{ at: string }>(reservationPath);
      if (reservation && Date.now() - Date.parse(reservation.data.at) < 90000) { res.status(409).json({ error: 'This response is already being processed. Wait a moment and retry.' }); return; }
      await commitRecords([
        { path: reservationPath, data: { at: new Date().toISOString() }, ...(reservation ? { updateTime: reservation.updateTime } : { create: true }) },
        { path: `learningUsage/${uid}`, data: { day: today, count: requestCount + 1 }, ...(usage ? { updateTime: usage.updateTime } : { create: true }) },
      ]);
      try {
        const result = draft.mode === 'intro' ? introFeedback(task, response.trim()) : await gradeLearningResponse(task, promptFor(task, variant), response.trim());
        const at = new Date();
        attempt = { schemaVersion: 1, id, sessionId: draft.id, taskId: task.id, variant, mode: draft.mode, response: response.trim(), coached: draft.mode === 'intro' || draft.mode === 'practice' && (state.goal!.budget !== 2 || draft.stage === 'retry'), at: at.toISOString(), localDate: localDay(at, state.goal!.timezone), rubricVersion: RUBRIC_VERSION, ...result };
        state = applyAttempt(state, attempt);
        state = { ...state, draft: { ...draft, answers: { ...draft.answers, [`${draft.index}:${draft.stage}`]: response.trim() }, elapsedSeconds: Math.max(draft.elapsedSeconds, Math.min(86400, Number(req.body.elapsedSeconds) || 0)) } };
        await save(uid, state, loaded.updateTime, attempt);
      } finally {
        await commitRecords([{ path: reservationPath, remove: true }]);
      }
      res.json({ state, access, attempt });
      return;
    } else if (action === 'next') {
      const draft = state.draft;
      if (!draft || draft.id !== req.body.sessionId) throw new Error('This session is no longer active.');
      const last = await readRecord<Attempt>(`learning/${uid}/${draft.mode === 'intro' ? 'introductions' : 'attempts'}/${draft.id}-${draft.index}-${draft.stage}`);
      if (!last) throw new Error('Submit this response before continuing.');
      if (draft.mode === 'practice' && draft.stage === 'attempt') state = { ...state, draft: { ...draft, stage: 'retry' } };
      else if (draft.mode === 'practice' && draft.stage === 'retry' && state.goal!.budget === 10) state = { ...state, draft: { ...draft, stage: 'transfer' } };
      else if (draft.index + 1 < draft.tasks.length) state = { ...state, draft: { ...draft, index: draft.index + 1, stage: 'attempt' } };
      else state = completeDraft(state);
    } else if (action === 'end' || action === 'discard') {
      if (state.draft?.mode !== 'practice' && action === 'end') throw new Error('Pause this assessment or complete its remaining tasks.');
      state = { ...state, draft: null };
    } else if (action === 'refreshForecast') state = appendForecast(state, 'Forecast refreshed for elapsed time and your current commitment.');
    else throw new Error('Unknown learning action.');
    await save(uid, state, loaded.updateTime);
    res.json({ state, access, attempt });
  } catch (error) {
    const conflict = error instanceof StoreConflict;
    const message = error instanceof Error ? error.message : 'The action could not be completed.';
    res.status(conflict ? 409 : /storage|feedback service/i.test(message) ? 503 : 400).json({ error: message });
  }
});

learningRouter.delete('/history', async (req, res) => {
  try {
    const uid = req.firebaseIdentity!.uid;
    const loaded = await load(uid);
    // Change the summary first so concurrent submissions using its previous updateTime cannot commit.
    await save(uid, { ...emptyState(), deletionPending: true }, loaded.updateTime);
    for (const collection of ['attempts', 'introductions', 'requests']) {
      const records = await listRecords(`learning/${uid}/${collection}`);
      for (let i = 0; i < records.length; i += 100) await commitRecords(records.slice(i, i + 100).map(r => ({ path: `learning/${uid}/${collection}/${r.id}`, remove: true })));
    }
    const pending = await load(uid);
    await save(uid, emptyState(), pending.updateTime);
    res.json({ state: emptyState(), access: loaded.access, attempts: [] });
  } catch { res.status(503).json({ error: 'Deletion did not finish. Retry to remove any remaining history.' }); }
});

learningRouter.post('/live', async (req, res) => {
  try {
    const loaded = await load(req.firebaseIdentity!.uid);
    if (loaded.access.tier !== 'higher') { res.status(403).json({ error: 'Live coaching requires a higher-tier entitlement. Purchases are not enabled.' }); return; }
    res.status(503).json({ error: 'Live assessment is not enabled. No allowance was used. Your text assessment progress is unchanged.' });
  } catch { res.status(503).json({ error: 'Live coaching is unavailable. No allowance was used.' }); }
});
