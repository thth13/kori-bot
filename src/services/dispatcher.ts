import { ObjectId } from 'mongodb';
import type { Config } from '../config/env.js';
import { transaction, type Database } from '../database/client.js';
import { newUser } from '../database/models.js';
import { menuLabels } from '../bot/keyboards/menu.js';
import { lessons } from '../content/catalog.js';
import { aiMenu, chooseScenario, reserveAI } from '../modules/ai/service.js';
import { balanceView, WELCOME_CREDITS } from '../modules/billing/service.js';
import { track } from '../modules/analytics/events.js';
import { adminStats } from '../modules/analytics/service.js';
import { accuracy, visibleStreak } from '../modules/gamification/rules.js';
import { activeSession, interact, restoreHangul, startExam, startLesson, startReview, typeAnswer } from '../modules/lessons/service.js';
import { onboard, welcome } from '../modules/onboarding/service.js';
import { setReminder } from '../modules/reminders/preferences.js';
import { dayKey } from '../utils/time.js';
import { button, view, type ActionContext, type Input, type View } from './types.js';
import { settingAction, settingsInput, settingsView, setTimezone } from './settings.js';

export class Dispatcher {
  constructor(private db: Database, private config: Config, private clock: () => Date = () => new Date()) {}

  async handle(input: Input): Promise<View> {
    const now = this.clock();
    return transaction(this.db, async tx => {
      const eventKey = `tg:${input.updateId}`;
      const previous = await tx.processedUpdates.findOne({ _id: eventKey }, tx.options);
      if (previous) return previous.result;
      let user = await tx.users.findOne({ telegramId: input.telegramId }, tx.options);
      const isNew = !user;
      if (!user) {
        user = newUser({ telegramId: input.telegramId, chatId: input.chatId, signupDay: dayKey(now, this.config.DEFAULT_TIMEZONE),
          settings: { timezone: this.config.DEFAULT_TIMEZONE, reminderTime: this.config.DEFAULT_REMINDER_TIME, reminders: false, reminderAsked: false, romanization: true },
        }, now);
        await tx.users.insertOne(user, tx.options);
      }
      user.credits ??= WELCOME_CREDITS;
      const ctx: ActionContext = { tx, user, now, config: this.config, eventKey };
      if (isNew) {
        await tx.subscriptions.insertOne({ _id: new ObjectId(), userId: user._id, status: 'FREE', planId: 'free', startsAt: null, expiresAt: null }, tx.options);
        await track(ctx, 'onboarding_started');
      }
      const day = dayKey(now, this.config.DEFAULT_TIMEZONE);
      const active = await tx.dailyActivity.findOne({ userId: user._id, day }, tx.options);
      if (!active) {
        await tx.dailyActivity.insertOne({ _id: new ObjectId(), userId: user._id, day }, tx.options);
        if (!isNew && day > user.signupDay) await track(ctx, 'user_returned');
      }
      const result = await route(ctx, input);
      await tx.users.updateOne({ _id: user._id }, { $set: {
        credits: user.credits, chatId: input.chatId, lastSeenAt: now, blockedAt: null,
        onboardingStep: user.onboardingStep, goal: user.goal, level: user.level, dailyMinutes: user.dailyMinutes,
        onboardedAt: user.onboardedAt, mode: user.mode, activeSessionId: user.activeSessionId,
        aiScenario: user.aiScenario, lastTimezoneChangeAt: user.lastTimezoneChangeAt,
        settings: user.settings, stats: user.stats,
      }, $inc: { version: 1 } }, tx.options);
      await tx.processedUpdates.insertOne({ _id: eventKey, result, expiresAt: new Date(now.getTime() + 7 * 86400000) }, tx.options);
      return result;
    });
  }
}

async function route(ctx: ActionContext, input: Input): Promise<View> {
  const text = input.text?.trim() ?? '';
  const command = text.startsWith('/') ? text.split(/[\s@]/u)[0]!.toLowerCase() : '';
  const callback = input.callback ?? '';
  if (text === '/start balance' || command === '/balance' || callback === 'nav:balance' || text === menuLabels.balance) {
    return balanceView(ctx.user.credits ?? WELCOME_CREDITS, ctx.config.DAILY_AI_MESSAGE_LIMIT);
  }
  if (command === '/paysupport') {
    const details = text.replace(/^\S+\s*/u, '').trim();
    if (!details) return view('Untuk menghubungi tim Kori, kirim /paysupport diikuti ID transaksi dari tanda terima Telegram dan pertanyaanmu.');
    await ctx.tx.paymentSupport.insertOne({ _id: ctx.eventKey, telegramId: ctx.user.telegramId, details, createdAt: ctx.now }, ctx.tx.options);
    return view(`Permintaan bantuan pembayaran tercatat. Nomor laporan: ${ctx.eventKey}.`);
  }
  if (command === '/stats') return adminStats(ctx);
  if (command === '/privacy') return view('Privasi di Kori\n\nKori menyimpan ID Telegram, preferensi, progres, jawaban benar/salah, dan aktivitas belajar. Untuk pembelian, Kori juga menyimpan saldo kredit, bukti transaksi Stars, dan laporan yang kamu kirim melalui /paysupport. Nama profil dan isi jawaban latihan biasa tidak disimpan.\n\nSaat memakai AI, teks latihan dan konteks belajar dikirim ke OpenAI. Kori menyimpan maksimal 10 pesan untuk konteks. Salinan respons sementara untuk pemulihan kedaluwarsa setelah 48 jam. Hapus riwayat melalui Pengaturan. Perintah ini tidak menghapus data di penyedia AI.\n\nJangan kirim kata sandi, nomor identitas, atau informasi sensitif.', [[button('🏠 Menu utama', 'nav:home')]]);
  if (command === '/start') await track(ctx, 'bot_started');
  if (!ctx.user.onboardedAt) {
    const result = await onboard(ctx, callback.startsWith('on:') ? callback : undefined);
    if (result) {
      if (command === '/start') result.messages.unshift({ text: welcome });
      return result;
    }
    let first: View;
    if (ctx.user.level !== 'zero') first = view('Kamu sudah mengenal Hangul. Mau langsung belajar sapaan atau mengulang dasar Hangul?', [[button('Langsung belajar sapaan', 'lesson:skip')], [button('Ulang dasar Hangul', 'nav:learn')]]);
    else first = await startLesson(ctx);
    first.messages.unshift({ text: `Siap! Targetmu ${ctx.user.dailyMinutes} menit per hari. Mari mulai pelajaran pertama.`, menu: true });
    return first;
  }
  if (command === '/start' || command === '/menu' || command === '/cancel') return home(ctx);
  if (command === '/help') return view('Belajar sedikit setiap hari bersama Kori.\n\n📚 Ikuti pelajaran secara berurutan.\n🧠 Ulangi kata sesuai jadwal.\n💬 Latih percakapan dalam situasi sederhana.\n📝 Kerjakan latihan EPS-TOPIK tidak resmi.\n\nGunakan /menu untuk navigasi. Progres latihan tersimpan saat kamu berpindah menu. /privacy menjelaskan penggunaan data.', [[button('📚 Belajar hari ini', 'nav:learn')]]);
  if (command === '/settings') return settingsView(ctx);
  if (command) return view('Perintah belum dikenali. Gunakan /menu untuk memilih kegiatan atau /help untuk panduan.');
  const menuEntry = Object.entries(menuLabels).find(([, label]) => label === text)?.[0];
  const nav = callback.startsWith('nav:') ? callback.slice(4) : menuEntry;
  if (nav) {
    // Selecting another activity leaves AI/input mode even when the destination
    // has no due content. Resume/start functions explicitly select their mode.
    ctx.user.mode = 'menu';
    if (nav === 'learn') return startLesson(ctx);
    if (nav === 'review') return startReview(ctx);
    if (nav === 'exam') return startExam(ctx);
    if (nav === 'ai') return aiMenu(ctx);
    if (nav === 'settings') return settingsView(ctx);
    if (nav === 'progress') return progressView(ctx);
    return home(ctx);
  }
  if (callback === 'lesson:skip') return startLesson(ctx, true);
  if (callback === 'lesson:hangul') return restoreHangul(ctx);
  if (callback.startsWith('reminder:')) return setReminder(ctx, callback === 'reminder:on');
  if (callback.startsWith('ai:')) return chooseScenario(ctx, callback.slice(3));
  if (callback.startsWith('zone:')) return setTimezone(ctx, callback.slice(5));
  if (callback.startsWith('setting:')) { const [, action = '', value] = callback.split(':'); return settingAction(ctx, action, value); }
  if (callback) {
    const match = /^(begin|show|next|answer):([a-f\d]{24})(?::(\d+))?(?::(\d+))?$/i.exec(callback);
    if (match) return interact(ctx, match[1]!, match[2]!, match[3] === undefined ? undefined : Number(match[3]), match[4] === undefined ? undefined : Number(match[4]));
    return view('Tombol ini sudah tidak berlaku. Pilih kegiatan dari menu.', [[button('🏠 Menu utama', 'nav:home')]]);
  }
  if (ctx.user.mode.startsWith('setting:')) return settingsInput(ctx, text);
  if (ctx.user.mode === 'ai' && text) return reserveAI(ctx, text);
  if (['lesson', 'review', 'exam'].includes(ctx.user.mode) && text) return typeAnswer(ctx, text, input.replyToMessageId, input.sentAt);
  return home(ctx);
}

async function home(ctx: ActionContext): Promise<View> {
  ctx.user.mode = 'menu';
  const today = dayKey(ctx.now, ctx.user.settings.timezone);
  const done = ctx.user.stats.lastLearningDay === today;
  const result = view(`🇰🇷 Kori · Teman belajar Korea\n\nTarget hari ini: ${ctx.user.dailyMinutes} menit.\n${done ? '✅ Kamu sudah menyelesaikan kegiatan belajar hari ini.' : 'Selesaikan satu pelajaran atau ulasan kosakata untuk menjaga streak.'}`, [[button('📚 Belajar hari ini', 'nav:learn')]]);
  // Telegram allows either reply or inline markup on a message, so provide the
  // persistent keyboard in a separate short message only when opening the menu.
  result.messages.unshift({ text: 'Pilih kegiatan lewat tombol menu di bawah.', menu: true });
  return result;
}

async function progressView(ctx: ActionContext): Promise<View> {
  ctx.user.mode = 'menu';
  const s = ctx.user.stats;
  const today = dayKey(ctx.now, ctx.user.settings.timezone);
  const unfinished = await activeSession(ctx);
  return view(`📊 Progres Belajarmu\n\n🔥 Streak: ${visibleStreak(s.streak, s.lastLearningDay, today)} hari\nStreak terpanjang: ${s.longestStreak} hari\n⭐ Total XP: ${s.xp}\n📚 Pelajaran selesai: ${s.completedLessons}/${lessons.length}\n🧠 Kosakata dipelajari: ${s.wordsLearned}\n🎯 Akurasi latihan: ${accuracy(s.correct, s.attempted)}% (${s.correct}/${s.attempted})\n\nLatihan EPS-TOPIK tidak resmi:\nSesi selesai: ${s.examSessions}\nSoal dijawab: ${s.examAttempted}\nBenar: ${s.examCorrect}\nAkurasi: ${accuracy(s.examCorrect, s.examAttempted)}%\n\n${unfinished?.status === 'ACTIVE' ? 'Latihan yang belum selesai tetap tersimpan.\n' : ''}Terus semangat! 🇰🇷`, [[button('📚 Lanjut belajar', 'nav:learn')], [button('🏠 Menu utama', 'nav:home')]]);
}
