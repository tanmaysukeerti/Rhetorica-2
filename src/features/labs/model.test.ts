import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addLabAttempt, assessLabLocally, emptyLabs, EXERCISES, labComparison, labExercise, labPlan, labReady, MAX_LAB_ATTEMPTS, replyTask, RUBRIC_VERSION, sparringLevel, sparringReady, type LabAttempt } from './model.ts';
import { deliveryCues, validateLabEvaluation } from '../../../server/labsFeedback.ts';
import { signSpeech, verifySpeech, waveformReview } from '../../../server/labsSpeech.ts';
import { assessmentPair, buildScorecard, priorAssessment } from './scorecard.ts';
import { analyzeWaveform, enrichSpeech, measureQuiet, timelineFromSpans, type SpeechReview } from './speech.ts';
import { microphoneError } from './microphone.ts';
import type { LabRating } from './model.ts';
import { SAMPLE_OPENING, SAMPLE_REPLY, SAMPLE_RETEST } from './labSample.ts';
import { LABS_DEMO_ROUTE, isLabsDemo } from './demoRoute.ts';
import { forLabFocus } from './focus.ts';
import { localRecordingFeedback } from './model.ts';

const response = 'I would keep projects because they show how people apply what they learned.';
function attempt(exercise: string, patch: Partial<LabAttempt> = {}): LabAttempt {
  return { id: exercise, exercise, response, phase: 'first', at: '2026-11-21T12:00:00Z', version: RUBRIC_VERSION, source: 'self-review', ratings: [], next: 'Start with a clear claim.', ...patch };
}

test('the diagnostic and sparring unlock from actual completed activities', () => {
  let state = addLabAttempt(emptyLabs(), attempt('opening'));
  assert.equal(labReady(state), false);
  for (const id of ['rebuttal', 'build', 'defend']) state = addLabAttempt(state, attempt(id));
  assert.equal(labReady(state), true);
  state = addLabAttempt(state, attempt('spot', { id: 'wrong', correct: false }));
  assert.equal(sparringReady(state), false);
  state = addLabAttempt(state, attempt('spot', { correct: true }));
  assert.equal(sparringReady(state), true);
  assert.equal(addLabAttempt(state, attempt('spot', { correct: true })), state);
});
test('review-only and objective answers do not produce fabricated ratings', () => {
  const practice = assessLabLocally(EXERCISES.defend, response);
  assert.deepEqual(practice.ratings, []);
  assert.equal(practice.source, 'self-review');
  assert.equal(assessLabLocally(EXERCISES.spot, EXERCISES.spot.choices![0]).correct, true);
  assert.equal(assessLabLocally(EXERCISES.spot, EXERCISES.spot.choices![1]).correct, false);
  assert.throws(() => assessLabLocally(EXERCISES.spot, 'Not a valid choice.'));
  assert.throws(() => labExercise('__proto__'));
});
test('recommendations and comparisons follow evidence and stay within rubric version', () => {
  const rebuttal = { skill: 'rebuttal' as const, level: 'developing' as const, excerpt: 'I would keep projects', note: 'The reply doesn’t address the specific concern.' };
  const starter = attempt('rebuttal', { source: 'rubric', ratings: [rebuttal] });
  const later = attempt('rebuttal', { id: 'retry', source: 'rubric', ratings: [{ ...rebuttal, level: 'shown' }] });
  const state = addLabAttempt(emptyLabs(), starter);
  assert.equal(labPlan(state).order[0], 'defend');
  assert.deepEqual(labComparison(starter, later), ['Rebuttal']);
  assert.deepEqual(labComparison(starter, { ...later, version: 'future' }), []);
  assert.equal(sparringLevel(state), 'core');
  const withTwo = addLabAttempt(addLabAttempt(state, later), attempt('build', { source: 'rubric', ratings: [{ ...rebuttal, skill: 'structure', level: 'shown' }] }));
  assert.equal(sparringLevel(withTwo), 'stretch');
});
test('feedback requires verbatim supporting excerpts and relevant criteria', () => {
  const rating = { skill: 'structure', level: 'shown', excerpt: 'I would keep projects', note: 'This makes the position explicit.' };
  const feedback = { ratings: [rating], next: 'Explain how you would assess each student.', question: null };
  assert.equal(validateLabEvaluation(feedback, EXERCISES.opening, response).source, 'rubric');
  assert.throws(() => validateLabEvaluation({ ...feedback, ratings: [{ ...rating, excerpt: 'A made-up learner quote' }] }, EXERCISES.opening, response));
  assert.throws(() => validateLabEvaluation({ ...feedback, ratings: [{ ...rating, skill: 'delivery' }] }, EXERCISES.opening, response));
  assert.throws(() => validateLabEvaluation({ ...feedback, ratings: [rating, rating] }, EXERCISES.opening, response));
  const question = { excerpt: rating.excerpt, text: 'How would you account for an extra staffing cost?' };
  assert.deepEqual(validateLabEvaluation({ ...feedback, question }, EXERCISES['spar-library'], response).question, question);
  assert.throws(() => validateLabEvaluation({ ...feedback, question }, EXERCISES.opening, response));
  assert.match(replyTask(EXERCISES['spar-library'], attempt('spar-library')).prompt, /keep the current hours/);
});
test('history limits preserve completed foundations and leave full audio outside the model', () => {
  let state = emptyLabs();
  for (const id of ['opening', 'rebuttal', 'build', 'defend', 'spot']) state = addLabAttempt(state, attempt(id));
  for (let n = 0; n < 100; n++) state = addLabAttempt(state, attempt('spar-library', { id: `attempt-${n}`, response: 'é'.repeat(3500) }));
  assert.ok(state.attempts.length <= MAX_LAB_ATTEMPTS);
  assert.ok(new TextEncoder().encode(JSON.stringify(state)).byteLength < 450_000);
  assert.equal(sparringReady(state), true);
  assert.equal(state.attempts.at(-1)?.id, 'attempt-99');
});

const pause = { durationMs: 12_000, moments: [{ kind: 'pause' as const, atMs: 4050, endMs: 4600, label: 'About 0.6s quiet', after: 'because they show how' }] };
const rating = (skill: LabRating['skill'], points: 5 | 10 | 15 | 20): LabRating => ({
  skill, points, level: points >= 15 ? 'shown' : 'developing', excerpt: 'because they show how people apply what they learned', note: 'This example connects the reason to the point.',
  ...(skill === 'delivery' ? { atMs: 4050 } : {}),
});
const openingScored = attempt('opening', { source: 'rubric', ratings: [rating('clarity', 20), rating('structure', 15), rating('evidence', 15), rating('wording', 15)] });
const rebuttalScored = attempt('rebuttal', { source: 'rubric', ratings: [rating('rebuttal', 10)], reflection: 'nervous' });

test('scores use assessed coverage, prefer a material reasoning gap, and set one attainable band', () => {
  const result = buildScorecard(openingScored, rebuttalScored);
  assert.equal(result.current, 55);
  assert.equal(result.coverage, 80);
  assert.equal(result.next, 60);
  assert.equal(result.focus?.drill, 'defend');
  assert.equal(result.rows.find(row => row.id === 'delivery')?.rating, undefined);
  const withoutSelfReport = buildScorecard(openingScored, { ...rebuttalScored, reflection: 'stuck' });
  assert.equal(withoutSelfReport.current, result.current);
  assert.equal(withoutSelfReport.next, result.next);
  assert.equal(buildScorecard({ ...openingScored, version: 'labs-argument-1' }, attempt('rebuttal')).coverage, 0);
});

test('delivery counts only with usable replay evidence in both diagnostic responses', () => {
  const opening = { ...openingScored, speech: pause, ratings: [...openingScored.ratings, rating('delivery', 15)] };
  const reply = { ...rebuttalScored, speech: pause, ratings: [...rebuttalScored.ratings, rating('delivery', 20)] };
  assert.equal(buildScorecard(opening, rebuttalScored).coverage, 80);
  assert.equal(buildScorecard(opening, { ...reply, speech: undefined }).coverage, 80);
  const full = buildScorecard(opening, reply);
  assert.equal(full.coverage, 100);
  assert.equal(full.current, 70);
  assert.equal(full.next, 75);
});

test('delivery feedback needs a verbatim phrase, matching verified cue, and valid band', () => {
  const task = { ...EXERCISES.opening, skills: ['delivery' as const] };
  const result = { ratings: [rating('delivery', 15)], question: null, next: 'Pause before the explanation.' };
  assert.equal(deliveryCues(pause, response).length, 1);
  assert.equal(deliveryCues(pause, 'An unrelated transcript without that phrase.').length, 0);
  assert.throws(() => validateLabEvaluation(result, task, response));
  assert.throws(() => validateLabEvaluation({ ...result, ratings: [{ ...result.ratings[0], atMs: 4600 }] }, task, response, pause.moments));
  assert.throws(() => validateLabEvaluation({ ...result, ratings: [{ ...result.ratings[0], points: 18 }] }, task, response, pause.moments));
  assert.equal(validateLabEvaluation(result, task, response, pause.moments).ratings[0].points, 15);
});

test('a fresh follow-up pairs with its own opener, not an older prompt', () => {
  let state = emptyLabs();
  const newOpening = { ...openingScored, id: 'fresh-open', exercise: 'opening-fresh' };
  const newReply = { ...rebuttalScored, id: 'fresh-reply', exercise: 'rebuttal-fresh' };
  for (const a of [openingScored, rebuttalScored, newOpening]) state = addLabAttempt(state, a);
  assert.equal(assessmentPair(state)?.opening.id, openingScored.id);
  state = addLabAttempt(state, newReply);
  assert.equal(assessmentPair(state)?.opening.id, 'fresh-open');
  assert.equal(priorAssessment(state, newReply)?.followup.id, rebuttalScored.id);
});

test('quiet intervals come from the waveform, not from text or initial waiting', () => {
  const rate = 16000;
  const samples = Float32Array.from({ length: rate * 4 }, (_, i) => {
    const time = i / rate;
    return (time >= 0.4 && time < 1.5 || time >= 2.3 && time < 3.7) ? Math.sin(i / 12) * 0.15 : 0;
  });
  assert.equal(measureQuiet(new Float32Array(rate * 4), rate), undefined);
  const review = measureQuiet(samples, rate);
  assert.equal(review?.moments.length, 1);
  assert.equal(review?.moments[0].atMs, 1500);
  assert.equal(review?.moments[0].endMs, 2300);
  assert.equal(review?.moments[0].source, 'waveform');
  assert.equal(waveformReview(Buffer.from('not audio')), undefined);
});

test('timed words supply approximate pace and possible filler/repeat cues only above reliability threshold', () => {
  const text = ['My', 'point', 'um', 'is', 'we', 'we', 'should', 'move', 'the', 'meeting', 'to', 'Friday'];
  const tokens = text.map((word, i) => ({ text: word, startMs: 100 + i * 850, endMs: 500 + i * 850, confidence: .91 }));
  const speech: SpeechReview = { durationMs: 11_000, moments: [] };
  const review = enrichSpeech(speech, tokens, text.join(' '));
  assert.equal(review.wordsPerMinute, undefined);
  assert.ok(review.moments.some(m => m.kind === 'filler' && m.atMs === 1800));
  assert.ok(review.moments.some(m => m.kind === 'restart'));
  assert.equal(enrichSpeech(speech, tokens.map(t => ({ ...t, confidence: .3 })), text.join(' ')), speech);
  assert.equal(enrichSpeech(speech, tokens, `${text.join(' ')} many more words unknown where in the audio`), speech);
  const longer = [...text, ...'because most of us can attend then and the agenda can stay the same'.split(' ')];
  const longTokens = longer.map((text, i) => ({ text, startMs: 200 + i * 700, endMs: 600 + i * 700, confidence: .95 }));
  const longerSpeech = { durationMs: 20_000, moments: [] };
  assert.equal(enrichSpeech(longerSpeech, longTokens, longer.join(' ')).wordsPerMinute, 85);
  assert.equal(enrichSpeech(longerSpeech, [...longTokens].reverse(), longer.join(' ')), longerSpeech);
});

test('uncertain or poor captures do not create speech cues', () => {
  const rate = 16000;
  assert.equal(analyzeWaveform(new Float32Array(rate * 2), rate).timeline?.reason, 'short');
  assert.equal(analyzeWaveform(new Float32Array(rate * 4), rate).timeline?.reason, 'quiet');
  assert.equal(analyzeWaveform(new Float32Array(rate * 4).fill(1), rate).timeline?.reason, 'clipping');
  const constantNoise = Float32Array.from({ length: rate * 4 }, (_, i) => Math.sin(i / 10) * 0.1);
  assert.equal(analyzeWaveform(constantNoise, rate).timeline?.reason, 'unclear');
  const result = timelineFromSpans([{ startMs: 1000, endMs: 2000 }, { startMs: 2300, endMs: 2350 }, { startMs: 2800, endMs: 4400 }], 6000, 'silero', 'test');
  assert.deepEqual(result.moments.map(m => [m.atMs, m.endMs, m.source]), [[2000, 2800, 'silero']]);
});

test('microphone errors explain how to recover from permission, device, and browser failures', () => {
  assert.match(microphoneError(new DOMException('', 'NotAllowedError')), /site settings/);
  assert.match(microphoneError(new DOMException('', 'NotFoundError')), /No microphone was found/);
  assert.match(microphoneError(new DOMException('', 'NotReadableError')), /system’s microphone permissions/);
  assert.match(microphoneError(new Error('Recorder unavailable')), /regular browser tab/);
});

test('speech receipts are signed, expire, and are scoped to the owner and current notice', () => {
  const secret = 'test-secret-with-no-production-access';
  const token = signSpeech(pause, 'adult-a', 'reviewed notice', secret, 0)!;
  assert.deepEqual(verifySpeech(token, 'adult-a', 'reviewed notice', secret, 2000), pause);
  assert.equal(verifySpeech(token, 'adult-b', 'reviewed notice', secret, 2000), undefined);
  assert.equal(verifySpeech(token, 'adult-a', 'different notice', secret, 2000), undefined);
  assert.equal(verifySpeech(token, 'adult-a', 'reviewed notice', secret, 3600001), undefined);
  assert.equal(verifySpeech(`evil.${token.split('.')[1]}`, 'adult-a', 'reviewed notice', secret, 2000), undefined);
});

test('the sample walkthrough uses the real score calculation and rehearses the identified gap', () => {
  const before = buildScorecard(SAMPLE_OPENING, SAMPLE_REPLY);
  const after = buildScorecard(SAMPLE_OPENING, SAMPLE_RETEST);
  assert.equal(before.coverage, 100);
  assert.equal(before.current, 70);
  assert.equal(before.next, 75);
  assert.equal(before.focus?.drill, 'defend');
  assert.equal(after.assessed, before.assessed);
  assert.equal(after.current, before.next);
  for (const sample of [SAMPLE_OPENING, SAMPLE_REPLY, SAMPLE_RETEST]) {
    assert.ok(sample.ratings.every(rating => sample.response.includes(rating.excerpt)));
  }
});

test('the shareable sample route is explicit and leaves the regular entry unchanged', () => {
  assert.equal(isLabsDemo(new URL(LABS_DEMO_ROUTE, 'https://example.test').search), true);
  assert.equal(isLabsDemo('?demo=labs&from=fellows'), true);
  assert.equal(isLabsDemo(''), false);
  assert.equal(isLabsDemo('?demo=anything-else'), false);
});

test('a local recording-only review never fabricates content or delivery scores', () => {
  const result = localRecordingFeedback();
  assert.deepEqual(result.ratings, []);
  assert.equal(result.source, 'self-review');
  assert.match(result.next, /not scored/);
});

test('goals change the diagnostic prompts and never borrow another goal’s opening or results', () => {
  const focus = 'find-words' as const;
  assert.match(forLabFocus(EXERCISES.opening, focus).prompt, /picnic indoors/);
  assert.match(forLabFocus(EXERCISES['rebuttal-fresh'], focus).prompt, /cooking yourself/);
  const state = { ...emptyLabs(), focus, attempts: [openingScored, rebuttalScored] };
  assert.equal(labReady(state), false);
  assert.equal(assessmentPair(state), undefined);
  const opening = { ...openingScored, id: 'focused-opening', focus };
  const followup = { ...rebuttalScored, id: 'focused-reply', focus };
  state.attempts.push(opening, followup);
  assert.equal(labReady(state), true);
  assert.equal(assessmentPair(state)?.opening.id, opening.id);
  assert.equal(buildScorecard(opening, followup).focus?.drill, 'build');
});
