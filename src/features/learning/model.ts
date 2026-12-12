export const SCHEMA_VERSION = 1;
export const RUBRIC_VERSION = 'pilot-2026-01';
export const TRACK_IDS = ['foundations', 'debate', 'mun', 'articulation'] as const;
export type TrackId = typeof TRACK_IDS[number];
export const SKILLS = ['reasoning', 'evidence', 'listening', 'rebuttal', 'comparison', 'organization', 'clarity', 'pacing', 'countryPosition', 'negotiation'] as const;
export type Skill = typeof SKILLS[number];
export type Level = 1 | 2 | 3 | 4;
export type Budget = 2 | 5 | 10;
export type Tier = 'free' | 'standard' | 'higher';
export type GoalId = 'find-words' | 'handle-pushback' | 'make-point-land' | 'take-floor';
export type Mode = 'intro' | 'screening' | 'assessment' | 'practice' | 'weekly' | 'monthly';
export interface LearnerGoal {
  goalId?: GoalId;
  context?: 'everyday';
  preferencesComplete?: boolean;
  track: TrackId;
  goal: string;
  experience: 'new' | 'some' | 'returning';
  ageBand: '13-15' | '16-17' | '18+';
  budget: Budget;
  eventDate: string;
  timezone: string;
  consent: { processing: boolean; recording: boolean; saveRecordings: boolean; at: string; notice?: string };
}
export interface Task {
  goalId?: GoalId;
  unit?: number;
  id: string;
  track: TrackId;
  title: string;
  skill: Skill;
  prerequisites: Skill[];
  objective: string;
  brief: string;
  prompts: [string, string, string];
  example: string;
  criteria: [string, string, string];
  practiceMinutes: number;
  reviewStatus: 'draft' | 'reviewed';
  responseType?: 'choice';
  choices?: string[];
  correctChoice?: string;
  choiceExplanation?: string;
}
export interface TaskRef { taskId: string; variant: number }
export interface Draft {
  schemaVersion?: 1;
  goalId?: GoalId;
  id: string;
  mode: Mode;
  tasks: TaskRef[];
  index: number;
  answers: Record<string, string>;
  startedAt: string;
  elapsedSeconds: number;
  stage: 'attempt' | 'retry' | 'transfer';
}
export interface SkillRating {
  skill: Skill;
  level: Level | null;
  confidence: 'low' | 'medium' | 'high';
  evidence: string;
  nextStep: string;
}
export interface Attempt {
  schemaVersion: 1;
  id: string;
  sessionId: string;
  taskId: string;
  variant: number;
  mode: Mode;
  response: string;
  coached: boolean;
  at: string;
  localDate: string;
  rubricVersion: string;
  ratings: SkillRating[];
  feedback: string;
  source: 'ai-provisional' | 'educator-calibrated' | 'preview' | 'objective-check' | 'guided-practice' | 'self-review';
}
export interface SkillEvidence extends SkillRating {
  goalId?: GoalId;
  attemptId: string;
  promptKey: string;
  localDate: string;
  at: string;
  coached: boolean;
  calibrated: boolean;
}
export interface Forecast {
  goalId?: GoalId;
  id: string;
  createdAt: string;
  originalTargetDate: string;
  targetDate: string;
  budget: Budget;
  objective: string;
  reason: string;
  provisional: true;
}
export interface LearningState {
  schemaVersion: 1;
  goal: LearnerGoal | null;
  evidence: SkillEvidence[];
  forecasts: Forecast[];
  screeningComplete: boolean;
  assessmentComplete: boolean;
  sampleSessionId: string | null;
  practiceDays: string[];
  lastWeeklyAt: string | null;
  lastMonthlyAt: string | null;
  lastAttemptAt: string | null;
  draft: Draft | null;
  deletionPending: boolean;
  demonstratedSkills: Skill[];
  introCompletedFor?: GoalId[];
  completedPracticeTasks?: string[];
  demonstratedByGoal?: Partial<Record<GoalId, Skill[]>>;
}
export interface Access {
  tier: Tier;
  pilot: boolean;
  adultOnly: boolean;
  purchasesEnabled: false;
  recordingEnabled: false;
  liveEnabled: false;
  liveAllowance: number;
  liveUsed: number;
  scoringCalibrated: boolean;
  preview: boolean;
  providerNotice: string;
}
export interface LearningSnapshot { state: LearningState; access: Access; attempts: Attempt[] }
export const emptyState = (): LearningState => ({ schemaVersion: 1, goal: null, evidence: [], forecasts: [], screeningComplete: false, assessmentComplete: false, sampleSessionId: null, practiceDays: [], lastWeeklyAt: null, lastMonthlyAt: null, lastAttemptAt: null, draft: null, deletionPending: false, demonstratedSkills: [] });
export const LEVEL_LABELS = ['Unassessed', 'Needs support', 'Demonstrates parts', 'Performs independently', 'Transfers to a new situation'];
export const SKILL_LABELS: Record<Skill, string> = { reasoning: 'Reasoning', evidence: 'Evidence judgment', listening: 'Listening & response', rebuttal: 'Rebuttal', comparison: 'Weighing arguments', organization: 'Organization', clarity: 'Spoken clarity', pacing: 'Pacing & pauses', countryPosition: 'Country position', negotiation: 'Negotiation' };
