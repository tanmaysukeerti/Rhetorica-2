import type { SkillLevel } from '../types';

export interface PlacementQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
}

// Policy-only diagnostic questions progress from round literacy to applied
// strategy. They intentionally test decisions rather than vocabulary recall.
export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    id: 'place_policy_1',
    prompt: 'In the standard Policy speech order, which speech follows the 1NC and its cross-examination?',
    options: ['2AC', '1AR', '2NR', '2NC'],
    correctAnswer: '2AC',
  },
  {
    id: 'place_policy_2',
    prompt: 'A debater says, “Transit use rose 10%, so vote for us.” What is the most important missing piece?',
    options: [
      'A warrant connecting the increase to a decision-relevant impact',
      'A second study reporting the same ridership increase',
      'A definition of public transportation',
      'More examples of cities where ridership rose',
    ],
    correctAnswer: 'A warrant connecting the increase to a decision-relevant impact',
  },
  {
    id: 'place_policy_3',
    prompt: 'Mini-flow: the 1NC makes three case arguments. The 2AC answers the first and third. What should the negative block do with the second?',
    options: [
      'Extend its claim and warrant, identify the missing response, and explain its consequence',
      'Assume the word “dropped” wins without explanation',
      'Move it to an unrelated flow',
      'Replace it with a brand-new argument in the 2NR',
    ],
    correctAnswer: 'Extend its claim and warrant, identify the missing response, and explain its consequence',
  },
  {
    id: 'place_policy_4',
    prompt: 'Card A is newer but has a tiny convenience sample. Card B is older but uses audited data from 200 comparable systems. Which comparison is best?',
    options: [
      'Compare methodology and relevance, then explain whether changed conditions make recency decisive',
      'Always prefer Card A because it is newer',
      'Always prefer Card B because sample size outweighs every relevance problem',
      'Count how many cards each side read',
    ],
    correctAnswer: 'Compare methodology and relevance, then explain whether changed conditions make recency decisive',
  },
  {
    id: 'place_policy_5',
    prompt: 'A DA proves uniqueness, a plan link, and a large impact, but never explains how the link causes that impact. What is missing?',
    options: ['An internal link', 'A permutation', 'A plan text', 'A topicality voter'],
    correctAnswer: 'An internal link',
  },
  {
    id: 'place_policy_6',
    prompt: 'Negative runs a states counterplan. Federal and state grants can operate together, and the net benefit does not link to the combination. Which 2AC answer is strongest?',
    options: [
      'Permutation: do both; the counterplan is not competitive',
      'The counterplan wins because it uses a different actor',
      'Every counterplan is automatically unfair',
      'Ignore the counterplan and extend the 1AC',
    ],
    correctAnswer: 'Permutation: do both; the counterplan is not competitive',
  },
  {
    id: 'place_policy_7',
    prompt: 'Negative wins that the plan violates its topicality interpretation but gives no standards or voter. What has it failed to prove?',
    options: [
      'Why its interpretation is preferable and why the issue should decide the ballot',
      'That the plan has an actor',
      'That cross-examination occurred',
      'That the Affirmative spoke first',
    ],
    correctAnswer: 'Why its interpretation is preferable and why the issue should decide the ballot',
  },
  {
    id: 'place_policy_8',
    prompt: 'Negative has the larger impact, but its link is highly speculative. Affirmative has a smaller, near-certain, near-term benefit. What should the final rebuttal do?',
    options: [
      'Compare magnitude, probability, and timeframe with warrants instead of assuming size decides',
      'Give the ballot automatically to the largest impact',
      'Ignore probability because both impacts exist',
      'Count the total number of impact words',
    ],
    correctAnswer: 'Compare magnitude, probability, and timeframe with warrants instead of assuming size decides',
  },
];

// Intermediate starts only after a learner clears 75% of an applied Policy
// diagnostic. Advanced remains unreleased, so placement never routes into it.
export function scoreToLevel(score: number): SkillLevel {
  const boundedScore = Math.max(0, Math.min(PLACEMENT_QUESTIONS.length, score));
  return boundedScore >= 6 ? 'intermediate' : 'beginner';
}
