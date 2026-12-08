import { run } from '@grammyjs/runner';
import type { Bot } from 'grammy';
import type { Update } from 'grammy/types';
import type { Database } from '../database/client.js';
import { invoicePack, recordPayment } from '../modules/billing/service.js';
import { logger, safeError } from '../utils/logger.js';

export function runPolling(bot: Bot, db: Database) {
  const receipts = new WeakMap<Update, string>();
  return run({
    api: {
      async getUpdates(...args: Parameters<typeof bot.api.getUpdates>) {
        const updates = await bot.api.getUpdates(...args);
        // The runner advances Telegram's offset as soon as this batch returns.
        // Commit purchases first so a crash or database outage can replay them.
        for (const update of updates) {
          const message = update.message;
          if (message?.chat.type !== 'private') continue;
          const refund = message.refunded_payment;
          const payment = refund ?? message.successful_payment;
          if (!payment) continue;
          const owner = String(message.chat.id);
          if (!invoicePack(owner, payment)) {
            logger.warn({ updateId: update.update_id }, 'Unrecognized Stars receipt');
            receipts.set(update, 'Kami belum bisa mencocokkan transaksi ini. Hubungi /paysupport.');
            continue;
          }
          receipts.set(update, await recordPayment(db, owner, payment, Boolean(refund)));
        }
        return updates;
      },
    },
    async handleUpdate(update: Update) {
      const receipt = receipts.get(update);
      if (receipt && update.message) {
        await bot.api.sendMessage(update.message.chat.id, receipt).catch(error =>
          logger.warn({ updateId: update.update_id, error: safeError(error) }, 'Could not send Stars receipt'));
      } else {
        await bot.handleUpdate(update);
      }
    },
    errorHandler: bot.errorHandler,
  }, { sink: { concurrency: 20 }, runner: { silent: true, fetch: { allowed_updates: ['message', 'callback_query', 'my_chat_member', 'pre_checkout_query'] } } });
}
