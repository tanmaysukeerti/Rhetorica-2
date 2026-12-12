import type { LessonModule, ModuleMastery } from '../types.ts';

export const LESSON_PASS_PERCENT = 70;
export const MODULE_MASTERY_PERCENT = 90;

export interface LessonPerformance {
  accuracy: number;
  isPassed: boolean;
  isMastered: boolean;
  xpAwarded: number;
}

export function calculateAccuracy(correctAnswers: number, totalQuestions: number): number {
  if (totalQuestions <= 0) return 0;
  const safeCorrect = Math.max(0, Math.min(Math.trunc(correctAnswers), Math.trunc(totalQuestions)));
  return Math.round((safeCorrect / Math.trunc(totalQuestions)) * 100);
}

export function assessLessonPerformance(
  baseXp: number,
  correctAnswers: number,
  totalQuestions: number,
): LessonPerformance {
  const accuracy = calculateAccuracy(correctAnswers, totalQuestions);
  const isPassed = accuracy >= LESSON_PASS_PERCENT;
  const isMastered = accuracy >= MODULE_MASTERY_PERCENT;

  let rewardMultiplier = 0;
  if (accuracy === 100) rewardMultiplier = 1;
  else if (isMastered) rewardMultiplier = 0.9;
  else if (isPassed) rewardMultiplier = 0.75;

  return {
    accuracy,
    isPassed,
    isMastered,
    xpAwarded: Math.round(Math.max(0, baseXp) * rewardMultiplier),
  };
}

export function recordModuleAttempt(
  mastery: Record<string, ModuleMastery>,
  moduleId: string,
  accuracy: number,
  attemptedAt: Date,
): Record<string, ModuleMastery> {
  const previous = mastery[moduleId];
  const normalizedAccuracy = Math.max(0, Math.min(100, Math.round(accuracy)));

  return {
    ...mastery,
    [moduleId]: {
      bestAccuracy: Math.max(previous?.bestAccuracy ?? 0, normalizedAccuracy),
      lastAccuracy: normalizedAccuracy,
      attempts: (previous?.attempts ?? 0) + 1,
      lastAttemptAt: attemptedAt.toISOString(),
    },
  };
}

export function summarizeCourseMastery(
  modules: LessonModule[],
  mastery: Record<string, ModuleMastery>,
) {
  if (modules.length === 0) return { overallAccuracy: 0, masteredCount: 0 };

  let accuracyTotal = 0;
  let masteredCount = 0;
  for (const module of modules) {
    const score = mastery[module.id]?.bestAccuracy ?? 0;
    accuracyTotal += score;
    if (score >= MODULE_MASTERY_PERCENT) masteredCount += 1;
  }

  return {
    overallAccuracy: Math.round(accuracyTotal / modules.length),
    masteredCount,
  };
}

export function recommendModule(
  modules: LessonModule[],
  unlockedModuleIds: string[],
  completedModuleIds: string[],
  mastery: Record<string, ModuleMastery>,
): LessonModule | null {
  const unlocked = new Set(unlockedModuleIds);
  const completed = new Set(completedModuleIds);
  let weakestAttempted: LessonModule | null = null;

  for (const module of modules) {
    if (!unlocked.has(module.id)) continue;
    const score = mastery[module.id]?.bestAccuracy;
    if (score === undefined || score >= MODULE_MASTERY_PERCENT) continue;
    if (!weakestAttempted || score < (mastery[weakestAttempted.id]?.bestAccuracy ?? 101)) {
      weakestAttempted = module;
    }
  }
  if (weakestAttempted) return weakestAttempted;

  const nextIncomplete = modules.find((module) => unlocked.has(module.id) && !completed.has(module.id));
  if (nextIncomplete) return nextIncomplete;

  return modules.find((module) => unlocked.has(module.id) && (mastery[module.id]?.bestAccuracy ?? 0) < MODULE_MASTERY_PERCENT) ?? null;
}
