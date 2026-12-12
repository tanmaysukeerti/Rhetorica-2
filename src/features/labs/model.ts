import type { Reflection, SpeechReview } from './speech.ts';
import type { GoalId } from '../learning/model.ts';

export const RUBRIC_VERSION = 'labs-argument-2';
export const LABS_SKILLS = {
  clarity: { label: 'Clarity', criterion: 'Make the main idea understandable on a first read.' },
  structure: { label: 'Structure', criterion: 'Give a clear claim and explain how a reason supports it.' },
  evidence: { label: 'Evidence', criterion: 'Use a relevant example or support, and explain its limits.' },
  rebuttal: { label: 'Rebuttal', criterion: 'Address the actual objection before defending the position.' },
  wording: { label: 'Wording and grammar', criterion: 'Use specific, easy-to-follow wording; flag only grammar that obscures meaning, not dialect or normal spoken fragments.' },
  delivery: { label: 'Delivery', criterion: 'Use phrasing and spacing to make a key idea easier to follow; judge only a replayable moment tied to the recording.' },
} as const;
export type LabSkill = keyof typeof LABS_SKILLS;
export type LabPoints = 5 | 10 | 15 | 20;
export type LabRating = { skill: LabSkill; level: 'developing' | 'shown'; excerpt: string; note: string; points?: LabPoints; atMs?: number };
export type LabExercise = { id: string; title: string; prompt: string; skills: LabSkill[]; kind: 'diagnostic' | 'practice' | 'sparring'; minutes: number; choices?: string[]; answer?: number; explanation?: string };
export const EXERCISES: Record<string, LabExercise> = Object.fromEntries(([
  { id: 'opening', title: 'Make your case', prompt: 'Should schools replace exams with projects? Pick a side. Give one reason and a concrete example, then explain how the example supports your point.', skills: ['clarity', 'structure', 'evidence', 'wording'], kind: 'diagnostic', minutes: 1 },
  { id: 'rebuttal', title: 'Answer the pushback', prompt: 'Suppose you are defending projects instead of exams. A critic says: “Projects make it harder to tell what each student actually learned.” How would you answer that concern? You can concede a point and still defend the proposal.', skills: ['rebuttal', 'clarity'], kind: 'diagnostic', minutes: 1 },
  { id: 'opening-fresh', title: 'Make a fresh case', prompt: 'Should public libraries set aside a room for group study? Pick a side. Give one reason and a concrete example, then connect it to your point.', skills: ['clarity', 'structure', 'evidence', 'wording'], kind: 'diagnostic', minutes: 1 },
  { id: 'rebuttal-fresh', title: 'Answer fresh pushback', prompt: 'Suppose you favor a room for group study. A critic says: “People who need a quiet space could lose access if groups take over.” Restate that concern and explain how your proposal would deal with it.', skills: ['rebuttal', 'clarity'], kind: 'diagnostic', minutes: 1 },
  { id: 'build', title: 'Build an argument', prompt: 'Propose a change to how a group makes plans. Start with a claim, explain why, and give a concrete example.', skills: ['clarity', 'structure', 'evidence'], kind: 'practice', minutes: 2 },
  { id: 'spot', title: 'Spot the weakness', prompt: '“One person loved the new meeting time, so it must work better for the whole group.” What is the biggest flaw?', skills: ['evidence'], kind: 'practice', minutes: 1, choices: ['The conclusion treats one person’s example as evidence about everyone.', 'The argument should repeat the claim more often.', 'The example can never be useful in any argument.'], answer: 0, explanation: 'One person’s experience can illustrate a benefit, but it does not establish what works for everyone. Check a wider range of schedules before generalizing.' },
  { id: 'defend', title: 'Defend your position', prompt: 'You suggest a weekly group check-in. A teammate says it would take time away from getting work done. Explain the concern fairly, then offer a response that addresses the cost in time.', skills: ['rebuttal'], kind: 'practice', minutes: 2 },
  { id: 'wording', title: 'Say it in one clear sentence', prompt: 'A friend is confused about a change of plans. Explain what changed, when, and what they should do next. Replace vague words with specifics.', skills: ['wording'], kind: 'practice', minutes: 2 },
  { id: 'delivery', title: 'Pause before the point', prompt: 'Ask a friend to try a new meeting time. Make your request, add a short pause before the reason, then give a concrete example. Record two takes and listen for which phrasing makes your reason clearer.', skills: [], kind: 'practice', minutes: 2 },
  { id: 'spar-library', title: 'Debate: library hours', prompt: 'Make the case that a library should stay open later. Address who benefits and one constraint.', skills: ['structure', 'evidence'], kind: 'sparring', minutes: 2 },
  { id: 'spar-parks', title: 'Debate: park space', prompt: 'Make the case that a park should reserve more space for quiet activities. Address who benefits and one trade-off.', skills: ['structure', 'evidence'], kind: 'sparring', minutes: 2 },
] satisfies LabExercise[]).map(item => [item.id, item]));

export interface LabFeedback {
  source: 'rubric' | 'self-review' | 'recognition';
  ratings: LabRating[];
  next: string;
  correct?: boolean;
  question?: { excerpt: string; text: string };
}
export interface LabAttempt extends LabFeedback {
  audioOnly?: true;
  id: string;
  exercise: string;
  phase: 'first' | 'reply';
  parent?: string;
  response: string;
  at: string;
  version: string;
  speech?: SpeechReview;
  reflection?: Reflection;
  focus?: GoalId;
}
export const localRecordingFeedback = (): LabFeedback => ({
  source: 'self-review', ratings: [], next: 'Listen back for a moment where your point was easy to follow. Content and delivery were not scored because this local preview does not transcribe audio.',
});
export interface LabState {
  schemaVersion: 1;
  consent: string;
  dailyMinutes: 2 | 5 | 10;
  attempts: LabAttempt[];
  focus?: GoalId;
}
export const emptyLabs = (): LabState => ({ schemaVersion: 1, consent: '', dailyMinutes: 5, attempts: [] });
export const MAX_LAB_ATTEMPTS = 80;
export const MAX_LAB_AUDIO_BYTES = 3_000_000;
export const LAB_AUDIO_TYPES = ['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/aac', 'audio/x-m4a'];
export const isSparring = (exercise: LabExercise) => exercise.kind === 'sparring';
export const labReady = (state: LabState) => ['opening', 'rebuttal'].every(id => state.attempts.some(attempt => attempt.exercise === id && attempt.focus === state.focus));
export const isDiagnosticOpening = (id: string) => id === 'opening' || id === 'opening-fresh';
export const isDiagnosticReply = (id: string) => id === 'rebuttal' || id === 'rebuttal-fresh';
export const openingFor = (id: string) => id === 'rebuttal-fresh' ? 'opening-fresh' : 'opening';
export const counterFor = (id: string) => id === 'opening-fresh' ? 'rebuttal-fresh' : 'rebuttal';
export const sparringReady = (state: LabState) => labReady(state) && ['build', 'spot', 'defend'].every(id => state.attempts.some(a => a.exercise === id && a.correct !== false));
export function labExercise(id: unknown): LabExercise {
  if (typeof id !== 'string' || !Object.hasOwn(EXERCISES, id)) throw new Error('Choose a Labs challenge.');
  return EXERCISES[id];
}
export function replyTask(task: LabExercise, parent: LabAttempt): LabExercise {
  const standard = task.id === 'spar-library'
    ? 'I’d rather keep the current hours if staying open later means cutting another service. How would you decide which benefit is worth the trade-off?'
    : 'I’d keep space flexible rather than reserve more of it for one use. How would your proposal work for a group that needs room for an active event?';
  return { ...task, title: 'Answer the opponent', prompt: parent.question?.text ?? standard, skills: ['rebuttal', 'clarity'] };
}
export function sparringLevel(state: LabState): 'core' | 'stretch' {
  const grounded = new Set(state.attempts.filter(a => a.version === RUBRIC_VERSION && a.source === 'rubric' && a.ratings.some(r => r.level === 'shown' && (r.skill === 'structure' || r.skill === 'rebuttal'))).map(a => a.exercise));
  return grounded.size >= 2 ? 'stretch' : 'core';
}
export function addLabAttempt(state: LabState, attempt: LabAttempt): LabState {
  if (state.attempts.some(a => a.id === attempt.id)) return state;
  const items = [...state.attempts, attempt];
  const pinned = new Map<string, string>();
  for (const item of items) if (item.correct !== false && ['opening', 'rebuttal', 'opening-fresh', 'rebuttal-fresh', 'build', 'spot', 'defend'].includes(item.exercise)) pinned.set(`${item.focus ?? 'legacy'}:${item.exercise}`, item.id);
  for (const reply of pinned.values()) {
    const index = items.findIndex(item => item.id === reply && isDiagnosticReply(item.exercise));
    if (index < 0) continue;
    const opening = items.slice(0, index).reverse().find(item => item.exercise === openingFor(items[index].exercise) && item.focus === items[index].focus);
    if (opening) pinned.set(`pair:${reply}`, opening.id);
  }
  const retained = new Set(pinned.values());
  const size = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).byteLength;
  let bytes = items.reduce((total, item) => total + size(item), 0);
  // Leave ample margin for Firestore's document overhead, also for multi-byte answers.
  while (items.length > MAX_LAB_ATTEMPTS || bytes > 400_000) {
    const index = items.findIndex(item => !retained.has(item.id) && item.id !== attempt.id);
    if (index < 0) break;
    bytes -= size(items[index]);
    items.splice(index, 1);
  }
  return { ...state, attempts: items };
}
export function assessLabLocally(task: LabExercise, response: string): LabFeedback {
  if (task.choices) {
    const index = task.choices.indexOf(response);
    if (index < 0) throw new Error('Choose one of the listed answers.');
    return { source: 'recognition', ratings: [], correct: index === task.answer, next: task.explanation! };
  }
  return { source: 'self-review', ratings: [], next: task.skills.map(skill => LABS_SKILLS[skill].criterion).join(' ') || 'Listen to your two takes. Did the pause make it easier to hear where your reason began?' };
}
export function labPlan(state: LabState) {
  const latest = new Map<LabSkill, LabRating>();
  for (const attempt of state.attempts) if (attempt.version === RUBRIC_VERSION && attempt.focus === state.focus) for (const rating of attempt.ratings) latest.set(rating.skill, rating);
  const weakness = [...latest.values()].reverse().find(r => r.level === 'developing');
  const practice = ['build', 'spot', 'defend'];
  const priority = weakness ? weakness.skill === 'rebuttal' ? 'defend' : weakness.skill === 'wording' || weakness.skill === 'delivery' ? weakness.skill : weakness.skill === 'evidence' && !state.attempts.some(a => a.exercise === 'spot' && a.correct) ? 'spot' : 'build' : undefined;
  const unfinished = practice.filter(id => !state.attempts.some(a => a.exercise === id && a.correct !== false));
  const order = [...new Set([...(priority ? [priority] : []), ...unfinished, ...practice])];
  return {
    latest, weakness, order,
    reason: weakness ? `Your latest response gives us a place to work on ${LABS_SKILLS[weakness.skill].label.toLowerCase()}.` : unfinished.length ? 'Start with a core drill you haven’t completed yet. Without rubric feedback, this order is a suggested starting route.' : 'Revisit a core drill and compare the new answer with your previous attempt.',
  };
}
export function labComparison(previous: LabAttempt, current: LabAttempt) {
  if (previous.exercise !== current.exercise || previous.focus !== current.focus || previous.phase !== current.phase || previous.version !== current.version || previous.phase === 'reply') return [];
  const gains = current.ratings.filter(r => r.level === 'shown' && previous.ratings.some(p => p.skill === r.skill && p.level === 'developing')).map(r => LABS_SKILLS[r.skill].label);
  return previous.correct === false && current.correct === true ? ['Identified the unsupported generalization'] : gains;
}
