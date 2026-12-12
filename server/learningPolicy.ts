import type { Access, LearningState, Mode } from '../src/features/learning/model.ts';

export function pilotAllowed(identity: { email: string; emailVerified: boolean }, config: Record<string, string | undefined> = process.env): boolean {
  const invited = (config.LEARNING_PILOT_EMAILS ?? '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  return config.LEARNING_PILOT_ENABLED === 'true' && config.LEARNING_PRIVACY_APPROVED === 'true' && !!config.LEARNING_PROVIDER_NOTICE?.trim() && identity.emailVerified && invited.includes(identity.email.toLowerCase());
}

export function accessFromRecord(record: Record<string, unknown> | null, pilot: boolean): Access {
  const tier = record?.tier === 'standard' || record?.tier === 'higher' ? record.tier : 'free';
  const valid = !record?.expiresAt || typeof record.expiresAt === 'string' && Date.parse(record.expiresAt) > Date.now();
  return { tier: valid ? tier : 'free', pilot, adultOnly: true, purchasesEnabled: false, recordingEnabled: false, liveEnabled: false, liveAllowance: Math.max(0, Math.min(30, Number(process.env.LEARNING_LIVE_ALLOWANCE) || 0)), liveUsed: Math.max(0, Number(record?.liveUsed) || 0), scoringCalibrated: false, preview: false, providerNotice: process.env.LEARNING_PROVIDER_NOTICE ?? '' };
}
export function assertSessionAccess(state: LearningState, access: Access, mode: Mode) {
  if (!state.goal) throw new Error('Choose a learning goal first.');
  if (access.adultOnly && state.goal.ageBand !== '18+') throw new Error('The controlled pilot currently accepts adults only. Teen access awaits privacy review.');
  if (mode === 'intro') {
    if (!state.goal.goalId) throw new Error('Choose an everyday goal first.');
    if ((state.introCompletedFor ?? []).includes(state.goal.goalId)) throw new Error('Your opening challenge is already complete.');
    return;
  }
  if (state.goal.goalId && !(state.introCompletedFor ?? []).includes(state.goal.goalId)) throw new Error('Complete the opening challenge first.');
  if (state.goal.goalId && !state.goal.preferencesComplete) throw new Error('Choose your daily commitment before the diagnostic.');
  if (mode === 'screening') {
    if (state.screeningComplete) throw new Error('Your screening is already complete.');
    return;
  }
  if (!state.screeningComplete) throw new Error('Complete your screening first.');
  const resumingSample = mode === 'practice' && state.draft?.id === state.sampleSessionId;
  if (access.tier === 'free' && (mode !== 'practice' || state.sampleSessionId && !resumingSample)) throw new Error('Your free access includes one complete sample session. Full assessment and continued practice require an assigned paid-plan entitlement. Purchases are not enabled.');
}
