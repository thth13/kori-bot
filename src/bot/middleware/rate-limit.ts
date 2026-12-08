import type { Context, NextFunction } from 'grammy';

export function rateLimit() {
  const entries = new Map<number, { tokens: number; at: number; warned: boolean }>();
  let nextCleanup = Date.now() + 60000;
  return async (ctx: Context, next: NextFunction): Promise<void> => {
    if (!ctx.from) return;
    const now = Date.now();
    if (now >= nextCleanup) {
      for (const [id, bucket] of entries) if (now - bucket.at > 120000) entries.delete(id);
      nextCleanup = now + 60000;
    }
    const bucket = entries.get(ctx.from.id) ?? { tokens: 10, at: now, warned: false };
    bucket.tokens = Math.min(10, bucket.tokens + (now - bucket.at) / 1000);
    bucket.at = now;
    entries.set(ctx.from.id, bucket);
    if (bucket.tokens < 1) {
      if (!bucket.warned) { bucket.warned = true; await ctx.reply('Pelan-pelan, ya. Tunggu beberapa detik sebelum mengirim lagi.'); }
      return;
    }
    bucket.tokens -= 1;
    bucket.warned = false;
    await next();
  };
}
