import type { UserStats } from '../types.ts';

export const POLICY_BEGINNER_MODULE_IDS = [
  'policy_mod1', 'policy_mod2', 'policy_mod3', 'policy_mod4', 'policy_mod5',
  'policy_mod6', 'policy_mod7',
];

export const POLICY_BEGINNER_GRADUATION = 'policy_beginner';

// True once every Policy-Beginner module has been completed — the boss fight
// (and thus graduation) becomes available at this point.
export function hasCompletedBeginner(stats: UserStats): boolean {
  return stats.format === 'policy'
    && stats.level === 'beginner'
    && POLICY_BEGINNER_MODULE_IDS.every(id => stats.completedLessons.includes(id));
}

export function hasGraduatedPolicyBeginner(stats: UserStats): boolean {
  return stats.graduatedTracks.includes(POLICY_BEGINNER_GRADUATION);
}

// Promotes an eligible player once while preserving their Beginner history.
export function graduateToIntermediate(stats: UserStats): UserStats {
  if (hasGraduatedPolicyBeginner(stats)) return stats;

  return {
    ...stats,
    level: 'intermediate',
    // Preserve the learner's Beginner history. Intermediate uses level-scoped
    // IDs, so its path begins cleanly without deleting prior achievements.
    completedLessons: [...stats.completedLessons],
    unlockedModules: Array.from(new Set([...stats.unlockedModules, 'policy_int_mod1'])),
    graduatedTracks: [...stats.graduatedTracks, POLICY_BEGINNER_GRADUATION],
  };
}
