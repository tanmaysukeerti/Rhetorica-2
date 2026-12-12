import type { UserProfile } from '../src/types.ts';
import { validateAndCanonicalizeProfile } from './profileValidation.ts';

const PROJECT_ID = 'planar-domain-0n50x';
const DATABASE_ID = 'ai-studio-rhetorica-16f0b792-500a-4bc8-911a-51f1322ec8e4';
export const DOCS_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents`;

// Encodes a plain JS value into Firestore REST API's typed "Value" wire format.
function toFirestoreValue(value: unknown): unknown {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') return { integerValue: String(Math.trunc(value)) };
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(toFirestoreValue) } };
  }
  if (typeof value === 'object') {
    return { mapValue: { fields: toFirestoreFields(value as Record<string, unknown>) } };
  }
  throw new Error(`Unsupported value type for Firestore encoding: ${typeof value}`);
}

export function toFirestoreFields(obj: object): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    fields[key] = toFirestoreValue(value);
  }
  return fields;
}

// Decodes Firestore REST API's typed "Value" wire format back into a plain JS value.
function fromFirestoreValue(value: any): unknown {
  if ('stringValue' in value) return value.stringValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('nullValue' in value) return null;
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(fromFirestoreValue);
  if ('mapValue' in value) return fromFirestoreFields(value.mapValue.fields || {});
  return null;
}

export function fromFirestoreFields(fields: Record<string, any>): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    obj[key] = fromFirestoreValue(value);
  }
  return obj;
}

export class FirestoreRequestError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export interface LeaderboardEntry {
  uid: string;
  username: string;
  xp: number;
  streak: number;
  rhetoric: number;
  foxOutfit: string;
}

export async function getUserProfile(idToken: string, uid: string, trustedEmail: string): Promise<UserProfile | null> {
  const res = await fetch(`${DOCS_URL}/users/${uid}`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    throw new FirestoreRequestError(res.status, `Firestore GET failed: ${await res.text()}`);
  }

  const doc = await res.json();
  const profile = fromFirestoreFields(doc.fields || {}) as unknown as UserProfile;
  return { ...profile, email: trustedEmail };
}

export async function saveUserProfile(idToken: string, uid: string, profile: unknown, trustedEmail: string): Promise<void> {
  const adjusted = validateAndCanonicalizeProfile(profile, trustedEmail);

  // PATCH with no updateMask fully replaces the document, which matches how
  // the app always writes a complete profile object (never a partial one).
  const res = await fetch(`${DOCS_URL}/users/${uid}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ fields: toFirestoreFields(adjusted) }),
  });

  if (!res.ok) {
    throw new FirestoreRequestError(res.status, `Firestore PATCH failed: ${await res.text()}`);
  }

  await saveLeaderboardEntry(idToken, uid, adjusted);
}

// Mirrors only the public-safe subset of a profile into a separate
// /leaderboard/{uid} collection, so the leaderboard's `list` query never
// exposes private fields (email, hearts, etc.) that a real /users list would.
async function saveLeaderboardEntry(idToken: string, uid: string, profile: UserProfile): Promise<void> {
  const entry: LeaderboardEntry = {
    uid,
    username: profile.username,
    xp: profile.stats.xp,
    streak: profile.stats.streak,
    rhetoric: profile.stats.rhetoric ?? 0,
    foxOutfit: profile.stats.foxOutfit,
  };

  const res = await fetch(`${DOCS_URL}/leaderboard/${uid}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ fields: toFirestoreFields(entry) }),
  });

  if (!res.ok) {
    throw new FirestoreRequestError(res.status, `Firestore leaderboard PATCH failed: ${await res.text()}`);
  }
}

export async function getLeaderboard(idToken: string, limit = 20): Promise<LeaderboardEntry[]> {
  const res = await fetch(`${DOCS_URL}:runQuery`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'leaderboard' }],
        orderBy: [{ field: { fieldPath: 'xp' }, direction: 'DESCENDING' }],
        limit,
      },
    }),
  });

  if (!res.ok) {
    throw new FirestoreRequestError(res.status, `Firestore leaderboard query failed: ${await res.text()}`);
  }

  const results: { document?: { fields: Record<string, any> } }[] = await res.json();
  return results
    .filter((r) => r.document)
    .map((r) => {
      const entry = fromFirestoreFields(r.document!.fields || {}) as unknown as LeaderboardEntry;
      // Entries mirrored before the rhetoric stat existed have no such field.
      return { ...entry, rhetoric: entry.rhetoric ?? 0 };
    });
}
