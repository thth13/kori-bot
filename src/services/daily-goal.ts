import { button } from './types.js';

const minuteOptions = [['5', '10', '15'], ['30', '60']];

export function dailyGoalButtons(callbackPrefix: string) {
  return minuteOptions.map(row => row.map(minutes => button(`${minutes} menit`, `${callbackPrefix}:${minutes}`)));
}

export function isDailyGoalOption(value: string): boolean {
  return minuteOptions.some(row => row.includes(value));
}
