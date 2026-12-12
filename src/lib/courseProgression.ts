import type { LessonModule } from '../types.ts';

export interface CurriculumProgress {
  completedLessons: string[];
  unlockedModules: string[];
  isCurriculumLesson: boolean;
}

export const POLICY_CURRICULUM_MODULE_IDS = {
  beginner: [
    'policy_mod1', 'policy_mod2', 'policy_mod3', 'policy_mod4',
    'policy_mod5', 'policy_mod6', 'policy_mod7',
  ],
  intermediate: [
    'policy_int_mod1', 'policy_int_mod2', 'policy_int_mod3',
    'policy_int_mod4', 'policy_int_mod5', 'policy_int_mod6',
  ],
} as const;

export function getPolicyCurriculumModuleIds(level: 'beginner' | 'intermediate'): readonly string[] {
  return POLICY_CURRICULUM_MODULE_IDS[level];
}

export function completeCurriculumSequence(
  moduleIds: readonly string[],
  moduleId: string,
  completedLessons: string[],
  unlockedModules: string[],
): CurriculumProgress {
  const moduleIndex = moduleIds.indexOf(moduleId);
  if (moduleIndex < 0) {
    return { completedLessons, unlockedModules, isCurriculumLesson: false };
  }

  const nextModuleId = moduleIds[moduleIndex + 1];
  return {
    isCurriculumLesson: true,
    completedLessons: Array.from(new Set([...completedLessons, moduleId])),
    unlockedModules: nextModuleId
      ? Array.from(new Set([...unlockedModules, nextModuleId]))
      : unlockedModules,
  };
}

export function completeCurriculumModule(
  modules: LessonModule[],
  moduleId: string,
  completedLessons: string[],
  unlockedModules: string[],
): CurriculumProgress {
  return completeCurriculumSequence(
    modules.map((module) => module.id),
    moduleId,
    completedLessons,
    unlockedModules,
  );
}
