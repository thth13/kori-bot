import { ObjectId } from 'mongodb';
import OpenAI from 'openai';
import { z } from 'zod';
import type { Config } from '../../config/env.js';
import { required, transaction, type Database } from '../../database/client.js';
import { newAIUsage } from '../../database/models.js';
import { button, view, type ActionContext, type View } from '../../services/types.js';
import { dayKey } from '../../utils/time.js';
import { logger, safeError } from '../../utils/logger.js';
import { balanceView, TEXT_PRICE, WELCOME_CREDITS } from '../billing/service.js';
import { track } from '../analytics/events.js';
import { scenarios, studentContext, tutorPrompt, type ChatMessage, type Scenario } from './prompt.js';

const messageSchema = z.object({ role: z.enum(['user', 'assistant']), content: z.string() });
const payloadSchema = z.object({ input: z.string(), history: z.array(messageSchema), context: z.record(z.unknown()) });
export const remainingQuota = (limit: number, reserved: number): number => Math.max(0, limit - reserved);
const aiButtons = [[button('Ganti situasi', 'nav:ai')], [button('Selesai latihan AI', 'nav:home')]];

export async function aiMenu(ctx: ActionContext): Promise<View> {
  ctx.user.mode = 'menu';
  if (!ctx.config.OPENAI_API_KEY) return view('Latihan AI belum tersedia saat ini. Kamu tetap bisa mengikuti pelajaran, ulasan kosakata, dan latihan EPS-TOPIK.', [[button('📚 Belajar hari ini', 'nav:learn')]]);
  return view(`💬 Pilih situasi percakapan. Bonus awal: ${WELCOME_CREDITS} kredit untuk ${WELCOME_CREDITS / TEXT_PRICE} balasan AI. Setelah itu, isi saldo lewat /balance.\n\nPesan latihanmu akan dikirim ke OpenAI untuk mendapatkan tanggapan. Hindari membagikan data pribadi. Hanya 10 pesan percakapan terakhir yang dipakai sebagai konteks.`, Object.entries(scenarios).map(([id, item]) => [button(item.label, `ai:${id}`)]).concat([[button('🏠 Menu utama', 'nav:home')]]));
}
export async function chooseScenario(ctx: ActionContext, id: string): Promise<View> {
  if (!Object.hasOwn(scenarios, id) || !ctx.config.OPENAI_API_KEY) return aiMenu(ctx);
  const scenario = scenarios[id as Scenario];
  ctx.user.mode = 'ai'; ctx.user.aiScenario = id;
  await ctx.tx.aiConversations.updateOne({ userId: ctx.user._id }, { $set: { messages: [{ role: 'assistant', content: scenario.opening }] }, $setOnInsert: { _id: new ObjectId(), userId: ctx.user._id } }, { ...ctx.tx.options, upsert: true });
  await track(ctx, 'ai_practice_started', { scenario: id });
  const usage = await ctx.tx.aiUsage.findOne({ userId: ctx.user._id, day: dayKey(ctx.now, ctx.config.AI_QUOTA_TIMEZONE) }, ctx.tx.options);
  return view(`${scenario.opening}\n\nSisa batas harian: ${remainingQuota(ctx.config.DAILY_AI_MESSAGE_LIMIT, usage?.reserved ?? 0)}. Pembuka ini gratis. Setiap balasan berikutnya memakai ${TEXT_PRICE} kredit. Saldo: ${ctx.user.credits} kredit.`, aiButtons);
}

export async function reserveAI(ctx: ActionContext, input: string): Promise<View> {
  if (!ctx.config.OPENAI_API_KEY) return aiMenu(ctx);
  if (input.length > 1000) return view('Pesanmu terlalu panjang. Coba satu kalimat pendek, maksimal 1.000 karakter.', aiButtons);
  const day = dayKey(ctx.now, ctx.config.AI_QUOTA_TIMEZONE);
  const filter = { userId: ctx.user._id, day };
  const usage = required(await ctx.tx.aiUsage.findOneAndUpdate(filter, { $setOnInsert: newAIUsage(ctx.user._id, day) }, { ...ctx.tx.options, upsert: true, returnDocument: 'after' }));
  if (remainingQuota(ctx.config.DAILY_AI_MESSAGE_LIMIT, usage.reserved) === 0) return view(`Jatah ${ctx.config.DAILY_AI_MESSAGE_LIMIT} pesan AI hari ini sudah habis. Jatah diperbarui pukul 00.00 (${ctx.config.AI_QUOTA_TIMEZONE}).\n\nPelajaran dan ulasan kosakata tetap bisa digunakan.`, [[button('📚 Belajar hari ini', 'nav:learn')], [button('🧠 Ulas kosakata', 'nav:review')]]);
  const balance = ctx.user.credits ?? WELCOME_CREDITS;
  if (balance < TEXT_PRICE) return balanceView(balance, ctx.config.DAILY_AI_MESSAGE_LIMIT, true);
  ctx.user.credits = balance - TEXT_PRICE;
  const conversation = await ctx.tx.aiConversations.findOne({ userId: ctx.user._id }, ctx.tx.options);
  const history = messageSchema.array().parse(conversation?.messages ?? []).slice(-10);
  const id = ctx.eventKey;
  await ctx.tx.aiRequests.insertOne({ _id: id, userId: ctx.user._id, day, status: 'PENDING', result: '', startedAt: null, payload: { input, history, context: studentContext(ctx.user) }, createdAt: ctx.now, reservedCredits: TEXT_PRICE }, ctx.tx.options);
  await ctx.tx.aiUsage.updateOne(filter, { $inc: { reserved: 1 } }, ctx.tx.options);
  return { messages: [], aiRequestId: id };
}

export interface TutorGateway {
  reply(payload: { input: string; history: ChatMessage[]; context: Record<string, unknown> }): Promise<{ text: string; inputTokens: number; outputTokens: number }>;
}
export class OpenAITutor implements TutorGateway {
  private client: OpenAI;
  constructor(private config: Config) {
    this.client = new OpenAI({ apiKey: config.OPENAI_API_KEY, timeout: 25000, maxRetries: 0 });
  }
  async reply(payload: { input: string; history: ChatMessage[]; context: Record<string, unknown> }) {
    const response = await this.client.responses.create({
      model: this.config.OPENAI_MODEL,
      store: false,
      instructions: `${tutorPrompt}\n\nKonteks murid: ${JSON.stringify(payload.context)}`,
      input: [...payload.history.slice(-10), { role: 'user' as const, content: payload.input }],
      max_output_tokens: this.config.AI_MAX_OUTPUT_TOKENS,
    });
    const text = response.output_text.trim();
    if (!text || response.status === 'failed' || response.status === 'incomplete') throw new Error('IncompleteAIResponse');
    return { text: text.slice(0, 3200), inputTokens: response.usage?.input_tokens ?? 0, outputTokens: response.usage?.output_tokens ?? 0 };
  }
}

export class AIService {
  constructor(private db: Database, private config: Config, private gateway?: TutorGateway) {}

  async finish(id: string): Promise<View> {
    const request = await this.db.aiRequests.findOne({ _id: id });
    if (!request) return view('Latihan ini sudah kedaluwarsa. Kirim kalimat baru untuk melanjutkan.', aiButtons);
    if (request.status === 'DONE') return this.resultView(request.userId, request.day, request.result);
    if (request.status === 'FAILED') return this.failureView();
    // Claim before the network call: retries must not issue a second paid request.
    const claimed = await this.db.aiRequests.updateOne({ _id: id, status: 'PENDING' }, { $set: { status: 'RUNNING', startedAt: new Date() } });
    if (!claimed.matchedCount) return view('Kori masih menyiapkan jawaban. Tunggu sebentar, lalu kirim kalimat berikutnya.', aiButtons);
    let completedText = '';
    try {
      if (!this.gateway) throw new Error('AIUnavailable');
      const payload = payloadSchema.parse(request.payload);
      const response = await this.gateway.reply(payload);
      const stored = await transaction(this.db, async tx => {
        const current = required(await tx.aiRequests.findOne({ _id: id }, tx.options));
        if (current.status === 'DONE') return true;
        if (current.status !== 'RUNNING') return false;
        const priced = this.config.AI_INPUT_USD_PER_MILLION !== undefined && this.config.AI_OUTPUT_USD_PER_MILLION !== undefined;
        const cost = priced ? (response.inputTokens * this.config.AI_INPUT_USD_PER_MILLION! + response.outputTokens * this.config.AI_OUTPUT_USD_PER_MILLION!) / 1_000_000 : 0;
        const usageUpdate = await tx.aiUsage.updateOne({ userId: request.userId, day: request.day }, { $inc: { successful: 1, inputTokens: response.inputTokens, outputTokens: response.outputTokens, estimatedUsd: cost, pricedCalls: priced ? 1 : 0 } }, tx.options);
        if (!usageUpdate.matchedCount) throw new Error('AI usage record not found');
        const messages: ChatMessage[] = [...payload.history, { role: 'user' as const, content: payload.input }, { role: 'assistant' as const, content: response.text }].slice(-10);
        await tx.aiConversations.updateOne({ userId: request.userId }, { $set: { messages }, $setOnInsert: { _id: new ObjectId(), userId: request.userId } }, { ...tx.options, upsert: true });
        await tx.aiRequests.updateOne({ _id: id }, { $set: { status: 'DONE', expiresAt: new Date(Date.now() + 2 * 86400000), result: response.text, payload: {} } }, tx.options);
        const key = `${id}:ai_message_sent`;
        await tx.analyticsEvents.updateOne({ key }, { $setOnInsert: { _id: new ObjectId(), key, userId: request.userId, name: 'ai_message_sent', day: dayKey(new Date(), this.config.DEFAULT_TIMEZONE), createdAt: new Date(), properties: { model: this.config.OPENAI_MODEL, inputTokens: response.inputTokens, outputTokens: response.outputTokens } } }, { ...tx.options, upsert: true });
        return true;
      });
      if (!stored) return this.failureView();
      completedText = response.text;
    } catch (error) {
      logger.warn({ error: safeError(error), requestId: id }, 'AI request failed');
      // A commit may have succeeded even if its acknowledgement was lost. Do not
      // claim a refund or discard the response when the durable result exists.
      const recovered = await this.db.aiRequests.findOne({ _id: id });
      if (recovered?.status === 'DONE') return this.resultView(request.userId, request.day, recovered.result);
      await this.refund(id);
      return this.failureView();
    }
    // A failed quota-display read is not a failed provider request.
    return this.resultView(request.userId, request.day, completedText);
  }

  private failureView(): View {
    return view('Maaf, latihan AI sedang mengalami gangguan. Jatah pesan ini dikembalikan. Coba lagi nanti atau lanjutkan pelajaran.', [[button('📚 Belajar hari ini', 'nav:learn')], ...aiButtons]);
  }
  private async resultView(userId: ObjectId, day: string, text: string): Promise<View> {
    const [usage, user] = await Promise.all([
      this.db.aiUsage.findOne({ userId, day }),
      this.db.users.findOne({ _id: userId }, { projection: { credits: 1 } }),
    ]);
    const balance = user?.credits ?? WELCOME_CREDITS;
    return view(`${text}\n\nSaldo: ${balance} kredit · /balance\nSisa batas harian (${day}): ${remainingQuota(this.config.DAILY_AI_MESSAGE_LIMIT, usage?.reserved ?? 0)}`, aiButtons);
  }
  async refund(id: string): Promise<void> {
    await transaction(this.db, async tx => {
      const request = await tx.aiRequests.findOne({ _id: id }, tx.options);
      if (!request || !['PENDING', 'RUNNING'].includes(request.status)) return;
      await tx.aiRequests.updateOne({ _id: id }, { $set: { status: 'FAILED', expiresAt: new Date(Date.now() + 2 * 86400000), payload: {} } }, tx.options);
      if (request.reservedCredits) {
        const restored = await tx.users.updateOne({ _id: request.userId }, { $inc: { credits: request.reservedCredits } }, tx.options);
        if (!restored.matchedCount) throw new Error('AI wallet not found');
      }
      const refunded = await tx.aiUsage.updateOne({ userId: request.userId, day: request.day, reserved: { $gt: 0 } }, { $inc: { reserved: -1 } }, tx.options);
      if (!refunded.matchedCount) throw new Error('AI reservation record not found');
    });
  }
  async recoverAbandoned(now = new Date()): Promise<void> {
    // The API call has a 25 s timeout. After 2 min, refund an uncertain call rather
    // than repeating a potentially billable provider request after a process crash.
    const requests = await this.db.aiRequests.find({ status: { $in: ['PENDING', 'RUNNING'] }, createdAt: { $lt: new Date(now.getTime() - 120000) } }).limit(200).toArray();
    for (const request of requests) await this.refund(request._id);
  }
}
