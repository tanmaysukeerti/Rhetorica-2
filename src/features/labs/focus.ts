import type { GoalId } from '../learning/model.ts';
import type { LabExercise } from './model.ts';

export const LAB_FOCUS: Record<GoalId, { label: string; skill: string; drill: string; situation: string; objection: string; alternate: string; alternateObjection: string }> = {
  'find-words': { label: 'Find the words', skill: 'structure', drill: 'build', situation: 'Explain to friends why you want to move a picnic indoors', objection: 'A friend thinks you want to cancel the picnic altogether', alternate: 'Explain why you want to change a shared cooking plan', alternateObjection: 'A friend thinks you want to do all the cooking yourself' },
  'handle-pushback': { label: 'Handle the pushback', skill: 'rebuttal', drill: 'defend', situation: 'Make the case for replacing some exams with short projects', objection: 'A critic says group projects can hide what each student learned', alternate: 'Make the case for a room for group study at the library', alternateObjection: 'A critic says quiet study space could be squeezed out' },
  'make-point-land': { label: 'Make my point land', skill: 'evidence', drill: 'spot', situation: 'Make the case for one fifteen-minute group check-in each week', objection: 'A teammate says it will take time away from getting work done', alternate: 'Propose sharing a checklist before a group event', alternateObjection: 'A teammate says keeping it up to date will take more time than it saves' },
  'take-floor': { label: 'Take the floor', skill: 'delivery', drill: 'delivery', situation: 'Join a group conversation and suggest a low-cost weekend activity', objection: 'Someone says a decision was nearly made before you joined in', alternate: 'Join a group conversation and suggest a quieter meeting spot', alternateObjection: 'Someone says the current location is easier to reach' },
};
export const isLabFocus = (value: unknown): value is GoalId => typeof value === 'string' && Object.hasOwn(LAB_FOCUS, value);

export function forLabFocus(task: LabExercise, focus?: GoalId): LabExercise {
  if (!focus || task.kind !== 'diagnostic') return task;
  const spec = LAB_FOCUS[focus];
  const alternate = task.id.endsWith('-fresh');
  const opening = task.id.startsWith('opening');
  return { ...task, prompt: opening
    ? `${alternate ? spec.alternate : spec.situation}. State a clear main point, explain why, and give a concrete example.`
    : `You’ve just offered a suggestion. ${alternate ? spec.alternateObjection : spec.objection}. Acknowledge what they’re concerned about, then answer it in your own words.` };
}
