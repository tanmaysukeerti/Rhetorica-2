import { CURRICULUM, getTask, tasksFor, tasksForGoal, TRACKS } from './curriculum.ts';
import { EVERYDAY_DIAGNOSTIC, EVERYDAY_INTRO, GOALS, goalOutcome, isGoalId } from './goals.ts';
import { screeningTaskIds } from './diagnostic.ts';
import { SKILLS, type Attempt, type Draft, type Forecast, type LearningState, type Mode, type Skill, type SkillEvidence, type Task, type TaskRef } from './model.ts';

export function localDay(date: Date, timezone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}
export function skillStatus(state: LearningState, skill: Skill) {
  const goalId = state.goal?.goalId;
  const evidence = state.evidence.filter(e => e.skill === skill && (goalId ? e.goalId === goalId : !e.goalId));
  const latest = evidence.at(-1);
  const successes = evidence.filter(e => e.calibrated && e.level !== null && e.level >= 3);
  const demonstrated = (goalId ? state.demonstratedByGoal?.[goalId] ?? [] : state.demonstratedSkills ?? []).includes(skill) || successes.some(a => successes.some(b => a.localDate !== b.localDate && a.promptKey !== b.promptKey && (!a.coached || !b.coached)));
  return { latest, demonstrated, evidence };
}
export function chooseTask(state: LearningState, now = new Date()): Task {
  const track = state.goal?.track ?? 'foundations';
  const candidates = state.goal ? tasksForGoal(state.goal) : tasksFor(track);
  const ready = candidates.filter(t => readyToPractice(state, t));
  const eligible = ready.length ? ready : candidates.filter(t => !t.prerequisites.length);
  const priority = (task: Task) => {
    const status = skillStatus(state, task.skill);
    if (!status.demonstrated) return (state.completedPracticeTasks ?? []).includes(task.id) ? 4 : status.latest?.level === 1 ? 0 : status.latest?.level === 2 ? 1 : status.latest?.level == null ? 2 : 3;
    const due = status.latest ? now.getTime() - new Date(status.latest.at).getTime() > 7 * 86400000 : true;
    return due ? 5 : 10;
  };
  return [...eligible].sort((a, b) => priority(a) - priority(b) || (state.evidence.filter(e => e.skill === a.skill).length - state.evidence.filter(e => e.skill === b.skill).length))[0] ?? CURRICULUM[0];
}
export function readyToPractice(state: LearningState, task: Task): boolean {
  if (!task.goalId || !task.unit) return task.prerequisites.every(s => skillStatus(state, s).demonstrated);
  const units = tasksForGoal(state.goal!);
  const completed = units.filter(t => (state.completedPracticeTasks ?? []).includes(t.id));
  const openingSkill = units[0]?.skill;
  return task.prerequisites.every(s => skillStatus(state, s).demonstrated || completed.some(t => t.skill === s) || s === openingSkill && (state.introCompletedFor ?? []).includes(task.goalId!));
}
export function buildDraft(state: LearningState, mode: Mode, id: string, now = new Date(), taskId?: string): Draft {
  const track = state.goal?.track ?? 'foundations';
  const variant = state.evidence.length % 3;
  let tasks: TaskRef[];
  if (mode === 'intro') {
    if (!state.goal?.goalId) throw new Error('Choose an everyday goal before the opening challenge.');
    tasks = EVERYDAY_INTRO.filter(t => t.goalId === state.goal!.goalId).map(t => ({ taskId: t.id, variant: 0 }));
  } else if (state.goal?.goalId && ['screening', 'assessment', 'monthly'].includes(mode)) {
    tasks = (mode === 'screening' ? EVERYDAY_DIAGNOSTIC : tasksForGoal(state.goal)).filter(t => t.goalId === state.goal!.goalId).map(t => ({ taskId: t.id, variant: mode === 'screening' ? 0 : variant }));
  } else if (mode === 'screening') {
    tasks = screeningTaskIds(track).map(taskId => ({ taskId, variant: 0 }));
  } else if (mode === 'assessment' || mode === 'monthly') {
    const ids = ['foundation-reason', 'foundation-structure', 'foundation-listen', 'foundation-evidence', 'debate-weigh'];
    const extras = tasksFor(track).filter(t => t.track === track).map(t => t.id);
    tasks = [...new Set([...ids, ...extras])].map(taskId => ({ taskId, variant }));
  } else {
    const selected = taskId ? getTask(taskId) : chooseTask(state, now);
    if (taskId && !(state.goal ? tasksForGoal(state.goal) : tasksFor(track)).some(t => t.id === taskId)) throw new Error('Task is outside this learning path.');
    if (mode === 'practice' && !readyToPractice(state, selected)) throw new Error('Complete the prerequisite practice sequence before starting this activity.');
    tasks = [{ taskId: selected.id, variant }];
  }
  return { schemaVersion: 1, ...(state.goal?.goalId ? { goalId: state.goal.goalId } : {}), id, mode, tasks, index: 0, answers: {}, startedAt: now.toISOString(), elapsedSeconds: 0, stage: 'attempt' };
}
export function generateForecast(state: LearningState, reason: string, now = new Date()): Forecast | null {
  if (!state.goal) return null;
  if (state.goal.goalId && !state.goal.preferencesComplete) return null;
  const next = chooseTask(state, now);
  const budget = state.goal.budget;
  const minutes = tasksForGoal(state.goal).filter(t => !skillStatus(state, t.skill).demonstrated).reduce((sum, t) => sum + t.practiceMinutes, 0);
  // Curriculum workload estimates, not an empirical learning-rate model.
  const days = Math.max(28, Math.ceil(minutes / (budget * 5 / 7)));
  const last = state.lastAttemptAt ? new Date(state.lastAttemptAt) : now;
  const inactivity = Math.max(0, Math.floor((now.getTime() - last.getTime()) / 86400000) - 2);
  const target = new Date(now.getTime() + (days + inactivity) * 86400000).toISOString();
  return { ...(state.goal.goalId ? { goalId: state.goal.goalId } : {}), id: `forecast-${now.getTime()}-${state.forecasts.length}`, createdAt: now.toISOString(), originalTargetDate: state.forecasts.find(f => f.goalId === state.goal!.goalId)?.originalTargetDate ?? target, targetDate: target, budget, objective: budget === 2 ? next.objective : goalOutcome(state.goal), reason, provisional: true };
}
export function appendForecast(state: LearningState, reason: string, now = new Date()): LearningState {
  const forecast = generateForecast(state, reason, now);
  return forecast ? { ...state, forecasts: [...state.forecasts, forecast].slice(-100) } : state;
}
export function applyAttempt(state: LearningState, attempt: Attempt): LearningState {
  if (attempt.mode === 'intro') return state;
  if (state.evidence.some(e => e.attemptId === attempt.id)) return state;
  const taskGoal = getTask(attempt.taskId).goalId;
  const evidence: SkillEvidence[] = attempt.ratings.map(r => ({ ...r, ...(taskGoal ? { goalId: taskGoal } : {}), attemptId: attempt.id, promptKey: `${attempt.taskId}:${attempt.variant}`, localDate: attempt.localDate, at: attempt.at, coached: attempt.coached, calibrated: attempt.source === 'educator-calibrated' }));
  const day = attempt.localDate;
  const updated = { ...state, evidence: [...state.evidence, ...evidence], lastAttemptAt: attempt.at, practiceDays: attempt.mode === 'practice' || attempt.mode === 'weekly' ? [...new Set([...state.practiceDays, day])].slice(-400) : state.practiceDays };
  const demonstratedSkills = SKILLS.filter(s => skillStatus(updated, s).demonstrated);
  return { ...updated, evidence: updated.evidence.slice(-400), ...(state.goal?.goalId ? { demonstratedByGoal: { ...state.demonstratedByGoal, [state.goal.goalId]: demonstratedSkills } } : { demonstratedSkills }) };
}
export function completeDraft(state: LearningState, now = new Date()): LearningState {
  const mode = state.draft?.mode;
  if (mode === 'intro') return { ...state, introCompletedFor: [...new Set([...(state.introCompletedFor ?? []), state.draft!.goalId!])], draft: null };
  if (mode === 'practice' && state.draft?.stage !== 'attempt') state = { ...state, completedPracticeTasks: [...new Set([...(state.completedPracticeTasks ?? []), ...state.draft!.tasks.map(t => t.taskId)])] };
  const next = { ...state, screeningComplete: state.screeningComplete || mode === 'screening', assessmentComplete: state.assessmentComplete || mode === 'assessment' || mode === 'monthly', lastWeeklyAt: mode === 'weekly' ? now.toISOString() : state.lastWeeklyAt, lastMonthlyAt: mode === 'monthly' || mode === 'assessment' ? now.toISOString() : state.lastMonthlyAt, draft: null };
  return appendForecast(next, mode === 'screening' ? 'Initial screening: limited evidence; dates are provisional.' : 'Progress check updated your available evidence and practice requirements.', now);
}
export function dueChecks(state: LearningState, now = new Date()) {
  const baseline = state.forecasts[0]?.createdAt;
  const daysSince = (iso: string | null | undefined) => iso ? (now.getTime() - new Date(iso).getTime()) / 86400000 : 0;
  return { weekly: daysSince(state.lastWeeklyAt ?? baseline) >= 7, monthly: daysSince(state.lastMonthlyAt ?? baseline) >= 28 };
}
export function validateGoal(value: unknown) {
  const goal = value as LearningState['goal'];
  if (goal?.goalId && (!isGoalId(goal.goalId) || goal.context !== 'everyday' || goal.track !== GOALS[goal.goalId].track)) throw new Error('Choose a valid everyday goal.');
  if (!goal || !Object.keys(TRACKS).includes(goal.track) || ![2, 5, 10].includes(goal.budget) || !['13-15', '16-17', '18+'].includes(goal.ageBand) || !['new', 'some', 'returning'].includes(goal.experience) || typeof goal.goal !== 'string' || goal.goal.trim().length < 5 || goal.goal.length > 500 || !goal.consent?.processing || goal.consent.recording || goal.consent.saveRecordings) throw new Error('Check your goal, age, time budget, and processing consent. Recording is not enabled.');
  if (typeof goal.timezone !== 'string') throw new Error('Choose a valid time zone.');
  localDay(new Date(), goal.timezone);
  if (goal.eventDate && (!/^\d{4}-\d{2}-\d{2}$/.test(goal.eventDate) || !Number.isFinite(Date.parse(goal.eventDate)) || new Date(goal.eventDate).toISOString().slice(0, 10) !== goal.eventDate)) throw new Error('Enter a valid event date.');
  return { ...(goal.goalId ? { goalId: goal.goalId, context: 'everyday' as const, preferencesComplete: goal.preferencesComplete === true } : {}), track: goal.track, goal: goal.goal.trim(), experience: goal.experience, ageBand: goal.ageBand, budget: goal.budget, eventDate: goal.eventDate || '', timezone: goal.timezone, consent: { processing: true, recording: false, saveRecordings: false, at: new Date().toISOString(), notice: typeof goal.consent.notice === 'string' ? goal.consent.notice.slice(0, 4000) : '' } } as NonNullable<LearningState['goal']>;
}
export const assessedSkills = (state: LearningState) => SKILLS.filter(s => skillStatus(state, s).latest?.level != null);
