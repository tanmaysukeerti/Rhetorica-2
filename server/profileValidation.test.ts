import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { POLICY_BEGINNER_MODULES } from '../src/data/policyBeginner.ts';
import { createDefaultProfile } from '../src/lib/profile.ts';
import { ProfileValidationError, validateAndCanonicalizeProfile } from './profileValidation.ts';

test('profile validation replaces client email with authenticated identity', () => {
  const profile = createDefaultProfile('Amigo', 'forged-admin@example.com');
  profile.stats.reviewQueue = [{
    moduleId: 'policy_mod1',
    question: POLICY_BEGINNER_MODULES[0].questions[0],
    dueAt: new Date('2026-08-15T10:00:00.000Z').toISOString(),
    intervalDays: 1,
  }];
  profile.stats.moduleMastery.policy_mod1 = {
    bestAccuracy: 100,
    lastAccuracy: 80,
    attempts: 2,
    lastAttemptAt: new Date('2026-08-14T10:00:00.000Z').toISOString(),
  };

  const validated = validateAndCanonicalizeProfile(profile, 'real-user@example.com');
  assert.equal(validated.email, 'real-user@example.com');
  assert.equal(validated.stats.hearts, 5);
  assert.equal(validated.stats.reviewQueue.length, 1);
  assert.equal(validated.stats.moduleMastery.policy_mod1.bestAccuracy, 100);
});

test('profile validation rejects privilege-shaped values and unknown fields', () => {
  const invalidHearts = createDefaultProfile('Amigo', 'amigo@example.com');
  invalidHearts.stats.hearts = 9999;
  assert.throws(
    () => validateAndCanonicalizeProfile(invalidHearts, 'amigo@example.com'),
    ProfileValidationError,
  );

  const unknown = { ...createDefaultProfile('Amigo', 'amigo@example.com'), role: 'admin' };
  assert.throws(
    () => validateAndCanonicalizeProfile(unknown, 'amigo@example.com'),
    ProfileValidationError,
  );

  const invalidMastery = createDefaultProfile('Amigo', 'amigo@example.com');
  invalidMastery.stats.moduleMastery.policy_mod1 = {
    bestAccuracy: 101,
    lastAccuracy: 80,
    attempts: 1,
    lastAttemptAt: new Date().toISOString(),
  };
  assert.throws(
    () => validateAndCanonicalizeProfile(invalidMastery, 'amigo@example.com'),
    ProfileValidationError,
  );
});
