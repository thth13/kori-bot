import 'dotenv/config';
import { z } from 'zod';
import { IANAZone } from 'luxon';

const zone = z.string().refine(value => IANAZone.isValidZone(value), 'Zona waktu tidak valid');
const optionalPrice = z.preprocess(value => value === '' || value === undefined ? undefined : Number(value), z.number().nonnegative().optional());
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  TELEGRAM_BOT_TOKEN: z.string().regex(/^\d+:[A-Za-z0-9_-]+$/),
  DATABASE_URL: z.string().regex(/^mongodb(?:\+srv)?:\/\//),
  OPENAI_API_KEY: z.string().default(''),
  OPENAI_MODEL: z.string().min(1).default('gpt-4.1-mini'),
  ADMIN_TELEGRAM_IDS: z.string().default('').transform(value => value.split(',').map(id => id.trim()).filter(Boolean)).refine(ids => ids.every(id => /^\d+$/.test(id))),
  DEFAULT_TIMEZONE: zone.default('Asia/Jakarta'),
  AI_QUOTA_TIMEZONE: zone.default('Asia/Jakarta'),
  DAILY_AI_MESSAGE_LIMIT: z.coerce.number().int().min(0).max(1000).default(100),
  AI_MAX_OUTPUT_TOKENS: z.coerce.number().int().min(128).max(2000).default(450),
  AI_INPUT_USD_PER_MILLION: optionalPrice,
  AI_OUTPUT_USD_PER_MILLION: optionalPrice,
  ENABLE_PREMIUM: z.enum(['true', 'false']).default('false').transform(value => value === 'true'),
  DEFAULT_REMINDER_TIME: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).default('19:00'),
  REMINDER_GRACE_MINUTES: z.coerce.number().int().min(1).max(120).default(30),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent']).default('info'),
});

export type Config = z.infer<typeof schema>;
export function readConfig(source: NodeJS.ProcessEnv = process.env): Config {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    // Never include env values in validation errors.
    throw new Error(`Konfigurasi tidak valid: ${parsed.error.issues.map(issue => issue.path.join('.')).join(', ')}`);
  }
  return parsed.data;
}
