import { LessonModule, LessonQuestion, UserStats, VocabWord } from '../types';
import { VOCABULARY_WORDS } from '../data/vocabulary';

export const DAILY_WORD_MODULE_ID = 'daily_word_session';
export const DAILY_WORD_XP = 20;
export const RHETORIC_PER_COMPLETION = 10;

const REVIEW_WORDS_PER_DAY = 3; // previously learned words mixed into today's quiz
const REVIEW_ONLY_QUESTIONS = 4; // once every word is learned, quiz size for pure review days

// Calendar-day comparison (not elapsed ms) so timezone/DST don't shift the daily reset.
export function dayKey(date: Date): string {
  return date.toDateString();
}

export function isDailyWordDoneToday(stats: UserStats, now: Date): boolean {
  return !!stats.lastWordDate && stats.lastWordDate === dayKey(now);
}

// Sequential per-user: the next word they haven't learned. Missing a day never skips a word.
export function getTodaysWord(stats: UserStats): VocabWord | null {
  const learned = stats.learnedWords ?? [];
  return VOCABULARY_WORDS.find((word) => !learned.includes(word.id)) ?? null;
}

export function getLearnedWords(stats: UserStats): VocabWord[] {
  const learned = stats.learnedWords ?? [];
  return VOCABULARY_WORDS.filter((word) => learned.includes(word.id));
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function randomQuestion(word: VocabWord): LessonQuestion {
  return word.questions[Math.floor(Math.random() * word.questions.length)];
}

// Today's new word (both questions) plus one question each from a few previously
// learned words, so old vocabulary keeps resurfacing on later days.
export function buildDailyWordModule(stats: UserStats): { module: LessonModule; newWordId: string | null } {
  const newWord = getTodaysWord(stats);
  const learned = getLearnedWords(stats);

  const questions: LessonQuestion[] = [...(newWord?.questions ?? [])];
  const reviewCount = newWord ? REVIEW_WORDS_PER_DAY : REVIEW_ONLY_QUESTIONS;
  shuffle(learned)
    .slice(0, reviewCount)
    .forEach((word) => questions.push(randomQuestion(word)));

  return {
    newWordId: newWord?.id ?? null,
    module: {
      id: DAILY_WORD_MODULE_ID,
      title: newWord ? `Daily Word: ${newWord.term}` : 'Daily Word Review',
      description: newWord
        ? 'Master today\'s word and keep your earlier words sharp.'
        : 'You’ve learned every word. Try a review round to keep them fresh.',
      xpReward: DAILY_WORD_XP,
      questions,
      isUnlocked: true,
      isCompleted: false,
    },
  };
}
