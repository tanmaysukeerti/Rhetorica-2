import type { NextFunction, Request, Response } from 'express';

declare global {
  namespace Express {
    interface Request {
      idToken?: string;
      firebaseIdentity?: {
        uid: string;
        email: string;
        emailVerified: boolean;
      };
    }
  }
}

const FIREBASE_WEB_API_KEY = process.env.FIREBASE_WEB_API_KEY || 'AIzaSyAV3xoQHCf8cEI2KXDTrGh09ileE4dLIT4';
const MAX_TOKEN_LENGTH = 8_192;

interface AccountsLookupResponse {
  users?: Array<{
    localId?: string;
    email?: string;
    emailVerified?: boolean;
    disabled?: boolean;
  }>;
}

// Verifies the Firebase ID token against the project's Auth REST endpoint.
// Firestore rules remain defense-in-depth, while non-Firestore routes such as
// the Gemini boss judge now receive the same real authentication boundary.
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or malformed Authorization header.' });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > MAX_TOKEN_LENGTH) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  try {
    const lookup = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(8_000),
      },
    );

    if (!lookup.ok) {
      res.status(401).json({ error: 'Invalid or expired authentication token.' });
      return;
    }

    const data = await lookup.json() as AccountsLookupResponse;
    const account = data.users?.[0];
    if (!account?.localId || account.disabled) {
      res.status(401).json({ error: 'Authenticated account is unavailable.' });
      return;
    }

    req.idToken = idToken;
    req.firebaseIdentity = {
      uid: account.localId,
      email: account.email ?? '',
      emailVerified: account.emailVerified ?? false,
    };
    next();
  } catch (error) {
    console.error('Firebase token verification failed:', error);
    res.status(503).json({ error: 'Authentication service is temporarily unavailable.' });
  }
}
