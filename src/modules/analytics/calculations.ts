import { shiftDay } from '../../utils/time.js';

export type Retention = { eligible: number; retained: number; percent: number | null };
export function retention(users: { id: string; signupDay: string }[], activities: { userId: string; day: string }[], today: string, offset: number): Retention {
  // Only include cohorts whose entire target calendar day has ended.
  const eligible = users.filter(user => shiftDay(user.signupDay, offset) < today);
  const days = new Set(activities.map(activity => `${activity.userId}:${activity.day}`));
  const retained = eligible.filter(user => days.has(`${user.id}:${shiftDay(user.signupDay, offset)}`)).length;
  return { eligible: eligible.length, retained, percent: eligible.length ? Math.round(retained / eligible.length * 1000) / 10 : null };
}
export const rate = (numerator: number, denominator: number): string => denominator ? `${(numerator / denominator * 100).toFixed(1)}% (${numerator}/${denominator})` : 'Belum ada data';
export const isAdmin = (telegramId: string, allowed: readonly string[]): boolean => allowed.includes(telegramId);
