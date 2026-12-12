import type { SingleSelectQuestion } from '../types';
import { choice } from './policyCurriculum.ts';

export const BOSS_NAME = 'Professor Argus';
export const BOSS_TITLE = 'The Grand Judge';
export const BOSS_PASSING_SCORE = 7;
export const BOSS_FINISHER_START_INDEX = 7;
export const BOSS_FINISHER_REQUIRED = 2;

// Ten one-attempt application tasks: seven course checkpoints followed by a
// three-step rebuttal finisher. This is deterministic and costs no AI tokens.
export const BOSS_QUESTIONS: SingleSelectQuestion[] = [
  choice({
    id: 'boss_round_map',
    instruction: 'Shield 1: Round map',
    prompt: 'The 2NC has finished. Which sequence remains in the round?',
    options: ['Cross-ex by 2A, then 1NR, 1AR, 2NR, 2AR', '1AR, 1NR, 2AR, 2NR', '2AC, 1NR, 2NR, 2AR', 'Cross-ex by 1A, then 2AC'],
    correctIndex: 0,
    explanation: 'After 2NC comes cross-ex by 2A, then the four rebuttals: 1NR, 1AR, 2NR, 2AR.',
  }),
  choice({
    id: 'boss_argument',
    instruction: 'Shield 2: Argument anatomy',
    prompt: 'Argus says, “Ridership rose, therefore the plan solves health.” What must you demand?',
    options: ['A warrant connecting ridership to exposure and the health impact', 'A second card reporting the ridership increase', 'A definition of public transportation', 'A more detailed description of the plan'],
    correctIndex: 0,
    explanation: 'Evidence needs a causal warrant and a decision-relevant impact.',
  }),
  choice({
    id: 'boss_1ac',
    instruction: 'Shield 3: The 1AC',
    prompt: 'Districts want cleaner buses but cannot afford the upfront price. Which case issue does that fact mainly establish?',
    options: ['Inherency - a status-quo barrier', 'Solvency - proof the plan works', 'Topicality - a resolutional definition', 'Impact defense'],
    correctIndex: 0,
    explanation: 'The funding gap explains why the status quo will not achieve enough replacement on its own.',
  }),
  choice({
    id: 'boss_evidence',
    instruction: 'Shield 4: Evidence',
    prompt: 'A newer card studies 20 volunteers; an older card uses audited records from 200 comparable systems. Which rule should guide the judge?',
    options: ['Compare relevance and methodology, then ask whether changed conditions make recency decisive', 'Newer always wins', 'Longer always wins', 'The card with the larger tag wins'],
    correctIndex: 0,
    explanation: 'Dates matter in context; method, warrant, and relevance are not automatic tie-breakers either.',
  }),
  choice({
    id: 'boss_flow',
    instruction: 'Shield 5: The flow',
    prompt: 'The 2AC drops one warranted 1NC solvency takeout. What must the negative block do to use it?',
    options: ['Locate and extend the claim and warrant, identify the concession, and explain its ballot effect', 'Say only “dropped”', 'Replace it with a new argument', 'Assume the judge extends it'],
    correctIndex: 0,
    explanation: 'A concession becomes useful through a complete, accurately located extension.',
  }),
  choice({
    id: 'boss_da',
    instruction: 'Shield 6: The disadvantage',
    prompt: 'The DA has uniqueness, a plan link, and an impact, but no explanation connecting the link to the impact. Where do you strike?',
    options: ['No internal link', 'No plan text', 'No topicality voter', 'No permutation'],
    correctIndex: 0,
    explanation: 'Without an internal-link mechanism, the causal chain never reaches the impact.',
  }),
  choice({
    id: 'boss_topicality',
    instruction: 'Shield 7: Topicality',
    prompt: 'Argus proves a violation but gives no standards or voter. Has he completed topicality?',
    options: ['No - he has not shown why his interpretation is preferable or why the issue decides the ballot', 'Yes - any violation is an automatic loss', 'Yes - definitions replace standards', 'No - topicality can never matter'],
    correctIndex: 0,
    explanation: 'A complete path needs interpretation, violation, comparative standards, and a ballot-level voter or remedy.',
  }),
  choice({
    id: 'boss_finisher_competition',
    instruction: 'Finisher 1 of 3: Find the weak link',
    prompt: 'Argus runs a states counterplan. Federal and state grants can coexist, and his net benefit does not apply to doing both. What defeats competition?',
    options: ['Permutation: do both', 'The states actor alone proves competition', 'A larger counterplan impact', 'Repeating “instead of the plan”'],
    correctIndex: 0,
    explanation: 'If the combination is feasible and avoids the net-benefit cost, the CP is not a reason to reject the plan.',
  }),
  choice({
    id: 'boss_finisher_weighing',
    instruction: 'Finisher 2 of 3: Weigh the clash',
    prompt: 'Argus claims his enormous but highly speculative impact automatically outweighs a near-certain benefit next year. What is your strongest answer?',
    options: ['Magnitude alone is insufficient; compare probability and timeframe with warrants', 'The future never matters', 'Small impacts always win', 'Impacts cannot be compared'],
    correctIndex: 0,
    explanation: 'Impact calculus is comparative. Size, likelihood, timing, and reversibility can all affect the decision.',
  }),
  choice({
    id: 'boss_finisher_ballot',
    instruction: 'Finisher 3 of 3: Write the ballot',
    prompt: 'Affirmative wins a probable health benefit. Negative only proves rollout is slower and never turns, eliminates, or outweighs it. Which RFD is strongest?',
    options: ['Vote Affirmative: delay reduces timeframe, but the meaningful benefit remains and is not outweighed', 'Vote Negative because any defense wins', 'Vote for the larger evidence file', 'Ignore the flow and choose the faster speaker'],
    correctIndex: 0,
    explanation: 'The ballot should follow the live argument and accurately describe what the defensive claim did - and did not - accomplish.',
  }),
];

export function isBossVictory(results: readonly boolean[]): boolean {
  if (results.length !== BOSS_QUESTIONS.length) return false;
  const totalCorrect = results.filter(Boolean).length;
  const finisherCorrect = results.slice(BOSS_FINISHER_START_INDEX).filter(Boolean).length;
  return totalCorrect >= BOSS_PASSING_SCORE && finisherCorrect >= BOSS_FINISHER_REQUIRED;
}
