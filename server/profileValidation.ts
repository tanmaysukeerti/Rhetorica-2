import type {
  LessonQuestion,
  ModuleMastery,
  OrderedQuestion,
  ReviewEntry,
  SingleSelectQuestion,
  UserProfile,
  UserStats,
} from '../src/types.ts';

const FORMATS = new Set(['policy', 'public_forum', 'lincoln_douglas', 'british_parliamentary', 'world_schools']);
const LEVELS = new Set(['beginner', 'intermediate', 'advanced']);
const OUTFITS = new Set(['classic', 'professor', 'super_debater', 'gold', 'casual']);
const SINGLE_SELECT_QUESTION_TYPES = new Set(['multiple_choice', 'fallacy_match', 'poi_challenge']);
const ARRAY_ANSWER_QUESTION_TYPES = new Set(['multiple_select', 'rebuttal_builder', 'stakeholder_sort']);
const QUESTION_TYPES = new Set([...SINGLE_SELECT_QUESTION_TYPES, ...ARRAY_ANSWER_QUESTION_TYPES]);
const PROFILE_KEYS = new Set(['username', 'email', 'stats']);
const STATS_KEYS = new Set([
  'xp', 'streak', 'lastActive', 'completedLessons', 'unlockedModules', 'hearts',
  'level', 'format', 'foxOutfit', 'streakFreezes', 'reviewQueue', 'rhetoric',
  'learnedWords', 'lastWordDate', 'onboardingCompleted', 'graduatedTracks',
  'moduleMastery',
]);

export class ProfileValidationError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertOnlyKeys(value: Record<string, unknown>, allowed: Set<string>, label: string) {
  const unknown = Object.keys(value).find((key) => !allowed.has(key));
  if (unknown) throw new ProfileValidationError(`${label} contains unsupported field "${unknown}".`);
}

function safeInteger(value: unknown, label: string, min: number, max: number): number {
  if (!Number.isSafeInteger(value) || (value as number) < min || (value as number) > max) {
    throw new ProfileValidationError(`${label} must be an integer from ${min} to ${max}.`);
  }
  return value as number;
}

function boundedString(value: unknown, label: string, max: number, allowEmpty = false): string {
  if (typeof value !== 'string' || value.length > max || (!allowEmpty && !value.trim())) {
    throw new ProfileValidationError(`${label} must be ${allowEmpty ? `at most ${max}` : `between 1 and ${max}`} characters.`);
  }
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value)) {
    throw new ProfileValidationError(`${label} contains control characters.`);
  }
  return value;
}

function stringArray(value: unknown, label: string, maxItems: number, maxCharacters = 80): string[] {
  if (!Array.isArray(value) || value.length > maxItems) {
    throw new ProfileValidationError(`${label} must contain at most ${maxItems} items.`);
  }
  const items = value.map((item, index) => boundedString(item, `${label}[${index}]`, maxCharacters));
  return Array.from(new Set(items));
}

function isoDate(value: unknown, label: string): string {
  const date = boundedString(value, label, 40);
  if (!Number.isFinite(Date.parse(date))) throw new ProfileValidationError(`${label} must be an ISO date.`);
  return date;
}

function validateQuestion(value: unknown, label: string): LessonQuestion {
  if (!isRecord(value)) throw new ProfileValidationError(`${label} must be a question object.`);
  const type = boundedString(value.type, `${label}.type`, 32);
  if (!QUESTION_TYPES.has(type)) throw new ProfileValidationError(`${label}.type is unsupported.`);

  const options = stringArray(value.options, `${label}.options`, 12, 1_000);
  if (options.length === 0) throw new ProfileValidationError(`${label}.options must contain at least one option.`);
  if (Array.isArray(value.options) && options.length !== value.options.length) {
    throw new ProfileValidationError(`${label}.options must not contain duplicates.`);
  }

  const common = {
    id: boundedString(value.id, `${label}.id`, 80),
    instruction: boundedString(value.instruction, `${label}.instruction`, 2_000),
    prompt: boundedString(value.prompt, `${label}.prompt`, 4_000),
    options,
    explanation: boundedString(value.explanation, `${label}.explanation`, 4_000),
    ...(typeof value.context === 'string' ? { context: boundedString(value.context, `${label}.context`, 8_000, true) } : {}),
    ...(typeof value.coachHint === 'string' ? { coachHint: boundedString(value.coachHint, `${label}.coachHint`, 2_000, true) } : {}),
  };

  if (SINGLE_SELECT_QUESTION_TYPES.has(type)) {
    if (Array.isArray(value.correctAnswer)) {
      throw new ProfileValidationError(`${label}.correctAnswer must be a single option for ${type}.`);
    }
    const correctAnswer = boundedString(value.correctAnswer, `${label}.correctAnswer`, 1_000);
    if (!options.includes(correctAnswer)) {
      throw new ProfileValidationError(`${label}.correctAnswer must match one of its options.`);
    }
    return {
      ...common,
      type: type as SingleSelectQuestion['type'],
      correctAnswer,
    };
  }

  if (!Array.isArray(value.correctAnswer)) {
    throw new ProfileValidationError(`${label}.correctAnswer must be an option list for ${type}.`);
  }
  const correctAnswer = stringArray(value.correctAnswer, `${label}.correctAnswer`, 12, 1_000);
  if (correctAnswer.length === 0) {
    throw new ProfileValidationError(`${label}.correctAnswer must contain at least one option.`);
  }
  if (correctAnswer.length !== value.correctAnswer.length) {
    throw new ProfileValidationError(`${label}.correctAnswer must not contain duplicates.`);
  }
  if (correctAnswer.some((answer) => !options.includes(answer))) {
    throw new ProfileValidationError(`${label}.correctAnswer contains an answer that is not in its options.`);
  }

  if (type === 'multiple_select') {
    return { ...common, type, correctAnswer };
  }

  return { ...common, type: type as OrderedQuestion['type'], correctAnswer };
}

function validateReviewQueue(value: unknown): ReviewEntry[] {
  if (!Array.isArray(value) || value.length > 500) {
    throw new ProfileValidationError('stats.reviewQueue must contain at most 500 entries.');
  }

  return value.map((entry, index) => {
    if (!isRecord(entry)) throw new ProfileValidationError(`stats.reviewQueue[${index}] must be an object.`);
    return {
      moduleId: boundedString(entry.moduleId, `stats.reviewQueue[${index}].moduleId`, 80),
      question: validateQuestion(entry.question, `stats.reviewQueue[${index}].question`),
      dueAt: isoDate(entry.dueAt, `stats.reviewQueue[${index}].dueAt`),
      intervalDays: safeInteger(entry.intervalDays, `stats.reviewQueue[${index}].intervalDays`, 1, 30),
    };
  });
}

function validateModuleMastery(value: unknown): Record<string, ModuleMastery> {
  if (!isRecord(value) || Object.keys(value).length > 500) {
    throw new ProfileValidationError('stats.moduleMastery must contain at most 500 modules.');
  }

  return Object.fromEntries(Object.entries(value).map(([moduleId, entry]) => {
    boundedString(moduleId, `stats.moduleMastery key`, 80);
    if (!isRecord(entry)) {
      throw new ProfileValidationError(`stats.moduleMastery.${moduleId} must be an object.`);
    }
    assertOnlyKeys(entry, new Set(['bestAccuracy', 'lastAccuracy', 'attempts', 'lastAttemptAt']), `stats.moduleMastery.${moduleId}`);
    return [moduleId, {
      bestAccuracy: safeInteger(entry.bestAccuracy, `stats.moduleMastery.${moduleId}.bestAccuracy`, 0, 100),
      lastAccuracy: safeInteger(entry.lastAccuracy, `stats.moduleMastery.${moduleId}.lastAccuracy`, 0, 100),
      attempts: safeInteger(entry.attempts, `stats.moduleMastery.${moduleId}.attempts`, 1, 100_000),
      lastAttemptAt: isoDate(entry.lastAttemptAt, `stats.moduleMastery.${moduleId}.lastAttemptAt`),
    }];
  }));
}

export function validateAndCanonicalizeProfile(input: unknown, trustedEmail: string): UserProfile {
  if (!isRecord(input)) throw new ProfileValidationError('Profile must be an object.');
  assertOnlyKeys(input, PROFILE_KEYS, 'Profile');
  if (!isRecord(input.stats)) throw new ProfileValidationError('Profile stats must be an object.');
  assertOnlyKeys(input.stats, STATS_KEYS, 'Profile stats');

  const raw = input.stats;
  const format = boundedString(raw.format, 'stats.format', 32);
  const level = boundedString(raw.level, 'stats.level', 20);
  const foxOutfit = boundedString(raw.foxOutfit, 'stats.foxOutfit', 32);
  if (!FORMATS.has(format)) throw new ProfileValidationError('stats.format is unsupported.');
  if (!LEVELS.has(level)) throw new ProfileValidationError('stats.level is unsupported.');
  if (!OUTFITS.has(foxOutfit)) throw new ProfileValidationError('stats.foxOutfit is unsupported.');
  if (typeof raw.onboardingCompleted !== 'boolean') throw new ProfileValidationError('stats.onboardingCompleted must be boolean.');

  const stats: UserStats = {
    xp: safeInteger(raw.xp, 'stats.xp', 0, 10_000_000),
    streak: safeInteger(raw.streak, 'stats.streak', 0, 100_000),
    lastActive: isoDate(raw.lastActive, 'stats.lastActive'),
    completedLessons: stringArray(raw.completedLessons, 'stats.completedLessons', 500),
    unlockedModules: stringArray(raw.unlockedModules, 'stats.unlockedModules', 500),
    hearts: safeInteger(raw.hearts, 'stats.hearts', 1, 5),
    level: level as UserStats['level'],
    format: format as UserStats['format'],
    foxOutfit,
    streakFreezes: safeInteger(raw.streakFreezes, 'stats.streakFreezes', 0, 2),
    reviewQueue: validateReviewQueue(raw.reviewQueue),
    rhetoric: safeInteger(raw.rhetoric, 'stats.rhetoric', 0, 10_000_000),
    learnedWords: stringArray(raw.learnedWords, 'stats.learnedWords', 500),
    lastWordDate: boundedString(raw.lastWordDate, 'stats.lastWordDate', 80, true),
    onboardingCompleted: raw.onboardingCompleted,
    graduatedTracks: stringArray(raw.graduatedTracks, 'stats.graduatedTracks', 50),
    moduleMastery: validateModuleMastery(raw.moduleMastery),
  };

  return {
    username: boundedString(input.username, 'username', 40).trim(),
    // Never trust the email stored in the request body.
    email: boundedString(trustedEmail, 'authenticated email', 320, true),
    stats,
  };
}
