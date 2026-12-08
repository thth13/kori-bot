import { z } from 'zod';

export const vocabularySchema = z.object({ id: z.string().min(1), korean: z.string().min(1), indonesian: z.string().min(1), romanized: z.string().optional() });
export const moduleSchema = z.object({ id: z.string().min(1), title: z.string().min(1), version: z.number().int().positive() });
const common = { id: z.string().min(1), prompt: z.string().min(1), explanation: z.string().min(1), category: z.enum(['vocabulary', 'reading', 'workplace', 'grammar']).optional(), vocabularyId: z.string().optional() };
export const questionSchema = z.discriminatedUnion('type', [
  z.object({ ...common, type: z.literal('choice'), options: z.array(z.string()).min(2).max(4), answer: z.number().int().min(0) }),
  z.object({ ...common, type: z.literal('translation'), options: z.array(z.string()).min(2).max(4), answer: z.number().int().min(0) }),
  z.object({ ...common, type: z.literal('typing'), acceptedAnswers: z.array(z.string()).min(1) }),
]);
export const lessonSchema = z.object({
  id: z.string(), moduleId: z.string(), order: z.number().int().positive(), version: z.number().int().positive(),
  title: z.string(), explanation: z.string(), summary: z.string(), vocabulary: z.array(vocabularySchema).min(3).max(6), questions: z.array(questionSchema).min(3),
});
export type VocabularyItem = z.infer<typeof vocabularySchema>;
export type Question = z.infer<typeof questionSchema>;
export type LessonContent = z.infer<typeof lessonSchema>;

export function choice(id: string, prompt: string, options: string[], answer: number, explanation: string, category?: Question['category']): Question {
  return { id, type: 'choice', prompt, options, answer, explanation, ...(category ? { category } : {}) };
}
export function translation(id: string, prompt: string, options: string[], answer: number, explanation: string): Question {
  return { id, type: 'translation', prompt, options, answer, explanation };
}
export function typing(id: string, prompt: string, acceptedAnswers: string[], explanation: string): Question {
  return { id, type: 'typing', prompt, acceptedAnswers, explanation };
}
export const word = (id: string, korean: string, indonesian: string, romanized?: string): VocabularyItem => ({ id, korean, indonesian, ...(romanized ? { romanized } : {}) });
