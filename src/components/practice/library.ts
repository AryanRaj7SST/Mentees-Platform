import asynchronous from './async.json';
import dom from './dom.json';
import solutions from './solutions.json';
import { domChecks, type Check } from './checks';
import { asyncChecks } from './asyncChecks';

export interface Exercise {
  id: string;
  topic: 'DOM' | 'Asynchronous JavaScript';
  category: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  expectedBehavior?: string;
  title: string;
  description: string;
  html: string;
  css: string;
  js: string;
  checks: Check[];
}

const starters: Exercise[] = [
  ...dom.map((question): Exercise => ({
    ...question,
    topic: 'DOM',
    difficulty: question.difficulty as Exercise['difficulty'],
    checks: domChecks[question.id]!,
  })),
  ...asynchronous.map((question, index): Exercise => ({
    ...question,
    topic: 'Asynchronous JavaScript',
    difficulty: question.difficulty as Exercise['difficulty'],
    html: '<p>Use the Output tab to view console messages.</p>',
    css: '',
    checks: asyncChecks[index + 1]!,
  })),
];

export const exercises = starters.map((question) => ({
  ...question,
  solution: (solutions as Record<string, string>)[question.id]!,
}));

export const problems = exercises.map(({ id, title, category, difficulty, topic }, index) => ({
  id,
  title,
  category,
  difficulty,
  topic,
  number: index + 1,
}));
export type Problem = (typeof problems)[number];
