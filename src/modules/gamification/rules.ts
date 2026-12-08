import { shiftDay } from '../../utils/time.js';

export const XP = { lesson: 20, correct: 5, review: 10, exam: 15 } as const;
export function advanceStreak(current: { streak: number; longestStreak: number; lastLearningDay: string }, today: string) {
  // Moving timezones or retrying an event must never advance a past/equal day.
  if (current.lastLearningDay >= today) return current;
  const streak = current.lastLearningDay === shiftDay(today, -1) ? current.streak + 1 : 1;
  return { streak, longestStreak: Math.max(current.longestStreak, streak), lastLearningDay: today };
}
export function visibleStreak(streak: number, lastDay: string, today: string): number {
  return lastDay >= shiftDay(today, -1) ? streak : 0;
}
export const accuracy = (correct: number, attempted: number): number => attempted > 0 ? Math.round(correct / attempted * 100) : 0;
