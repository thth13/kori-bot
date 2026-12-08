import { createServer } from 'node:http';
import { runPolling } from './bot/polling.js';
import cron from 'node-cron';
import { InlineKeyboard } from 'grammy';
import { readConfig } from './config/env.js';
import { createDatabase, type Database } from './database/client.js';
import { schemaVersion } from './database/indexes.js';
import { validateContent, lessons } from './content/catalog.js';
import { Dispatcher } from './services/dispatcher.js';
import { RuntimeLease } from './services/lease.js';
import { AIService, OpenAITutor } from './modules/ai/service.js';
import { ReminderService } from './modules/reminders/service.js';
import { createBot } from './bot/create-bot.js';
import { logger, safeError } from './utils/logger.js';

let database: Database | undefined;
async function main(): Promise<void> {
  const config = readConfig();
  validateContent();
  const db = database = createDatabase(config.DATABASE_URL);
  await db.connect();
  const hello = await db.raw.command({ hello: 1 });
  if (!hello.setName && hello.msg !== 'isdbgrid') throw new Error('MongoDB replica set required');
  if (await db.lessons.countDocuments() < lessons.length || !await db.schemaMigrations.findOne({ _id: schemaVersion })) throw new Error('Run npm run db:deploy before starting');
  const lease = new RuntimeLease(db, config.TELEGRAM_BOT_TOKEN.split(':')[0]!);
  await lease.acquire();
  const ai = new AIService(db, config, config.OPENAI_API_KEY ? new OpenAITutor(config) : undefined);
  const bot = createBot(config, db, new Dispatcher(db, config), ai);
  await bot.init();
  await bot.api.deleteWebhook({ drop_pending_updates: false });
  await bot.api.setMyCommands([
    { command: 'start', description: 'Mulai atau lanjut belajar' },
    { command: 'menu', description: 'Buka menu utama' },
    { command: 'balance', description: 'Saldo kredit dan isi ulang dengan Stars' },
    { command: 'paysupport', description: 'Bantuan pembayaran' },
    { command: 'settings', description: 'Atur target dan pengingat' },
    { command: 'help', description: 'Panduan menggunakan Kori' },
    { command: 'privacy', description: 'Informasi penggunaan data' },
  ]);
  await ai.recoverAbandoned();
  const runner = runPolling(bot, db);
  const reminders = new ReminderService(db, config, async (chatId, text) => {
    await bot.api.sendMessage(chatId, text, { reply_markup: new InlineKeyboard().text('📚 Mulai Belajar', 'nav:learn') });
  });
  let ready = true, stopping = false;
  let maintenance: Promise<void> = Promise.resolve();
  const job = cron.schedule('* * * * *', () => {
    // Serial maintenance also permits a graceful shutdown to await in-flight sends.
    maintenance = maintenance.then(async () => {
      if (stopping) return;
      await ai.recoverAbandoned();
      await reminders.tick();
    }).catch(error => logger.error({ error: safeError(error) }, 'Scheduled task failed'));
    return maintenance;
  }, { timezone: 'UTC', noOverlap: true });
  const server = createServer(async (request, response) => {
    if (request.method !== 'GET' || request.url !== '/health') { response.writeHead(404).end(); return; }
    try {
      if (!ready || !runner.isRunning()) throw new Error('NotReady');
      await db.raw.command({ ping: 1 });
      response.writeHead(200, { 'content-type': 'application/json' }).end('{"status":"ok"}');
    } catch { response.writeHead(503, { 'content-type': 'application/json' }).end('{"status":"unavailable"}'); }
  });
  server.listen(config.PORT, '0.0.0.0');
  const shutdown = async (code = 0) => {
    if (stopping) return;
    stopping = true; ready = false;
    const deadline = setTimeout(() => process.exit(1), 30000).unref();
    await job.stop();
    await runner.stop();
    await maintenance;
    await new Promise<void>(resolve => server.close(() => resolve()));
    clearInterval(heartbeat);
    await lease.release();
    await db.close();
    clearTimeout(deadline);
    process.exitCode = code;
  };
  let renewing = false;
  const heartbeat = setInterval(() => {
    if (renewing || stopping) return;
    renewing = true;
    void lease.renew().catch(async error => {
      logger.error({ error: safeError(error) }, 'Polling lease renewal failed');
      await shutdown(1);
    }).finally(() => { renewing = false; });
  }, 10000);
  const stop = (code: number) => { void shutdown(code).catch(error => { logger.error({ error: safeError(error) }, 'Shutdown failed'); process.exit(1); }); };
  process.once('SIGINT', () => stop(0));
  process.once('SIGTERM', () => stop(0));
  server.on('error', error => { logger.error({ error: safeError(error) }, 'Health server failed'); stop(1); });
  logger.info({ model: config.OPENAI_MODEL, aiEnabled: Boolean(config.OPENAI_API_KEY), timezone: config.DEFAULT_TIMEZONE }, 'Kori polling started');
  void runner.task()?.then(() => { if (!stopping) stop(1); }).catch(error => { logger.error({ error: safeError(error) }, 'Polling stopped'); stop(1); });
}

main().catch(async error => {
  // Configuration errors contain variable names only; other errors use safe metadata.
  if (error instanceof Error && error.message.startsWith('Konfigurasi tidak valid:')) logger.fatal(error.message);
  else logger.fatal({ error: safeError(error) }, 'Startup failed. Check environment, replica set, schema/seed and single-poller deployment.');
  await database?.close();
  process.exitCode = 1;
});
