export interface SyllabusReference {
  examId: string;
  subjectId: string;
  topicId: string;
  microId: string | null;
}

export interface SyllabusUnitForProgress {
  key?: string;
  subjectName?: string;
  topicName?: string;
  microName?: string | null;
  references: SyllabusReference[];
}

export interface SyllabusTaskForProgress {
  status: string;
  examId?: string | null;
  subjectId?: string | null;
  topicId?: string | null;
  microTopicId?: string | null;
}

export function getTasksForSyllabusUnit<T extends SyllabusTaskForProgress>(
  unit: SyllabusUnitForProgress,
  tasks: T[],
): T[] {
  return tasks.filter((task) => unit.references.some((reference) => {
    if (task.subjectId !== reference.subjectId || task.topicId !== reference.topicId) return false;
    if (task.examId && task.examId !== reference.examId) return false;
    if (reference.microId) return !task.microTopicId || task.microTopicId === reference.microId;
    return !task.microTopicId;
  }));
}

export function isSyllabusUnitComplete<T extends SyllabusTaskForProgress>(
  unit: SyllabusUnitForProgress,
  tasks: T[],
  manuallyCompleted: boolean,
): boolean {
  const linkedTasks = getTasksForSyllabusUnit(unit, tasks);
  if (linkedTasks.length > 0) return linkedTasks.every((task) => task.status === 'completed');
  return manuallyCompleted;
}

export function getCompletionPercentage(completed: number, total: number): number {
  return total > 0 ? Math.round((completed / total) * 100) : 0;
}