import type { LearningSnapshot, Task } from './model.ts';
import { getTask } from './curriculum.ts';
import { goalName } from './goals.ts';

const WEEK_MS = 7 * 86_400_000;

export function buildPlanWeeks({ state, attempts }: LearningSnapshot, next: Task, now = new Date()) {
  const goal = state.goal!;
  const today = now.getTime();
  const forecasts = state.forecasts.filter(f => f.goalId === goal.goalId && Number.isFinite(Date.parse(f.createdAt)));
  const start = forecasts.filter(f => f.reason.startsWith('Initial screening:')).at(-1) ?? forecasts[0];
  const origin = start ? Math.min(Date.parse(start.createdAt), today) : today;
  const current = Math.min(3, Math.floor((today - origin) / WEEK_MS));

  function recordedCheck(mode: 'weekly' | 'monthly', timestamp: string | null) {
    const time = Date.parse(timestamp ?? '');
    if (!(time >= origin && time <= today)) return -1;
    // The summary only keeps the latest completion of each kind. Match it to
    // its submitted work rather than treating dates or attempts as completion.
    const submission = attempts.filter(a => (mode === 'weekly' ? a.mode === 'weekly' : a.mode === 'monthly' || a.mode === 'assessment') && Date.parse(a.at) <= time)
      .reduce<(typeof attempts)[number] | undefined>((latest, a) => !latest || a.at >= latest.at ? a : latest, undefined);
    if (!submission || submission.mode !== mode || Date.parse(submission.at) < origin) return -1;
    try {
      const task = getTask(submission.taskId);
      if (goal.goalId ? task.goalId !== goal.goalId : !!task.goalId) return -1;
    } catch {
      return -1; // A retired task cannot verify the goal for this check-in.
    }
    const index = Math.floor((time - origin) / WEEK_MS) - 1;
    return mode === 'monthly' ? (index === 3 ? 3 : -1) : (index >= 0 && index < 3 ? index : -1);
  }
  const weekly = recordedCheck('weekly', state.lastWeeklyAt);
  const monthly = recordedCheck('monthly', state.lastMonthlyAt);
  const content = [
    ['Build your next missing skill', next.objective, 'Try the same skill on a fresh prompt without looking at the worked example.'],
    ['Apply it in a conversation', `Respond to a ${goalName(goal)} situation and improve one part of your answer.`, 'Try a new conversation prompt and explain one choice you made in your response.'],
    ['Try an unfamiliar situation', 'Practice the same skill in a new situation. Revisit the prerequisite if you get stuck.', 'Use the skill on a new prompt without a worked example.'],
    ['Check what you can do alone', 'Complete fresh tasks and review the evidence before setting the next month’s targets.', 'Compare a fresh response with an earlier attempt and choose what to work on next.'],
  ];
  return content.map(([title, practice, checkIn], index) => ({
    title, practice, checkIn,
    date: new Date(origin + (index + 1) * WEEK_MS).toISOString(),
    duration: index === 3 ? 'Four-week review · 10–15 minutes, splittable' : 'Weekly check-in · About 5 minutes',
    status: (!state.screeningComplete ? 'Preview' : index === weekly || index === monthly ? 'Check-in complete' : index === current ? 'You’re here' : index < current ? 'Earlier week' : 'Coming up'),
    current: state.screeningComplete && index === current,
    completed: state.screeningComplete && (index === weekly || index === monthly),
  }));
}
