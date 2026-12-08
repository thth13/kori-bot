import 'dotenv/config';
import { createDatabase, type Database } from '../../src/database/client.js';
import { seedContent } from '../../src/database/seed.js';
import { exams, lessons, vocabulary } from '../../src/content/catalog.js';
import { safeError } from '../../src/utils/logger.js';

let db: Database | undefined;
async function seed(): Promise<void> {
  db = createDatabase(process.env.DATABASE_URL ?? '');
  await db.connect();
  await seedContent(db);
  console.log(`Seed selesai: ${lessons.length} pelajaran, ${vocabulary.size} kosakata. ${exams.length} soal EPS-TOPIK tersedia di katalog lokal.`);
}
seed().catch(error => {
  console.error('Seed gagal. Jalankan db:migrate dan periksa koneksi replica set.', safeError(error));
  process.exitCode = 1;
}).finally(() => db?.close());
