import { randomUUID } from 'node:crypto';
import { invoicePack, packs, TEXT_PRICE } from '../modules/billing/service.js';
import { Bot } from 'grammy';
import { sequentialize } from '@grammyjs/runner';
import type { Database } from '../database/client.js';
import type { Config } from '../config/env.js';
import type { Dispatcher } from '../services/dispatcher.js';
import type { AIService } from '../modules/ai/service.js';
import { logger, safeError } from '../utils/logger.js';
import { render } from './handlers/render.js';
import { rateLimit } from './middleware/rate-limit.js';

export function createBot(config: Config, db: Database, dispatcher: Dispatcher, ai: AIService) {
  const bot = new Bot(config.TELEGRAM_BOT_TOKEN);
  // Keep learning records and AI context private to direct conversations.
  bot.use(async (ctx, next) => {
    if (ctx.chat?.type !== 'private' && !ctx.preCheckoutQuery) return;
    if (ctx.callbackQuery) await ctx.answerCallbackQuery().catch(() => undefined);
    await next();
  });
  const purchasesEnabled = Boolean(config.OPENAI_API_KEY && config.DAILY_AI_MESSAGE_LIMIT > 0);
  bot.on('pre_checkout_query', ctx => {
    const valid = purchasesEnabled && invoicePack(String(ctx.from.id), ctx.preCheckoutQuery);
    return valid ? ctx.answerPreCheckoutQuery(true) : ctx.answerPreCheckoutQuery(false, { error_message: 'Paket ini tidak tersedia. Buka /balance untuk melihat pilihan terbaru.' });
  });
  bot.use(sequentialize(ctx => ctx.from?.id.toString()));
  bot.use(rateLimit());
  bot.callbackQuery(/^buy:(\d+)$/, async ctx => {
    const pack = packs.find(item => String(item.stars) === ctx.match[1]);
    if (!pack || !purchasesEnabled) return ctx.reply('Pembelian kredit belum tersedia.');
    return ctx.api.sendInvoice(ctx.from.id, `${pack.credits} kredit Kori`,
      `Isi ulang sekali bayar. Kredit tidak kedaluwarsa. Satu balasan AI memakai ${TEXT_PRICE} kredit. Bantuan: /paysupport.`,
      `points:v1:${ctx.from.id}:${pack.stars}:${randomUUID()}`, 'XTR',
      [{ label: `${pack.credits} kredit`, amount: pack.stars }], { provider_token: '', start_parameter: 'balance' });
  });
  bot.on('my_chat_member', async ctx => {
    const blocked = ctx.myChatMember.new_chat_member.status === 'kicked';
    await db.users.updateOne({ telegramId: String(ctx.from.id) }, { $set: { blockedAt: blocked ? new Date() : null } });
  });
  bot.on(['message:text', 'callback_query:data'], async ctx => {
    if (!ctx.from || !ctx.chat) return;
    try {
      let result = await dispatcher.handle({
        updateId: ctx.update.update_id, telegramId: String(ctx.from.id), chatId: String(ctx.chat.id),
        text: ctx.message?.text, callback: ctx.callbackQuery?.data,
        replyToMessageId: ctx.message?.reply_to_message?.message_id,
        sentAt: ctx.message ? new Date(ctx.message.date * 1000) : undefined,
      });
      if (result.aiRequestId) {
        await ctx.replyWithChatAction('typing').catch(() => undefined);
        result = await ai.finish(result.aiRequestId);
      }
      await render(ctx, result, db);
    } catch (error) {
      logger.error({ error: safeError(error), updateId: ctx.update.update_id }, 'Update processing failed');
      if (safeError(error).code === 403) await db.users.updateOne({ telegramId: String(ctx.from.id) }, { $set: { blockedAt: new Date() } }).catch(() => undefined);
      else await ctx.reply('Maaf, ada gangguan sementara. Buka /menu lalu pilih kegiatanmu lagi untuk melanjutkan.').catch(() => undefined);
    }
  });
  bot.on('message', ctx => ctx.reply('Untuk saat ini, Kori menerima teks dan tombol. Pilih kegiatan melalui /menu.'));
  bot.catch(error => logger.error({ error: safeError(error.error), updateId: error.ctx.update.update_id }, 'Telegram handler failed'));
  return bot;
}
