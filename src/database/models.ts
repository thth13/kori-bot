import { ObjectId } from 'mongodb';
import type { LessonContent, Question, VocabularyItem } from '../content/schema.js';
import type { ChatMessage } from '../modules/ai/prompt.js';
import type { View } from '../services/types.js';

export interface UserSettings {
  timezone: string; reminderTime: string; reminders: boolean; reminderAsked: boolean; romanization: boolean;
}
export interface UserLearningStats {
  xp: number; streak: number; longestStreak: number; lastLearningDay: string;
  completedLessons: number; wordsLearned: number; attempted: number; correct: number;
  examAttempted: number; examCorrect: number; examSessions: number;
}
export interface User {
  _id: ObjectId; telegramId: string; chatId: string; createdAt: Date; lastSeenAt: Date; signupDay: string;
  onboardingStep: number; goal: string; level: string; dailyMinutes: number; onboardedAt: Date | null;
  mode: string; activeSessionId: string | null; aiScenario: string; blockedAt: Date | null;
  credits?: number;
  version: number; lastTimezoneChangeAt: Date | null; settings: UserSettings; stats: UserLearningStats;
}
export interface CurriculumModule { _id: string; title: string; version: number }
export interface Lesson { _id: string; moduleId: string; order: number; version: number; content: LessonContent }
export interface Vocabulary { _id: string; korean: string; indonesian: string; romanized?: string }
export interface ActivitySession {
  _id: ObjectId; userId: ObjectId; kind: string; lessonId: string | null; title: string; intro: string; summary: string;
  vocabulary: VocabularyItem[]; questions: Question[]; cursor: number; phase: string; correct: number;
  earnedXp: number; feedback: string; promptId: number | null; status: string; createdAt: Date; completedAt: Date | null;
}
export interface UserLessonProgress {
  _id: ObjectId; userId: ObjectId; lessonId: string; status: string; completedAt: Date | null; sessionId: string | null;
}
export interface UserExerciseAttempt {
  _id: ObjectId; userId: ObjectId; sessionId: ObjectId; questionId: string; cursor: number; kind: string; correct: boolean; createdAt: Date;
}
export interface UserVocabularyProgress {
  _id: ObjectId; userId: ObjectId; vocabularyId: string; reviewCount: number; intervalDays: number;
  lastReviewedAt: Date | null; nextReviewAt: Date; history: boolean[];
}
export interface Reward { _id: ObjectId; userId: ObjectId; key: string; xp: number; createdAt: Date }
export interface AIConversation { _id: ObjectId; userId: ObjectId; messages: ChatMessage[] }
export interface AIUsage {
  _id: ObjectId; userId: ObjectId; day: string; reserved: number; successful: number;
  inputTokens: number; outputTokens: number; estimatedUsd: number; pricedCalls: number;
}
export interface AIRequest {
  _id: string; userId: ObjectId; day: string; status: string; payload: unknown; result: string;
  createdAt: Date; startedAt: Date | null; expiresAt?: Date; reservedCredits?: number;
}
export interface AnalyticsEvent {
  _id: ObjectId; key: string; userId: ObjectId; name: string; day: string; properties: Record<string, unknown>; createdAt: Date;
}
export interface DailyActivity { _id: ObjectId; userId: ObjectId; day: string }
export interface ReminderDelivery { _id: ObjectId; userId: ObjectId; day: string; status: string; createdAt: Date; sentAt: Date | null }
export interface Subscription {
  _id: ObjectId; userId: ObjectId; status: string; planId: string; startsAt: Date | null; expiresAt: Date | null;
}
export interface Payment {
  _id: ObjectId; userId: ObjectId; telegramPaymentChargeId: string; providerPaymentChargeId: string | null;
  credits?: number; currency: string; amount: number; status: string; invoicePayload: string; createdAt: Date;
}
export interface ProcessedUpdate { _id: string; result: View; expiresAt: Date }
export interface RuntimeLeaseDocument { _id: string; owner: string; expiresAt: Date }
export interface SchemaMigration { _id: string; appliedAt: Date }

export interface Documents {
  paymentSupport: { _id: string; telegramId: string; details: string; createdAt: Date };
  users: User; curriculumModules: CurriculumModule; lessons: Lesson; vocabulary: Vocabulary;
  activitySessions: ActivitySession; lessonProgress: UserLessonProgress; exerciseAttempts: UserExerciseAttempt;
  vocabularyProgress: UserVocabularyProgress; rewards: Reward; aiConversations: AIConversation;
  aiUsage: AIUsage; aiRequests: AIRequest; analyticsEvents: AnalyticsEvent; dailyActivity: DailyActivity;
  reminderDeliveries: ReminderDelivery; subscriptions: Subscription; payments: Payment;
  processedUpdates: ProcessedUpdate; runtimeLeases: RuntimeLeaseDocument; schemaMigrations: SchemaMigration;
}

// These names and BSON identifier types preserve existing learning records.
export const collectionNames = {
  paymentSupport: 'PaymentSupport', users: 'User', curriculumModules: 'CurriculumModule', lessons: 'Lesson', vocabulary: 'Vocabulary',
  activitySessions: 'ActivitySession', lessonProgress: 'UserLessonProgress', exerciseAttempts: 'UserExerciseAttempt',
  vocabularyProgress: 'UserVocabularyProgress', rewards: 'Reward', aiConversations: 'AIConversation',
  aiUsage: 'AIUsage', aiRequests: 'AIRequest', analyticsEvents: 'AnalyticsEvent', dailyActivity: 'DailyActivity',
  reminderDeliveries: 'ReminderDelivery', subscriptions: 'Subscription', payments: 'Payment',
  processedUpdates: 'ProcessedUpdate', runtimeLeases: 'RuntimeLease', schemaMigrations: 'SchemaMigration',
} as const satisfies Record<keyof Documents, string>;

export function newUser(data: Pick<User, 'telegramId' | 'chatId' | 'signupDay' | 'settings'>, now: Date): User {
  return {
    _id: new ObjectId(), ...data, createdAt: now, lastSeenAt: now, onboardingStep: 0, goal: '', level: '', dailyMinutes: 5,
    onboardedAt: null, mode: 'menu', activeSessionId: null, aiScenario: '', blockedAt: null, version: 0, lastTimezoneChangeAt: null,
    stats: { xp: 0, streak: 0, longestStreak: 0, lastLearningDay: '', completedLessons: 0, wordsLearned: 0, attempted: 0, correct: 0, examAttempted: 0, examCorrect: 0, examSessions: 0 },
  };
}
export function newActivity(data: Pick<ActivitySession, 'userId' | 'kind' | 'title' | 'intro' | 'summary' | 'questions' | 'vocabulary'> & Partial<Pick<ActivitySession, 'lessonId'>>, now: Date): ActivitySession {
  return { _id: new ObjectId(), lessonId: null, ...data, cursor: 0, phase: 'INTRO', correct: 0, earnedXp: 0, feedback: '', promptId: null, status: 'ACTIVE', createdAt: now, completedAt: null };
}
export function newAIUsage(userId: ObjectId, day: string): AIUsage {
  return { _id: new ObjectId(), userId, day, reserved: 0, successful: 0, inputTokens: 0, outputTokens: 0, estimatedUsd: 0, pricedCalls: 0 };
}
