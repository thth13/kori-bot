import { MongoServerError } from 'mongodb';
import type { Database } from './client.js';
import { collectionNames, type Documents } from './models.js';

export const schemaVersion = '002_native_mongodb_indexes';
interface IndexDefinition {
  collection: keyof Documents;
  key: Record<string, 1 | -1>;
  name: string;
  unique?: boolean;
  expireAfterSeconds?: number;
}
const index = (collection: keyof Documents, key: Record<string, 1 | -1>, unique = false): IndexDefinition => ({ collection, key, unique, name: `${collectionNames[collection]}_${Object.keys(key).join('_')}_${unique ? 'key' : 'idx'}` });
export const indexes: IndexDefinition[] = [
  index('users', { telegramId: 1 }, true), index('users', { createdAt: 1 }), index('users', { lastSeenAt: 1 }), index('users', { signupDay: 1 }),
  index('users', { 'settings.reminders': 1, blockedAt: 1, _id: 1 }),
  index('lessons', { order: 1 }, true), index('lessons', { moduleId: 1 }),
  index('activitySessions', { userId: 1, kind: 1, status: 1 }),
  index('lessonProgress', { userId: 1, lessonId: 1 }, true),
  index('exerciseAttempts', { sessionId: 1, cursor: 1 }, true), index('exerciseAttempts', { userId: 1, kind: 1 }),
  index('vocabularyProgress', { userId: 1, vocabularyId: 1 }, true), index('vocabularyProgress', { userId: 1, nextReviewAt: 1 }),
  index('rewards', { userId: 1, key: 1 }, true), index('aiConversations', { userId: 1 }, true),
  index('aiUsage', { userId: 1, day: 1 }, true), index('aiUsage', { day: 1 }),
  index('aiRequests', { status: 1, createdAt: 1 }),
  index('analyticsEvents', { key: 1 }, true), index('analyticsEvents', { name: 1, day: 1 }), index('analyticsEvents', { userId: 1, name: 1 }),
  index('dailyActivity', { userId: 1, day: 1 }, true), index('dailyActivity', { day: 1 }),
  index('reminderDeliveries', { userId: 1, day: 1 }, true), index('subscriptions', { userId: 1 }, true),
  index('payments', { telegramPaymentChargeId: 1 }, true), index('payments', { userId: 1, createdAt: 1 }),
  { collection: 'processedUpdates', key: { expiresAt: 1 }, name: 'expiresAt_ttl', expireAfterSeconds: 0 },
  { collection: 'aiRequests', key: { expiresAt: 1 }, name: 'expiresAt_ttl', expireAfterSeconds: 0 },
];

export async function ensureIndexes(db: Database): Promise<void> {
  const existingNames = new Set((await db.raw.listCollections({}, { nameOnly: true }).toArray()).map(item => item.name));
  for (const name of Object.values(collectionNames)) {
    if (existingNames.has(name)) continue;
    try { await db.raw.createCollection(name); }
    catch (error) { if (!(error instanceof MongoServerError && error.code === 48)) throw error; }
  }
  // Reconcile indexes on every run; keep any compatible existing index name.
  // Never drop collections, rewrite progress, or silently weaken a constraint.
  for (const spec of indexes) {
    const collection = db.raw.collection(collectionNames[spec.collection]);
    const existing = (await collection.listIndexes().toArray()).find(item => JSON.stringify(item.key) === JSON.stringify(spec.key));
    if (existing) {
      if (Boolean(existing.unique) !== Boolean(spec.unique) || existing.expireAfterSeconds !== spec.expireAfterSeconds || existing.sparse || existing.partialFilterExpression || existing.collation) throw new Error(`Incompatible index options: ${collection.collectionName}.${existing.name}`);
      continue;
    }
    await collection.createIndex(spec.key, { name: spec.name, ...(spec.unique ? { unique: true } : {}), ...(spec.expireAfterSeconds !== undefined ? { expireAfterSeconds: spec.expireAfterSeconds } : {}) });
  }
  await db.schemaMigrations.updateOne({ _id: schemaVersion }, { $setOnInsert: { appliedAt: new Date() } }, { upsert: true });
}
