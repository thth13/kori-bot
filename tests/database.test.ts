import { describe, expect, it, vi } from 'vitest';
import { ObjectId, type Db } from 'mongodb';
import { createDatabase } from '../src/database/client.js';
import { collectionNames } from '../src/database/models.js';
import { ensureIndexes, schemaVersion } from '../src/database/indexes.js';
import { seedContent } from '../src/database/seed.js';
import { lessons, vocabulary } from '../src/content/catalog.js';
import { RuntimeLease } from '../src/services/lease.js';
import { harness } from './support/harness.js';
import { memoryDatabase } from './support/memory-db.js';

interface StoredIndex {
  name: string; key: Record<string, number>; unique?: boolean;
  expireAfterSeconds?: number; partialFilterExpression?: Record<string, unknown>;
}
function migrationHarness() {
  const memory = memoryDatabase();
  const collections = new Map<string, StoredIndex[]>([
    ['User', [{ name: 'existing_telegram_id', key: { telegramId: 1 }, unique: true }]],
  ]);
  const createIndex = vi.fn(async (name: string, key: StoredIndex['key'], options: Omit<StoredIndex, 'key'>) => {
    collections.get(name)!.push({ key, ...options });
    return options.name;
  });
  memory.db.raw = {
    listCollections: () => ({ toArray: async () => [...collections.keys()].map(name => ({ name })) }),
    createCollection: async (name: string) => { collections.set(name, []); },
    collection: (name: string) => ({
      collectionName: name,
      listIndexes: () => ({ toArray: async () => collections.get(name)! }),
      createIndex: (key: StoredIndex['key'], options: Omit<StoredIndex, 'key'>) => createIndex(name, key, options),
    }),
  } as unknown as Db;
  return { ...memory, collections, createIndex };
}

describe('native MongoDB persistence', () => {
  it('uses stable collection names and requires an explicit database without opening a connection', async () => {
    expect(() => createDatabase('mongodb://localhost:27017')).toThrow('database name');
    const db = createDatabase('mongodb://localhost:27017/kori?replicaSet=rs0');
    expect(db.users.collectionName).toBe('User');
    expect(db.lessonProgress.collectionName).toBe('UserLessonProgress');
    expect(db.raw.databaseName).toBe('kori');
    await db.close();
  });

  it('reconciles indexes idempotently and preserves compatible existing names', async () => {
    const h = migrationHarness();
    await ensureIndexes(h.db);
    const calls = h.createIndex.mock.calls.length;
    expect([...h.collections.keys()].sort()).toEqual(Object.values(collectionNames).sort());
    expect(h.collections.get('User')!.filter(index => index.key.telegramId)).toEqual([
      { name: 'existing_telegram_id', key: { telegramId: 1 }, unique: true },
    ]);
    expect(h.collections.get('Reward')).toContainEqual(expect.objectContaining({ key: { userId: 1, key: 1 }, unique: true }));
    expect(h.collections.get('ReminderDelivery')).toContainEqual(expect.objectContaining({ key: { userId: 1, day: 1 }, unique: true }));
    for (const collection of ['AIRequest', 'ProcessedUpdate']) {
      expect(h.collections.get(collection)).toContainEqual(expect.objectContaining({ key: { expiresAt: 1 }, expireAfterSeconds: 0 }));
    }
    const firstMigration = h.records('schemaMigrations');
    await ensureIndexes(h.db);
    expect(h.createIndex).toHaveBeenCalledTimes(calls);
    expect(h.records('schemaMigrations')).toEqual(firstMigration);
    expect(firstMigration[0]?._id).toBe(schemaVersion);
  });

  it.each([
    { unique: false },
    { unique: true, partialFilterExpression: { telegramId: { $exists: true } } },
  ])('refuses incompatible indexes instead of silently accepting weaker constraints: %j', async options => {
    const h = migrationHarness();
    h.collections.set('User', [{ name: 'custom_constraint', key: { telegramId: 1 }, ...options }]);
    await expect(ensureIndexes(h.db)).rejects.toThrow('Incompatible index options');
    expect(h.collections.get('User')).toHaveLength(1);
    expect(h.records('schemaMigrations')).toHaveLength(0);
  });

  it('seeds twice without resetting existing user progress, BSON IDs or active sessions', async () => {
    const h = harness();
    await h.onboard();
    const id = h.session()._id;
    await h.click(`begin:${id}`);
    await h.click(`answer:${id}:0:1`);
    const user = h.user(), session = h.session(), attempts = h.records('exerciseAttempts');
    await seedContent(h.db);
    await seedContent(h.db);
    expect(h.records('lessons')).toHaveLength(lessons.length);
    expect(h.records('vocabulary')).toHaveLength(vocabulary.size);
    expect(h.user()).toEqual(user);
    expect(h.session()).toEqual(session);
    expect(h.records('exerciseAttempts')).toEqual(attempts);
    expect(h.user()._id).toBeInstanceOf(ObjectId);
    expect(h.session().userId.equals(h.user()._id)).toBe(true);
  });

  it('keeps one polling owner and rejects renewal by the previous owner after expiry', async () => {
    const { db } = memoryDatabase();
    const first = new RuntimeLease(db, '123'), second = new RuntimeLease(db, '123');
    const now = new Date('2026-10-22T00:00:00Z');
    await first.acquire(now);
    await expect(second.acquire(now)).rejects.toThrow('Another poller');
    const expired = new Date(now.getTime() + 46000);
    await second.acquire(expired);
    await expect(first.renew(expired)).rejects.toThrow('Polling lease lost');
    await first.release();
    await expect(second.renew(expired)).resolves.toBeUndefined();
    await second.release();
    await expect(first.acquire(expired)).resolves.toBeUndefined();
  });
});
