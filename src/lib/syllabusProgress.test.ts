import { describe, expect, test } from 'bun:test';
import { buildSyllabusUnits, getCompletionPercentage, getTasksForSyllabusUnit, isSyllabusUnitComplete } from './syllabusProgress';

const exams = [{
  id: 'exam-a',
  subjects: [{ id: 'subject-a', name: 'Science', topics: [{
    id: 'topic-a',
    name: 'Matter',
    microTopics: [{ id: 'micro-a', name: 'States' }, { id: 'micro-b', name: 'Changes' }],
  }] }],
}];

describe('syllabus completion from tasks', () => {
  test('a completed linked task completes its syllabus microtopic and counts as 100 percent', () => {
    const [unit] = buildSyllabusUnits(exams, ['exam-a']);
    const task = { status: 'completed', examId: 'exam-a', subjectId: 'subject-a', topicId: 'topic-a', microTopicId: 'micro-a' };
    expect(getTasksForSyllabusUnit(unit, [task])).toHaveLength(1);
    expect(isSyllabusUnitComplete(unit, [task], false)).toBe(true);
    expect(getCompletionPercentage(1, 1)).toBe(100);
  });

  test('an in-progress linked task keeps its unit incomplete even if manually marked complete', () => {
    const [unit] = buildSyllabusUnits(exams, ['exam-a']);
    const task = { status: 'in-progress', examId: 'exam-a', subjectId: 'subject-a', topicId: 'topic-a', microTopicId: 'micro-a' };
    expect(isSyllabusUnitComplete(unit, [task], true)).toBe(false);
  });

  test('tasks for a different microtopic do not count toward this unit', () => {
    const [unit] = buildSyllabusUnits(exams, ['exam-a']);
    const task = { status: 'completed', examId: 'exam-a', subjectId: 'subject-a', topicId: 'topic-a', microTopicId: 'micro-b' };
    expect(getTasksForSyllabusUnit(unit, [task])).toHaveLength(0);
    expect(isSyllabusUnitComplete(unit, [task], false)).toBe(false);
  });
});