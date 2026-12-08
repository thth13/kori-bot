import { curriculumModules, lessons, validateContent, vocabulary } from '../content/catalog.js';
import { transaction, type Database } from './client.js';

export async function seedContent(db: Database): Promise<void> {
  validateContent();
  await transaction(db, async tx => {
    for (const module of curriculumModules) {
      await tx.curriculumModules.updateOne({ _id: module.id }, { $set: { title: module.title, version: module.version } }, { ...tx.options, upsert: true });
    }
    for (const lesson of lessons) {
      await tx.lessons.updateOne({ _id: lesson.id }, { $set: { moduleId: lesson.moduleId, order: lesson.order, version: lesson.version, content: lesson } }, { ...tx.options, upsert: true });
    }
    for (const item of vocabulary.values()) {
      const { id, ...data } = item;
      await tx.vocabulary.updateOne({ _id: id }, { $set: data }, { ...tx.options, upsert: true });
    }
  });
}
