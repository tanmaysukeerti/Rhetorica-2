import { strict as assert } from 'node:assert';
import { once } from 'node:events';
import { test } from 'node:test';
import type { AddressInfo } from 'node:net';
import app from './app.ts';
import { DOCS_URL, fromFirestoreFields } from './userProfile.ts';
import { createDefaultProfile } from '../src/lib/profile.ts';

test('a signed-in learner can save and reload progress through the HTTP API', async (t) => {
  const realFetch = globalThis.fetch;
  const documents = new Map<string, Record<string, unknown>>();
  const uid = 'test-learner';
  const email = 'learner@example.test';
  const auth = { Authorization: 'Bearer fixture-token' };

  t.mock.method(globalThis, 'fetch', async (input: string, init?: RequestInit) => {
    const url = new URL(input);
    if (url.hostname === 'identitytoolkit.googleapis.com' && url.pathname === '/v1/accounts:lookup') {
      assert.deepEqual(JSON.parse(String(init?.body)), { idToken: 'fixture-token' });
      return Response.json({ users: [{ localId: uid, email, emailVerified: true }] });
    }
    assert.ok(input.startsWith(DOCS_URL), 'fixture must never reach a real provider');
    assert.equal(new Headers(init?.headers).get('Authorization'), auth.Authorization);
    const key = input.slice(DOCS_URL.length);
    if (key === ':runQuery' && init?.method === 'POST') {
      return Response.json([{ document: { fields: documents.get('/leaderboard/' + uid) } }]);
    }
    assert.ok(key === '/users/' + uid || key === '/leaderboard/' + uid);
    if (init?.method === 'PATCH') {
      const { fields } = JSON.parse(String(init.body));
      documents.set(key, fields);
      return Response.json({ fields });
    }
    const fields = documents.get(key);
    return fields ? Response.json({ fields }) : new Response(null, { status: 404 });
  });

  const listener = app.listen(0, '127.0.0.1');
  t.after(() => new Promise<void>((resolve, reject) => {
    listener.close((error) => error ? reject(error) : resolve());
    listener.closeAllConnections();
  }));
  await once(listener, 'listening');
  const origin = 'http://127.0.0.1:' + (listener.address() as AddressInfo).port;
  const request = (route: string, init?: RequestInit) => realFetch(origin + route, init);
  const profilePath = '/api/users/' + uid;

  const health = await request('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await health.json(), { status: 'ok' });
  const missing = await request('/api/not-a-real-route');
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: 'API route not found.' });
  assert.equal((await request(profilePath)).status, 401);
  assert.equal((await request('/api/users/another-learner', { headers: auth })).status, 403);
  assert.equal((await request(profilePath, { headers: auth })).status, 404);

  const profile = createDefaultProfile('Test Speaker', email);
  profile.stats.xp = 120;
  const save = await request(profilePath, {
    method: 'PUT',
    headers: { ...auth, 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  });
  assert.equal(save.status, 204, await save.text());
  const reload = await request(profilePath, { headers: auth });
  assert.equal(reload.status, 200);
  const restored = await reload.json();
  assert.equal(restored.stats.xp, 120);
  assert.equal(restored.email, email);
  const mirror = fromFirestoreFields(documents.get('/leaderboard/' + uid)!);
  assert.deepEqual(Object.keys(mirror).sort(), ['foxOutfit', 'rhetoric', 'streak', 'uid', 'username', 'xp']);
  const leaderboard = await request('/api/leaderboard', { headers: auth });
  assert.equal(leaderboard.status, 200);
  assert.deepEqual(await leaderboard.json(), [mirror]);
});
