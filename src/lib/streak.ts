import { UserStats } from '../types';

const MAX_STREAK_FREEZES = 2;
const MILESTONE_INTERVAL = 7;
const MS_PER_DAY = 86_400_000;

export interface StreakUpdateResult {
  streak: number;
  streakFreezes: number;
  freezeConsumed: boolean;
  lastActive: string;
}

function dayKey(iso: string): string {
  return new Date(iso).toDateString();
}

// Compares calendar days (not raw elapsed ms) so timezone/DST don't cause
// off-by-one streak breaks around midnight.
export function computeStreakUpdate(stats: UserStats, now: Date): StreakUpdateResult {
  const nowIso = now.toISOString();
  const lastActiveKey = stats.lastActive ? dayKey(stats.lastActive) : null;
  const todayKey = dayKey(nowIso);

  if (!lastActiveKey || lastActiveKey === todayKey) {
    return {
      streak: stats.streak === 0 ? 1 : stats.streak,
      streakFreezes: stats.streakFreezes,
      freezeConsumed: false,
      lastActive: nowIso,
    };
  }

  const dayDiff = Math.round((new Date(todayKey).getTime() - new Date(lastActiveKey).getTime()) / MS_PER_DAY);

  let streak: number;
  let streakFreezes = stats.streakFreezes;
  let freezeConsumed = false;

  if (dayDiff === 1) {
    streak = stats.streak + 1;
  } else if (dayDiff === 2 && stats.streakFreezes > 0) {
    // One day was skipped, but a freeze bridges the gap: streak is preserved, not incremented.
    streak = stats.streak;
    streakFreezes -= 1;
    freezeConsumed = true;
  } else {
    streak = 1;
  }

  if (streak > 0 && streak % MILESTONE_INTERVAL === 0 && streakFreezes < MAX_STREAK_FREEZES) {
    streakFreezes += 1;
  }

  return { streak, streakFreezes, freezeConsumed, lastActive: nowIso };
}
