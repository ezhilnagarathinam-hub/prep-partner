import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useAppStore } from '@/stores/appStore';

interface SupabaseTask {
  id: string;
  student_id: string;
  title: string;
  description: string | null;
  deadline: string | null;
  status: string;
  priority: string;
  created_at: string;
  completed_at: string | null;
  exam_id: string | null;
  exam_ids: any;
  subject_id: string | null;
  topic_id: string | null;
  micro_topic_id: string | null;
  schedule_date: string | null;
  estimated_time: number | null;
  actual_time: number | null;
  is_pinned: boolean | null;
  pinned_note: string | null;
  schedule_group_id: string | null;
  reference_links: any;
  original_schedule_date: string | null;
  user_id: string;
}

interface SupabaseStudent {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  enrollment_date: string;
  status: string;
  category: string | null;
  exam_id: string | null;
  exam_ids: any;
  potential_level: string | null;
  default_available_hours: number | null;
  wake_up_time: string | null;
  sleep_time: string | null;
  work_start_time: string | null;
  work_end_time: string | null;
  free_time_hours: number | null;
  favorite_subjects: any;
  weak_subjects: any;
  priority_subjects: any;
  optional_subject: string | null;
  form_data: any;
  user_id: string;
  dob: string | null;
  birthday_message: string | null;
}

interface SupabaseMonitoringEntry {
  id: string;
  student_id: string;
  task_id: string | null;
  entry_date: string;
  timestamp: string;
  status: string;
  notes: string;
  mood: string | null;
  hours_worked: number | null;
  user_id: string;
}

export function useSupabaseData() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<SupabaseStudent[]>([]);
  const [tasks, setTasks] = useState<SupabaseTask[]>([]);
  const [monitoringEntries, setMonitoringEntries] = useState<SupabaseMonitoringEntry[]>([]);

  const fetchAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [studentsRes, tasksRes, monitoringRes] = await Promise.all([
        supabase.from('students').select('*').eq('user_id', user.id),
        supabase.from('tasks').select('*').eq('user_id', user.id),
        supabase.from('monitoring_entries').select('*').eq('user_id', user.id),
      ]);

      if (studentsRes.data) setStudents(studentsRes.data as any);
      if (tasksRes.data) setTasks(tasksRes.data as any);
      if (monitoringRes.data) setMonitoringEntries(monitoringRes.data as any);

      // Sync to Zustand for components that still use it
      const store = useAppStore.getState();
      if (studentsRes.data) {
        const mapped = (studentsRes.data as any[]).map((s: SupabaseStudent) => ({
          id: s.id,
          name: s.name,
          email: s.email || '',
          phone: s.phone || '',
          enrollmentDate: s.enrollment_date,
          status: s.status as any,
          formData: s.form_data || {},
          dob: s.dob || undefined,
          birthdayMessage: s.birthday_message || undefined,
          category: (s.category || 'full-time') as 'full-time' | 'coaching' | 'working-professional',
          examId: s.exam_id || undefined,
          examIds: Array.isArray(s.exam_ids) ? s.exam_ids : (s.exam_id ? [s.exam_id] : []),
          potentialLevel: (s.potential_level || 'beginner') as 'beginner' | 'intermediate' | 'advanced',
          defaultAvailableHours: s.default_available_hours || 6,
          wakeUpTime: s.wake_up_time || '06:00',
          sleepTime: s.sleep_time || '22:00',
          workStartTime: s.work_start_time || undefined,
          workEndTime: s.work_end_time || undefined,
          freeTimeHours: s.free_time_hours || 2,
          materials: {},
          favoriteSubjects: s.favorite_subjects || [],
          weakSubjects: s.weak_subjects || [],
          prioritySubjects: s.priority_subjects || [],
          optionalSubject: s.optional_subject || undefined,
          timeSlots: [],
        }));
        // Replace entire students array in store
        useAppStore.setState({ students: mapped });
      }

      if (tasksRes.data) {
        const mapped = (tasksRes.data as any[]).map((t: SupabaseTask) => ({
          id: t.id,
          studentId: t.student_id,
          title: t.title,
          description: t.description || '',
          deadline: t.deadline || '',
          status: t.status as any,
          priority: t.priority as any,
          createdAt: t.created_at,
          completedAt: t.completed_at || undefined,
          examId: t.exam_id || undefined,
          subjectId: t.subject_id || undefined,
          topicId: t.topic_id || undefined,
          microTopicId: t.micro_topic_id || undefined,
          scheduleDate: t.schedule_date || '',
          estimatedTime: t.estimated_time || 30,
          actualTime: t.actual_time || undefined,
          isPinned: t.is_pinned || false,
          pinnedNote: t.pinned_note || undefined,
          scheduleGroupId: t.schedule_group_id || undefined,
          referenceLinks: t.reference_links || [],
          originalScheduleDate: t.original_schedule_date || undefined,
        }));
        useAppStore.setState({ tasks: mapped });
      }

      if (monitoringRes.data) {
        const mapped = (monitoringRes.data as any[]).map((e: SupabaseMonitoringEntry) => ({
          id: e.id,
          studentId: e.student_id,
          taskId: e.task_id || undefined,
          timestamp: e.timestamp,
          entryDate: e.entry_date,
          status: e.status,
          notes: e.notes,
          mood: e.mood as any,
          hoursWorked: e.hours_worked || undefined,
        }));
        useAppStore.setState({ monitoringEntries: mapped });
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return { loading, students, tasks, monitoringEntries, refetch: fetchAll };
}
