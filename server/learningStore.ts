import { createSign } from 'node:crypto';
import { DOCS_URL, fromFirestoreFields, toFirestoreFields } from './userProfile.ts';

let cachedToken: { token: string; expires: number } | null = null;
async function adminToken(): Promise<string> {
  if (cachedToken && cachedToken.expires > Date.now() + 60000) return cachedToken.token;
  if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON) throw new Error('Learning storage is not configured.');
  const service = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  const issued = Math.floor(Date.now() / 1000);
  const encode = (v: unknown) => Buffer.from(JSON.stringify(v)).toString('base64url');
  const jwt = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iss: service.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: issued, exp: issued + 3600 })}`;
  const signature = createSign('RSA-SHA256').update(jwt).sign(service.private_key, 'base64url');
  const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${jwt}.${signature}` }), signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error('Learning storage authentication unavailable.');
  const result = await response.json();
  if (typeof result.access_token !== 'string') throw new Error('Learning storage authentication unavailable.');
  cachedToken = { token: result.access_token, expires: Date.now() + Number(result.expires_in) * 1000 };
  return cachedToken.token;
}
export class StoreConflict extends Error {}
export async function firestoreRequest(path: string, options: RequestInit = {}) {
  const token = await adminToken();
  return fetch(`${DOCS_URL}${path}`, { ...options, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options.headers }, signal: AbortSignal.timeout(12000) });
}
export async function readRecord<T>(path: string): Promise<{ data: T; updateTime: string } | null> {
  const response = await firestoreRequest(`/${path}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('Learning records could not be loaded.');
  const doc = await response.json();
  return { data: fromFirestoreFields(doc.fields ?? {}) as T, updateTime: doc.updateTime };
}
export async function commitRecords(writes: Array<{ path: string; data?: object; updateTime?: string; create?: boolean; remove?: boolean }>) {
  const response = await firestoreRequest(':commit', { method: 'POST', body: JSON.stringify({ writes: writes.map(w => ({
    ...(w.remove ? { delete: `${DOCS_URL.slice('https://firestore.googleapis.com/v1/'.length)}/${w.path}` } : { update: { name: `${DOCS_URL.slice('https://firestore.googleapis.com/v1/'.length)}/${w.path}`, fields: toFirestoreFields(w.data!) } }),
    ...(w.create ? { currentDocument: { exists: false } } : w.updateTime ? { currentDocument: { updateTime: w.updateTime } } : {}),
  })) }) });
  if (response.status === 409 || response.status === 412 || response.status === 400 && (await response.clone().text()).includes('FAILED_PRECONDITION')) throw new StoreConflict('Progress changed in another tab. Reload and try again.');
  if (!response.ok) throw new Error('Learning records could not be saved.');
}
export async function listRecords<T>(path: string): Promise<Array<{ id: string; data: T }>> {
  const result: Array<{ id: string; data: T }> = [];
  let pageToken = '';
  do {
    const response = await firestoreRequest(`/${path}?pageSize=100${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`);
    if (!response.ok) throw new Error('Learning history could not be loaded.');
    const body = await response.json();
    for (const doc of body.documents ?? []) result.push({ id: doc.name.split('/').at(-1), data: fromFirestoreFields(doc.fields ?? {}) as T });
    pageToken = body.nextPageToken ?? '';
  } while (pageToken);
  return result;
}
