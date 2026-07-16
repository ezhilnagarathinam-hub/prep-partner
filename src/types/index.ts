export interface FormField {
  id: string;
  label: string;
  type: 'text' | 'email' | 'phone' | 'date' | 'select' | 'textarea' | 'number' | 'time';
  required: boolean;
  options?: string[];
  placeholder?: string;
}

export interface StudentTimeSlot {
  date: string;
  availableHours: number;
  wakeUpTime?: string;
  sleepTime?: string;
  workTime?: string;
  freeTime?: string;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  phone: string;
  enrollmentDate: string;
  status: 'active' | 'completed' | 'on-hold';
  formData: Record<string, string>;
  avatar?: string;
  dob?: string;
  birthdayMessage?: string;
  // Enhanced fields
  category: 'full-time' | 'coaching' | 'working-professional';
  examId?: string;
  examIds?: string[];
  potentialLevel: 'beginner' | 'intermediate' | 'advanced';
  defaultAvailableHours: number;
  wakeUpTime: string;
  sleepTime: string;
  workStartTime?: string;
  workEndTime?: string;
  freeTimeHours: number;
  materials: Record<string, string>; // subject -> material
  favoriteSubjects: string[];
  weakSubjects: string[];
  prioritySubjects: string[];
  optionalSubject?: string;
  timeSlots: StudentTimeSlot[];
}

export interface Task {
  id: string;
  studentId: string;
  title: string;
  description: string;
  deadline: string;
  status: 'pending' | 'in-progress' | 'completed' | 'overdue';
  priority: 'low' | 'medium' | 'high';
  createdAt: string;
  completedAt?: string;
  // Enhanced fields
  examId?: string;
  subjectId?: string;
  topicId?: string;
  microTopicId?: string;
  scheduleDate: string;
  estimatedTime: number; // in minutes
  actualTime?: number;
  isPinned: boolean;
  pinnedNote?: string;
  scheduleGroupId?: string; // to group multiple tasks in one schedule
}

export interface MonitoringEntry {
  id: string;
  studentId: string;
  taskId?: string;
  timestamp: string;
  status: string;
  notes: string;
  mood?: 'excellent' | 'good' | 'neutral' | 'struggling' | 'critical';
  hoursWorked?: number;
}

export interface TestResult {
  id: string;
  studentId: string;
  subject: string;
  score: number;
  maxScore: number;
  date: string;
}

export interface SyllabusItem {
  id: string;
  studentId: string;
  topic: string;
  subject: string;
  status: 'not-started' | 'in-progress' | 'completed';
  completionPercentage: number;
}

export interface Report {
  id: string;
  studentId: string;
  generatedAt: string;
  completionRate: number;
  aiAnalysis: string;
  ppmReview: string;
  status: 'draft' | 'pending-approval' | 'approved';
}

// Exam Configuration Types
export interface SyllabusReferenceLink {
  url: string;
  label: string;
  type: 'link' | 'image' | 'file';
}

export interface MicroTopic {
  id: string;
  name: string;
  topicId: string;
  estimatedTime?: number;
  description?: string;
  referenceLinks?: SyllabusReferenceLink[];
}

export interface Topic {
  id: string;
  name: string;
  subjectId: string;
  microTopics: MicroTopic[];
  estimatedTime?: number;
  description?: string;
  referenceLinks?: SyllabusReferenceLink[];
}

export interface Subject {
  id: string;
  name: string;
  examId: string;
  topics: Topic[];
}

export interface Exam {
  id: string;
  name: string;
  description?: string;
  subjects: Subject[];
}

export interface PinnedReminder {
  id: string;
  studentId: string;
  taskId?: string;
  note: string;
  createdAt: string;
  isResolved: boolean;
}

export interface Schedule {
  id: string;
  studentId: string;
  date: string;
  tasks: Task[];
  isApproved: boolean;
  approvedAt?: string;
}

// Test Platform Types
export interface TestQuestion {
  id: string;
  questionText: string;
  options: string[];
  correctAnswer: number; // index of correct option
  explanation: string;
  subjectId?: string;
  topicId?: string;
  marks: number;
}

export interface Test {
  id: string;
  title: string;
  description?: string;
  examId?: string;
  subjectId?: string;
  questions: TestQuestion[];
  totalMarks: number;
  duration: number; // in minutes
  createdAt: string;
  answerKeyReleased: boolean;
  pdfUrl?: string; // if uploaded as PDF
  answerKeyPdfUrl?: string;
}

export interface StudentTestAttempt {
  id: string;
  testId: string;
  studentId: string;
  answers: Record<string, number>; // questionId -> selected option index
  score: number;
  maxScore: number;
  timeTaken: number; // in minutes
  attemptedAt: string;
  isEvaluated: boolean;
  subjectWiseAnalysis?: Record<string, { correct: number; total: number; percentage: number }>;
}

export interface TestAssignment {
  id: string;
  testId: string;
  studentIds: string[];
  assignedAt: string;
  deadline?: string;
  answerKeySent: boolean;
}
