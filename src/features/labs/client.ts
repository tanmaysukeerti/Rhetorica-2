import { auth } from '../../lib/firebase';
import { canUseBrowserPreview, isLoopback, loadDeveloperProfile } from '../../lib/developerSession';
import { addLabAttempt, assessLabLocally, emptyLabs, labExercise, localRecordingFeedback, replyTask, RUBRIC_VERSION, type LabAttempt, type LabState } from './model';
import type { Reflection, SpeechReview, SpeechTranscript } from './speech';
import { forLabFocus } from './focus';
import type { GoalId } from '../learning/model';

export interface LabsView { state: LabState; capabilities: { voice: boolean; feedback: boolean; notice: string; preview: boolean } }
export interface LabSubmission { id: string; exercise: string; response: string; parent?: string; reflection?: Reflection; speechReceipt?: string }
const previewKey = 'rhetorica.labs.preview.v1';
const previewAvailable = () => isLoopback(location.hostname) || canUseBrowserPreview({
  signedIn: !!auth.currentUser,
  developerSession: !auth.currentUser && !!loadDeveloperProfile(),
  hostname: location.hostname,
});
const previewNotice = 'This adult-only local preview saves submitted text, speech measurements, and optional check-ins in this browser. Audio stays in memory for playback and is not uploaded. No AI or delivery scoring.';

export function readLabsPreview(): LabsView {
  if (!previewAvailable()) throw new Error('Open the browser preview from the Rhetorica homepage.');
  let state = emptyLabs();
  try {
    const stored = JSON.parse(localStorage.getItem(previewKey) ?? 'null');
    if (stored?.schemaVersion === 1 && Array.isArray(stored.attempts)) state = stored;
  } catch { /* Ignore an invalid local preview record. */ }
  return { state, capabilities: { voice: false, feedback: false, notice: previewNotice, preview: true } };
}
async function request<T>(path = '', init?: RequestInit): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('Sign in with an invited account, or open the browser preview from the homepage.');
  const response = await fetch(`/api/labs${path}`, { ...init, cache: 'no-store', headers: { Authorization: `Bearer ${token}`, ...init?.headers } });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || 'Labs could not connect. Try again.');
  return data;
}
const store = (view: LabsView, state: LabState): LabsView => {
  localStorage.setItem(previewKey, JSON.stringify(state));
  return { ...view, state };
};
const json = (method: string, data: object) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
export const labsCanPreview = previewAvailable;
export const loadLabs = () => !auth.currentUser && previewAvailable() ? Promise.resolve(readLabsPreview()) : request<LabsView>();
export function saveLabPreferences(view: LabsView, dailyMinutes: LabState['dailyMinutes'], adult: boolean, focus?: GoalId) {
  return view.capabilities.preview
    ? Promise.resolve(store(view, { ...view.state, dailyMinutes, ...(focus ? { focus } : {}), consent: view.capabilities.notice }))
    : request<LabsView>('/preferences', json('PUT', { dailyMinutes, adult, focus, consent: view.capabilities.notice }));
}
export async function submitLab(view: LabsView, input: LabSubmission, browserSpeech?: SpeechReview, audioOnly = false): Promise<LabsView & { attempt: LabAttempt }> {
  if (!view.capabilities.preview) {
    if (audioOnly) throw new Error('Transcribe and review your recording before saving.');
    return request('/attempt', json('POST', input));
  }
  const existing = view.state.attempts.find(a => a.id === input.id);
  if (existing) return { ...view, attempt: existing };
  const parent = view.state.attempts.find(a => a.id === input.parent);
  const task = forLabFocus(labExercise(input.exercise), view.state.focus);
  if (audioOnly && (task.choices || input.response.trim())) throw new Error('Choose a recording-only or written answer.');
  const result = audioOnly ? localRecordingFeedback() : assessLabLocally(parent ? replyTask(task, parent) : task, input.response);
  const { speechReceipt: _receipt, ...answer } = input;
  const attempt: LabAttempt = { ...answer, ...result, ...(audioOnly ? { audioOnly: true } : {}), ...(view.state.focus ? { focus: view.state.focus } : {}), ...(browserSpeech ? { speech: browserSpeech } : {}), phase: parent ? 'reply' : 'first', at: new Date().toISOString(), version: RUBRIC_VERSION };
  return { ...store(view, addLabAttempt(view.state, attempt)), attempt };
}
export async function transcribeLabClip(blob: Blob): Promise<SpeechTranscript> {
  return request<SpeechTranscript>('/transcribe', { method: 'POST', body: blob, headers: { 'Content-Type': blob.type, 'X-Labs-Recording-Consent': 'yes' } });
}
export async function deleteLabs(view: LabsView) {
  if (!view.capabilities.preview) return request<LabsView>('', { method: 'DELETE' });
  localStorage.removeItem(previewKey);
  return { ...view, state: emptyLabs() };
}
