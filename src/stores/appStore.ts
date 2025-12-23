import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { 
  FormField, 
  Student, 
  Task, 
  MonitoringEntry, 
  TestResult, 
  SyllabusItem, 
  Report,
  Exam,
  Subject,
  Topic,
  MicroTopic,
  PinnedReminder,
  Test,
  TestQuestion,
  StudentTestAttempt,
  TestAssignment
} from '@/types';

interface AppState {
  formFields: FormField[];
  students: Student[];
  tasks: Task[];
  monitoringEntries: MonitoringEntry[];
  testResults: TestResult[];
  syllabusItems: SyllabusItem[];
  reports: Report[];
  exams: Exam[];
  pinnedReminders: PinnedReminder[];
  tests: Test[];
  testAttempts: StudentTestAttempt[];
  testAssignments: TestAssignment[];
  
  // Form Builder Actions
  addFormField: (field: FormField) => void;
  updateFormField: (id: string, field: Partial<FormField>) => void;
  removeFormField: (id: string) => void;
  reorderFormFields: (fields: FormField[]) => void;
  
  // Student Actions
  addStudent: (student: Student) => void;
  updateStudent: (id: string, data: Partial<Student>) => void;
  removeStudent: (id: string) => void;
  updateStudentTimeSlot: (studentId: string, date: string, hours: number) => void;
  
  // Task Actions
  addTask: (task: Task) => void;
  updateTask: (id: string, data: Partial<Task>) => void;
  removeTask: (id: string) => void;
  toggleTaskPin: (id: string, note?: string) => void;
  
  // Monitoring Actions
  addMonitoringEntry: (entry: MonitoringEntry) => void;
  
  // Test Results Actions
  addTestResult: (result: TestResult) => void;
  
  // Syllabus Actions
  addSyllabusItem: (item: SyllabusItem) => void;
  updateSyllabusItem: (id: string, data: Partial<SyllabusItem>) => void;
  initializeSyllabusForStudent: (studentId: string, examId: string) => void;
  
  // Report Actions
  addReport: (report: Report) => void;
  updateReport: (id: string, data: Partial<Report>) => void;
  
  // Exam Configuration Actions
  addExam: (exam: Exam) => void;
  updateExam: (id: string, data: Partial<Exam>) => void;
  removeExam: (id: string) => void;
  addSubject: (examId: string, subject: Subject) => void;
  updateSubject: (examId: string, subjectId: string, data: Partial<Subject>) => void;
  removeSubject: (examId: string, subjectId: string) => void;
  addTopic: (examId: string, subjectId: string, topic: Topic) => void;
  updateTopic: (examId: string, subjectId: string, topicId: string, data: Partial<Topic>) => void;
  removeTopic: (examId: string, subjectId: string, topicId: string) => void;
  addMicroTopic: (examId: string, subjectId: string, topicId: string, microTopic: MicroTopic) => void;
  removeMicroTopic: (examId: string, subjectId: string, topicId: string, microTopicId: string) => void;
  
  // Pinned Reminders
  addPinnedReminder: (reminder: PinnedReminder) => void;
  resolvePinnedReminder: (id: string) => void;
  removePinnedReminder: (id: string) => void;
  
  // Test Platform Actions
  addTest: (test: Test) => void;
  updateTest: (id: string, data: Partial<Test>) => void;
  removeTest: (id: string) => void;
  releaseAnswerKey: (testId: string) => void;
  addTestAssignment: (assignment: TestAssignment) => void;
  updateTestAssignment: (id: string, data: Partial<TestAssignment>) => void;
  sendAnswerKeyToAssignment: (assignmentId: string) => void;
  addTestAttempt: (attempt: StudentTestAttempt) => void;
  updateTestAttempt: (id: string, data: Partial<StudentTestAttempt>) => void;
}

const defaultFormFields: FormField[] = [
  { id: '1', label: 'Full Name', type: 'text', required: true, placeholder: 'Enter full name' },
  { id: '2', label: 'Email', type: 'email', required: true, placeholder: 'Enter email address' },
  { id: '3', label: 'Phone', type: 'phone', required: true, placeholder: 'Enter phone number' },
  { id: '4', label: 'Date of Birth', type: 'date', required: false },
  { id: '5', label: 'Address', type: 'textarea', required: false, placeholder: 'Enter address' },
];

const defaultExams: Exam[] = [
  {
    id: 'upsc',
    name: 'UPSC',
    description: 'Union Public Service Commission',
    subjects: [
      {
        id: 'upsc-gs1',
        name: 'General Studies 1',
        examId: 'upsc',
        topics: [
          { id: 'upsc-gs1-history', name: 'History', subjectId: 'upsc-gs1', microTopics: [] },
          { id: 'upsc-gs1-geography', name: 'Geography', subjectId: 'upsc-gs1', microTopics: [] },
        ]
      }
    ]
  },
  {
    id: 'tnpsc',
    name: 'TNPSC',
    description: 'Tamil Nadu Public Service Commission',
    subjects: []
  },
  {
    id: 'ssc',
    name: 'SSC',
    description: 'Staff Selection Commission',
    subjects: []
  },
  {
    id: 'banking',
    name: 'Banking',
    description: 'Bank PO/Clerk Exams',
    subjects: []
  }
];

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      formFields: defaultFormFields,
      students: [],
      tasks: [],
      monitoringEntries: [],
      testResults: [],
      syllabusItems: [],
      reports: [],
      exams: defaultExams,
      pinnedReminders: [],
      tests: [],
      testAttempts: [],
      testAssignments: [],

      addFormField: (field) => set((state) => ({ 
        formFields: [...state.formFields, field] 
      })),
      
      updateFormField: (id, field) => set((state) => ({
        formFields: state.formFields.map((f) => 
          f.id === id ? { ...f, ...field } : f
        ),
      })),
      
      removeFormField: (id) => set((state) => ({
        formFields: state.formFields.filter((f) => f.id !== id),
      })),
      
      reorderFormFields: (fields) => set({ formFields: fields }),

      addStudent: (student) => set((state) => ({
        students: [...state.students, student],
      })),
      
      updateStudent: (id, data) => set((state) => ({
        students: state.students.map((s) =>
          s.id === id ? { ...s, ...data } : s
        ),
      })),
      
      removeStudent: (id) => set((state) => ({
        students: state.students.filter((s) => s.id !== id),
      })),

      updateStudentTimeSlot: (studentId, date, hours) => set((state) => ({
        students: state.students.map((s) => {
          if (s.id !== studentId) return s;
          const existingSlotIndex = s.timeSlots.findIndex(ts => ts.date === date);
          if (existingSlotIndex >= 0) {
            const newSlots = [...s.timeSlots];
            newSlots[existingSlotIndex] = { ...newSlots[existingSlotIndex], availableHours: hours };
            return { ...s, timeSlots: newSlots };
          }
          return { ...s, timeSlots: [...s.timeSlots, { date, availableHours: hours }] };
        }),
      })),

      addTask: (task) => set((state) => ({
        tasks: [...state.tasks, task],
      })),
      
      updateTask: (id, data) => set((state) => ({
        tasks: state.tasks.map((t) =>
          t.id === id ? { ...t, ...data } : t
        ),
      })),
      
      removeTask: (id) => set((state) => ({
        tasks: state.tasks.filter((t) => t.id !== id),
      })),

      toggleTaskPin: (id, note) => set((state) => ({
        tasks: state.tasks.map((t) =>
          t.id === id ? { ...t, isPinned: !t.isPinned, pinnedNote: note || t.pinnedNote } : t
        ),
      })),

      addMonitoringEntry: (entry) => set((state) => ({
        monitoringEntries: [...state.monitoringEntries, entry],
      })),

      addTestResult: (result) => set((state) => ({
        testResults: [...state.testResults, result],
      })),

      addSyllabusItem: (item) => set((state) => ({
        syllabusItems: [...state.syllabusItems, item],
      })),
      
      updateSyllabusItem: (id, data) => set((state) => ({
        syllabusItems: state.syllabusItems.map((s) =>
          s.id === id ? { ...s, ...data } : s
        ),
      })),

      initializeSyllabusForStudent: (studentId, examId) => {
        const exam = get().exams.find(e => e.id === examId);
        if (!exam) return;
        
        const syllabusItems: SyllabusItem[] = [];
        exam.subjects.forEach(subject => {
          subject.topics.forEach(topic => {
            syllabusItems.push({
              id: crypto.randomUUID(),
              studentId,
              topic: topic.name,
              subject: subject.name,
              status: 'not-started',
              completionPercentage: 0
            });
          });
        });
        
        set((state) => ({
          syllabusItems: [...state.syllabusItems, ...syllabusItems]
        }));
      },

      addReport: (report) => set((state) => ({
        reports: [...state.reports, report],
      })),
      
      updateReport: (id, data) => set((state) => ({
        reports: state.reports.map((r) =>
          r.id === id ? { ...r, ...data } : r
        ),
      })),

      // Exam Configuration
      addExam: (exam) => set((state) => ({
        exams: [...state.exams, exam],
      })),
      
      updateExam: (id, data) => set((state) => ({
        exams: state.exams.map((e) =>
          e.id === id ? { ...e, ...data } : e
        ),
      })),
      
      removeExam: (id) => set((state) => ({
        exams: state.exams.filter((e) => e.id !== id),
      })),

      addSubject: (examId, subject) => set((state) => ({
        exams: state.exams.map((e) =>
          e.id === examId ? { ...e, subjects: [...e.subjects, subject] } : e
        ),
      })),

      updateSubject: (examId, subjectId, data) => set((state) => ({
        exams: state.exams.map((e) =>
          e.id === examId
            ? {
                ...e,
                subjects: e.subjects.map((s) =>
                  s.id === subjectId ? { ...s, ...data } : s
                ),
              }
            : e
        ),
      })),

      removeSubject: (examId, subjectId) => set((state) => ({
        exams: state.exams.map((e) =>
          e.id === examId
            ? { ...e, subjects: e.subjects.filter((s) => s.id !== subjectId) }
            : e
        ),
      })),

      addTopic: (examId, subjectId, topic) => set((state) => ({
        exams: state.exams.map((e) =>
          e.id === examId
            ? {
                ...e,
                subjects: e.subjects.map((s) =>
                  s.id === subjectId ? { ...s, topics: [...s.topics, topic] } : s
                ),
              }
            : e
        ),
      })),

      updateTopic: (examId, subjectId, topicId, data) => set((state) => ({
        exams: state.exams.map((e) =>
          e.id === examId
            ? {
                ...e,
                subjects: e.subjects.map((s) =>
                  s.id === subjectId
                    ? {
                        ...s,
                        topics: s.topics.map((t) =>
                          t.id === topicId ? { ...t, ...data } : t
                        ),
                      }
                    : s
                ),
              }
            : e
        ),
      })),

      removeTopic: (examId, subjectId, topicId) => set((state) => ({
        exams: state.exams.map((e) =>
          e.id === examId
            ? {
                ...e,
                subjects: e.subjects.map((s) =>
                  s.id === subjectId
                    ? { ...s, topics: s.topics.filter((t) => t.id !== topicId) }
                    : s
                ),
              }
            : e
        ),
      })),

      addMicroTopic: (examId, subjectId, topicId, microTopic) => set((state) => ({
        exams: state.exams.map((e) =>
          e.id === examId
            ? {
                ...e,
                subjects: e.subjects.map((s) =>
                  s.id === subjectId
                    ? {
                        ...s,
                        topics: s.topics.map((t) =>
                          t.id === topicId
                            ? { ...t, microTopics: [...t.microTopics, microTopic] }
                            : t
                        ),
                      }
                    : s
                ),
              }
            : e
        ),
      })),

      removeMicroTopic: (examId, subjectId, topicId, microTopicId) => set((state) => ({
        exams: state.exams.map((e) =>
          e.id === examId
            ? {
                ...e,
                subjects: e.subjects.map((s) =>
                  s.id === subjectId
                    ? {
                        ...s,
                        topics: s.topics.map((t) =>
                          t.id === topicId
                            ? { ...t, microTopics: t.microTopics.filter((mt) => mt.id !== microTopicId) }
                            : t
                        ),
                      }
                    : s
                ),
              }
            : e
        ),
      })),

      // Pinned Reminders
      addPinnedReminder: (reminder) => set((state) => ({
        pinnedReminders: [...state.pinnedReminders, reminder],
      })),

      resolvePinnedReminder: (id) => set((state) => ({
        pinnedReminders: state.pinnedReminders.map((r) =>
          r.id === id ? { ...r, isResolved: true } : r
        ),
      })),

      removePinnedReminder: (id) => set((state) => ({
        pinnedReminders: state.pinnedReminders.filter((r) => r.id !== id),
      })),

      // Test Platform Actions
      addTest: (test) => set((state) => ({
        tests: [...state.tests, test],
      })),

      updateTest: (id, data) => set((state) => ({
        tests: state.tests.map((t) =>
          t.id === id ? { ...t, ...data } : t
        ),
      })),

      removeTest: (id) => set((state) => ({
        tests: state.tests.filter((t) => t.id !== id),
      })),

      releaseAnswerKey: (testId) => set((state) => ({
        tests: state.tests.map((t) =>
          t.id === testId ? { ...t, answerKeyReleased: true } : t
        ),
      })),

      addTestAssignment: (assignment) => set((state) => ({
        testAssignments: [...state.testAssignments, assignment],
      })),

      updateTestAssignment: (id, data) => set((state) => ({
        testAssignments: state.testAssignments.map((a) =>
          a.id === id ? { ...a, ...data } : a
        ),
      })),

      sendAnswerKeyToAssignment: (assignmentId) => set((state) => ({
        testAssignments: state.testAssignments.map((a) =>
          a.id === assignmentId ? { ...a, answerKeySent: true } : a
        ),
      })),

      addTestAttempt: (attempt) => set((state) => ({
        testAttempts: [...state.testAttempts, attempt],
      })),

      updateTestAttempt: (id, data) => set((state) => ({
        testAttempts: state.testAttempts.map((a) =>
          a.id === id ? { ...a, ...data } : a
        ),
      })),
    }),
    {
      name: 'prep-management-storage',
    }
  )
);
