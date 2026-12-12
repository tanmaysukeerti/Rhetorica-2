import type { UserProfile, UserStats } from '../types.ts';

export const MAX_HEARTS = 5;
const PENDING_SIGNUP_USERNAME_KEY = 'rhetorica_pending_signup_username';

export const INITIAL_UNLOCKED_MODULES = [
  'policy_mod1',
  'pf_mod1',
  'ld_mod1',
  'bp_mod1',
  'ws_mod1',
];

export function storePendingSignupUsername(username: string) {
  const normalized = username.trim();
  if (normalized) sessionStorage.setItem(PENDING_SIGNUP_USERNAME_KEY, normalized);
  else sessionStorage.removeItem(PENDING_SIGNUP_USERNAME_KEY);
}

export function takePendingSignupUsername(): string {
  const username = sessionStorage.getItem(PENDING_SIGNUP_USERNAME_KEY) ?? '';
  sessionStorage.removeItem(PENDING_SIGNUP_USERNAME_KEY);
  return username;
}

export function createDefaultProfile(username: string, email: string): UserProfile {
  return {
    username: username.trim() || 'Orator',
    email,
    stats: {
      xp: 0,
      streak: 0,
      lastActive: new Date().toISOString(),
      completedLessons: [],
      unlockedModules: [...INITIAL_UNLOCKED_MODULES],
      hearts: MAX_HEARTS,
      level: 'beginner',
      format: 'policy',
      foxOutfit: 'classic',
      streakFreezes: 0,
      reviewQueue: [],
      rhetoric: 0,
      learnedWords: [],
      lastWordDate: '',
      onboardingCompleted: false,
      graduatedTracks: [],
      moduleMastery: {},
    },
  };
}

// Profiles created before a field existed receive safe defaults. The app was
// still pre-release when onboardingCompleted was introduced, so legacy
// profiles are treated as already onboarded to avoid trapping developer data.
export function migrateProfile(profile: UserProfile): UserProfile {
  const stats = profile.stats as UserStats & Partial<UserStats>;
  const savedHearts = Number.isFinite(stats.hearts) ? stats.hearts : MAX_HEARTS;

  return {
    ...profile,
    stats: {
      ...stats,
      hearts: Math.max(1, Math.min(MAX_HEARTS, Math.trunc(savedHearts))),
      streakFreezes: stats.streakFreezes ?? 0,
      reviewQueue: stats.reviewQueue ?? [],
      rhetoric: stats.rhetoric ?? 0,
      learnedWords: stats.learnedWords ?? [],
      lastWordDate: stats.lastWordDate ?? '',
      onboardingCompleted: stats.onboardingCompleted ?? true,
      graduatedTracks: stats.graduatedTracks ?? [],
      moduleMastery: stats.moduleMastery ?? {},
    },
  };
}

export function shouldShowOnboarding(stats: UserStats): boolean {
  return !stats.onboardingCompleted;
}

export function heartsAfterLesson(heartsRemaining: number): number {
  if (heartsRemaining <= 0) return MAX_HEARTS;
  return Math.min(MAX_HEARTS, Math.trunc(heartsRemaining));
}
