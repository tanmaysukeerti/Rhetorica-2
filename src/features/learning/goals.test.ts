import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { GOALS, GOAL_IDS, EVERYDAY_UNITS, EVERYDAY_INTRO, EVERYDAY_DIAGNOSTIC, introFeedback } from './goals.ts';
import { getTask, tasksForGoal } from './curriculum.ts';
import { evaluateChoice } from './diagnostic.ts';
import { emptyState, type Attempt, type GoalId, type LearningState } from './model.ts';
import { appendForecast, applyAttempt, buildDraft, chooseTask, completeDraft, readyToPractice, skillStatus, validateGoal } from './engine.ts';
import { saveGoalSelection, loadGoalSelection, clearGoalSelection } from './selection.ts';
import { buildPlanWeeks } from './planWeeks.ts';
import { accessFromRecord, assertSessionAccess } from '../../../server/learningPolicy.ts';

function initial(id: GoalId): LearningState {
  return { ...emptyState(), goal: { goalId: id, context: 'everyday', preferencesComplete: false, track: GOALS[id].track, goal: GOALS[id].outcome, budget: 5, experience: 'new', ageBand: '18+', eventDate: '', timezone: 'Asia/Kolkata', consent: { processing: true, recording: false, saveRecordings: false, at: '2026-11-13T12:00:00Z' } } };
}
function response(s: LearningState, id: string, wrong = false): Attempt {
  const draft = s.draft!;
  const task = getTask(id);
  const text = task.responseType === 'choice' ? wrong ? task.choices!.find(c => c !== task.correctChoice)! : task.correctChoice! : 'I suggest agreeing on a meeting time early so that each person can arrange the journey.';
  const graded = draft.mode === 'intro' ? introFeedback(task, text) : task.responseType === 'choice' ? evaluateChoice(task, text) : { source: 'self-review' as const, ratings: [], feedback: 'Your response is saved; no AI score was awarded.' };
  return { schemaVersion: 1, id: `${draft.id}-${draft.index}-${draft.stage}`, sessionId: draft.id, taskId: id, variant: 0, mode: draft.mode, response: text, coached: draft.mode === 'intro', at: '2026-11-13T12:00:00Z', localDate: '2026-11-13', rubricVersion: 'test', ...graded };
}
test('the roadmap keeps its start when the forecast is refreshed and does not count elapsed weeks as complete', () => {
  const access = accessFromRecord(null, true);
  const s = initial('find-words');
  const next = chooseTask(s);
  const start = new Date('2026-11-13T12:00:00Z');
  const now = new Date('2026-11-21T12:00:00Z');
  assert.ok(buildPlanWeeks({ state: s, attempts: [], access }, next, start).every(w => w.status === 'Preview'));
  const baseline = appendForecast({ ...s, goal: { ...s.goal!, preferencesComplete: true }, screeningComplete: true }, 'Initial screening: limited evidence; dates are provisional.', start);
  const refreshed = appendForecast(baseline, 'Refresh', now);
  const weeks = buildPlanWeeks({ state: refreshed, attempts: [], access }, next, now);
  assert.equal(weeks[0].date, '2026-11-20T12:00:00.000Z');
  assert.deepEqual(weeks.map(w => w.status), ['Earlier week', 'You’re here', 'Coming up', 'Coming up']);

  const draft = buildDraft(baseline, 'weekly', 'weekly');
  const attempt = { ...response({ ...baseline, draft }, draft.tasks[0].taskId), at: '2026-11-20T12:04:00Z' };
  assert.equal(buildPlanWeeks({ state: refreshed, attempts: [attempt], access }, next, now)[0].completed, false);
  const checked = { ...refreshed, lastWeeklyAt: '2026-11-20T12:05:00Z' };
  assert.equal(buildPlanWeeks({ state: checked, attempts: [attempt], access }, next, now)[0].completed, true);
  const otherTask = tasksForGoal(initial('take-floor').goal!)[0];
  assert.equal(buildPlanWeeks({ state: checked, attempts: [{ ...attempt, taskId: otherTask.id }], access }, next, now)[0].completed, false);
});
test('four distinct everyday syllabuses contain four complete units each', () => {
  assert.equal(EVERYDAY_UNITS.length, 16);
  for (const goalId of GOAL_IDS) {
    const units = tasksForGoal(initial(goalId).goal!);
    assert.equal(units.length, 4);
    assert.deepEqual(units.map(t => t.unit), [1, 2, 3, 4]);
    for (const task of units) {
      assert.equal(new Set(task.prompts).size, 3);
      assert.ok(task.example.length > 30);
      assert.equal(task.criteria.length, 3);
      assert.equal(task.goalId, goalId);
      assert.equal(task.reviewStatus, 'draft');
    }
  }
});
test('each opening differs from its fresh diagnostic questions', () => {
  for (const goalId of GOAL_IDS) {
    const intro = EVERYDAY_INTRO.filter(t => t.goalId === goalId);
    const diagnostic = EVERYDAY_DIAGNOSTIC.filter(t => t.goalId === goalId);
    assert.equal(intro.length, 2);
    assert.equal(diagnostic.length, 4);
    assert.equal(diagnostic.filter(t => t.responseType === 'choice').length, 3);
    assert.ok(intro.every(i => diagnostic.every(d => d.id !== i.id && d.prompts[0] !== i.prompts[0])));
  }
});
test('selection survives storage reload and cancellation until consented goal save', () => {
  const map = new Map<string, string>();
  const storage = { setItem: (key: string, value: string) => { map.set(key, value); }, getItem: (key: string) => map.get(key) ?? null, removeItem: (key: string) => { map.delete(key); } };
  saveGoalSelection('take-floor', storage);
  assert.equal(loadGoalSelection(storage), 'take-floor');
  assert.equal(loadGoalSelection({ getItem: storage.getItem, setItem: storage.setItem }), 'take-floor');
  clearGoalSelection(storage);
  assert.equal(loadGoalSelection(storage), null);
  assert.throws(() => saveGoalSelection('invented' as GoalId, storage));
});
test('introductory attempts can never add assessment evidence even with injected ratings', () => {
  const s = initial('find-words');
  s.draft = buildDraft(s, 'intro', 'intro');
  const a = response(s, s.draft.tasks[0].taskId);
  const injected = { ...a, ratings: [{ skill: 'organization' as const, level: 4 as const, confidence: 'high' as const, evidence: 'test', nextStep: 'test' }], source: 'educator-calibrated' as const };
  assert.deepEqual(applyAttempt(s, injected), s);
  assert.deepEqual(a.ratings, []);
  assert.equal(a.source, 'guided-practice');
});
test('all four goals complete opening, preferences, fresh diagnostic, and conditional plan', () => {
  for (const id of GOAL_IDS) {
    let s = initial(id);
    const free = accessFromRecord(null, true);
    assert.throws(() => assertSessionAccess(s, free, 'screening'), /opening/);
    assert.doesNotThrow(() => assertSessionAccess(s, free, 'intro'));
    s.draft = buildDraft(s, 'intro', `intro-${id}`);
    for (const ref of s.draft.tasks) {
      s = JSON.parse(JSON.stringify(s));
      s = applyAttempt(s, response(s, ref.taskId));
      s.draft!.index++;
    }
    s = completeDraft(s);
    assert.equal(s.evidence.length, 0);
    assert.ok(s.introCompletedFor!.includes(id));
    assert.equal(s.screeningComplete, false);
    assert.throws(() => assertSessionAccess(s, free, 'screening'), /commitment/);
    s.goal = validateGoal({ ...s.goal!, preferencesComplete: true, budget: 2 });
    assert.doesNotThrow(() => assertSessionAccess(s, free, 'screening'));
    s.draft = buildDraft(s, 'screening', `screen-${id}`);
    const refs = [...s.draft.tasks];
    for (const ref of refs) { s = applyAttempt(s, response(s, ref.taskId)); s.draft!.index++; }
    s = completeDraft(s);
    assert.equal(s.screeningComplete, true);
    assert.ok(s.forecasts.at(-1)!.provisional);
    assert.equal(s.forecasts.at(-1)!.budget, 2);
    assert.ok(tasksForGoal(s.goal!).some(t => t.id === chooseTask(s).id));
    assert.equal(skillStatus(s, 'clarity').latest, undefined);
    assert.equal(skillStatus(s, 'pacing').latest, undefined);
    assert.equal(Object.values(s.demonstratedByGoal ?? {}).flat().length, 0);
  }
});
test('guided exposure opens practice but does not demonstrate mastery', () => {
  let s = initial('make-point-land');
  const units = tasksForGoal(s.goal!);
  assert.equal(readyToPractice(s, units[1]), false);
  s.introCompletedFor = ['make-point-land'];
  assert.equal(readyToPractice(s, units[1]), true);
  assert.equal(readyToPractice(s, units[3]), false);
  s.draft = buildDraft(s, 'practice', 'practice', new Date(), units[2].id);
  s.draft.stage = 'retry';
  s = completeDraft(s);
  assert.equal(readyToPractice(s, units[3]), true);
  assert.equal(skillStatus(s, 'evidence').demonstrated, false);
});
test('a partial attempt does not unlock subsequent practice', () => {
  let s = initial('make-point-land');
  s.introCompletedFor = ['make-point-land'];
  s.draft = buildDraft(s, 'practice', 'partial', new Date(), 'make-point-land-unit-3');
  s = completeDraft(s);
  assert.deepEqual(s.completedPracticeTasks ?? [], []);
});
test('legacy evidence and milestones remain saved without reclassifying them', () => {
  const s = initial('take-floor');
  s.demonstratedSkills = ['organization'];
  s.evidence = [{ skill: 'organization', level: 4, confidence: 'high', evidence: 'Historical Model UN response', nextStep: 'Archive', attemptId: 'old', promptKey: 'mun:0', localDate: '2026-10-01', at: '2026-10-01T12:00:00Z', coached: false, calibrated: true }];
  const original = structuredClone(s.evidence);
  assert.equal(skillStatus(s, 'organization').demonstrated, false);
  assert.equal(skillStatus(s, 'organization').latest, undefined);
  assert.deepEqual(s.evidence, original);
  assert.deepEqual(s.demonstratedSkills, ['organization']);
});
test('diagnostic weaknesses change the next available everyday practice', () => {
  const s = initial('make-point-land');
  s.introCompletedFor = ['make-point-land'];
  s.draft = buildDraft(s, 'screening', 'screen');
  let updated = applyAttempt(s, response(s, 'make-point-land-diagnostic-1'));
  updated = applyAttempt(updated, { ...response(s, 'make-point-land-diagnostic-2', true), id: 'different' });
  assert.equal(chooseTask(updated).id, 'make-point-land-unit-3');
});
