import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { POLICY_BEGINNER_MODULES } from '../data/policyBeginner.ts';
import type { LessonModule, ReviewEntry, UserProfile } from '../types.ts';
import { completeCurriculumModule } from './courseProgression.ts';
import {
  graduateToIntermediate,
  hasCompletedBeginner,
  hasGraduatedPolicyBeginner,
  POLICY_BEGINNER_MODULE_IDS,
} from './graduation.ts';
import { createOrderedSaveQueue } from './orderedSaveQueue.ts';
import {
  assessLessonPerformance,
  calculateAccuracy,
  recommendModule,
  recordModuleAttempt,
  summarizeCourseMastery,
} from './mastery.ts';
import { createDefaultProfile, heartsAfterLesson, migrateProfile, shouldShowOnboarding } from './profile.ts';
import { seedModuleReview, updateReviewQueue } from './reviewQueue.ts';

const question = POLICY_BEGINNER_MODULES[0].questions[0];
const now = new Date('2026-08-14T10:00:00.000Z');

test('new and migrated profiles preserve onboarding and heart invariants', () => {
  const fresh = createDefaultProfile('Amigo', 'amigo@example.com');
  assert.equal(shouldShowOnboarding(fresh.stats), true);
  assert.equal(fresh.stats.hearts, 5);
  assert.deepEqual(fresh.stats.graduatedTracks, []);

  const legacy = structuredClone(fresh) as UserProfile;
  delete (legacy.stats as Partial<typeof legacy.stats>).onboardingCompleted;
  delete (legacy.stats as Partial<typeof legacy.stats>).graduatedTracks;
  delete (legacy.stats as Partial<typeof legacy.stats>).moduleMastery;
  legacy.stats.hearts = 9999;
  const migrated = migrateProfile(legacy);
  assert.equal(migrated.stats.onboardingCompleted, true);
  assert.equal(migrated.stats.hearts, 5);
  assert.deepEqual(migrated.stats.graduatedTracks, []);
  assert.deepEqual(migrated.stats.moduleMastery, {});
  assert.equal(heartsAfterLesson(0), 5);
  assert.equal(heartsAfterLesson(3), 3);
});

test('lesson performance requires accuracy and scales XP by demonstrated mastery', () => {
  assert.equal(calculateAccuracy(4, 5), 80);
  assert.deepEqual(assessLessonPerformance(100, 3, 5), {
    accuracy: 60,
    isPassed: false,
    isMastered: false,
    xpAwarded: 0,
  });
  assert.equal(assessLessonPerformance(100, 4, 5).xpAwarded, 75);
  assert.equal(assessLessonPerformance(100, 9, 10).xpAwarded, 90);
  assert.equal(assessLessonPerformance(100, 5, 5).xpAwarded, 100);
});

test('mastery records best score while recommendations prioritize the weakest attempted module', () => {
  const modules = POLICY_BEGINNER_MODULES.slice(0, 3);
  let mastery = recordModuleAttempt({}, modules[0].id, 80, now);
  mastery = recordModuleAttempt(mastery, modules[0].id, 60, new Date('2026-08-15T10:00:00.000Z'));
  mastery = recordModuleAttempt(mastery, modules[1].id, 40, now);

  assert.equal(mastery[modules[0].id].bestAccuracy, 80);
  assert.equal(mastery[modules[0].id].lastAccuracy, 60);
  assert.equal(mastery[modules[0].id].attempts, 2);
  assert.equal(
    recommendModule(modules, modules.map((module) => module.id), [modules[0].id], mastery)?.id,
    modules[1].id,
  );
  assert.deepEqual(summarizeCourseMastery(modules, mastery), { overallAccuracy: 40, masteredCount: 0 });
});

test('spaced review advances the exact source module and never duplicates it', () => {
  const original: ReviewEntry = {
    moduleId: 'policy_mod1',
    question,
    dueAt: now.toISOString(),
    intervalDays: 1,
  };

  const untouched = updateReviewQueue([original], [{ moduleId: 'policy_mod2', question, correct: true }], now);
  assert.equal(untouched[0].intervalDays, 1);

  const advanced = updateReviewQueue([original], [{ moduleId: 'policy_mod1', question, correct: true }], now);
  assert.equal(advanced.length, 1);
  assert.equal(advanced[0].intervalDays, 2);

  const reset = updateReviewQueue(advanced, [{ moduleId: 'policy_mod1', question, correct: false }], now);
  assert.equal(reset.length, 1);
  assert.equal(reset[0].intervalDays, 1);

  const seededTwice = seedModuleReview(
    seedModuleReview([], [{ moduleId: 'policy_mod1', question, correct: true }], now),
    [{ moduleId: 'policy_mod1', question, correct: true }],
    now,
  );
  assert.equal(seededTwice.length, 1);
});

test('curriculum completion unlocks only a real next module', () => {
  const modules = [
    { id: 'course_mod1' },
    { id: 'course_mod2' },
  ] as LessonModule[];

  const first = completeCurriculumModule(modules, 'course_mod1', [], ['course_mod1']);
  assert.deepEqual(first.completedLessons, ['course_mod1']);
  assert.deepEqual(first.unlockedModules, ['course_mod1', 'course_mod2']);

  const last = completeCurriculumModule(modules, 'course_mod2', first.completedLessons, first.unlockedModules);
  assert.deepEqual(last.unlockedModules, ['course_mod1', 'course_mod2']);
  assert.equal(completeCurriculumModule(modules, 'practice_rebuttal', [], []).isCurriculumLesson, false);
});

test('graduation is eligible, durable, history-preserving, and idempotent', () => {
  const profile = createDefaultProfile('Amigo', 'amigo@example.com');
  profile.stats.completedLessons = [...POLICY_BEGINNER_MODULE_IDS];
  assert.equal(hasCompletedBeginner(profile.stats), true);

  const graduated = graduateToIntermediate(profile.stats);
  assert.equal(graduated.level, 'intermediate');
  assert.equal(graduated.unlockedModules.includes('policy_int_mod1'), true);
  assert.deepEqual(graduated.completedLessons, POLICY_BEGINNER_MODULE_IDS);
  assert.equal(hasGraduatedPolicyBeginner(graduated), true);
  assert.equal(graduateToIntermediate(graduated), graduated);
});

test('ordered save queue serializes writes and continues after a failure', async () => {
  const queue = createOrderedSaveQueue();
  const events: string[] = [];
  let releaseFirst!: () => void;
  const gate = new Promise<void>((resolve) => { releaseFirst = resolve; });

  const first = queue.enqueue(async () => {
    events.push('first:start');
    await gate;
    events.push('first:end');
  });
  const second = queue.enqueue(async () => { events.push('second'); });
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.deepEqual(events, ['first:start']);
  releaseFirst();
  await Promise.all([first, second]);
  assert.deepEqual(events, ['first:start', 'first:end', 'second']);

  const failed = queue.enqueue(async () => { throw new Error('offline'); });
  const recovered = queue.enqueue(async () => { events.push('recovered'); });
  await assert.rejects(failed, /offline/);
  await recovered;
  await queue.flush();
  assert.equal(events.at(-1), 'recovered');
});
import { canUseBrowserPreview } from './developerSession.ts';

test('hosted browser preview requires a deliberate local session and never overrides cloud sign-in', () => {
  const host = { hostname: 'rhetorica-xi.vercel.app', signedIn: false, developerSession: false };
  assert.equal(canUseBrowserPreview(host), false);
  assert.equal(canUseBrowserPreview({ ...host, developerSession: true }), true);
  assert.equal(canUseBrowserPreview({ ...host, developerSession: true, signedIn: true }), false);
  assert.equal(canUseBrowserPreview({ ...host, signedIn: true, localOverride: true }), false);
});
