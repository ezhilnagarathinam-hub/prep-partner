import { describe, it as test } from 'node:test';
import assert from 'node:assert/strict';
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
    assert.equal(getTasksForSyllabusUnit(unit, [task]).length, 1);
    assert.equal(isSyllabusUnitComplete(unit, [task], false), true);
    assert.equal(getCompletionPercentage(1, 1), 100);
  });

  test('an in-progress linked task keeps its unit incomplete even if manually marked complete', () => {
    const [unit] = buildSyllabusUnits(exams, ['exam-a']);
    const task = { status: 'in-progress', examId: 'exam-a', subjectId: 'subject-a', topicId: 'topic-a', microTopicId: 'micro-a' };
    assert.equal(isSyllabusUnitComplete(unit, [task], true), false);
  });

  test('tasks for a different microtopic do not count toward this unit', () => {
    const [unit] = buildSyllabusUnits(exams, ['exam-a']);
    const task = { status: 'completed', examId: 'exam-a', subjectId: 'subject-a', topicId: 'topic-a', microTopicId: 'micro-b' };
    assert.equal(getTasksForSyllabusUnit(unit, [task]).length, 0);
    assert.equal(isSyllabusUnitComplete(unit, [task], false), false);
  });

  test('a shared unit is counted once and task links from either selected exam can complete it', () => {
    const shared = buildSyllabusUnits([
      ...exams,
      { id: 'exam-b', subjects: [{ id: 'subject-b', name: 'Science', topics: [{ id: 'topic-b', name: 'Matter', microTopics: [{ id: 'micro-c', name: 'States' }] }] }] },
    ], ['exam-a', 'exam-b']);
    assert.equal(shared.length, 2);
    const states = shared.find((unit) => unit.microName === 'States');
    assert.ok(states);
    assert.deepEqual(states.exams, ['exam-a', 'exam-b']);
    assert.equal(isSyllabusUnitComplete(states, [{ status: 'completed', examId: 'exam-b', subjectId: 'subject-b', topicId: 'topic-b', microTopicId: 'micro-c' }], false), true);
  });
});