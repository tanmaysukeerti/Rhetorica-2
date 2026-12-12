import { isDiagnosticReply, openingFor, RUBRIC_VERSION, type LabAttempt, type LabPoints, type LabRating, type LabState } from './model.ts';
import { LAB_FOCUS } from './focus.ts';

export const CATEGORIES = [
  { id: 'structure', label: 'Clarity and structure', drill: 'build', target: 'Put the claim first, then connect your reason to it in one clear sentence.' },
  { id: 'evidence', label: 'Support and evidence', drill: 'spot', target: 'Use a specific example and explain what it does and does not establish.' },
  { id: 'rebuttal', label: 'Rebuttal', drill: 'defend', target: 'Restate the concern fairly, then explain how your proposal addresses it.' },
  { id: 'wording', label: 'Wording and grammar', drill: 'wording', target: 'Make one vague sentence specific enough that your listener knows what you mean.' },
  { id: 'delivery', label: 'Delivery', drill: 'delivery', target: 'Make the key idea easier to hear by pausing just before it, then replay that moment.' },
] as const;
type CategoryId = typeof CATEGORIES[number]['id'];
const BANDS = [5, 10, 15, 20] as const;
export const isLabPoints = (value: unknown): value is LabPoints => BANDS.includes(value as LabPoints);
const scored = (attempt: LabAttempt, skill: LabRating['skill']) => attempt.version === RUBRIC_VERSION && attempt.source === 'rubric' ? attempt.ratings.find(r => r.skill === skill && isLabPoints(r.points) && (skill !== 'delivery' || attempt.speech?.moments.some(m => m.kind === 'pause' && m.atMs === r.atMs && m.after))) : undefined;

export function assessmentPair(state: LabState, reply?: LabAttempt) {
  const index = reply ? state.attempts.findIndex(a => a.id === reply.id) : state.attempts.reduce((last, a, i) => isDiagnosticReply(a.exercise) && a.focus === state.focus ? i : last, -1);
  if (index < 0 || !isDiagnosticReply(state.attempts[index].exercise)) return;
  const followup = state.attempts[index];
  const opening = state.attempts.slice(0, index).reverse().find(a => a.exercise === openingFor(followup.exercise) && a.focus === followup.focus);
  if (opening) return { opening, followup };
}

export function priorAssessment(state: LabState, reply: LabAttempt) {
  const index = state.attempts.findIndex(a => a.id === reply.id);
  return index > 0 ? assessmentPair({ ...state, focus: reply.focus, attempts: state.attempts.slice(0, index) }) : undefined;
}

export function buildScorecard(opening: LabAttempt, followup: LabAttempt) {
  const clarity = scored(opening, 'clarity');
  const structure = scored(opening, 'structure');
  const openDelivery = scored(opening, 'delivery');
  const replyDelivery = scored(followup, 'delivery');
  // Keep the lower of two required observations instead of implying decimal precision.
  const lower = (a?: LabRating, b?: LabRating) => a && b ? a.points! <= b.points! ? a : b : undefined;
  const ratings: Record<CategoryId, LabRating | undefined> = {
    structure: lower(clarity, structure), evidence: scored(opening, 'evidence'), rebuttal: scored(followup, 'rebuttal'),
    wording: scored(opening, 'wording'), delivery: lower(openDelivery, replyDelivery),
  };
  const rows = CATEGORIES.map(category => ({ ...category, rating: ratings[category.id] }));
  const scoredRows = rows.filter(r => r.rating);
  const current = scoredRows.reduce((sum, row) => sum + row.rating!.points!, 0);
  const coverage = scoredRows.length * 20;
  // Reasoning takes priority when it has an unmet band; otherwise pick the
  // lowest scored practice skill, breaking ties by the order above.
  const reasoning = scoredRows.filter(r => r.id === 'rebuttal' || r.id === 'structure' || r.id === 'evidence');
  const weakest = (items: typeof scoredRows) => items.filter(r => r.rating!.points! < 20).sort((a, b) => a.rating!.points! - b.rating!.points!)[0];
  const goalCategory = followup.focus && LAB_FOCUS[followup.focus].skill;
  const selectedFocus = scoredRows.find(r => r.id === goalCategory && r.rating!.points! < 20);
  const focus = selectedFocus ?? weakest(reasoning.filter(r => r.rating!.points! <= 10)) ?? weakest(scoredRows);
  const next = focus ? current + 5 : undefined;
  const reflection = followup.reflection ?? opening.reflection;
  return { rows, current, coverage, focus, next, reflection, assessed: scoredRows.map(r => r.id).join(',') };
}
