import { validateContent, lessons, exams, vocabulary } from '../src/content/catalog.js';
validateContent();
console.log(`Konten valid: ${lessons.length} pelajaran, ${exams.length} soal ujian, ${vocabulary.size} item kosakata.`);
