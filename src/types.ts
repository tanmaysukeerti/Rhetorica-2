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
}

export interface UserProfile {
  username: string;
  email: string;
  stats: UserStats;
}

export interface LessonQuestion {
  id: string;
  type: 'multiple_choice' | 'rebuttal_builder' | 'fallacy_match' | 'stakeholder_sort' | 'poi_challenge';
  instruction: string;
  prompt: string;
  options: string[];
  correctAnswer: string | string[]; // Single option, or ordered list for builders/sorting
  explanation: string;
  context?: string; // Optional background/context text
  coachHint?: string;
}

export interface LessonModule {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  questions: LessonQuestion[];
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
  avatarColor: string;
  foxOutfit: string;
  isCurrentUser?: boolean;
}

export type ActiveTab = 'home' | 'lessons' | 'leaderboard' | 'profile';
