import { ObjectId } from 'mongodb';
import type { Config } from '../../config/env.js';
import { isUnique, type Database } from '../../database/client.js';
import { dayKey, reminderIsDue } from '../../utils/time.js';
import { logger, safeError } from '../../utils/logger.js';

export type ReminderSender = (chatId: string, text: string) => Promise<void>;
export class ReminderService {
  private running = false;
  constructor(private db: Database, private config: Config, private send: ReminderSender) {}
  async tick(now = new Date()): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      let cursor: ObjectId | undefined;
      while (true) {
        const users = await this.db.users.find({ onboardedAt: { $ne: null }, blockedAt: null, 'settings.reminders': true, ...(cursor ? { _id: { $gt: cursor } } : {}) }).sort({ _id: 1 }).limit(200).toArray();
        for (const user of users) {
          if (!reminderIsDue(now, user.settings.timezone, user.settings.reminderTime, this.config.REMINDER_GRACE_MINUTES)) continue;
          const day = dayKey(now, user.settings.timezone);
          if (user.stats.lastLearningDay >= day) continue;
          const delivery = { _id: new ObjectId(), userId: user._id, day, createdAt: now, status: 'CLAIMED', sentAt: null };
          try { await this.db.reminderDeliveries.insertOne(delivery); }
          catch (error) { if (isUnique(error)) continue; throw error; }
          // Claim is durable before send. Never retry ambiguous delivery failures.
          const current = await this.db.users.findOne({ _id: user._id });
          if (!current?.settings.reminders || current.blockedAt || current.settings.timezone !== user.settings.timezone || current.settings.reminderTime !== user.settings.reminderTime || current.stats.lastLearningDay >= day) {
            await this.db.reminderDeliveries.updateOne({ _id: delivery._id }, { $set: { status: 'CANCELLED' } });
            continue;
          }
          try {
            await this.send(user.chatId, `🇰🇷 Halo! Sudah siap belajar bahasa Korea hari ini?\n\nCukup ${user.dailyMinutes} menit untuk melanjutkan progresmu! 🔥`);
            await this.db.reminderDeliveries.updateOne({ _id: delivery._id }, { $set: { status: 'SENT', sentAt: new Date() } });
          } catch (error) {
            const metadata = safeError(error);
            logger.warn({ error: metadata, deliveryId: delivery._id.toHexString() }, 'Reminder delivery failed');
            if (metadata.code === 403) await this.db.users.updateOne({ _id: user._id }, { $set: { blockedAt: new Date() } });
            await this.db.reminderDeliveries.updateOne({ _id: delivery._id }, { $set: { status: 'FAILED' } });
          }
          await new Promise(resolve => setTimeout(resolve, 80));
        }
        if (users.length < 200) break;
        cursor = users[users.length - 1]!._id;
      }
    } finally { this.running = false; }
  }
}
