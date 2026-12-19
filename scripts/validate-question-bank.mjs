import fs from 'node:fs';
import path from 'node:path';

const importPath = path.resolve('questionBank.import.json');
if (!fs.existsSync(importPath)) {
  console.log('No local questionBank.import.json found; private bank data is not part of the repository or web build.');
  process.exit(0);
}

const bank = JSON.parse(fs.readFileSync(importPath, 'utf8'));
const expected = { biology: 136, physics: 40, chemistry: 90 };
if (!Array.isArray(bank.questions)) throw new Error('Import file must contain a questions array.');
const seen = new Set();
for (const [subject, count] of Object.entries(expected)) {
  const actual = bank.questions.filter((question) => question.subject === subject).length;
  if (actual !== count) throw new Error(`${subject}: expected ${count} questions, received ${actual}`);
}
for (const question of bank.questions) {
  if (!question.id || question.id.includes('/') || seen.has(question.id)) throw new Error(`Invalid or duplicate question id: ${question.id}`);
  seen.add(question.id);
  if (!question.prompt || !question.topic) throw new Error(`${question.id} is missing prompt/topic`);
  if (question.type === 'mcq') {
    if (!Array.isArray(question.options) || question.answer < 0 || question.answer >= question.options.length) {
      throw new Error(`${question.id} has an invalid multiple-choice answer`);
    }
  } else if (question.type === 'truefalse') {
    if (!question.statements?.length || question.statements.some((item) => typeof item.answer !== 'boolean')) {
      throw new Error(`${question.id} has invalid true/false statements`);
    }
  } else if (question.type === 'short') {
    if (!question.sampleAnswer && (!Number.isInteger(question.answer) || !question.items?.length)) {
      throw new Error(`${question.id} has no short-answer key`);
    }
  } else {
    throw new Error(`${question.id} has unknown type ${question.type}`);
  }
}
console.log(`Validated ${bank.questions.length} import questions: ${Object.entries(expected).map(([key, value]) => `${key} ${value}`).join(', ')}`);
