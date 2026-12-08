import { DateTime } from 'luxon';

export function dayKey(now: Date, zone: string): string {
  const day = DateTime.fromJSDate(now, { zone }).toISODate();
  if (!day) throw new Error('Tanggal tidak valid');
  return day;
}
export function shiftDay(day: string, days: number): string {
  return DateTime.fromISO(day, { zone: 'UTC' }).plus({ days }).toISODate()!;
}
export function addLocalDays(now: Date, days: number, zone: string): Date {
  return DateTime.fromJSDate(now, { zone }).plus({ days }).toJSDate();
}
export function reminderIsDue(now: Date, zone: string, time: string, grace: number): boolean {
  const local = DateTime.fromJSDate(now, { zone });
  const [hour, minute] = time.split(':').map(Number);
  if (hour === undefined || minute === undefined) return false;
  const elapsed = local.hour * 60 + local.minute - (hour * 60 + minute);
  return elapsed >= 0 && elapsed < grace;
}
