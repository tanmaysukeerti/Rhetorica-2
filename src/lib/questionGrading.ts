import type {
  LessonQuestion,
  MultipleSelectQuestion,
  OrderedQuestion,
  SingleSelectQuestion,
} from '../types.ts';

export type QuestionAnswer = string | readonly string[] | null | undefined;

export function isSingleSelectQuestion(question: LessonQuestion): question is SingleSelectQuestion {
  return question.type === 'multiple_choice'
    || question.type === 'fallacy_match'
    || question.type === 'poi_challenge';
}

export function isMultipleSelectQuestion(question: LessonQuestion): question is MultipleSelectQuestion {
  return question.type === 'multiple_select';
}

export function isOrderedQuestion(question: LessonQuestion): question is OrderedQuestion {
  return question.type === 'rebuttal_builder' || question.type === 'stakeholder_sort';
}

function isNonEmptyStringArray(value: QuestionAnswer): value is readonly string[] {
  return Array.isArray(value)
    && value.length > 0
    && value.every((item) => typeof item === 'string' && item.length > 0);
}

/** Whether the learner has supplied enough input to enable the Check button. */
export function isQuestionAnswerComplete(question: LessonQuestion, answer: QuestionAnswer): boolean {
  if (isSingleSelectQuestion(question)) {
    return typeof answer === 'string' && answer.length > 0;
  }

  return isNonEmptyStringArray(answer);
}

/** Grades supported question types without mutating the question or learner answer. */
export function gradeQuestion(question: LessonQuestion, answer: QuestionAnswer): boolean {
  if (!isQuestionAnswerComplete(question, answer)) return false;

  if (isSingleSelectQuestion(question)) {
    return answer === question.correctAnswer;
  }

  if (!Array.isArray(answer) || answer.length !== question.correctAnswer.length) return false;

  if (isMultipleSelectQuestion(question)) {
    const selected = new Set(answer);
    return selected.size === answer.length
      && question.correctAnswer.every((option) => selected.has(option));
  }

  return isOrderedQuestion(question)
    && answer.every((option, index) => option === question.correctAnswer[index]);
}
