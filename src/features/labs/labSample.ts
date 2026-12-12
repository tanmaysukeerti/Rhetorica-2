import { RUBRIC_VERSION, type LabAttempt, type LabRating, type LabPoints } from './model.ts';

const base = { phase: 'first', at: '2026-11-21T12:00:00.000Z', version: RUBRIC_VERSION, source: 'rubric', next: 'Address the concern directly.' } as const;
const rate = (skill: LabRating['skill'], points: LabPoints, excerpt: string, note: string, atMs?: number): LabRating => ({
  skill, points, level: points >= 15 ? 'shown' : 'developing', excerpt, note, ...(atMs === undefined ? {} : { atMs }),
});

export const SAMPLE_OPENING: LabAttempt = {
  ...base, id: 'sample-opening', exercise: 'opening',
  response: 'I’d replace some exams with short projects. Um, one reason is that projects show how people use what they learned. For instance, a budget project asks you to choose what to spend, not just calculate a total.',
  speech: { durationMs: 22_000, wordsPerMinute: 130, moments: [{ kind: 'filler', atMs: 3250, label: 'Possible filler' }, { kind: 'pause', atMs: 11_600, endMs: 12_300, label: '0.7s quiet', after: 'For instance a budget project' }] },
  ratings: [
    rate('clarity', 15, 'I’d replace some exams with short projects.', 'The listener knows your proposal from the start.'),
    rate('structure', 15, 'projects show how people use what they learned', 'The reason explains what projects add.'),
    rate('evidence', 15, 'a budget project asks you to choose what to spend, not just calculate a total', 'A concrete project makes the distinction easy to see.'),
    rate('wording', 15, 'choose what to spend, not just calculate a total', 'The contrast uses specific actions rather than vague claims.'),
    rate('delivery', 15, 'For instance, a budget project asks you to choose what to spend', 'A short pause separates the reason from its example.', 11_600),
  ],
};

export const SAMPLE_REPLY: LabAttempt = {
  ...base, id: 'sample-reply', exercise: 'rebuttal',
  response: 'It can be hard to tell what each student learned. But projects give students a better chance to use the material.',
  speech: { durationMs: 12_000, moments: [{ kind: 'pause', atMs: 5100, label: '0.5s quiet', after: 'But projects give students a' }] },
  ratings: [
    rate('rebuttal', 10, 'But projects give students a better chance to use the material.', 'You recognized the objection, but repeated a benefit rather than answering how to assess each student.'),
    rate('delivery', 15, 'But projects give students a better chance to use the material.', 'The pause separates the objection from your response.', 5100),
  ],
};

export const SAMPLE_RETEST: LabAttempt = {
  ...SAMPLE_REPLY, id: 'sample-retest',
  response: 'The concern is that a group grade can hide who understood the work. I’d ask each student to explain one decision on their own so the teacher can check individual understanding.',
  speech: { durationMs: 16_000, moments: [{ kind: 'pause', atMs: 7300, label: '0.6s quiet', after: 'I’d ask each student to' }] },
  ratings: [
    rate('rebuttal', 15, 'I’d ask each student to explain one decision on their own so the teacher can check individual understanding.', 'This time, the proposed individual explanation directly addresses the concern.'),
    rate('delivery', 15, 'I’d ask each student to explain one decision on their own', 'Your pause makes it clear where the objection ends and the answer begins.', 7300),
  ],
};

export const WORDS_OPENING: LabAttempt = {
  ...base, id: 'sample-words-opening', exercise: 'opening', focus: 'find-words',
  response: 'The forecast keeps changing, and the food needs a dry table. I think the picnic should move indoors.',
  ratings: [rate('clarity', 15, 'the picnic should move indoors', 'The main point is understandable.'), rate('structure', 10, 'The forecast keeps changing, and the food needs a dry table.', 'The listener hears the reason before they know what you’re proposing.'), rate('evidence', 15, 'the food needs a dry table', 'A specific detail explains why the location matters.'), rate('wording', 15, 'the picnic should move indoors', 'The requested change is concrete.')],
};
export const WORDS_REPLY: LabAttempt = {
  ...base, id: 'sample-words-reply', exercise: 'rebuttal', focus: 'find-words',
  response: 'I’m not suggesting we cancel. I’m suggesting we keep the same time and bring the food to the community room.',
  ratings: [rate('rebuttal', 15, 'I’m not suggesting we cancel.', 'The reply addresses the misunderstanding directly.')],
};
export const WORDS_RETEST: LabAttempt = {
  ...WORDS_OPENING, id: 'sample-words-retest', exercise: 'opening-fresh',
  response: 'I’d move the picnic indoors. That way, even if it rains, we can serve the food on a dry table.',
  ratings: [rate('clarity', 15, 'I’d move the picnic indoors.', 'The proposal is clear.'), rate('structure', 15, 'I’d move the picnic indoors.', 'The proposal comes first, followed by one clear reason.'), rate('evidence', 15, 'we can serve the food on a dry table', 'That detail shows why moving helps.'), rate('wording', 15, 'we can serve the food on a dry table', 'The outcome is specific.')],
};
