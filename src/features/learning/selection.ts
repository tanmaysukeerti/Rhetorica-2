import { isGoalId } from './goals.ts';
import type { GoalId } from './model.ts';
const KEY = 'rhetorica_selected_goal_v1';
type SelectionStorage = Pick<Storage, 'getItem' | 'setItem'>;
export function saveGoalSelection(goalId: GoalId, storage: SelectionStorage = sessionStorage) {
  if (!isGoalId(goalId)) throw new Error('Choose one of the available speaking goals.');
  storage.setItem(KEY, goalId);
}
export function loadGoalSelection(storage: SelectionStorage = sessionStorage): GoalId | null {
  try { const value = storage.getItem(KEY); return isGoalId(value) ? value : null; } catch { return null; }
}
export function clearGoalSelection(storage: Pick<Storage, 'removeItem'> = sessionStorage) { storage.removeItem(KEY); }
