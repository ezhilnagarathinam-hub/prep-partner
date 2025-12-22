export interface FormField {
  id: string;
  label: string;
  type: 'text' | 'email' | 'phone' | 'date' | 'select' | 'textarea';
  required: boolean;
  options?: string[];
  placeholder?: string;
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
}

export interface MonitoringEntry {
  id: string;
  studentId: string;
  taskId?: string;
  timestamp: string;
  status: string;
  notes: string;
  mood?: 'excellent' | 'good' | 'neutral' | 'struggling' | 'critical';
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
