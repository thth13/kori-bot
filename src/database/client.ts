import { MongoClient, MongoServerError, type ClientSession, type Collection, type Db } from 'mongodb';
import { collectionNames, type Documents } from './models.js';

export type Collections = { [K in keyof Documents]: Collection<Documents[K]> };
export type Tx = Collections & { options: { session?: ClientSession } };
export interface Database extends Tx {
  raw: Db;
  connect(): Promise<void>;
  close(): Promise<void>;
  transaction<T>(action: (tx: Tx) => Promise<T>): Promise<T>;
}
export const isUnique = (error: unknown): boolean => error instanceof MongoServerError && error.code === 11000;
export function required<T>(value: T | null): T {
  if (value === null) throw new Error('Database record not found');
  return value;
}

// These are actual driver collections: native filters/operators and explicit sessions.
export function createDatabase(uri: string): Database {
  if (!/^mongodb(?:\+srv)?:\/\/[^/]+\/[^?\/]+(?:\?.*)?$/.test(uri)) throw new Error('DATABASE_URL must include a MongoDB database name');
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000, connectTimeoutMS: 10000, timeoutMS: 15000, maxPoolSize: 20 });
  const raw = client.db();
  const collection = <K extends keyof Documents>(key: K): Collection<Documents[K]> =>
    raw.collection<Documents[K]>(collectionNames[key]);
  const collections: Collections = {
    paymentSupport: collection('paymentSupport'),
    users: collection('users'),
    curriculumModules: collection('curriculumModules'),
    lessons: collection('lessons'),
    vocabulary: collection('vocabulary'),
    activitySessions: collection('activitySessions'),
    lessonProgress: collection('lessonProgress'),
    exerciseAttempts: collection('exerciseAttempts'),
    vocabularyProgress: collection('vocabularyProgress'),
    rewards: collection('rewards'),
    aiConversations: collection('aiConversations'),
    aiUsage: collection('aiUsage'),
    aiRequests: collection('aiRequests'),
    analyticsEvents: collection('analyticsEvents'),
    dailyActivity: collection('dailyActivity'),
    reminderDeliveries: collection('reminderDeliveries'),
    subscriptions: collection('subscriptions'),
    payments: collection('payments'),
    processedUpdates: collection('processedUpdates'),
    runtimeLeases: collection('runtimeLeases'),
    schemaMigrations: collection('schemaMigrations'),
  };
  return {
    ...collections, raw, options: {},
    async connect() { await client.connect(); },
    async close() { await client.close(); },
    async transaction<T>(action: (tx: Tx) => Promise<T>): Promise<T> {
      // The driver retries transient writes and uncertain commits. Duplicate-key
      // races (e.g. concurrent first messages) require a fresh transaction.
      for (let attempt = 0; ; attempt++) {
        try {
          return await client.withSession(session => session.withTransaction(
            () => action({ ...collections, options: { session } }),
            { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' }, readPreference: 'primary', timeoutMS: 15000, maxCommitTimeMS: 10000 },
          ));
        } catch (error) {
          if (!isUnique(error) || attempt >= 4) throw error;
          await new Promise(resolve => setTimeout(resolve, 40 * (attempt + 1)));
        }
      }
    },
  };
}
export function transaction<T>(db: Database, action: (tx: Tx) => Promise<T>): Promise<T> {
  return db.transaction(action);
}
