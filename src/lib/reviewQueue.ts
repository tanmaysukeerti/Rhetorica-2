import type { LessonQuestion, ReviewEntry } from '../types.ts';

const INITIAL_INTERVAL_DAYS = 1;
const MASTERED_INTERVAL_DAYS = 30;

export interface QuestionResult {
  moduleId: string;
  question: LessonQuestion;
  correct: boolean;
}

// Question IDs aren't globally unique across modules (e.g. pol_beg_q9 is
// reused), so entries are keyed on the moduleId + questionId pair.
function entryKey(moduleId: string, questionId: string): string {
  return `${moduleId}::${questionId}`;
}

function addDays(date: Date, days: number): string {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export function updateReviewQueue(reviewQueue: ReviewEntry[], results: QuestionResult[], now: Date): ReviewEntry[] {
  const byKey = new Map(reviewQueue.map(entry => [entryKey(entry.moduleId, entry.question.id), entry]));

  for (const result of results) {
    const key = entryKey(result.moduleId, result.question.id);
    const existing = byKey.get(key);

    if (!result.correct) {
      byKey.set(key, {
        moduleId: result.moduleId,
        question: result.question,
        intervalDays: INITIAL_INTERVAL_DAYS,
        dueAt: addDays(now, INITIAL_INTERVAL_DAYS),
      });
      continue;
    }

    if (!existing) continue; // never-missed question answered correctly: no-op

    const nextInterval = existing.intervalDays * 2;
    if (nextInterval > MASTERED_INTERVAL_DAYS) {
      byKey.delete(key); // mastered, drop from the queue
    } else {
      byKey.set(key, { ...existing, intervalDays: nextInterval, dueAt: addDays(now, nextInterval) });
    }
  }

  return Array.from(byKey.values());
}

// Seeds EVERY question from a just-completed module into the review queue,
// due immediately, so Spaced Review is populated the moment a module is
// finished — not only when questions are missed. Questions already tracked keep
// their existing (later) schedule so genuine spacing progress isn't undone.
export function seedModuleReview(reviewQueue: ReviewEntry[], results: QuestionResult[], now: Date): ReviewEntry[] {
  const byKey = new Map(reviewQueue.map(entry => [entryKey(entry.moduleId, entry.question.id), entry]));

  for (const result of results) {
    const key = entryKey(result.moduleId, result.question.id);
    if (byKey.has(key)) continue; // already scheduled — leave its progress alone
    byKey.set(key, {
      moduleId: result.moduleId,
      question: result.question,
      intervalDays: INITIAL_INTERVAL_DAYS,
      dueAt: now.toISOString(), // due right away
    });
  }

  return Array.from(byKey.values());
}

export function getDueEntries(reviewQueue: ReviewEntry[], now: Date): ReviewEntry[] {
  return reviewQueue.filter(entry => new Date(entry.dueAt).getTime() <= now.getTime());
}
