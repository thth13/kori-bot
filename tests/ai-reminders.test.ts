import { describe, expect, it, vi } from 'vitest';
import { harness, textOf } from './support/harness.js';
import { AIService, type TutorGateway } from '../src/modules/ai/service.js';
import { ReminderService } from '../src/modules/reminders/service.js';

describe('AI usage and retries', () => {
  it('enforces a daily limit, keeps history bounded and replays without another call', async () => {
    const h = harness(); h.config.DAILY_AI_MESSAGE_LIMIT = 10; await h.onboard(); await h.click('ai:introduction');
    const gateway = { reply: vi.fn<TutorGateway['reply']>().mockResolvedValue({ text: '안녕하세요! Halo! 이름이 뭐예요? (Siapa namamu?)', inputTokens: 100, outputTokens: 30 }) };
    const ai = new AIService(h.db, h.config, gateway);
    for (let i = 0; i < 10; i++) {
      const reserved = await h.send('안녕하세요');
      expect(reserved.aiRequestId).toBeDefined();
      await ai.finish(reserved.aiRequestId!);
      if (i === 0) await ai.finish(reserved.aiRequestId!);
    }
    expect(gateway.reply).toHaveBeenCalledTimes(10);
    expect(h.records('aiConversations')[0]!.messages).toHaveLength(10);
    expect(h.records('aiUsage')[0]).toMatchObject({ reserved: 10, successful: 10, inputTokens: 1000, outputTokens: 300 });
    expect(textOf(await h.send('안녕하세요'))).toContain('sudah habis');
    expect(h.user().stats.xp).toBe(0);
    h.setNow(new Date('2026-10-23T03:00:00Z'));
    expect((await h.send('안녕하세요')).aiRequestId).toBeDefined();
  });
  it('refunds provider failures exactly once', async () => {
    const h = harness(); await h.onboard(); await h.click('ai:work');
    const ai = new AIService(h.db, h.config, { reply: async () => { throw new Error('provider unavailable'); } });
    const request = (await h.send('공장')).aiRequestId!;
    expect(textOf(await ai.finish(request))).toContain('dikembalikan');
    await ai.finish(request); await ai.refund(request);
    expect(h.records('aiUsage')[0]).toMatchObject({ reserved: 0, successful: 0 });
    expect(h.user().credits).toBe(100);
  });
  it('recovers crash-abandoned requests without repeating a paid call', async () => {
    const h = harness(); await h.onboard(); await h.click('ai:food');
    const id = (await h.send('밥 주세요')).aiRequestId!;
    await h.db.aiRequests.updateOne({ _id: id }, { $set: { status: 'RUNNING' } });
    const gateway = { reply: vi.fn<TutorGateway['reply']>() };
    const ai = new AIService(h.db, h.config, gateway);
    await ai.recoverAbandoned(new Date('2026-10-22T03:05:00Z'));
    await ai.finish(id);
    expect(gateway.reply).not.toHaveBeenCalled();
    expect(h.records('aiUsage')[0]!.reserved).toBe(0);
  });
  it('timezone changes cannot reset the AI quota', async () => {
    const h = harness(); h.config.DAILY_AI_MESSAGE_LIMIT = 1;
    h.setNow(new Date('2026-10-22T16:30:00Z'));
    await h.onboard(); await h.click('ai:introduction'); await h.send('안녕하세요');
    await h.click('zone:Asia/Seoul'); await h.click('ai:introduction');
    expect(textOf(await h.send('안녕하세요'))).toContain('sudah habis');
    expect(h.records('aiUsage')).toHaveLength(1);
  });
});

describe('reminder deduplication and preferences', () => {
  it('sends at most once across repeated scheduler instances', async () => {
    const h = harness(); await h.onboard(); await h.click('reminder:on');
    const send = vi.fn().mockResolvedValue(undefined);
    const now = new Date('2026-10-22T12:00:00Z');
    await new ReminderService(h.db, h.config, send).tick(now);
    await new ReminderService(h.db, h.config, send).tick(now);
    expect(send).toHaveBeenCalledTimes(1);
    expect(h.records('reminderDeliveries')[0]!.status).toBe('SENT');
  });
  it('skips disabled, blocked and already-completed users', async () => {
    const h = harness(); await h.onboard();
    const send = vi.fn().mockResolvedValue(undefined), service = new ReminderService(h.db, h.config, send);
    const now = new Date('2026-10-22T12:00:00Z');
    await service.tick(now); expect(send).not.toHaveBeenCalled();
    await h.click('reminder:on');
    await h.db.users.updateOne({ _id: h.user()._id }, { $set: { blockedAt: now } });
    await service.tick(now); expect(send).not.toHaveBeenCalled();
    await h.db.users.updateOne({ _id: h.user()._id }, { $set: { blockedAt: null, 'stats.lastLearningDay': '2026-10-22' } });
    await service.tick(now); expect(send).not.toHaveBeenCalled();
  });
  it('marks forbidden deliveries and never resends uncertain failures', async () => {
    const h = harness(); await h.onboard(); await h.click('reminder:on');
    const send = vi.fn().mockRejectedValue({ name: 'GrammyError', error_code: 403 });
    const now = new Date('2026-10-22T12:00:00Z');
    const service = new ReminderService(h.db, h.config, send);
    await service.tick(now); await service.tick(now);
    expect(send).toHaveBeenCalledTimes(1);
    expect(h.user().blockedAt).toBeInstanceOf(Date);
    expect(h.records('reminderDeliveries')[0]!.status).toBe('FAILED');
  });
});
