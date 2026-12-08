import { randomUUID } from 'node:crypto';
import { transaction, type Database } from '../database/client.js';

// Polling must have one owner. A DB lease prevents overlapping Railway deploys
// from running two pollers, cron loops or per-user queues against the same token.
export class RuntimeLease {
  readonly owner = randomUUID();
  private id: string;
  constructor(private db: Database, botId: string) { this.id = `poller:${botId}`; }
  async acquire(now = new Date()): Promise<void> {
    await transaction(this.db, async tx => {
      const current = await tx.runtimeLeases.findOne({ _id: this.id }, tx.options);
      if (current && current.expiresAt > now && current.owner !== this.owner) throw new Error('Another poller owns the bot. Stop it or wait 45 seconds.');
      await tx.runtimeLeases.updateOne({ _id: this.id }, { $set: { owner: this.owner, expiresAt: new Date(now.getTime() + 45000) } }, { ...tx.options, upsert: true });
    });
  }
  async renew(now = new Date()): Promise<void> {
    const result = await this.db.runtimeLeases.updateOne({ _id: this.id, owner: this.owner, expiresAt: { $gt: now } }, { $set: { expiresAt: new Date(now.getTime() + 45000) } });
    if (result.matchedCount !== 1) throw new Error('Polling lease lost');
  }
  async release(): Promise<void> {
    await this.db.runtimeLeases.deleteOne({ _id: this.id, owner: this.owner });
  }
}
