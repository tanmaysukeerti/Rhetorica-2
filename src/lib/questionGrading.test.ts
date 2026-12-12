import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { ProfileValidationError, validateAndCanonicalizeProfile } from '../../server/profileValidation.ts';
import type { LessonQuestion } from '../types.ts';
import { createDefaultProfile } from './profile.ts';
import { gradeQuestion, isQuestionAnswerComplete } from './questionGrading.ts';

const singleSelectQuestion: LessonQuestion = {
  id: 'single-1',
  type: 'poi_challenge',
  instruction: 'Choose the best cross-examination question.',
  prompt: 'The affirmative never identified who enforces its plan.',
  options: ['Who enforces the plan?', 'Why is debate fun?', 'Can you repeat the plan?'],
  correctAnswer: 'Who enforces the plan?',
  explanation: 'A precise enforcement question tests the plan mechanism.',
};

const multipleSelectQuestion: LessonQuestion = {
  id: 'multi-1',
  type: 'multiple_select',
  instruction: 'Select every complete disadvantage component.',
  prompt: 'Which items belong in the causal chain?',
  options: ['Uniqueness', 'Link', 'Internal link', 'Impact', 'Speaker points'],
  correctAnswer: ['Uniqueness', 'Link', 'Internal link', 'Impact'],
  explanation: 'A disadvantage needs a complete causal chain.',
};

const orderedQuestion: LessonQuestion = {
  id: 'ordered-1',
  type: 'rebuttal_builder',
  instruction: 'Build the extension.',
  prompt: 'Put the parts in order.',
  options: ['Label', 'Warrant', 'Impact'],
  correctAnswer: ['Label', 'Warrant', 'Impact'],
  explanation: 'A clear extension identifies, explains, then weighs the argument.',
};

function profileWithQuestion(question: unknown) {
  const profile = createDefaultProfile('Amigo', 'amigo@example.com');
  profile.stats.reviewQueue = [{
    moduleId: 'policy_mod1',
    question: question as LessonQuestion,
    dueAt: '2026-08-15T10:00:00.000Z',
    intervalDays: 1,
  }];
  return profile;
}

test('single-select grading includes poi_challenge', () => {
  assert.equal(isQuestionAnswerComplete(singleSelectQuestion, null), false);
  assert.equal(isQuestionAnswerComplete(singleSelectQuestion, 'Who enforces the plan?'), true);
  assert.equal(gradeQuestion(singleSelectQuestion, 'Who enforces the plan?'), true);
  assert.equal(gradeQuestion(singleSelectQuestion, 'Can you repeat the plan?'), false);
  assert.equal(gradeQuestion(singleSelectQuestion, ['Who enforces the plan?']), false);
});

test('multiple-select grading is order-independent but requires the exact set', () => {
  assert.equal(isQuestionAnswerComplete(multipleSelectQuestion, []), false);
  assert.equal(isQuestionAnswerComplete(multipleSelectQuestion, ['Link']), true);
  assert.equal(gradeQuestion(multipleSelectQuestion, ['Impact', 'Link', 'Uniqueness', 'Internal link']), true);
  assert.equal(gradeQuestion(multipleSelectQuestion, ['Uniqueness', 'Link', 'Impact']), false);
  assert.equal(gradeQuestion(multipleSelectQuestion, ['Uniqueness', 'Link', 'Internal link', 'Impact', 'Speaker points']), false);
  assert.equal(gradeQuestion(multipleSelectQuestion, ['Uniqueness', 'Link', 'Internal link', 'Impact', 'Impact']), false);
});

test('ordered grading requires the exact sequence', () => {
  assert.equal(gradeQuestion(orderedQuestion, ['Label', 'Warrant', 'Impact']), true);
  assert.equal(gradeQuestion(orderedQuestion, ['Warrant', 'Label', 'Impact']), false);
  assert.equal(gradeQuestion(orderedQuestion, []), false);
});

test('profile validation enforces answer shape and option membership by question type', () => {
  const valid = validateAndCanonicalizeProfile(
    profileWithQuestion(multipleSelectQuestion),
    'real-user@example.com',
  );
  assert.deepEqual(valid.stats.reviewQueue[0].question.correctAnswer, multipleSelectQuestion.correctAnswer);

  assert.throws(
    () => validateAndCanonicalizeProfile(profileWithQuestion({
      ...singleSelectQuestion,
      correctAnswer: ['Who enforces the plan?'],
    }), 'amigo@example.com'),
    ProfileValidationError,
  );

  assert.throws(
    () => validateAndCanonicalizeProfile(profileWithQuestion({
      ...multipleSelectQuestion,
      correctAnswer: 'Uniqueness',
    }), 'amigo@example.com'),
    ProfileValidationError,
  );

  assert.throws(
    () => validateAndCanonicalizeProfile(profileWithQuestion({
      ...multipleSelectQuestion,
      correctAnswer: ['Uniqueness', 'Link', 'Internal link', 'Impact', 'Not an option'],
    }), 'amigo@example.com'),
    ProfileValidationError,
  );
});
