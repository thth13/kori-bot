import { ObjectId } from 'mongodb';
import type { ActionContext } from '../../services/types.js';
import { dayKey } from '../../utils/time.js';
import { advanceStreak } from './rules.js';

export async function award(ctx: ActionContext, key: string, xp: number): Promise<number> {
  const existing = await ctx.tx.rewards.findOne({ userId: ctx.user._id, key }, ctx.tx.options);
  if (existing) return 0;
  await ctx.tx.rewards.insertOne({ _id: new ObjectId(), userId: ctx.user._id, key, xp, createdAt: ctx.now }, ctx.tx.options);
  ctx.user.stats.xp += xp;
  return xp;
}
export function qualifyDay(ctx: ActionContext): void {
  Object.assign(ctx.user.stats, advanceStreak(ctx.user.stats, dayKey(ctx.now, ctx.user.settings.timezone)));
}
