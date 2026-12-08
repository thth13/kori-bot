import { describe, expect, it } from 'vitest';
import { normalizeAnswer, isAccepted } from '../src/utils/answers.js';
import { nextOnboardingStep } from '../src/modules/onboarding/service.js';
import { advanceStreak, visibleStreak, accuracy } from '../src/modules/gamification/rules.js';
import { scheduleReview } from '../src/modules/vocabulary/scheduling.js';
import { remainingQuota } from '../src/modules/ai/service.js';
import { isAdmin, retention } from '../src/modules/analytics/calculations.js';
import { dayKey, reminderIsDue } from '../src/utils/time.js';
import { entitlements } from '../src/modules/subscriptions/service.js';
import { readConfig } from '../src/config/env.js';
import { validateContent, lessons, exams } from '../src/content/catalog.js';
import { evaluate } from '../src/modules/exercises/engine.js';

describe('answer normalization', () => {
  it('normalizes decomposed Hangul and Unicode spaces', () => expect(isAccepted(`  ${'안녕하세요'.normalize('NFD')}  `, ['안녕하세요'])).toBe(true));
  it('collapses repeated whitespace without discarding word boundaries', () => {
    expect(normalizeAnswer('저는　 학생입니다')).toBe('저는 학생입니다');
    expect(isAccepted('저는학생입니다', ['저는 학생입니다'])).toBe(false);
  });
  it('accepts only explicitly authored equivalents', () => {
    expect(isAccepted('안녕하세요!', ['안녕하세요', '안녕하세요!'])).toBe(true);
    expect(isAccepted('안녕하새요', ['안녕하세요'])).toBe(false);
    expect(isAccepted('감사합니다!!!', ['감사합니다'])).toBe(false);
  });
});
it('onboarding advances only through valid choices', () => {
  expect(nextOnboardingStep(0, 'goal', 'work')).toBe(1);
  expect(nextOnboardingStep(1, 'level', 'hangul')).toBe(2);
  expect(nextOnboardingStep(2, 'minutes', '10')).toBe(3);
  expect(nextOnboardingStep(0, 'minutes', '10')).toBeNull();
  expect(nextOnboardingStep(0, 'goal', 'unknown')).toBeNull();
});
describe('streak and calendar days', () => {
  const previous = { streak: 4, longestStreak: 8, lastLearningDay: '2026-10-21' };
  it('increments once on adjacent local days', () => {
    const next = advanceStreak(previous, '2026-10-22');
    expect(next.streak).toBe(5);
    expect(advanceStreak(next, '2026-10-22')).toEqual(next);
  });
  it('resets after missed days and ignores backwards clock changes', () => {
    expect(advanceStreak(previous, '2026-10-23').streak).toBe(1);
    expect(advanceStreak(previous, '2026-10-20')).toEqual(previous);
    expect(visibleStreak(4, '2026-10-20', '2026-10-22')).toBe(0);
  });
  it('uses Jakarta midnight independently of UTC', () => expect(dayKey(new Date('2026-10-21T17:00:00Z'), 'Asia/Jakarta')).toBe('2026-10-22'));
});
it('schedules intervals and resets incorrect answers', () => {
  const now = new Date('2026-10-22T03:00:00Z');
  expect([0, 1, 3, 7, 14, 30].map(interval => scheduleReview(interval, true, now, 'Asia/Jakarta').intervalDays)).toEqual([1, 3, 7, 14, 30, 30]);
  expect(scheduleReview(30, false, now, 'Asia/Jakarta').intervalDays).toBe(1);
  expect(scheduleReview(1, true, now, 'Asia/Jakarta').nextReviewAt.toISOString()).toBe('2026-10-25T03:00:00.000Z');
});
it('adds calendar days across DST', () => {
  const next = scheduleReview(0, false, new Date('2026-03-07T17:00:00Z'), 'America/New_York').nextReviewAt;
  expect(next.toISOString()).toBe('2026-03-08T16:00:00.000Z');
});
it('does not expose admin or premium by accident', () => {
  expect(isAdmin('123', ['1234'])).toBe(false);
  expect(isAdmin('123', ['123'])).toBe(true);
  expect(entitlements(null, false).beginnerCurriculum).toBe(true);
  expect(entitlements({ status: 'ACTIVE', planId: 'premium', startsAt: new Date('2020-01-01'), expiresAt: new Date('2021-01-01') }, true).premium).toBe(false);
});
it('only includes fully observed signup cohorts in retention', () => {
  const users = [{ id: 'a', signupDay: '2026-10-20' }, { id: 'b', signupDay: '2026-10-21' }];
  const events = [{ userId: 'a', day: '2026-10-21' }, { userId: 'b', day: '2026-10-22' }];
  expect(retention(users, events, '2026-10-22', 1)).toEqual({ eligible: 1, retained: 1, percent: 100 });
  expect(retention(users, events, '2026-10-22', 7).percent).toBeNull();
  expect(retention(users, [], '2026-11-01', 7).percent).toBe(0);
});
it('calculates safe usage and accuracy values', () => {
  expect(remainingQuota(10, 12)).toBe(0);
  expect(remainingQuota(10, 9)).toBe(1);
  expect(accuracy(0, 0)).toBe(0);
  expect(accuracy(3, 4)).toBe(75);
});
it('reminders have a bounded local delivery window', () => {
  expect(reminderIsDue(new Date('2026-10-22T12:00:00Z'), 'Asia/Jakarta', '19:00', 30)).toBe(true);
  expect(reminderIsDue(new Date('2026-10-22T12:30:00Z'), 'Asia/Jakarta', '19:00', 30)).toBe(false);
  expect(reminderIsDue(new Date('2026-10-22T11:59:00Z'), 'Asia/Jakarta', '19:00', 30)).toBe(false);
});
it('validates configuration without leaking values', () => {
  expect(() => readConfig({ TELEGRAM_BOT_TOKEN: 'SECRET_TEST_VALUE', DATABASE_URL: 'postgres://secret' })).toThrow('TELEGRAM_BOT_TOKEN');
  try { readConfig({ TELEGRAM_BOT_TOKEN: 'SECRET_TEST_VALUE' }); } catch (error) { expect(String(error)).not.toContain('SECRET_TEST_VALUE'); }
});
it('validates complete authored curriculum and all correct answers', () => {
  expect(() => validateContent()).not.toThrow();
  expect(lessons).toHaveLength(21); expect(exams.length).toBeGreaterThanOrEqual(30);
  for (const question of [...lessons.flatMap(lesson => lesson.questions), ...exams]) {
    expect(evaluate(question, question.type === 'typing' ? question.acceptedAnswers[0]! : question.answer)).toBe(true);
    if (question.type !== 'typing') expect(evaluate(question, (question.answer + 1) % question.options.length)).toBe(false);
  }
});
