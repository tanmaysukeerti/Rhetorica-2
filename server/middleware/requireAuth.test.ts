import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { NextFunction, Request, Response } from 'express';
import { requireAuth } from './requireAuth.ts';

function makeResponse() {
  const record: { status?: number; body?: unknown } = {};
  const response = {
    status(code: number) {
      record.status = code;
      return response;
    },
    json(body: unknown) {
      record.body = body;
      return response;
    },
  } as unknown as Response;
  return { response, record };
}

test('authentication rejects missing and invalid bearer tokens', async () => {
  const missing = makeResponse();
  let nextCalled = false;
  await requireAuth(
    { headers: {} } as Request,
    missing.response,
    (() => { nextCalled = true; }) as NextFunction,
  );
  assert.equal(missing.record.status, 401);
  assert.equal(nextCalled, false);

  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new globalThis.Response('{}', { status: 400 });
  try {
    const invalid = makeResponse();
    await requireAuth(
      { headers: { authorization: 'Bearer forged-token' } } as Request,
      invalid.response,
      (() => { nextCalled = true; }) as NextFunction,
    );
    assert.equal(invalid.record.status, 401);
    assert.equal(nextCalled, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('authentication exposes only identity returned by Firebase', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new globalThis.Response(JSON.stringify({
    users: [{
      localId: 'trusted-uid',
      email: 'trusted@example.com',
      emailVerified: true,
    }],
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });

  try {
    const { response, record } = makeResponse();
    const request = { headers: { authorization: 'Bearer real-token' } } as Request;
    let nextCalled = false;
    await requireAuth(request, response, (() => { nextCalled = true; }) as NextFunction);

    assert.equal(record.status, undefined);
    assert.equal(nextCalled, true);
    assert.equal(request.idToken, 'real-token');
    assert.deepEqual(request.firebaseIdentity, {
      uid: 'trusted-uid',
      email: 'trusted@example.com',
      emailVerified: true,
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
