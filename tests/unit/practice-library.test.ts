import { describe, expect, it } from 'vitest';
import { exercises } from '@/components/practice/library';
import { testDocument, previewJs } from '@/components/practice/runner';

describe('practice library', () => {
  it('exposes each exercise at a unique path with multiple named checks', () => {
    expect(new Set(exercises.map((q) => q.id)).size).toBe(exercises.length);
    expect(exercises.filter((q) => q.topic === 'DOM')).toHaveLength(50);
    expect(exercises.filter((q) => q.topic === 'Asynchronous JavaScript')).toHaveLength(30);
    for (const q of exercises) {
      expect(q.description.trim()).toBeTruthy();
      expect(q.solution.trim()).not.toBe(q.js.trim());
      expect(q.solution.trim()).not.toBe('');
      expect(q.checks.length).toBeGreaterThanOrEqual(2);
      expect(new Set(q.checks.map(([name]) => name)).size).toBe(q.checks.length);
      expect(q.html).not.toContain('<script>');
      expect(q.description).not.toContain('Solution');
    }
  });
  it('categorizes the supplied exercises', () => {
    for (const task of exercises) {
      expect(task.category).toBeTruthy();
      expect(['Easy', 'Medium', 'Hard']).toContain(task.difficulty);
    }
  });
  it('keeps typed code in the escaped preview payload, separate from the checks', () => {
    const q = exercises[0]!;
    const source = '</script><script>unexpected()</script>';
    const doc = testDocument(q, { ...q, js: source });
    expect(doc).not.toContain(source);
    expect(doc).toContain('practiceResults');
    expect(doc).toContain('unexpected()');
  });
  it('limits simulated storage to the theme exercise', () => {
    expect(previewJs('dom-28', '')).toContain('localStorage');
    expect(previewJs('dom-1', 'student()')).toBe('student()');
  });
});
