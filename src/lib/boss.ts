import { auth } from './firebase';

export interface BossJudgement {
  available: boolean;
  score?: number;
  feedback?: string;
  win?: boolean;
}

// Asks the server to have Gemini judge the player's typed rebuttal. Returns
// { available: false } whenever the AI is unusable (no token, no key, network
// error, etc.) so the caller can fall back to the multiple-choice finisher.
export async function getBossJudgement(claim: string, argument: string): Promise<BossJudgement> {
  try {
    const idToken = await auth.currentUser?.getIdToken();
    if (!idToken) return { available: false };

    const res = await fetch('/api/boss/judge', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ claim, argument }),
    });

    if (!res.ok) return { available: false };
    return await res.json();
  } catch {
    return { available: false };
  }
}
