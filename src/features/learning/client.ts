import { auth } from '../../lib/firebase';
import { canUseBrowserPreview, isLoopback, loadDeveloperProfile } from '../../lib/developerSession';
import { getTask } from './curriculum.ts';
import { evaluateChoice } from './diagnostic.ts';
import { introFeedback } from './goals.ts';
import { appendForecast, applyAttempt, buildDraft, completeDraft, localDay, validateGoal } from './engine.ts';
import { emptyState, RUBRIC_VERSION, type Access, type Attempt, type LearningSnapshot, type Mode } from './model.ts';

const PREVIEW_KEY = 'rhetorica_learning_preview_v1';
let localPreviewRequested = false;
export function enableLocalLearningPreview() {
  if (!isLoopback(location.hostname)) throw new Error('Use the browser preview from the Rhetorica homepage.');
  localPreviewRequested = true;
}
export const previewAccess: Access = { tier: 'higher', pilot: true, adultOnly: true, purchasesEnabled: false, recordingEnabled: false, liveEnabled: false, liveAllowance: 0, liveUsed: 0, scoringCalibrated: false, preview: true, providerNotice: 'Local preview: responses stay in this browser and are not sent to an AI provider.' };
export function isLocalPreview() {
  return canUseBrowserPreview({ signedIn: !!auth.currentUser, developerSession: !auth.currentUser && !isLoopback(location.hostname) && !!loadDeveloperProfile(), hostname: location.hostname, localOverride: localPreviewRequested });
}
function readPreview(): LearningSnapshot {
  try {
    const stored = JSON.parse(localStorage.getItem(PREVIEW_KEY) || 'null');
    if (stored?.state?.schemaVersion === 1) {
      const state = { ...emptyState(), ...stored.state };
      const attempts: Attempt[] = stored.attempts ?? [];
      let migrated = false;
      if (!state.goal?.goalId && state.screeningComplete && !attempts.some(a => a.taskId.startsWith('diagnostic-'))) { state.screeningComplete = false; migrated = true; }
      if (!state.goal?.goalId && state.draft?.mode === 'screening' && !state.draft.tasks[0]?.taskId.startsWith('diagnostic-')) {
        state.draft = buildDraft(state, 'screening', crypto.randomUUID());
        migrated = true;
      }
      if (migrated) localStorage.setItem(PREVIEW_KEY, JSON.stringify({ state, attempts }));
      return { state, attempts, access: previewAccess };
    }
  } catch { /* A corrupt preview never affects real account records. */ }
  return { state: emptyState(), access: previewAccess, attempts: [] };
}
async function request(path: string, init: RequestInit = {}) {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('Sign in with an invited account to access the pilot.');
  const result = await fetch(`/api/learning${path}`, { ...init, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, cache: 'no-store' });
  const body = await result.json();
  if (!result.ok) throw new Error(body.error || 'Learning service unavailable.');
  return body;
}
export async function loadLearning(): Promise<LearningSnapshot> {
  return isLocalPreview() ? readPreview() : request('/');
}
export async function learningAction(action: string, payload: Record<string, unknown> = {}): Promise<{ state: LearningSnapshot['state']; access: Access; attempt?: Attempt }> {
  if (!isLocalPreview()) return request('/action', { method: 'POST', body: JSON.stringify({ action, ...payload }) });
  const snapshot = readPreview();
  let { state } = snapshot;
  if (state.draft && ['draft', 'submit', 'next', 'end', 'discard'].includes(action) && (payload.sessionId !== state.draft.id || payload.index !== state.draft.index || payload.stage !== state.draft.stage)) throw new Error('This task changed in another tab. Reload before continuing.');
  let attempt: Attempt | undefined;
  if (action === 'goal') {
    const goal = validateGoal(payload.goal);
    if (goal.ageBand !== '18+') throw new Error('The pilot is adult-only until the teen privacy review is complete.');
    if (state.draft && (state.goal?.goalId !== goal.goalId || state.goal?.track !== goal.track)) throw new Error('Finish or discard the paused session before changing goals.');
    const sameTrack = state.goal?.track === goal.track && state.goal?.goalId === goal.goalId;
    state = appendForecast({ ...state, goal, screeningComplete: sameTrack && state.screeningComplete, assessmentComplete: sameTrack && state.assessmentComplete }, 'Local preview workload estimate; not a validated completion prediction.');
  } else if (action === 'start') {
    if (!state.draft) state = { ...state, draft: buildDraft(state, payload.mode as Mode, crypto.randomUUID(), new Date(), payload.taskId as string | undefined) };
  } else if (action === 'draft') {
    if (state.draft) state = { ...state, draft: { ...state.draft, answers: { ...state.draft.answers, [`${state.draft.index}:${state.draft.stage}`]: String(payload.response ?? '') }, elapsedSeconds: Number(payload.elapsedSeconds) || 0 } };
  } else if (action === 'submit' && state.draft) {
    const draft = state.draft;
    const ref = draft.tasks[draft.index];
    const task = getTask(ref.taskId);
    const id = `${draft.id}-${draft.index}-${draft.stage}`;
    attempt = snapshot.attempts.find(a => a.id === id);
    if (!attempt) {
      const response = String(payload.response ?? '').trim();
      if (response.length < 15 || response.length > 6000) throw new Error('Write between 15 and 6,000 characters.');
      attempt = { schemaVersion: 1, id, sessionId: draft.id, taskId: task.id, variant: draft.stage === 'transfer' ? (ref.variant + 1) % 3 : ref.variant, mode: draft.mode, response, coached: draft.mode === 'intro' || draft.mode === 'practice' && (state.goal!.budget !== 2 || draft.stage === 'retry'), at: new Date().toISOString(), localDate: localDay(new Date(), state.goal!.timezone), rubricVersion: RUBRIC_VERSION, ratings: [], feedback: `Local preview: no AI evaluation was performed and no skill score was awarded. Review your response against this criterion: ${task.criteria[1]}. Make one specific improvement in your retry.`, source: 'preview', ...(draft.mode === 'intro' ? introFeedback(task, response) : task.responseType === 'choice' ? evaluateChoice(task, response) : {}) };
      snapshot.attempts.push(attempt);
      state = applyAttempt(state, attempt);
    }
    state = { ...state, draft: { ...draft, answers: { ...draft.answers, [`${draft.index}:${draft.stage}`]: attempt.response }, elapsedSeconds: Number(payload.elapsedSeconds) || draft.elapsedSeconds } };
  } else if (action === 'next' && state.draft) {
    const draft = state.draft;
    if (!snapshot.attempts.some(a => a.id === `${draft.id}-${draft.index}-${draft.stage}`)) throw new Error('Submit this response before continuing.');
    if (draft.mode === 'practice' && draft.stage === 'attempt') state = { ...state, draft: { ...draft, stage: 'retry' } };
    else if (draft.mode === 'practice' && draft.stage === 'retry' && state.goal!.budget === 10) state = { ...state, draft: { ...draft, stage: 'transfer' } };
    else if (draft.index + 1 < draft.tasks.length) state = { ...state, draft: { ...draft, index: draft.index + 1, stage: 'attempt' } };
    else state = completeDraft(state);
  } else if (action === 'end' || action === 'discard') state = { ...state, draft: null };
  else if (action === 'refreshForecast') state = appendForecast(state, 'Updated for your current time commitment and elapsed time.');
  snapshot.state = state;
  localStorage.setItem(PREVIEW_KEY, JSON.stringify(snapshot));
  return { state, access: previewAccess, attempt };
}
export async function deleteLearningHistory(): Promise<LearningSnapshot> {
  for (const key of Object.keys(sessionStorage)) if (key.startsWith('rhetorica_unsaved_')) sessionStorage.removeItem(key);
  if (!isLocalPreview()) return request('/history', { method: 'DELETE' });
  localStorage.removeItem(PREVIEW_KEY);
  return readPreview();
}
