export interface SyllabusReference {
  examId: string;
  subjectId: string;
  topicId: string;
  microId: string | null;
}

export interface SyllabusUnitForProgress {
  key: string;
  subjectName: string;
  topicName: string;
  microName: string | null;
  exams: string[];
  subjectId: string;
  topicId: string | null;
  microId: string | null;
  references: SyllabusReference[];
}

export interface SyllabusTaskForProgress {
  status: string;
  examId?: string | null;
  subjectId?: string | null;
  topicId?: string | null;
  microTopicId?: string | null;
}

const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');

export function buildSyllabusUnits(exams: any[], examIds: string[]): SyllabusUnitForProgress[] {
  const units = new Map<string, SyllabusUnitForProgress>();
  exams.filter((exam) => examIds.includes(exam.id)).forEach((exam) => {
    (exam.subjects || []).forEach((subject: any) => {
      (subject.topics || []).forEach((topic: any) => {
        const microTopics = topic.microTopics || [];
        (microTopics.length ? microTopics : [null]).forEach((micro: any) => {
          const key = `${normalize(subject.name)}|${normalize(topic.name)}|${normalize(micro?.name || '')}`;
          const reference = {
            examId: exam.id,
            subjectId: subject.id,
            topicId: topic.id,
            microId: micro?.id ?? null,
          };
          const existing = units.get(key);
          if (existing) {
            if (!existing.exams.includes(exam.id)) existing.exams.push(exam.id);
            if (!existing.references.some((entry) => entry.examId === reference.examId && entry.subjectId === reference.subjectId && entry.topicId === reference.topicId && entry.microId === reference.microId)) {
              existing.references.push(reference);
            }
            return;
          }
          units.set(key, {
            key,
            subjectName: subject.name,
            topicName: topic.name,
            microName: micro?.name ?? null,
            exams: [exam.id],
            subjectId: subject.id,
            topicId: topic.id ?? null,
            microId: micro?.id ?? null,
            references: [reference],
          });
        });
      });
    });
  });
  return Array.from(units.values());
}

export function getTasksForSyllabusUnit<T extends SyllabusTaskForProgress>(
  unit: SyllabusUnitForProgress,
  tasks: T[],
): T[] {
  return tasks.filter((task) => unit.references.some((reference) => {
    if (task.subjectId !== reference.subjectId || task.topicId !== reference.topicId) return false;
    if (task.examId && task.examId !== reference.examId) return false;
    return task.microTopicId === reference.microId;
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