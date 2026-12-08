import { ObjectId } from 'mongodb';
import type { ActionContext } from '../../services/types.js';
import { dayKey } from '../../utils/time.js';

export const eventNames = [
  'bot_started', 'onboarding_started', 'onboarding_completed', 'first_lesson_started', 'first_lesson_completed',
  'lesson_started', 'lesson_completed', 'question_answered', 'vocabulary_review_started', 'vocabulary_review_completed',
  'ai_practice_started', 'ai_message_sent', 'eps_practice_started', 'eps_practice_completed',
  'reminder_enabled', 'reminder_disabled', 'user_returned',
] as const;
export type EventName = typeof eventNames[number];

export async function track(ctx: ActionContext, name: EventName, properties: Record<string, unknown> = {}, suffix = ''): Promise<void> {
  const key = `${ctx.eventKey}:${name}:${suffix}`;
  await ctx.tx.analyticsEvents.updateOne({ key }, { $setOnInsert: { _id: new ObjectId(), key, userId: ctx.user._id, name, day: dayKey(ctx.now, ctx.config.DEFAULT_TIMEZONE), properties, createdAt: ctx.now } }, { ...ctx.tx.options, upsert: true });
}
