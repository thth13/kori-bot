import { readConfig } from '../../src/config/env.js';
import { Dispatcher } from '../../src/services/dispatcher.js';
import { memoryDatabase } from './memory-db.js';
import type { View } from '../../src/services/types.js';

export const testConfig = () => readConfig({ TELEGRAM_BOT_TOKEN: '123:testing_token', DATABASE_URL: 'mongodb://localhost/kori', OPENAI_API_KEY: 'test-only-not-a-real-key', ADMIN_TELEGRAM_IDS: '99', NODE_ENV: 'test', LOG_LEVEL: 'silent' });
export function harness() {
  const memory = memoryDatabase();
  const config = testConfig();
  let now = new Date('2026-10-22T03:00:00Z'), updateId = 0;
  let dispatcher = new Dispatcher(memory.db, config, () => now);
  const send = (text: string, telegramId = '42', id = ++updateId) => dispatcher.handle({ updateId: id, telegramId, chatId: telegramId, text });
  const click = (callback: string, telegramId = '42', id = ++updateId) => dispatcher.handle({ updateId: id, telegramId, chatId: telegramId, callback });
  return { ...memory, config, send, click, setNow: (date: Date) => { now = date; }, restart: () => { dispatcher = new Dispatcher(memory.db, config, () => now); }, user: () => memory.records('users')[0]!, session: () => memory.records('activitySessions').find(session => session.status === 'ACTIVE')!, onboard: async (level = 'zero') => {
    await send('/start'); await click('on:goal:work'); await click(`on:level:${level}`); return click('on:minutes:5');
  } };
}
export const textOf = (value: View) => value.messages.map(message => message.text).join('\n');
