import { UserProfile } from '../types';

export async function getUserProfile(idToken: string, uid: string): Promise<UserProfile | null> {
  const res = await fetch(`/api/users/${uid}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Failed to fetch user profile (${res.status}).`);
  return res.json();
}

export async function saveUserProfile(idToken: string, uid: string, profile: UserProfile): Promise<void> {
  const res = await fetch(`/api/users/${uid}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(profile),
  });
  if (!res.ok) throw new Error(`Failed to save user profile (${res.status}).`);
}

export interface LeaderboardApiEntry {
  uid: string;
  username: string;
  xp: number;
  streak: number;
  rhetoric: number;
  foxOutfit: string;
}

export async function getLeaderboard(idToken: string): Promise<LeaderboardApiEntry[]> {
  const res = await fetch('/api/leaderboard', {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok) throw new Error(`Failed to fetch leaderboard (${res.status}).`);
  return res.json();
}
