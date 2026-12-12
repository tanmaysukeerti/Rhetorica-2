import type { UserProfile } from '../types.ts';
import { createDefaultProfile, migrateProfile } from './profile.ts';

const DEVELOPER_PROFILE_KEY = 'rhetorica_developer_profile';

export const isLoopback = (hostname: string): boolean => hostname === 'localhost' || hostname === '127.0.0.1';

export function canUseBrowserPreview({ signedIn, developerSession, hostname, localOverride = false }: {
  signedIn: boolean; developerSession: boolean; hostname: string; localOverride?: boolean;
}): boolean {
  const local = isLoopback(hostname);
  return local && localOverride || !signedIn && (local || developerSession);
}

export function createDeveloperProfile(): UserProfile {
  const profile = createDefaultProfile('Preview Tester', 'preview-tester@local.invalid');
  return {
    ...profile,
    stats: {
      ...profile.stats,
      onboardingCompleted: true,
    },
  };
}

export function loadDeveloperProfile(): UserProfile | null {
  try {
    const saved = localStorage.getItem(DEVELOPER_PROFILE_KEY);
    return saved ? migrateProfile(JSON.parse(saved) as UserProfile) : null;
  } catch {
    localStorage.removeItem(DEVELOPER_PROFILE_KEY);
    return null;
  }
}

export function saveDeveloperProfile(profile: UserProfile): void {
  localStorage.setItem(DEVELOPER_PROFILE_KEY, JSON.stringify(profile));
}

export function clearDeveloperProfile(): void {
  localStorage.removeItem(DEVELOPER_PROFILE_KEY);
}
