import { beginnerLessons } from './lessons/beginner.js';
import { dailyLifeLessons } from './lessons/daily-life.js';
import { workplaceLessons } from './lessons/workplace.js';
import { examQuestions } from './questions/eps.js';
import { lessonSchema, moduleSchema, questionSchema, type Question, type VocabularyItem } from './schema.js';

export const lessons = [...beginnerLessons, ...dailyLifeLessons, ...workplaceLessons].map(lesson => lessonSchema.parse(lesson)).sort((a, b) => a.order - b.order);
export const exams = examQuestions.map(question => questionSchema.parse(question));
export const vocabulary = new Map<string, VocabularyItem>(lessons.flatMap(lesson => lesson.vocabulary).map(item => [item.id, item]));
export const curriculumModules = moduleSchema.array().parse([
  { id: 'beginner', title: 'Bahasa Korea untuk pemula', version: 1 },
  { id: 'daily-life', title: 'Percakapan sehari-hari', version: 1 },
  { id: 'workplace', title: 'Komunikasi di tempat kerja', version: 1 },
]);

export function validateContent(): void {
  const allIds = [...lessons.map(lesson => lesson.id), ...lessons.flatMap(lesson => lesson.questions.map(question => question.id)), ...exams.map(question => question.id)];
  if (new Set(allIds).size !== allIds.length) throw new Error('Duplicate content ID');
  for (const question of [...lessons.flatMap(lesson => lesson.questions), ...exams]) {
    if (question.type !== 'typing' && (question.answer >= question.options.length || new Set(question.options).size !== question.options.length)) throw new Error(`Invalid choices: ${question.id}`);
  }
  if (exams.length < 30) throw new Error('Incomplete exam question pool');
  if (lessons.some((lesson, index) => lesson.order !== index + 1)) throw new Error('Lesson days must be consecutive');
  for (const day of [7, 14, 21]) {
    if (lessons[day - 1]?.questions.length !== 10) throw new Error(`Missing ten-question review on day ${day}`);
  }
  for (const lesson of lessons) {
    if (!curriculumModules.some(module => module.id === lesson.moduleId)) throw new Error(`Missing curriculum module: ${lesson.moduleId}`);
    for (const item of lesson.vocabulary) {
      if (JSON.stringify(item) !== JSON.stringify(vocabulary.get(item.id))) throw new Error(`Inconsistent vocabulary: ${item.id}`);
    }
  }
}

// Rotation covers every authored question over four sessions, with mixed categories.
export function selectExamQuestions(sessionNumber: number): Question[] {
  const categories = ['vocabulary', 'reading', 'workplace', 'grammar'] as const;
  const sizes = [3, 2, 3, 2];
  return categories.flatMap((category, i) => {
    const pool = exams.filter(question => question.category === category);
    const count = sizes[i]!;
    return Array.from({ length: count }, (_, j) => pool[(sessionNumber * count + j) % pool.length]!);
  });
}
