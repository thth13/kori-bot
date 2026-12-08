import { MongoServerError, ObjectId } from 'mongodb';
import { collectionNames, type Documents } from '../../src/database/models.js';
import type { Database } from '../../src/database/client.js';
import { indexes } from '../../src/database/indexes.js';

// Native-driver-shaped test double; no network. It checks session propagation,
// BSON ID equality, update operators and rollback, not real server isolation.
type Row = Record<string, any>;
function clone<T>(value: T): T {
  if (value instanceof ObjectId) return new ObjectId(value.toHexString()) as T;
  if (value instanceof Date) return new Date(value) as T;
  if (Array.isArray(value)) return value.map(clone) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clone(item)])) as T;
  return value;
}
function field(row: Row, path: string): any { return path.split('.').reduce((value, key) => value?.[key], row); }
function setField(row: Row, path: string, value: unknown): void {
  const parts = path.split('.');
  const last = parts.pop()!;
  let target = row;
  for (const part of parts) target = target[part] ??= {};
  target[last] = clone(value);
}
const equal = (a: any, b: any): boolean => a instanceof ObjectId && b instanceof ObjectId ? a.equals(b) : a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : a === b;
function matches(row: Row, filter: Row = {}): boolean {
  return Object.entries(filter).every(([key, value]) => {
    if (key === '$or') return value.some((condition: Row) => matches(row, condition));
    if (key === '$and') return value.every((condition: Row) => matches(row, condition));
    const actual = field(row, key);
    if (value !== null && typeof value === 'object' && !(value instanceof Date) && !(value instanceof ObjectId)) {
      return Object.entries(value).every(([operator, expected]: [string, any]) => {
        if (operator === '$in') return expected.some((item: unknown) => equal(actual, item));
        if (operator === '$ne') return expected === null ? actual != null : !equal(actual, expected);
        if (operator === '$gt') return actual > expected;
        if (operator === '$gte') return actual >= expected;
        if (operator === '$lt') return actual < expected;
        if (operator === '$lte') return actual <= expected;
        throw new Error(`Unsupported test filter: ${operator}`);
      });
    }
    return value === null ? actual == null : equal(actual, value);
  });
}
function applyUpdate(row: Row, change: Row, inserting = false): void {
  for (const operator of Object.keys(change)) if (!['$set', '$setOnInsert', '$inc'].includes(operator)) throw new Error(`Unsupported test update: ${operator}`);
  if (inserting) for (const [key, value] of Object.entries(change.$setOnInsert ?? {})) setField(row, key, value);
  for (const [key, value] of Object.entries(change.$set ?? {})) setField(row, key, value);
  for (const [key, value] of Object.entries(change.$inc ?? {})) setField(row, key, (field(row, key) ?? 0) + Number(value));
}
function sortRows(rows: Row[], sort: Row = {}): Row[] {
  return rows.sort((a, b) => {
    for (const [key, direction] of Object.entries(sort)) {
      const first = field(a, key), second = field(b, key);
      if (first < second) return -Number(direction);
      if (first > second) return Number(direction);
    }
    return 0;
  });
}
function project(row: Row, projection?: Row): Row {
  if (!projection) return clone(row);
  const result: Row = {};
  if (projection._id !== 0) result._id = clone(row._id);
  for (const [key, include] of Object.entries(projection)) if (include && key !== '_id') setField(result, key, field(row, key));
  return result;
}
export function memoryDatabase() {
  let storage: Record<string, Row[]> = {};
  const session = { testSession: true };
  let transactionActive = false;
  const api: Row = { options: {} };
  function checkSession(options?: Row): void {
    if (transactionActive && options?.session !== session) throw new Error('Missing transaction session');
  }
  for (const name of Object.keys(collectionNames)) {
    storage[name] = [];
    const rows = () => storage[name]!;
    const checkUnique = (candidate: Row, ignored?: Row) => {
      const keys = [['_id'], ...indexes.filter(spec => spec.collection === name && spec.unique).map(spec => Object.keys(spec.key))];
      if (rows().some(existing => existing !== ignored && keys.some(fields => fields.every(key => equal(field(existing, key), field(candidate, key)))))) throw new MongoServerError({ message: 'Duplicate key', code: 11000 });
    };
    const select = (filter: Row = {}, options: Row = {}) => sortRows(rows().filter(row => matches(row, filter)), options.sort);
    const mutate = (filter: Row, change: Row, options: Row = {}, many = false) => {
      checkSession(options);
      const selected = select(filter, options).slice(0, many ? undefined : 1);
      const before = selected[0] ? clone(selected[0]) : null;
      if (!selected.length && options.upsert) {
        const document: Row = {};
        for (const [key, value] of Object.entries(filter)) if (value === null || typeof value !== 'object' || value instanceof ObjectId || value instanceof Date) setField(document, key, value);
        applyUpdate(document, change, true);
        document._id ??= new ObjectId();
        checkUnique(document); rows().push(document);
        return { acknowledged: true, matchedCount: 0, modifiedCount: 0, upsertedCount: 1, upsertedId: clone(document._id), before: null, after: clone(document) };
      }
      for (const row of selected) { const changed = clone(row); applyUpdate(changed, change); checkUnique(changed, row); Object.assign(row, changed); }
      return { acknowledged: true, matchedCount: selected.length, modifiedCount: selected.length, upsertedCount: 0, upsertedId: null, before, after: selected[0] ? clone(selected[0]) : null };
    };
    api[name] = {
      findOne: async (filter: Row = {}, options: Row = {}) => { checkSession(options); const row = select(filter, options)[0]; return row ? project(row, options.projection) : null; },
      find: (filter: Row = {}, options: Row = {}) => {
        checkSession(options);
        let sort = options.sort ?? {}, limit = Infinity;
        const cursor = {
          sort(value: Row) { sort = value; return cursor; },
          limit(value: number) { limit = value; return cursor; },
          async toArray() { return sortRows(rows().filter(row => matches(row, filter)), sort).slice(0, limit).map(row => project(row, options.projection)); },
        };
        return cursor;
      },
      insertOne: async (document: Row, options?: Row) => {
        checkSession(options);
        const row = clone(document); row._id ??= new ObjectId(); checkUnique(row); rows().push(row);
        return { acknowledged: true, insertedId: clone(row._id) };
      },
      updateOne: async (filter: Row, change: Row, options?: Row) => mutate(filter, change, options),
      updateMany: async (filter: Row, change: Row, options?: Row) => mutate(filter, change, options, true),
      findOneAndUpdate: async (filter: Row, change: Row, options: Row = {}) => {
        const result = mutate(filter, change, options);
        return options.returnDocument === 'after' ? result.after : result.before;
      },
      countDocuments: async (filter: Row = {}, options?: Row) => { checkSession(options); return rows().filter(row => matches(row, filter)).length; },
      deleteOne: async (filter: Row, options?: Row) => {
        checkSession(options); const index = rows().findIndex(row => matches(row, filter));
        if (index < 0) return { acknowledged: true, deletedCount: 0 };
        rows().splice(index, 1); return { acknowledged: true, deletedCount: 1 };
      },
      deleteMany: async (filter: Row, options?: Row) => {
        checkSession(options); const before = rows().length; storage[name] = rows().filter(row => !matches(row, filter));
        return { acknowledged: true, deletedCount: before - rows().length };
      },
      aggregate: (pipeline: Row[], options?: Row) => {
        checkSession(options);
        return { async toArray() {
          let selected = rows().map(clone);
          for (const stage of pipeline) {
            if (stage.$match) selected = selected.filter(row => matches(row, stage.$match));
            else if (stage.$group && stage.$group._id === null) {
              if (!selected.length) continue;
              const result: Row = { _id: null };
              for (const [key, operation] of Object.entries(stage.$group) as [string, any][]) {
                if (key !== '_id') result[key] = selected.reduce((sum, row) => sum + (field(row, operation.$sum.slice(1)) ?? 0), 0);
              }
              selected = [result];
            } else throw new Error('Unsupported test aggregation stage');
          }
          return selected;
        } };
      },
    };
  }
  api.transaction = async (fn: (tx: Row) => Promise<unknown>) => {
    if (transactionActive) throw new Error('Concurrent memory transactions are unsupported');
    const before = clone(storage);
    transactionActive = true;
    try { return await fn({ ...api, options: { session } }); }
    catch (error) { storage = before; throw error; }
    finally { transactionActive = false; }
  };
  return { db: api as Database, records: <K extends keyof Documents>(name: K): Documents[K][] => clone(storage[name] ?? []) as Documents[K][] };
}
