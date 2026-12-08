import type { Filter } from 'mongodb';
import type { Tx } from '../../database/client.js';
import type { AIUsage } from '../../database/models.js';
import type { ActionContext } from '../../services/types.js';
import { view, type View } from '../../services/types.js';
import { dayKey, shiftDay } from '../../utils/time.js';
import { isAdmin, rate, retention } from './calculations.js';

export async function adminStats(ctx: ActionContext): Promise<View> {
  if (!isAdmin(ctx.user.telegramId, ctx.config.ADMIN_TELEGRAM_IDS)) return view('Perintah ini hanya tersedia untuk admin.');
  const today = dayKey(ctx.now, ctx.config.DEFAULT_TIMEZONE);
  // The driver does not support parallel operations on a transaction session.
  const tx = ctx.tx;
  const users = (await tx.users.find({}, { ...tx.options, projection: { _id: 1, signupDay: 1 } }).toArray()).map(user => ({ id: user._id.toHexString(), signupDay: user.signupDay }));
  const activities = (await tx.dailyActivity.find({}, { ...tx.options, projection: { userId: 1, day: 1 } }).toArray()).map(activity => ({ userId: activity.userId.toHexString(), day: activity.day }));
  const usage = await usageTotals(tx);
  const lessonTotals = await tx.lessonProgress.countDocuments({ status: 'COMPLETED' }, tx.options);
  const threeLessons = await tx.users.countDocuments({ 'stats.completedLessons': { $gte: 3 } }, tx.options);
  const completedOnboarding = await tx.users.countDocuments({ onboardedAt: { $ne: null } }, tx.options);
  const firstStarted = await tx.analyticsEvents.countDocuments({ name: 'first_lesson_started' }, tx.options);
  const firstCompleted = await tx.analyticsEvents.countDocuments({ name: 'first_lesson_completed' }, tx.options);
  const activeToday = await tx.dailyActivity.countDocuments({ day: today }, tx.options);
  const week = { day: { $gte: shiftDay(today, -6), $lte: today } };
  const activeWeek = await tx.dailyActivity.find(week, { ...tx.options, projection: { userId: 1 } }).toArray();
  const d1 = retention(users, activities, today, 1), d7 = retention(users, activities, today, 7);
  const formatRetention = (value: typeof d1) => value.percent === null ? 'Jendela pengamatan belum cukup' : `${value.percent}% (${value.retained}/${value.eligible})`;
  const weeklyUsers = new Set(activeWeek.map(activity => activity.userId.toHexString()));
  const weeklyLessons = weeklyUsers.size ? await tx.analyticsEvents.countDocuments({ name: 'lesson_completed', ...week }, tx.options) : 0;
  const weeklyCost = await usageTotals(tx, week);
  const priced = weeklyCost.successful > 0 && weeklyCost.successful === weeklyCost.pricedCalls;
  return view(`📊 Statistik Kori\nZona pelaporan: ${ctx.config.DEFAULT_TIMEZONE}\n\nPengguna: ${users.length}\nOnboarding selesai: ${rate(completedOnboarding, users.length)}\nPelajaran pertama selesai (dari yang mulai): ${rate(firstCompleted, firstStarted)}\nPelajaran pertama selesai (dari semua pengguna): ${rate(firstCompleted, users.length)}\nAktif hari ini: ${activeToday}\nAktif 7 hari: ${weeklyUsers.size}\nRetensi D1: ${formatRetention(d1)}\nRetensi D7: ${formatRetention(d7)}\nRata-rata pelajaran selesai/pengguna: ${users.length ? (lessonTotals / users.length).toFixed(2) : '0'}\nPelajaran selesai/pengguna aktif (7 hari): ${weeklyUsers.size ? (weeklyLessons / weeklyUsers.size).toFixed(2) : '0'}\nPengguna menyelesaikan ≥3 pelajaran: ${threeLessons}\nPesan AI berhasil: ${usage.successful ?? 0}\nToken AI masukan/keluaran: ${usage.inputTokens ?? 0}/${usage.outputTokens ?? 0}\nEstimasi biaya AI/pengguna aktif (7 hari): ${priced && weeklyUsers.size ? `US$${((weeklyCost.estimatedUsd ?? 0) / weeklyUsers.size).toFixed(4)}` : 'Belum tersedia (harga token belum diisi atau belum ada penggunaan)'}\n\nRetensi dihitung dari hari pendaftaran ke aktivitas pada hari D1/D7; hanya hari pengamatan yang sudah berakhir. Estimasi biaya mencakup respons berhasil yang tercatat, bukan tagihan penyedia.`);
}

interface UsageTotals { successful: number; inputTokens: number; outputTokens: number; estimatedUsd: number; pricedCalls: number }
async function usageTotals(tx: Tx, filter: Filter<AIUsage> = {}): Promise<UsageTotals> {
  const totals = await tx.aiUsage.aggregate<UsageTotals>([
    { $match: filter },
    { $group: { _id: null, successful: { $sum: '$successful' }, inputTokens: { $sum: '$inputTokens' }, outputTokens: { $sum: '$outputTokens' }, estimatedUsd: { $sum: '$estimatedUsd' }, pricedCalls: { $sum: '$pricedCalls' } } },
  ], tx.options).toArray();
  return totals[0] ?? { successful: 0, inputTokens: 0, outputTokens: 0, estimatedUsd: 0, pricedCalls: 0 };
}
