import type { MultipleSelectQuestion, OrderedQuestion, SingleSelectQuestion } from '../types';

/**
 * A stable, fictional topic keeps the course useful after the national topic
 * changes. Any evidence excerpt attached to it is explicitly marked as a
 * practice card so learners never mistake invented classroom material for a
 * source they may read in competition.
 */
export const POLICY_PRACTICE_RESOLUTION =
  'Resolved: The United States federal government should substantially increase investment in public transportation.';

interface MultipleChoiceDraft {
  id: string;
  instruction: string;
  prompt: string;
  options: readonly string[];
  correctIndex: number;
  explanation: string;
  context?: string;
  coachHint?: string;
  type?: 'multiple_choice' | 'fallacy_match' | 'poi_challenge';
}

interface SequenceDraft {
  id: string;
  instruction: string;
  prompt: string;
  options: readonly string[];
  correctOrder: readonly string[];
  explanation: string;
  context?: string;
  coachHint?: string;
  type?: 'rebuttal_builder' | 'stakeholder_sort';
}

interface MultipleSelectDraft {
  id: string;
  instruction: string;
  prompt: string;
  options: readonly string[];
  correctAnswers: readonly string[];
  explanation: string;
  context?: string;
  coachHint?: string;
}

/** Builds a question while deriving its answer from the displayed options. */
export function choice(draft: MultipleChoiceDraft): SingleSelectQuestion {
  const answer = draft.options[draft.correctIndex];
  if (answer === undefined) throw new Error(`Invalid correctIndex for ${draft.id}`);

  return {
    id: draft.id,
    type: draft.type ?? 'multiple_choice',
    instruction: draft.instruction,
    prompt: draft.prompt,
    options: [...draft.options],
    correctAnswer: answer,
    explanation: draft.explanation,
    ...(draft.context ? { context: draft.context } : {}),
    ...(draft.coachHint ? { coachHint: draft.coachHint } : {}),
  };
}

/** Builds an exact-order exercise for a real debate sequence or argument chain. */
export function sequence(draft: SequenceDraft): OrderedQuestion {
  return {
    id: draft.id,
    type: draft.type ?? 'rebuttal_builder',
    instruction: draft.instruction,
    prompt: draft.prompt,
    options: [...draft.options],
    correctAnswer: [...draft.correctOrder],
    explanation: draft.explanation,
    ...(draft.context ? { context: draft.context } : {}),
    ...(draft.coachHint ? { coachHint: draft.coachHint } : {}),
  };
}

/** Builds an order-insensitive exact-set exercise such as a flow audit. */
export function multiSelect(draft: MultipleSelectDraft): MultipleSelectQuestion {
  return {
    id: draft.id,
    type: 'multiple_select',
    instruction: draft.instruction,
    prompt: draft.prompt,
    options: [...draft.options],
    correctAnswer: [...draft.correctAnswers],
    explanation: draft.explanation,
    ...(draft.context ? { context: draft.context } : {}),
    ...(draft.coachHint ? { coachHint: draft.coachHint } : {}),
  };
}

export const PRACTICE_EVIDENCE_NOTICE =
  'The quoted cards in this lesson are fictional practice evidence. They teach structure and comparison; do not cite them in a real round.';
