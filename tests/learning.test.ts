import { describe, expect, it, vi } from 'vitest';
import { harness, textOf } from './support/harness.js';
import { sessionQuestions } from '../src/modules/lessons/service.js';
import { lessons, vocabulary } from '../src/content/catalog.js';
import type { ActivitySession } from '../src/database/models.js';

async function finishActivity(h: ReturnType<typeof harness>, allCorrect = true) {
  let session = h.session();
  if (session.phase === 'INTRO') await h.click(`begin:${session._id}`);
  const questions = sessionQuestions(session as ActivitySession);
  let result;
  for (let index = session.cursor; index < questions.length; index++) {
    session = h.session();
    const question = questions[index]!;
    if (session.phase !== 'FEEDBACK') {
      if (question.type === 'typing') await h.send(allCorrect ? question.acceptedAnswers[0]! : '모릅니다');
      else await h.click(`answer:${session._id}:${index}:${allCorrect ? question.answer : (question.answer + 1) % question.options.length}`);
    }
    result = await h.click(`next:${session._id}:${index}`);
  }
  return result;
}

describe('end-to-end domain workflow (in-memory database)', () => {
  it('saves onboarding, starts the first lesson, and never repeats onboarding', async () => {
    const h = harness();
    const first = await h.onboard();
    expect(h.user()).toMatchObject({ goal: 'work', level: 'zero', dailyMinutes: 5, onboardingStep: 3 });
    expect(textOf(first)).toContain('Dasar Hangul');
    expect(h.session().phase).toBe('INTRO');
    expect(textOf(await h.send('/start'))).not.toContain('1/3');
    expect(h.user().stats.streak).toBe(0);
  });
  it('can skip Hangul without falsely counting it as completed', async () => {
    const h = harness();
    expect(textOf(await h.onboard('hangul'))).toContain('langsung');
    await h.click('lesson:skip');
    expect(h.session().lessonId).toBe('day-2');
    expect(h.records('lessonProgress').find(progress => progress.lessonId === 'day-1')?.status).toBe('SKIPPED');
    expect(h.user().stats.completedLessons).toBe(0);
  });
  it('recovers exact progress after service restart and ignores stale/double answers', async () => {
    const h = harness(); await h.onboard();
    const id = h.session()._id;
    await h.click(`begin:${id}`);
    const feedback = await h.click(`answer:${id}:0:1`, '42', 900);
    expect(textOf(feedback)).toContain('✅ Benar');
    expect(await h.click(`answer:${id}:0:1`, '42', 900)).toEqual(feedback);
    await h.click(`answer:${id}:0:1`);
    expect(h.user().stats.xp).toBe(5);
    expect(h.records('exerciseAttempts')).toHaveLength(1);
    h.restart();
    expect(textOf(await h.click('nav:learn'))).toContain('✅ Benar');
    await h.click(`next:${id}:0`);
    await h.click(`answer:${id}:0:1`);
    expect(h.session().cursor).toBe(1);
    expect(h.records('exerciseAttempts')).toHaveLength(1);
  });
  it('commits completion, vocabulary, streak and XP once', async () => {
    const h = harness(); await h.onboard(); const id = h.session()._id;
    await finishActivity(h);
    expect(h.user().stats).toMatchObject({ completedLessons: 1, xp: 40, streak: 1, correct: 4, attempted: 4, wordsLearned: 6 });
    expect(h.records('vocabularyProgress')).toHaveLength(6);
    await h.click(`next:${id}:3`);
    expect(h.user().stats.xp).toBe(40);
    expect(h.records('analyticsEvents').filter(event => event.name === 'first_lesson_completed')).toHaveLength(1);
    expect(h.user().settings.reminderAsked).toBe(true);
  });
  it('continues past the original seven lessons and offers practice after the final review', async () => {
    const h = harness(); await h.onboard();
    for (const [index, lesson] of lessons.entries()) {
      if (index) {
        h.setNow(new Date(Date.UTC(2026, 9, 22 + index, 3)));
        await h.click('nav:learn');
      }
      expect(h.session().lessonId).toBe(lesson.id);
      const completed = await finishActivity(h);
      const buttons = completed?.messages[0]?.buttons?.flat();
      if (lesson.id === 'day-7') {
        expect(h.user().stats).toMatchObject({ completedLessons: 7, xp: 310, streak: 7, attempted: 34, correct: 34, wordsLearned: 33 });
        expect(buttons).toContainEqual(expect.objectContaining({ text: expect.stringContaining('Hari 8'), data: 'nav:learn' }));
        h.restart();
      }
      if (index === lessons.length - 1) {
        expect(buttons?.map(item => item.data)).toEqual(['nav:review', 'nav:exam', 'nav:ai', 'nav:home']);
      }
    }
    expect(h.user().stats).toMatchObject({ completedLessons: 21, xp: 930, streak: 21, attempted: 102, correct: 102, wordsLearned: vocabulary.size });
    expect(h.records('activitySessions').filter(session => session.status === 'COMPLETED')).toHaveLength(21);
    expect(textOf(await h.click('nav:progress'))).toContain('21/21');
    expect(textOf(await h.click('nav:learn'))).toContain('sudah selesai');
  });
  it('does not consume typing questions on unrelated text or navigation', async () => {
    const h = harness(); await h.onboard('hangul'); await h.click('lesson:skip');
    const id = h.session()._id;
    await h.click(`begin:${id}`);
    for (const [i, answer] of [1, 2, 3].entries()) { await h.click(`answer:${id}:${i}:${answer}`); await h.click(`next:${id}:${i}`); }
    expect(h.session().cursor).toBe(3);
    await h.send('what is this?');
    expect(h.records('exerciseAttempts')).toHaveLength(3);
    await h.send('📊 Progres Saya');
    await h.click('nav:learn');
    expect(h.session().cursor).toBe(3);
    await h.send('안녕하세요!');
    expect(h.session().phase).toBe('FEEDBACK');
  });
  it('reviews only due words and persists success and failure scheduling', async () => {
    const h = harness(); await h.onboard(); await finishActivity(h);
    expect(textOf(await h.click('nav:review'))).toContain('Belum ada');
    h.setNow(new Date('2026-10-23T04:00:00Z'));
    await h.click('nav:review'); await finishActivity(h);
    expect(h.user().stats.streak).toBe(2);
    expect(h.user().stats.xp).toBe(80);
    expect(h.records('vocabularyProgress').every(item => item.intervalDays === 3 && item.reviewCount === 1 && item.history[0])).toBe(true);
    expect(textOf(await h.click('nav:review'))).toContain('Belum ada');
    h.setNow(new Date('2026-10-27T04:00:00Z'));
    await h.click('nav:review'); await finishActivity(h, false);
    expect(h.records('vocabularyProgress').every(item => item.intervalDays === 1 && item.reviewCount === 2 && item.history[1] === false)).toBe(true);
    expect(h.records('aiUsage')).toHaveLength(0);
  });
  it('scores unofficial exams and caps daily completion rewards', async () => {
    const h = harness(); await h.onboard(); await h.click('nav:exam');
    expect(textOf(await h.click('nav:exam'))).toContain('tidak resmi');
    // The lesson remains resumable while an exam is active.
    const exam = h.records('activitySessions').find(session => session.kind === 'exam')!;
    await h.click(`begin:${exam._id}`);
    for (const [index, question] of sessionQuestions(exam as ActivitySession).entries()) {
      if (question.type === 'typing') throw new Error('Unexpected typing exercise');
      await h.click(`answer:${exam._id}:${index}:${question.answer}`); await h.click(`next:${exam._id}:${index}`);
    }
    expect(h.user().stats).toMatchObject({ examSessions: 1, examAttempted: 10, examCorrect: 10, xp: 65, streak: 0 });
    expect(h.records('rewards').filter(reward => reward.key.startsWith('exam:'))).toHaveLength(1);
    await h.click('nav:learn');
    expect(h.user().mode).toBe('lesson');
  });
  it('restricts admin stats and reports immature cohorts honestly', async () => {
    const h = harness(); await h.onboard();
    expect(textOf(await h.send('/stats'))).toContain('hanya tersedia untuk admin');
    const stats = textOf(await h.send('/stats', '99'));
    expect(stats).toContain('Pengguna: 2');
    expect(stats).toContain('Jendela pengamatan belum cukup');
    expect(stats).toContain('Pesan AI berhasil: 0');
  });
  it('keeps user sessions isolated', async () => {
    const h = harness(); await h.onboard(); const id = h.session()._id;
    await h.send('/start', '99'); await h.click('on:goal:eps', '99'); await h.click('on:level:zero', '99'); await h.click('on:minutes:5', '99');
    expect(textOf(await h.click(`begin:${id}`, '99'))).toContain('sebelumnya');
    expect(h.records('activitySessions').find(session => session._id.equals(id))?.phase).toBe('INTRO');
  });
  it('rolls back an answer if any related write fails and permits a safe retry', async () => {
    const h = harness(); await h.onboard(); const id = h.session()._id;
    await h.click(`begin:${id}`);
    const create = vi.spyOn(h.db.rewards, 'insertOne').mockRejectedValueOnce(new Error('database write failure'));
    await expect(h.click(`answer:${id}:0:1`, '42', 800)).rejects.toThrow('database write failure');
    expect(h.session().phase).toBe('QUESTION');
    expect(h.records('exerciseAttempts')).toHaveLength(0);
    expect(h.user().stats.xp).toBe(0);
    create.mockRestore();
    await h.click(`answer:${id}:0:1`, '42', 800);
    expect(h.records('exerciseAttempts')).toHaveLength(1);
    expect(h.user().stats.xp).toBe(5);
  });
  it('leaves AI mode when the user opens a review with no due words', async () => {
    const h = harness(); await h.onboard(); await h.click('ai:introduction');
    await h.click('nav:review');
    expect(h.user().mode).toBe('menu');
    expect((await h.send('물')).aiRequestId).toBeUndefined();
    expect(h.records('aiUsage')).toHaveLength(0);
  });
});
