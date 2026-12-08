import { expect, it, vi } from 'vitest';
import { GrammyError, type Context } from 'grammy';
import { ObjectId } from 'mongodb';
import { newActivity, type ActivitySession } from '../src/database/models.js';
import { render } from '../src/bot/handlers/render.js';
import { sessionView } from '../src/modules/lessons/service.js';
import { lessons, selectExamQuestions } from '../src/content/catalog.js';
import { memoryDatabase } from './support/memory-db.js';
import type { View } from '../src/services/types.js';

function withinTelegramLimits(value: View): void {
  for (const message of value.messages) {
    expect(message.text.length).toBeLessThanOrEqual(4096);
    for (const row of message.buttons ?? []) for (const button of row) {
      expect(Buffer.byteLength(button.data, 'utf8')).toBeLessThanOrEqual(64);
      expect(button.text.length).toBeGreaterThan(0);
    }
  }
}
it('all lessons fit Telegram message and callback limits', () => {
  for (const lesson of lessons) {
    const session = { _id: new ObjectId('012345678901234567890123'), title: lesson.title, intro: lesson.explanation + '\n' + lesson.vocabulary.map(word => `${word.korean} (${word.romanized}) — ${word.indonesian}`).join('\n'), questions: lesson.questions, status: 'ACTIVE', phase: 'INTRO', cursor: 0, feedback: '' } as unknown as ActivitySession;
    withinTelegramLimits(sessionView(session));
    for (const [index, question] of lesson.questions.entries()) {
      withinTelegramLimits(sessionView({ ...session, phase: 'QUESTION', cursor: index }));
      withinTelegramLimits(sessionView({ ...session, phase: 'FEEDBACK', cursor: index, feedback: question.explanation }));
    }
  }
});
it('rotating mixed-category exams expose every authored question within four sessions', () => {
  const questions = Array.from({ length: 4 }, (_, index) => selectExamQuestions(index));
  expect(new Set(questions.flat().map(question => question.id)).size).toBe(30);
  for (const session of questions) {
    expect(session).toHaveLength(10);
    expect(new Set(session.map(question => question.category)).size).toBe(4);
  }
});
it('edits inline exercise messages and stores the displayed question ID', async () => {
  const { db } = memoryDatabase();
  const session = { ...newActivity({ userId: new ObjectId(), kind: 'lesson', title: 'Test', intro: '', summary: '', questions: [], vocabulary: [] }, new Date()), phase: 'QUESTION' };
  await db.activitySessions.insertOne(session);
  const ctx = { callbackQuery: { message: { message_id: 100 } }, editMessageText: vi.fn().mockResolvedValue({ message_id: 100 }), reply: vi.fn() } as unknown as Context;
  await render(ctx, { messages: [{ text: 'Soal 1/4', edit: true, prompt: { sessionId: session._id.toHexString(), cursor: 0 } }] }, db);
  expect(ctx.editMessageText).toHaveBeenCalledTimes(1);
  expect(ctx.reply).not.toHaveBeenCalled();
  expect((await db.activitySessions.findOne({ _id: session._id }))?.promptId).toBe(100);
});
it('does not duplicate a message when Telegram says it has not changed', async () => {
  const { db } = memoryDatabase();
  const error = new GrammyError('Call failed', { ok: false, error_code: 400, description: 'Bad Request: message is not modified' }, 'editMessageText', {});
  const ctx = { callbackQuery: { message: { message_id: 100 } }, editMessageText: vi.fn().mockRejectedValue(error), reply: vi.fn() } as unknown as Context;
  await render(ctx, { messages: [{ text: 'Soal 1/4', edit: true }] }, db);
  expect(ctx.reply).not.toHaveBeenCalled();
});
