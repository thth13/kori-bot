import 'dotenv/config';
import { createDatabase, type Database } from '../../src/database/client.js';
import { ensureIndexes } from '../../src/database/indexes.js';
import { safeError } from '../../src/utils/logger.js';

let db: Database | undefined;
async function migrate(): Promise<void> {
  db = createDatabase(process.env.DATABASE_URL ?? '');
  await db.connect();
  const topology = await db.raw.command({ hello: 1 });
  if (!topology.setName && topology.msg !== 'isdbgrid') throw new Error('MongoDB replica set required');
  await ensureIndexes(db);
  console.log('Koleksi dan indeks MongoDB siap.');
}
migrate().catch(error => {
  console.error('Persiapan MongoDB gagal. Periksa DATABASE_URL, replica set, izin createIndex, dan indeks unik.', safeError(error));
  process.exitCode = 1;
}).finally(() => db?.close());
