import { button, view, type ActionContext, type View } from '../../services/types.js';
import { dailyGoalButtons, isDailyGoalOption } from '../../services/daily-goal.js';
import { TEXT_PRICE, WELCOME_CREDITS } from '../billing/service.js';
import { track } from '../analytics/events.js';

export const goals = { work: '💼 Bekerja di Korea', eps: '📝 Persiapan EPS-TOPIK', daily: '💬 Percakapan sehari-hari', culture: '❤️ Suka budaya Korea' } as const;
export const levels = { zero: '🌱 Belum bisa sama sekali', hangul: '📖 Sudah tahu Hangul', basic: '💬 Bisa sedikit bahasa Korea' } as const;
export function onboardingView(step: number): View {
  if (step === 0) return view('1/3 · Apa tujuanmu belajar bahasa Korea?', Object.entries(goals).map(([id, label]) => [button(label, `on:goal:${id}`)]), true);
  if (step === 1) return view('2/3 · Sejauh mana kamu mengenal bahasa Korea?', Object.entries(levels).map(([id, label]) => [button(label, `on:level:${id}`)]), true);
  return view('3/3 · Mau belajar berapa menit setiap hari?', dailyGoalButtons('on:minutes'), true);
}
export function nextOnboardingStep(step: number, field: string, value: string): number | null {
  if (step === 0 && field === 'goal' && Object.hasOwn(goals, value)) return 1;
  if (step === 1 && field === 'level' && Object.hasOwn(levels, value)) return 2;
  if (step === 2 && field === 'minutes' && isDailyGoalOption(value)) return 3;
  return null;
}
export async function onboard(ctx: ActionContext, callback?: string): Promise<View | null> {
  if (ctx.user.onboardedAt) return null;
  if (!callback) return onboardingView(ctx.user.onboardingStep);
  const [, field = '', value = ''] = callback.split(':');
  const next = nextOnboardingStep(ctx.user.onboardingStep, field, value);
  if (next === null) return onboardingView(ctx.user.onboardingStep);
  if (field === 'goal') ctx.user.goal = value;
  if (field === 'level') ctx.user.level = value;
  if (field === 'minutes') ctx.user.dailyMinutes = Number(value);
  ctx.user.onboardingStep = next;
  if (next < 3) return onboardingView(next);
  ctx.user.onboardedAt = ctx.now;
  await track(ctx, 'onboarding_completed', { goal: ctx.user.goal, level: ctx.user.level, minutes: ctx.user.dailyMinutes });
  return null;
}
export const welcome = `안녕하세요! 🇰🇷\n\nHalo! Aku Kori, teman belajarmu untuk menguasai bahasa Korea.\n\nMau kerja di Korea, mempersiapkan EPS-TOPIK, atau ngobrol sehari-hari? Yuk, mulai sedikit demi sedikit!\n\nKamu mendapat ${WELCOME_CREDITS} kredit untuk ${WELCOME_CREDITS / TEXT_PRICE} balasan AI pertama. Cek saldo kapan saja dengan /balance.`;
