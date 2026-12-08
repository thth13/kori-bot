import { addLocalDays } from '../../utils/time.js';
export const intervals = [1, 3, 7, 14, 30] as const;
export function scheduleReview(intervalDays: number, correct: boolean, now: Date, zone: string) {
  const nextInterval = correct ? intervals.find(value => value > intervalDays) ?? 30 : 1;
  return { intervalDays: nextInterval, nextReviewAt: addLocalDays(now, nextInterval, zone) };
}
