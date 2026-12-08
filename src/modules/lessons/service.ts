import { ObjectId } from 'mongodb';
import { newActivity, type ActivitySession, type UserLessonProgress } from '../../database/models.js';
import { lessons, selectExamQuestions, vocabulary } from '../../content/catalog.js';
import { questionSchema, vocabularySchema, type Question, type LessonContent } from '../../content/schema.js';
import { required } from '../../database/client.js';
import { button, view, type ActionContext, type View } from '../../services/types.js';
import { addLocalDays, dayKey } from '../../utils/time.js';
import { containsKorean } from '../../utils/answers.js';
import { track } from '../analytics/events.js';
import { canAnswer, correctAnswer, evaluate } from '../exercises/engine.js';
import { award, qualifyDay } from '../gamification/service.js';
import { XP, accuracy } from '../gamification/rules.js';
import { scheduleReview } from '../vocabulary/scheduling.js';

export const sessionQuestions = (session: ActivitySession): Question[] => questionSchema.array().parse(session.questions);
const homeRow = [button('🏠 Menu utama', 'nav:home')];
const reviewRow = [button('🧠 Ulas kosakata', 'nav:review')];

function nextLesson(progress: UserLessonProgress[]): LessonContent | undefined {
  const finished = new Set(progress.filter(record => record.status === 'COMPLETED' || record.status === 'SKIPPED').map(record => record.lessonId));
  return lessons.find(lesson => !finished.has(lesson.id));
}

function postCourseButtons(ctx: ActionContext, progress: UserLessonProgress[]) {
  const rows = [reviewRow, [button('📝 Latihan EPS-TOPIK', 'nav:exam')]];
  if (ctx.config.OPENAI_API_KEY) rows.push([button('💬 Latihan percakapan', 'nav:ai')]);
  if (progress.some(record => record.lessonId === 'day-1' && record.status === 'SKIPPED')) {
    rows.push([button('Pelajari Hangul yang dilewati', 'lesson:hangul')]);
  }
  return [...rows, homeRow];
}

export function sessionView(session: ActivitySession): View {
  const questions = sessionQuestions(session);
  if (session.status === 'COMPLETED') return view(session.feedback, [[button('📚 Lanjut belajar', 'nav:learn')], reviewRow, homeRow]);
  if (session.phase === 'INTRO') return view(`📚 ${session.title}\n\n${session.intro}`, [[button('Mulai latihan', `begin:${session._id}`)], homeRow], true);
  if (session.phase === 'FEEDBACK') return view(`${session.feedback}\n\nSoal ${session.cursor + 1}/${questions.length}`, [[button(session.cursor + 1 === questions.length ? 'Lihat hasil' : 'Soal berikutnya', `next:${session._id}:${session.cursor}`)], homeRow], true);
  const question = questions[session.cursor];
  if (!question) throw new Error('Invalid session cursor');
  const buttons = question.type === 'typing' ? [] : question.options.map((option, index) => [button(option, `answer:${session._id}:${session.cursor}:${index}`)]);
  buttons.push(homeRow);
  const result = view(`${session.title}\nSoal ${session.cursor + 1}/${questions.length}\n\n${question.prompt}${question.type === 'typing' ? '\n\nKetik jawabanmu dalam Hangul. Kamu juga bisa menyalin Hangul dari contoh.' : ''}`, buttons, true);
  result.messages[0]!.prompt = { sessionId: session._id.toHexString(), cursor: session.cursor };
  return result;
}

async function resume(ctx: ActionContext, kind: string): Promise<View | null> {
  const active = await ctx.tx.activitySessions.findOne({ userId: ctx.user._id, kind, status: 'ACTIVE' }, { ...ctx.tx.options, sort: { createdAt: -1 } });
  if (!active) return null;
  ctx.user.activeSessionId = active._id.toHexString();
  ctx.user.mode = kind;
  return sessionView(active);
}

export async function startLesson(ctx: ActionContext, skipHangul = false): Promise<View> {
  const recovered = await resume(ctx, 'lesson');
  if (recovered) return recovered;
  const progress = await ctx.tx.lessonProgress.find({ userId: ctx.user._id }, ctx.tx.options).toArray();
  if (skipHangul && ctx.user.level !== 'zero' && !progress.some(item => item.lessonId === 'day-1')) {
    const skipped: UserLessonProgress = { _id: new ObjectId(), userId: ctx.user._id, lessonId: 'day-1', status: 'SKIPPED', completedAt: null, sessionId: null };
    await ctx.tx.lessonProgress.insertOne(skipped, ctx.tx.options);
    progress.push(skipped);
  }
  const lesson = nextLesson(progress);
  if (!lesson) return view('🇰🇷 Semua pelajaran yang kamu pilih sudah selesai! Mau melatih apa hari ini?', postCourseButtons(ctx, progress));
  return createLesson(ctx, lesson);
}

export async function restoreHangul(ctx: ActionContext): Promise<View> {
  const record = await ctx.tx.lessonProgress.findOne({ userId: ctx.user._id, lessonId: 'day-1' }, ctx.tx.options);
  if (record?.status === 'SKIPPED') await ctx.tx.lessonProgress.updateOne({ _id: record._id }, { $set: { status: 'AVAILABLE' } }, ctx.tx.options);
  return startLesson(ctx);
}

async function createLesson(ctx: ActionContext, lesson: LessonContent): Promise<View> {
  const showRomanization = ctx.user.settings.romanization && (lesson.order <= 4 || ctx.user.level === 'zero' && ctx.user.stats.completedLessons < 3);
  const words = lesson.vocabulary.map(item => `${item.korean}${showRomanization && item.romanized ? ` (${item.romanized})` : ''} — ${item.indonesian}`).join('\n');
  const session = newActivity({
    userId: ctx.user._id, kind: 'lesson', lessonId: lesson.id, title: `Hari ${lesson.order} · ${lesson.title}`,
    intro: `Targetmu: ${ctx.user.dailyMinutes} menit hari ini.\nPelajaran ini sekitar 5–10 menit.\n\n${words}\n\n${lesson.explanation}`,
    summary: lesson.summary, questions: lesson.questions, vocabulary: lesson.vocabulary,
  }, ctx.now);
  await ctx.tx.activitySessions.insertOne(session, ctx.tx.options);
  await ctx.tx.lessonProgress.updateOne({ userId: ctx.user._id, lessonId: lesson.id }, {
    $set: { status: 'STARTED', sessionId: session._id.toHexString() },
    $setOnInsert: { _id: new ObjectId(), userId: ctx.user._id, lessonId: lesson.id, completedAt: null },
  }, { ...ctx.tx.options, upsert: true });
  ctx.user.mode = 'lesson'; ctx.user.activeSessionId = session._id.toHexString();
  await track(ctx, 'lesson_started', { lessonId: lesson.id });
  const previousStarts = await ctx.tx.analyticsEvents.countDocuments({ userId: ctx.user._id, name: 'first_lesson_started' }, ctx.tx.options);
  if (previousStarts === 0) await track(ctx, 'first_lesson_started', { lessonId: lesson.id });
  return sessionView(session);
}

export async function startReview(ctx: ActionContext): Promise<View> {
  const recovered = await resume(ctx, 'review');
  if (recovered) return recovered;
  const due = await ctx.tx.vocabularyProgress.find({ userId: ctx.user._id, nextReviewAt: { $lte: ctx.now } }, ctx.tx.options).sort({ nextReviewAt: 1, _id: 1 }).limit(10).toArray();
  if (!due.length) {
    const next = await ctx.tx.vocabularyProgress.findOne({ userId: ctx.user._id }, { ...ctx.tx.options, sort: { nextReviewAt: 1 } });
    return view(next ? `Belum ada kosakata yang perlu diulas. Jadwal berikutnya: ${next.nextReviewAt.toLocaleString('id-ID', { timeZone: ctx.user.settings.timezone, dateStyle: 'medium', timeStyle: 'short' })} (${ctx.user.settings.timezone}).` : 'Selesaikan pelajaran pertamamu untuk menambahkan kosakata. Ulasan pertama tersedia satu hari setelah dipelajari.', [[button('📚 Belajar hari ini', 'nav:learn')], homeRow]);
  }
  const questions: Question[] = due.map((record, index) => {
    const item = vocabulary.get(record.vocabularyId);
    if (!item) throw new Error('Missing vocabulary content');
    const distractors = [...vocabulary.values()].filter(other => other.id !== item.id && other.indonesian !== item.indonesian).slice(index % 4, index % 4 + 3).map(other => other.indonesian);
    const options = [...distractors]; const answer = index % 4; options.splice(answer, 0, item.indonesian);
    return { id: `review-${item.id}`, type: 'choice', prompt: `Apa arti ${item.korean}?`, options, answer, explanation: `${item.korean} — ${item.indonesian}`, vocabularyId: item.id };
  });
  const session = newActivity({ userId: ctx.user._id, kind: 'review', title: 'Ulas kosakata', intro: `${questions.length} kata sudah waktunya diulas. Jawaban benar memperpanjang jarak ulasan; jika belum tepat, kata akan kembali besok.`, summary: 'Kosakata yang sulit akan muncul lebih cepat.', vocabulary: [], questions }, ctx.now);
  await ctx.tx.activitySessions.insertOne(session, ctx.tx.options);
  ctx.user.mode = 'review'; ctx.user.activeSessionId = session._id.toHexString();
  await track(ctx, 'vocabulary_review_started', { count: questions.length });
  return sessionView(session);
}

export async function startExam(ctx: ActionContext): Promise<View> {
  const recovered = await resume(ctx, 'exam');
  if (recovered) return recovered;
  const questions = selectExamQuestions(ctx.user.stats.examSessions);
  const session = newActivity({ userId: ctx.user._id, kind: 'exam', title: 'Latihan EPS-TOPIK', intro: 'Materi latihan tidak resmi, bukan soal ujian resmi EPS-TOPIK.\n\n10 soal tanpa batas waktu: kosakata, bacaan, istilah kerja, dan tata bahasa. Hasil latihan bukan jaminan kelulusan.', summary: 'Ulangi penjelasan untuk jawaban yang belum tepat.', vocabulary: [], questions }, ctx.now);
  await ctx.tx.activitySessions.insertOne(session, ctx.tx.options);
  ctx.user.mode = 'exam'; ctx.user.activeSessionId = session._id.toHexString();
  await track(ctx, 'eps_practice_started');
  return sessionView(session);
}

export async function activeSession(ctx: ActionContext, id?: string): Promise<ActivitySession | null> {
  const target = id ?? ctx.user.activeSessionId;
  if (!target || !/^[a-f\d]{24}$/i.test(target)) return null;
  return ctx.tx.activitySessions.findOne({ _id: new ObjectId(target), userId: ctx.user._id }, ctx.tx.options);
}

export async function interact(ctx: ActionContext, action: string, id: string, cursor?: number, answer?: number): Promise<View> {
  const session = await activeSession(ctx, id);
  if (!session || ctx.user.activeSessionId !== id || ctx.user.mode !== session.kind) return view('Tombol ini berasal dari latihan sebelumnya. Buka latihanmu untuk melanjutkan.', [[button('📚 Lanjut belajar', 'nav:learn')], homeRow]);
  if (session.status === 'COMPLETED') return sessionView(session);
  if (action === 'begin' && session.phase === 'INTRO') {
    const updated = required(await ctx.tx.activitySessions.findOneAndUpdate({ _id: session._id }, { $set: { phase: 'QUESTION' } }, { ...ctx.tx.options, returnDocument: 'after' }));
    return sessionView(updated);
  }
  if (action === 'answer' && cursor !== undefined && answer !== undefined) return answerQuestion(ctx, session, cursor, answer);
  if (action === 'next' && session.phase === 'FEEDBACK' && cursor === session.cursor) {
    if (session.cursor + 1 >= sessionQuestions(session).length) return completeSession(ctx, session);
    const updated = required(await ctx.tx.activitySessions.findOneAndUpdate({ _id: session._id }, { $inc: { cursor: 1 }, $set: { phase: 'QUESTION', promptId: null } }, { ...ctx.tx.options, returnDocument: 'after' }));
    return sessionView(updated);
  }
  return sessionView(session);
}

export async function typeAnswer(ctx: ActionContext, text: string, replyTo?: number, sentAt?: Date): Promise<View> {
  const session = await activeSession(ctx);
  if (!session || session.status !== 'ACTIVE') return view('Pilih kegiatan dari menu untuk mulai belajar.', [homeRow]);
  const question = sessionQuestions(session)[session.cursor];
  if (session.phase !== 'QUESTION' || question?.type !== 'typing') return sessionView(session);
  if (text.length > 200 || !containsKorean(text) || (replyTo !== undefined && replyTo !== session.promptId) || (sentAt && sentAt.getTime() + 1000 < session.createdAt.getTime())) {
    return view('Jawab soal yang sedang tampil dengan Hangul, atau gunakan menu untuk berpindah kegiatan. Progresmu tetap tersimpan.', [[button('Tampilkan soal', `show:${session._id}`)], homeRow]);
  }
  return answerQuestion(ctx, session, session.cursor, text);
}

async function answerQuestion(ctx: ActionContext, session: ActivitySession, cursor: number, answer: string | number): Promise<View> {
  if (!canAnswer(session, cursor)) return sessionView(session);
  const question = sessionQuestions(session)[cursor]!;
  if (question.type !== 'typing' && (typeof answer !== 'number' || !Number.isInteger(answer) || answer < 0 || answer >= question.options.length)) return sessionView(session);
  if (question.type === 'typing' && typeof answer !== 'string') return sessionView(session);
  const correct = evaluate(question, answer);
  await ctx.tx.exerciseAttempts.insertOne({ _id: new ObjectId(), userId: ctx.user._id, sessionId: session._id, questionId: question.id, cursor, kind: session.kind, correct, createdAt: ctx.now }, ctx.tx.options);
  ctx.user.stats.attempted += 1;
  if (correct) ctx.user.stats.correct += 1;
  if (session.kind === 'exam') { ctx.user.stats.examAttempted += 1; if (correct) ctx.user.stats.examCorrect += 1; }
  let xp = 0;
  if (correct) xp = await award(ctx, session.kind === 'review' ? `word:${question.vocabularyId}:${dayKey(ctx.now, ctx.config.DEFAULT_TIMEZONE)}` : `question:${question.id}`, XP.correct);
  if (session.kind === 'review' && question.vocabularyId) {
    const record = required(await ctx.tx.vocabularyProgress.findOne({ userId: ctx.user._id, vocabularyId: question.vocabularyId }, ctx.tx.options));
    await ctx.tx.vocabularyProgress.updateOne({ _id: record._id }, { $set: { ...scheduleReview(record.intervalDays, correct, ctx.now, ctx.user.settings.timezone), lastReviewedAt: ctx.now, history: [...record.history, correct].slice(-20) }, $inc: { reviewCount: 1 } }, ctx.tx.options);
  }
  const feedback = `${correct ? '✅ Benar!' : 'Belum tepat. Yuk, lihat jawabannya.'}${xp ? ` +${xp} XP` : ''}\n\n${correct ? '' : `Jawaban: ${correctAnswer(question)}\n`}${question.explanation}`;
  const updated = required(await ctx.tx.activitySessions.findOneAndUpdate({ _id: session._id }, { $set: { phase: 'FEEDBACK', feedback }, $inc: { correct: correct ? 1 : 0, earnedXp: xp } }, { ...ctx.tx.options, returnDocument: 'after' }));
  await track(ctx, 'question_answered', { kind: session.kind, questionId: question.id, correct });
  return sessionView(updated);
}

async function completeSession(ctx: ActionContext, session: ActivitySession): Promise<View> {
  let xp = 0;
  if (session.kind === 'lesson' && session.lessonId) {
    const progress = required(await ctx.tx.lessonProgress.findOne({ userId: ctx.user._id, lessonId: session.lessonId }, ctx.tx.options));
    if (progress.status !== 'COMPLETED') {
      await ctx.tx.lessonProgress.updateOne({ _id: progress._id }, { $set: { status: 'COMPLETED', completedAt: ctx.now } }, ctx.tx.options);
      ctx.user.stats.completedLessons += 1;
      const items = vocabularySchema.array().parse(session.vocabulary);
      for (const item of items) {
        const filter = { userId: ctx.user._id, vocabularyId: item.id };
        if (!await ctx.tx.vocabularyProgress.findOne(filter, ctx.tx.options)) {
          await ctx.tx.vocabularyProgress.insertOne({ _id: new ObjectId(), ...filter, reviewCount: 0, lastReviewedAt: null, intervalDays: 1, nextReviewAt: addLocalDays(ctx.now, 1, ctx.user.settings.timezone), history: [] }, ctx.tx.options);
          ctx.user.stats.wordsLearned += 1;
        }
      }
      xp = await award(ctx, `lesson:${session.lessonId}`, XP.lesson);
      qualifyDay(ctx);
      await track(ctx, 'lesson_completed', { lessonId: session.lessonId });
      if (ctx.user.stats.completedLessons === 1) await track(ctx, 'first_lesson_completed', { lessonId: session.lessonId });
    }
  } else if (session.kind === 'review') {
    xp = await award(ctx, `review:${dayKey(ctx.now, ctx.config.DEFAULT_TIMEZONE)}`, XP.review);
    qualifyDay(ctx);
    await track(ctx, 'vocabulary_review_completed');
  } else if (session.kind === 'exam') {
    xp = await award(ctx, `exam:${dayKey(ctx.now, ctx.config.DEFAULT_TIMEZONE)}`, XP.exam);
    ctx.user.stats.examSessions += 1;
    await track(ctx, 'eps_practice_completed', { correct: session.correct, total: sessionQuestions(session).length });
  }
  const total = sessionQuestions(session).length;
  const feedback = `🎉 Latihan selesai!\n\nBenar: ${session.correct}/${total} (${accuracy(session.correct, total)}%)\nXP kegiatan ini: +${session.earnedXp + xp}\nTotal XP: ${ctx.user.stats.xp}\n\n${session.summary}`;
  await ctx.tx.activitySessions.updateOne({ _id: session._id }, { $set: { status: 'COMPLETED', phase: 'COMPLETE', completedAt: ctx.now, feedback }, $inc: { earnedXp: xp } }, ctx.tx.options);
  ctx.user.mode = 'menu'; ctx.user.activeSessionId = null;
  let buttons = [[button('📚 Belajar hari ini', 'nav:learn')], homeRow];
  if (session.kind === 'lesson') {
    const progress = await ctx.tx.lessonProgress.find({ userId: ctx.user._id }, ctx.tx.options).toArray();
    const next = nextLesson(progress);
    buttons = next
      ? [[button(`📚 Hari ${next.order} · ${next.title}`, 'nav:learn')], reviewRow, homeRow]
      : postCourseButtons(ctx, progress);
  }
  const result = view(feedback, buttons, true);
  if (!ctx.user.settings.reminderAsked) {
    ctx.user.settings.reminderAsked = true;
    result.messages.push({ text: `Mau diingatkan belajar setiap hari pukul ${ctx.user.settings.reminderTime} (${ctx.user.settings.timezone})?`, buttons: [[button('Ya, ingatkan aku', 'reminder:on'), button('Nanti saja', 'reminder:off')]] });
  }
  return result;
}
