import type { User } from '../database/models.js';
import type { Tx } from '../database/client.js';
import type { Config } from '../config/env.js';

export type Button = { text: string; data: string };
export type Message = {
  text: string;
  buttons?: Button[][];
  menu?: boolean;
  edit?: boolean;
  prompt?: { sessionId: string; cursor: number };
};
export type View = { messages: Message[]; aiRequestId?: string };
export type Input = { updateId: number; telegramId: string; chatId: string; text?: string; callback?: string; replyToMessageId?: number; sentAt?: Date };
export type ActionContext = { tx: Tx; user: User; now: Date; config: Config; eventKey: string };
export const button = (text: string, data: string): Button => ({ text, data });
export const view = (text: string, buttons?: Button[][], edit = false): View => ({ messages: [{ text, ...(buttons ? { buttons } : {}), edit }] });
