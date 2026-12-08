import type { Question } from '../../content/schema.js';
import { isAccepted } from '../../utils/answers.js';

export function evaluate(question: Question, answer: string | number): boolean {
  return question.type === 'typing' ? typeof answer === 'string' && isAccepted(answer, question.acceptedAnswers) : typeof answer === 'number' && question.answer === answer;
}
export function correctAnswer(question: Question): string {
  return question.type === 'typing' ? question.acceptedAnswers[0]! : question.options[question.answer]!;
}
export function canAnswer(session: { status: string; phase: string; cursor: number }, cursor: number): boolean {
  return session.status === 'ACTIVE' && session.phase === 'QUESTION' && session.cursor === cursor;
}
