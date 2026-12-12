import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { CURRICULUM, getTask, tasksFor, TRACKS } from './curriculum.ts';
import { DIAGNOSTIC_TASKS, evaluateChoice, screeningTaskIds } from './diagnostic.ts';
import { appendForecast, applyAttempt, buildDraft, chooseTask, completeDraft, dueChecks, localDay, skillStatus, validateGoal } from './engine.ts';
import { emptyState, TRACK_IDS, type Attempt, type LearnerGoal, type LearningState, type Skill } from './model.ts';
import { accessFromRecord, assertSessionAccess, pilotAllowed } from '../../../server/learningPolicy.ts';
import { validateEvaluation } from '../../../server/learningScoring.ts';

const goal: LearnerGoal = { track: 'foundations', goal: 'Give a clear argument in a discussion.', experience: 'new', ageBand: '18+', budget: 5, eventDate: '', timezone: 'Asia/Kolkata', consent: { processing: true, recording: false, saveRecordings: false, at: '2026-11-01T12:00:00.000Z' } };
const state = (): LearningState => ({ ...emptyState(), goal: structuredClone(goal) });
function attempt(id: string, date: string, variant = 0, coached = false, source: Attempt['source'] = 'educator-calibrated', skill: Skill = 'reasoning'): Attempt {
  return { schemaVersion: 1, id, sessionId: 'session', taskId: 'foundation-reason', variant, mode: 'practice', response: 'A claim with a supported reason.', coached, at: date, localDate: localDay(new Date(date), goal.timezone), rubricVersion: 'pilot-test', source, ratings: [{ skill, level: 3, confidence: 'medium', evidence: 'supported reason', nextStep: 'Try a different prompt.' }], feedback: 'Compare the reason with the claim.' };
}

test('all four tracks have distinct tasks, three variants, criteria, and examples', () => {
  assert.equal(new Set(CURRICULUM.map(t => t.id)).size, CURRICULUM.length);
  for (const track of TRACK_IDS) {
    assert.ok(TRACKS[track].outcome);
    assert.ok(CURRICULUM.some(t => t.track === track));
    assert.ok(tasksFor(track).some(t => t.track === 'foundations'));
  }
  for (const task of CURRICULUM) {
    assert.equal(new Set(task.prompts).size, 3);
    assert.equal(task.criteria.length, 3);
    assert.ok(task.example.length > 40);
    assert.ok(task.practiceMinutes > 0);
    assert.equal(task.reviewStatus, 'draft');
  }
});
test('every prerequisite has a teachable path without a cycle', () => {
  for (const task of CURRICULUM) {
    const seen = new Set<Skill>();
    const visit = (skill: Skill) => {
      assert.ok(!seen.has(skill), `cycle at ${skill}`);
      seen.add(skill);
      const provider = CURRICULUM.find(t => t.skill === skill);
      assert.ok(provider, `missing provider for ${skill}`);
      provider.prerequisites.forEach(visit);
      seen.delete(skill);
    };
    task.prerequisites.forEach(visit);
  }
});
test('screening changes its application task by track', () => {
  const applications = TRACK_IDS.map(track => buildDraft({ ...state(), goal: { ...goal, track } }, 'screening', track).tasks[1].taskId);
  assert.equal(new Set(applications).size, 4);
});
test('every track starts with three authored scenarios and one applied response', () => {
  for (const track of TRACK_IDS) {
    const tasks = screeningTaskIds(track).map(getTask);
    assert.equal(tasks.length, 4);
    assert.equal(tasks.filter(t => t.responseType === 'choice').length, 3);
    assert.equal(tasks.at(-1)!.track, track);
    assert.notEqual(tasks.at(-1)!.responseType, 'choice');
  }
});
test('scenario keys are valid and only assess low-confidence recognition', () => {
  for (const task of DIAGNOSTIC_TASKS) {
    assert.equal(new Set(task.choices).size, 4);
    assert.ok(task.choices!.includes(task.correctChoice!));
    const correct = evaluateChoice(task, task.correctChoice!);
    assert.equal(correct.source, 'objective-check');
    assert.equal(correct.ratings[0].level, 2);
    assert.equal(correct.ratings[0].confidence, 'low');
    assert.ok(!['clarity', 'pacing'].includes(correct.ratings[0].skill));
    const wrong = evaluateChoice(task, task.choices!.find(c => c !== task.correctChoice)!);
    assert.equal(wrong.ratings[0].level, 1);
    assert.throws(() => evaluateChoice(task, 'an injected answer'), /listed/);
  }
});
test('a recognized answer never awards independent mastery', () => {
  const task = getTask('diagnostic-reason');
  const graded = evaluateChoice(task, task.correctChoice!);
  const a = { ...attempt('a', '2026-11-01T12:00:00Z'), ...graded, taskId: task.id };
  const b = { ...attempt('b', '2026-11-02T12:00:00Z', 1), ...graded, taskId: task.id };
  assert.equal(skillStatus(applyAttempt(applyAttempt(state(), a), b), 'reasoning').demonstrated, false);
});
test('test signals change the next practice priority without fabricating mastery', () => {
  const reasoning = getTask('diagnostic-reason');
  const organization = getTask('diagnostic-foundations-structure');
  let s = applyAttempt(state(), { ...attempt('reason', '2026-11-01T12:00:00Z'), ...evaluateChoice(reasoning, reasoning.correctChoice!), taskId: reasoning.id });
  s = applyAttempt(s, { ...attempt('structure', '2026-11-01T12:00:00Z'), ...evaluateChoice(organization, organization.choices!.find(c => c !== organization.correctChoice)!), taskId: organization.id });
  assert.equal(chooseTask(s).id, 'foundation-structure');
  assert.equal(skillStatus(s, 'organization').demonstrated, false);
});
test('each complete diagnostic survives a saved-state round trip and produces a plan', () => {
  for (const track of TRACK_IDS) {
    let s = { ...state(), goal: { ...goal, track } };
    s.draft = buildDraft(s, 'screening', `saved-${track}`, new Date('2026-11-01T12:00:00Z'));
    const count = s.draft.tasks.length;
    for (let index = 0; index < count; index++) {
      // Mirrors storage/reload between questions without inventing browser evidence.
      s = JSON.parse(JSON.stringify(s));
      assert.equal(s.draft!.id, `saved-${track}`);
      const task = getTask(s.draft!.tasks[index].taskId);
      const response = task.responseType === 'choice' ? task.correctChoice! : 'I support an after-school study space because students need somewhere quiet to work.';
      const result = task.responseType === 'choice' ? evaluateChoice(task, response) : { ratings: [], feedback: 'Local self-review only; no AI score.', source: 'preview' as const };
      s = applyAttempt(s, { ...attempt(`${track}-${index}`, '2026-11-01T12:00:00Z'), ...result, taskId: task.id, mode: 'screening', response });
      s.draft = { ...s.draft!, answers: { ...s.draft!.answers, [`${index}:attempt`]: response } };
      if (index + 1 < count) s.draft.index++;
      else s = completeDraft(s, new Date('2026-11-01T12:05:00Z'));
    }
    assert.equal(s.screeningComplete, true);
    assert.equal(s.draft, null);
    assert.ok(s.forecasts.length > 0);
    assert.ok(tasksFor(track).some(t => t.id === chooseTask(s).id));
    assert.equal(skillStatus(s, 'clarity').latest, undefined);
    assert.equal(s.demonstratedSkills.length, 0);
  }
});
test('full assessments include common evidence tasks and track application', () => {
  for (const track of TRACK_IDS) {
    const draft = buildDraft({ ...state(), goal: { ...goal, track } }, 'assessment', 'id');
    assert.ok(draft.tasks.some(t => t.taskId === 'foundation-evidence'));
    assert.ok(draft.tasks.some(t => t.taskId === CURRICULUM.find(t => t.track === track)!.id));
  }
});
test('one response, same-day responses, or coached-only responses cannot demonstrate mastery', () => {
  let s = applyAttempt(state(), attempt('a', '2026-11-01T12:00:00Z', 0, true));
  assert.equal(skillStatus(s, 'reasoning').demonstrated, false);
  s = applyAttempt(s, attempt('b', '2026-11-01T13:00:00Z', 1, false));
  assert.equal(skillStatus(s, 'reasoning').demonstrated, false);
  const coachedOnly = applyAttempt(applyAttempt(state(), attempt('a', '2026-11-01T12:00:00Z', 0, true)), attempt('c', '2026-11-02T12:00:00Z', 1, true));
  assert.equal(skillStatus(coachedOnly, 'reasoning').demonstrated, false);
});
test('different days, different prompts, one uncoached calibrated success demonstrate mastery', () => {
  let s = applyAttempt(state(), attempt('a', '2026-11-01T12:00:00Z', 0, true));
  s = applyAttempt(s, attempt('b', '2026-11-02T12:00:00Z', 1, false));
  assert.equal(skillStatus(s, 'reasoning').demonstrated, true);
});
test('provisional AI scores never award mastery', () => {
  let s = applyAttempt(state(), attempt('a', '2026-11-01T12:00:00Z', 0, false, 'ai-provisional'));
  s = applyAttempt(s, attempt('b', '2026-11-02T12:00:00Z', 1, false, 'ai-provisional'));
  assert.equal(skillStatus(s, 'reasoning').demonstrated, false);
});
test('reusing the same prompt on another day is not transfer evidence', () => {
  const s = applyAttempt(applyAttempt(state(), attempt('a', '2026-11-01T12:00:00Z')), attempt('b', '2026-11-02T12:00:00Z'));
  assert.equal(skillStatus(s, 'reasoning').demonstrated, false);
});
test('attempt replay does not duplicate evidence or practice days', () => {
  const a = attempt('a', '2026-11-01T12:00:00Z');
  const s = applyAttempt(state(), a);
  assert.deepEqual(applyAttempt(s, a), s);
  assert.equal(s.practiceDays.length, 1);
});
test('text-only responses leave vocal clarity and pacing unassessed', () => {
  const s = applyAttempt(state(), attempt('a', '2026-11-01T12:00:00Z'));
  assert.equal(skillStatus(s, 'clarity').latest, undefined);
  assert.equal(skillStatus(s, 'pacing').latest, undefined);
});
test('practice cannot bypass prerequisites', () => {
  const s = { ...state(), goal: { ...goal, track: 'debate' as const } };
  assert.throws(() => buildDraft(s, 'practice', 'id', new Date(), 'debate-weigh'), /prerequisite/);
  assert.equal(chooseTask(s).prerequisites.length, 0);
});
test('practice cannot select a different track’s task', () => {
  assert.throws(() => buildDraft(state(), 'practice', 'id', new Date(), 'mun-position'), /outside/);
});
test('forecast updates preserve the original target and previous records', () => {
  const first = appendForecast(state(), 'Initial', new Date('2026-11-01T12:00:00Z'));
  const next = appendForecast({ ...first, goal: { ...goal, budget: 2 } }, 'Budget changed', new Date('2026-11-04T12:00:00Z'));
  assert.equal(next.forecasts.length, 2);
  assert.deepEqual(next.forecasts[0], first.forecasts[0]);
  assert.equal(next.forecasts[1].originalTargetDate, first.forecasts[0].originalTargetDate);
  assert.ok(Date.parse(next.forecasts[1].targetDate) > Date.parse(first.forecasts[0].targetDate));
});
test('mastery is not removed by inactivity', () => {
  let s = applyAttempt(applyAttempt(state(), attempt('a', '2026-11-01T12:00:00Z', 0)), attempt('b', '2026-11-02T12:00:00Z', 1));
  s = appendForecast(s, 'Returning after a gap', new Date('2027-04-01T12:00:00Z'));
  assert.equal(skillStatus(s, 'reasoning').demonstrated, true);
});
test('demonstrated skills survive pruning of old summary evidence', () => {
  let s = applyAttempt(applyAttempt(state(), attempt('a', '2026-11-01T12:00:00Z', 0)), attempt('b', '2026-11-02T12:00:00Z', 1));
  for (let i = 0; i < 405; i++) s = applyAttempt(s, attempt(`later-${i}`, '2026-11-03T12:00:00Z', i % 3, true, 'ai-provisional', 'organization'));
  assert.equal(s.evidence.length, 400);
  assert.equal(skillStatus(s, 'reasoning').demonstrated, true);
});
test('weekly and monthly checks use elapsed time, not streaks', () => {
  const s = appendForecast(state(), 'Initial', new Date('2026-11-01T12:00:00Z'));
  assert.deepEqual(dueChecks(s, new Date('2026-11-09T12:00:00Z')), { weekly: true, monthly: false });
  assert.deepEqual(dueChecks(s, new Date('2026-11-30T12:00:00Z')), { weekly: true, monthly: true });
});
test('completing screening marks only screening and preserves other history', () => {
  const s = state();
  s.draft = buildDraft(s, 'screening', 'a');
  const completed = completeDraft(s);
  assert.equal(completed.screeningComplete, true);
  assert.equal(completed.assessmentComplete, false);
  assert.equal(completed.draft, null);
});
test('timezone-aware evidence days differ across midnight in learner time', () => {
  assert.notEqual(localDay(new Date('2026-11-01T18:00:00Z'), 'Asia/Kolkata'), localDay(new Date('2026-11-01T19:00:00Z'), 'Asia/Kolkata'));
});
test('goal validation rejects recording, invalid zones, and missing consent', () => {
  assert.throws(() => validateGoal({ ...goal, consent: { ...goal.consent, processing: false } }));
  assert.throws(() => validateGoal({ ...goal, consent: { ...goal.consent, recording: true } }));
  assert.throws(() => validateGoal({ ...goal, timezone: 'Not/AZone' }));
  assert.throws(() => validateGoal({ ...goal, budget: 120 }));
  assert.equal(validateGoal(goal).track, 'foundations');
});
test('free entitlement permits screening and one resumable sample, not paid assessment', () => {
  const access = accessFromRecord(null, true);
  const s = state();
  assert.doesNotThrow(() => assertSessionAccess(s, access, 'screening'));
  s.screeningComplete = true;
  assert.throws(() => assertSessionAccess(s, access, 'assessment'), /free access/);
  assert.doesNotThrow(() => assertSessionAccess(s, access, 'practice'));
  s.sampleSessionId = 'sample';
  s.draft = buildDraft(s, 'practice', 'sample');
  assert.doesNotThrow(() => assertSessionAccess(s, access, 'practice'));
  s.draft = null;
  assert.throws(() => assertSessionAccess(s, access, 'practice'));
});
test('paid access expires and browser-provided tier is not used by the policy', () => {
  assert.equal(accessFromRecord({ tier: 'higher', expiresAt: '2020-01-01' }, true).tier, 'free');
  assert.equal(accessFromRecord({ tier: 'invented' }, true).tier, 'free');
  assert.equal(accessFromRecord({ tier: 'standard' }, true).tier, 'standard');
  assert.equal(accessFromRecord({ tier: 'higher' }, true).liveEnabled, false);
  assert.equal(accessFromRecord({ tier: 'higher' }, true).purchasesEnabled, false);
});
test('teenagers cannot begin the adult-only pilot', () => {
  const s = { ...state(), goal: { ...goal, ageBand: '16-17' as const } };
  assert.throws(() => assertSessionAccess(s, accessFromRecord(null, true), 'screening'), /adults only/);
});
test('pilot access requires an invitation, verified email, privacy approval, and a disclosure', () => {
  const identity = { email: 'invited@example.com', emailVerified: true };
  const config = { LEARNING_PILOT_EMAILS: 'invited@example.com', LEARNING_PILOT_ENABLED: 'true', LEARNING_PRIVACY_APPROVED: 'true', LEARNING_PROVIDER_NOTICE: 'Test provider policy.' };
  assert.equal(pilotAllowed(identity, config), true);
  assert.equal(pilotAllowed({ ...identity, emailVerified: false }, config), false);
  assert.equal(pilotAllowed({ ...identity, email: 'stranger@example.com' }, config), false);
  assert.equal(pilotAllowed(identity, { ...config, LEARNING_PRIVACY_APPROVED: 'false' }), false);
  assert.equal(pilotAllowed(identity, { ...config, LEARNING_PROVIDER_NOTICE: '' }), false);
  assert.equal(pilotAllowed(identity, { ...config, LEARNING_PILOT_ENABLED: 'false' }), false);
});
test('feedback validator rejects fabricated quotations and invalid levels', () => {
  const output = { level: 2, confidence: 'medium', evidence: 'actual words', nextStep: 'Explain one causal link.', feedback: 'You stated a position. Explain why your reason supports it.' };
  assert.equal(validateEvaluation(output, 'These are actual words in my response.').level, 2);
  assert.throws(() => validateEvaluation(output, 'Entirely different response.'), /quote/);
  assert.throws(() => validateEvaluation({ ...output, level: 5 }, 'actual words'));
  assert.throws(() => validateEvaluation({ ...output, level: 3, evidence: '' }, 'actual words'));
});
