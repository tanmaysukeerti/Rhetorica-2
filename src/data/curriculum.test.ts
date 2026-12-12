import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import type { LessonModule } from '../types.ts';
import {
  BOSS_FINISHER_REQUIRED,
  BOSS_FINISHER_START_INDEX,
  BOSS_PASSING_SCORE,
  BOSS_QUESTIONS,
  isBossVictory,
} from './bossFight.ts';
import { PLACEMENT_QUESTIONS, scoreToLevel } from './placementQuiz.ts';
import { POLICY_BEGINNER_MODULES } from './policyBeginner.ts';
import { POLICY_INTERMEDIATE_MODULES } from './policyIntermediate.ts';
import {
  DAILY_CHALLENGE_DRILL,
  FALLACY_FINDER_DRILL,
  REBUTTAL_BUILDER_DRILL,
  RULES_TRIVIA_DRILL,
} from './practiceDrills.ts';

const curriculum = [...POLICY_BEGINNER_MODULES, ...POLICY_INTERMEDIATE_MODULES];
const practice = [
  REBUTTAL_BUILDER_DRILL,
  FALLACY_FINDER_DRILL,
  RULES_TRIVIA_DRILL,
  DAILY_CHALLENGE_DRILL,
];

function assertQuestionContract(modules: LessonModule[]) {
  const questionIds = new Set<string>();
  for (const module of modules) {
    assert.ok(module.questions.length > 0, `${module.id} has no questions`);
    for (const question of module.questions) {
      assert.equal(questionIds.has(question.id), false, `duplicate question id: ${question.id}`);
      questionIds.add(question.id);
      assert.ok(question.options.length >= 3, `${question.id} needs at least three options`);
      assert.equal(new Set(question.options).size, question.options.length, `${question.id} has duplicate options`);

      if (typeof question.correctAnswer === 'string') {
        assert.ok(question.options.includes(question.correctAnswer), `${question.id} answer is not an option`);
        continue;
      }

      assert.ok(question.correctAnswer.length >= 2, `${question.id} needs at least two correct blocks`);
      assert.equal(new Set(question.correctAnswer).size, question.correctAnswer.length, `${question.id} repeats a correct block`);
      for (const answer of question.correctAnswer) {
        assert.ok(question.options.includes(answer), `${question.id} answer is not an option`);
      }
      if (question.type === 'multiple_select') {
        assert.ok(question.options.length > question.correctAnswer.length, `${question.id} needs a distractor`);
      }
    }
  }
}

test('Policy syllabus has complete observable module contracts', () => {
  assert.equal(POLICY_BEGINNER_MODULES.length, 7);
  assert.equal(POLICY_INTERMEDIATE_MODULES.length, 6);
  assert.equal(curriculum.reduce((total, module) => total + module.questions.length, 0), 104);

  const moduleIds = curriculum.map((module) => module.id);
  assert.equal(new Set(moduleIds).size, moduleIds.length);
  for (const module of curriculum) {
    assert.equal(module.questions.length, 8, `${module.id} should contain eight tasks`);
    assert.ok((module.learningObjectives?.length ?? 0) >= 3, `${module.id} needs observable outcomes`);
    assert.ok((module.estimatedMinutes ?? 0) >= 10, `${module.id} needs an honest duration`);
    assert.ok(module.assessment?.trim(), `${module.id} needs an exit assessment`);
    assert.ok(module.questions.some((question) => question.context), `${module.id} needs explicit teaching`);
    assert.ok(
      module.questions.some((question) => question.type !== 'multiple_choice' && question.type !== 'fallacy_match'),
      `${module.id} needs an applied interaction`,
    );
  }

  assertQuestionContract([...curriculum, ...practice]);
});

test('placement is Policy-specific, internally valid, and never routes to unreleased Advanced', () => {
  assert.equal(PLACEMENT_QUESTIONS.length, 8);
  assert.equal(new Set(PLACEMENT_QUESTIONS.map((question) => question.id)).size, PLACEMENT_QUESTIONS.length);
  for (const question of PLACEMENT_QUESTIONS) {
    assert.ok(question.options.includes(question.correctAnswer));
  }

  assert.equal(scoreToLevel(-20), 'beginner');
  assert.equal(scoreToLevel(5), 'beginner');
  assert.equal(scoreToLevel(6), 'intermediate');
  assert.equal(scoreToLevel(99), 'intermediate');
});

test('graduation requires overall competence and two of three finisher decisions', () => {
  assert.equal(BOSS_QUESTIONS.length, 10);
  assert.equal(BOSS_PASSING_SCORE, 7);
  assert.equal(BOSS_QUESTIONS.length - BOSS_FINISHER_START_INDEX, 3);
  assert.equal(BOSS_FINISHER_REQUIRED, 2);

  assert.equal(isBossVictory(Array(10).fill(false)), false);
  assert.equal(isBossVictory([true, true, true, true, true, true, false, true, false, false]), false);
  assert.equal(isBossVictory([true, true, true, true, true, false, false, true, true, false]), true);
  assert.equal(isBossVictory([true, true, true]), false);
});
