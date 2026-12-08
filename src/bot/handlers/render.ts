import { GrammyError, InlineKeyboard, type Context } from 'grammy';
import { ObjectId } from 'mongodb';
import type { Database } from '../../database/client.js';
import type { View } from '../../services/types.js';
import { mainKeyboard } from '../keyboards/menu.js';

export async function render(ctx: Context, result: View, db: Database): Promise<void> {
  for (const item of result.messages) {
    const inline = item.buttons ? new InlineKeyboard(item.buttons.map(row => row.map(button => ({ text: button.text, callback_data: button.data })))) : undefined;
    let messageId: number | undefined;
    if (item.edit && ctx.callbackQuery?.message && result.messages.length === 1) {
      try {
        const edited = await ctx.editMessageText(item.text, { reply_markup: inline });
        messageId = typeof edited === 'boolean' ? ctx.callbackQuery.message.message_id : edited.message_id;
      } catch (error) {
        if (error instanceof GrammyError && error.description.includes('message is not modified')) messageId = ctx.callbackQuery.message.message_id;
        else if (!(error instanceof GrammyError && error.error_code === 400)) throw error;
      }
    }
    if (messageId === undefined) {
      const sent = await ctx.reply(item.text, { reply_markup: item.menu ? mainKeyboard : inline });
      messageId = sent.message_id;
    }
    if (item.prompt) await db.activitySessions.updateOne({ _id: new ObjectId(item.prompt.sessionId), cursor: item.prompt.cursor, phase: 'QUESTION', status: 'ACTIVE' }, { $set: { promptId: messageId } });
  }
}
