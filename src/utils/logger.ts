import pino from 'pino';

const levels = ['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent'];
export const logger = pino({ level: levels.includes(process.env.LOG_LEVEL ?? '') ? process.env.LOG_LEVEL : 'info', base: undefined });
// SDK errors can contain URLs with bot tokens, headers, prompts or DB credentials.
// Log allowlisted metadata only. Never serialize raw errors or Telegram updates.
export function safeError(error: unknown): { name: string; code?: string | number } {
  if (!error || typeof error !== 'object') return { name: 'UnknownError' };
  const source = error as { name?: unknown; code?: unknown; status?: unknown; error_code?: unknown };
  const code = source.error_code ?? source.status ?? source.code;
  return { name: typeof source.name === 'string' ? source.name : 'Error', ...(typeof code === 'number' || (typeof code === 'string' && /^[A-Z0-9_]{1,40}$/.test(code)) ? { code } : {}) };
}
