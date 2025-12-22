import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { FormField, Student, Task, MonitoringEntry, TestResult, SyllabusItem, Report } from '@/types';

interface AppState {
  formFields: FormField[];
  students: Student[];
  tasks: Task[];
  monitoringEntries: MonitoringEntry[];
  testResults: TestResult[];
  syllabusItems: SyllabusItem[];
  reports: Report[];
  
  // Form Builder Actions
  addFormField: (field: FormField) => void;
  updateFormField: (id: string, field: Partial<FormField>) => void;
  removeFormField: (id: string) => void;
  reorderFormFields: (fields: FormField[]) => void;
  
  // Student Actions
  addStudent: (student: Student) => void;
  updateStudent: (id: string, data: Partial<Student>) => void;
  removeStudent: (id: string) => void;
  
  // Task Actions
  addTask: (task: Task) => void;
  updateTask: (id: string, data: Partial<Task>) => void;
  removeTask: (id: string) => void;
  
  // Monitoring Actions
  addMonitoringEntry: (entry: MonitoringEntry) => void;
  
  // Test Results Actions
  addTestResult: (result: TestResult) => void;
  
  // Syllabus Actions
  addSyllabusItem: (item: SyllabusItem) => void;
  updateSyllabusItem: (id: string, data: Partial<SyllabusItem>) => void;
  
  // Report Actions
  addReport: (report: Report) => void;
  updateReport: (id: string, data: Partial<Report>) => void;
}

const defaultFormFields: FormField[] = [
  { id: '1', label: 'Full Name', type: 'text', required: true, placeholder: 'Enter full name' },
  { id: '2', label: 'Email', type: 'email', required: true, placeholder: 'Enter email address' },
  { id: '3', label: 'Phone', type: 'phone', required: true, placeholder: 'Enter phone number' },
  { id: '4', label: 'Date of Birth', type: 'date', required: false },
  { id: '5', label: 'Course', type: 'select', required: true, options: ['UPSC', 'SSC', 'Banking', 'Railways', 'State PSC'] },
  { id: '6', label: 'Address', type: 'textarea', required: false, placeholder: 'Enter address' },
];

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      formFields: defaultFormFields,
      students: [],
      tasks: [],
      monitoringEntries: [],
      testResults: [],
      syllabusItems: [],
      reports: [],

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

      addReport: (report) => set((state) => ({
        reports: [...state.reports, report],
      })),
      
      updateReport: (id, data) => set((state) => ({
        reports: state.reports.map((r) =>
          r.id === id ? { ...r, ...data } : r
        ),
      })),
    }),
    {
      name: 'prep-management-storage',
    }
  )
);
