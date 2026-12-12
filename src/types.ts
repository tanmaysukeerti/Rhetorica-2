export type DebateFormat = 'policy' | 'public_forum' | 'lincoln_douglas' | 'british_parliamentary' | 'world_schools';

export interface FormatDetails {
  id: DebateFormat;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  icon: string;
  color: string;
  keyConcepts: string[];
}

export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';

export interface ModuleMastery {
  bestAccuracy: number; // best whole-number percentage earned on this module
  lastAccuracy: number;
  attempts: number;
  lastAttemptAt: string; // ISO string
}

export interface UserStats {
  xp: number;
  streak: number;
  lastActive: string; // ISO string
  completedLessons: string[]; // lessonIds
  unlockedModules: string[]; // moduleIds
  hearts: number;
  level: SkillLevel;
  format: DebateFormat;
  foxOutfit: string; // 'classic' | 'professor' | 'super_debater' | 'gold' | 'casual'
  streakFreezes: number;
  reviewQueue: ReviewEntry[];
  rhetoric: number; // vocab mastery score earned from daily word sessions
  learnedWords: string[]; // VocabWord ids in the order they were learned
  lastWordDate: string; // day-key (Date.toDateString()) of last completed daily word, '' if never
  onboardingCompleted: boolean; // persisted so returning users do not repeat setup
  graduatedTracks: string[]; // durable achievement keys, e.g. policy_beginner
  moduleMastery: Record<string, ModuleMastery>;
}

export interface ReviewEntry {
  moduleId: string;
  question: LessonQuestion; // full snapshot at time of miss, sidesteps non-unique question IDs
  dueAt: string; // ISO date
  intervalDays: number; // 1 -> 2 -> 4 -> 8... on repeated success; entry is dropped once mastered
}

export interface UserProfile {
  username: string;
  email: string;
  stats: UserStats;
}

interface LessonQuestionBase {
  id: string;
  instruction: string;
  prompt: string;
  options: string[];
  explanation: string;
  context?: string; // Optional background/context text
  coachHint?: string;
}

export type SingleSelectQuestion = LessonQuestionBase & {
  type: 'multiple_choice' | 'fallacy_match' | 'poi_challenge';
  correctAnswer: string;
};

export type MultipleSelectQuestion = LessonQuestionBase & {
  type: 'multiple_select';
  /** Every listed option must be selected; answer order does not matter. */
  correctAnswer: string[];
};

export type OrderedQuestion = LessonQuestionBase & {
  type: 'rebuttal_builder' | 'stakeholder_sort';
  /** Options must be placed in this exact order. */
  correctAnswer: string[];
};

export type LessonQuestion = SingleSelectQuestion | MultipleSelectQuestion | OrderedQuestion;

export interface VocabWord {
  id: string;
  term: string;
  definition: string;
  example: string;
  questions: LessonQuestion[]; // usage-context multiple_choice questions
}

export interface LessonModule {
  id: string;
  title: string;
  description: string;
  /** Observable skills the learner should demonstrate after the module. */
  learningObjectives?: string[];
  /** Honest active-practice estimate shown before the learner starts. */
  estimatedMinutes?: number;
  /** The authentic performance task that closes the module. */
  assessment?: string;
  xpReward: number;
  questions: LessonQuestion[];
  // Synthetic sessions such as spaced review can preserve the curriculum
  // module each question came from without modifying the question snapshot.
  questionSourceModuleIds?: string[];
  isUnlocked: boolean;
  isCompleted: boolean;
}

export interface DebateFormatCourse {
  format: DebateFormat;
  modules: LessonModule[];
}

export interface LeaderboardEntry {
  id: string;
  username: string;
  xp: number;
  streak: number;
  rhetoric: number;
  avatarColor: string;
  foxOutfit: string;
  isCurrentUser?: boolean;
}

export type ActiveTab = 'home' | 'lessons' | 'leaderboard' | 'profile' | 'labs';
