import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, Plus, Calendar, FileText, Clock, Edit, Trash2, Pencil,
  ExternalLink, Image as ImageIcon, FileIcon, CalendarClock, Loader2,
  CalendarIcon, History
} from 'lucide-react';
import { MainLayout } from '@/components/layout/MainLayout';
import { StandaloneLayout } from '@/components/layout/StandaloneLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';
import { StreakCalculator } from '@/components/student/StreakCalculator';
import { MoodTracker } from '@/components/student/MoodTracker';
import { TaskCompletionChart } from '@/components/student/TaskCompletionChart';
import { SyllabusProgress } from '@/components/student/SyllabusProgress';
import { StudentSyllabusPanel } from '@/components/student/StudentSyllabusPanel';
import { StudentReportsPanel } from '@/components/student/StudentReportsPanel';
import { ConsolidatedTaskCopy } from '@/components/dashboard/ConsolidatedTaskCopy';
import { AutoScheduleDialog } from '@/components/student/AutoScheduleDialog';
import { TestMarksChart } from '@/components/student/TestMarksChart';
import { ManualTestScoresPanel, ManualTestScore } from '@/components/student/ManualTestScoresPanel';
import { WhatsAppPanel } from '@/components/student/WhatsAppPanel';
import { useSharedExamConfig } from '@/hooks/useSharedExamConfig';

import { TaskForm } from '@/components/forms/TaskForm';
import { MonitoringEntryForm } from '@/components/forms/MonitoringEntryForm';
import { useAppStore } from '@/stores/appStore';
import { useAuth } from '@/hooks/useAuth';
import { useOwnerId, useIsImpersonating } from '@/hooks/useOwnerId';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { format, parse, parseISO } from 'date-fns';
import { formatDateDDMMYYYY, toISODateString } from '@/lib/dateUtils';

export default function StudentPortal() {
  useSharedExamConfig();
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const ownerId = useOwnerId();
  const isImpersonating = useIsImpersonating();
  const Shell = isImpersonating ? StandaloneLayout : MainLayout;
  const { 
    students, tasks, monitoringEntries, testResults, syllabusItems, exams,
    updateTask, removeTask
  } = useAppStore();
  
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false);
  const [isMonitoringDialogOpen, setIsMonitoringDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [editingMonitoringEntry, setEditingMonitoringEntry] = useState<any>(null);
  const [rescheduleTaskId, setRescheduleTaskId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<Date | undefined>();
  const [loading, setLoading] = useState(true);
  const [monitoringFilterDate, setMonitoringFilterDate] = useState<Date | undefined>();
  const [showHistory, setShowHistory] = useState<string | null>(null);
  const [studentExamIds, setStudentExamIds] = useState<string[]>([]);
  const [manualScores, setManualScores] = useState<ManualTestScore[]>([]);

  const fetchData = useCallback(async () => {
    if (!ownerId || !id) return;
    setLoading(true);
    try {
      const [studentsRes, tasksRes, monitoringRes] = await Promise.all([
        supabase.from('students').select('*').eq('user_id', ownerId),
        supabase.from('tasks').select('*').eq('user_id', ownerId),
        supabase.from('monitoring_entries').select('*').eq('user_id', ownerId).eq('student_id', id).order('entry_date', { ascending: false }),
      ]);

      if (studentsRes.data) {
        const current = (studentsRes.data as any[]).find((s: any) => s.id === id);
        setStudentExamIds(
          (Array.isArray(current?.exam_ids) ? current.exam_ids : []) as string[],
        );
        const mapped = (studentsRes.data as any[]).map((s: any) => ({
          id: s.id, name: s.name, email: s.email || '', phone: s.phone || '',
          enrollmentDate: s.enrollment_date, status: s.status as any,
          formData: s.form_data || {},
          category: (s.category || 'full-time') as 'full-time' | 'coaching' | 'working-professional',
          examId: s.exam_id || undefined,
          potentialLevel: (s.potential_level || 'beginner') as 'beginner' | 'intermediate' | 'advanced',
          defaultAvailableHours: s.default_available_hours || 6,
          wakeUpTime: s.wake_up_time || '06:00', sleepTime: s.sleep_time || '22:00',
          workStartTime: s.work_start_time || undefined, workEndTime: s.work_end_time || undefined,
          freeTimeHours: s.free_time_hours || 2, materials: {},
          favoriteSubjects: s.favorite_subjects || [], weakSubjects: s.weak_subjects || [],
          prioritySubjects: s.priority_subjects || [], optionalSubject: s.optional_subject || undefined,
          timeSlots: [],
        }));
        useAppStore.setState({ students: mapped });
      }

      if (tasksRes.data) {
        const mapped = (tasksRes.data as any[]).map((t: any) => ({
          id: t.id, studentId: t.student_id, title: t.title,
          description: t.description || '', deadline: t.deadline || '',
          status: t.status as any, priority: t.priority as any,
          createdAt: t.created_at, completedAt: t.completed_at || undefined,
          examId: t.exam_id || undefined, subjectId: t.subject_id || undefined,
          topicId: t.topic_id || undefined, microTopicId: t.micro_topic_id || undefined,
          scheduleDate: t.schedule_date || '', estimatedTime: t.estimated_time || 30,
          actualTime: t.actual_time || undefined, isPinned: t.is_pinned || false,
          pinnedNote: t.pinned_note || undefined, scheduleGroupId: t.schedule_group_id || undefined,
          referenceLinks: t.reference_links || [], originalScheduleDate: t.original_schedule_date || undefined,
        }));
        useAppStore.setState({ tasks: mapped });
      }

      if (monitoringRes.data) {
        const mapped = (monitoringRes.data as any[]).map((e: any) => ({
          id: e.id, studentId: e.student_id, taskId: e.task_id || undefined,
          timestamp: e.timestamp, entryDate: e.entry_date, status: e.status,
          notes: e.notes, mood: e.mood as any, hoursWorked: e.hours_worked || undefined,
          updateHistory: e.update_history || [],
        }));
        useAppStore.setState({ monitoringEntries: mapped });
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  }, [ownerId, id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const student = students.find((s) => s.id === id);
  const studentTasks = tasks.filter((t) => t.studentId === id);
  const studentMonitoring = monitoringEntries.filter((e) => e.studentId === id);
  const studentTests = testResults.filter((t) => t.studentId === id);
  const combinedTestResults = [
    ...studentTests,
    ...manualScores.map((m) => ({
      id: m.id,
      studentId: id as string,
      subject: m.test_name,
      score: Number(m.score),
      maxScore: Number(m.max_score),
      date: m.test_date,
    })),
  ];
  const studentSyllabus = syllabusItems.filter((s) => s.studentId === id);

  const pendingTasks = studentTasks.filter(t => t.status === 'pending' || t.status === 'in-progress');
  const rescheduledTasks = studentTasks.filter(t => (t as any).originalScheduleDate && (t as any).originalScheduleDate !== t.scheduleDate);

  const tasksByDate = studentTasks.reduce((acc, task) => {
    const date = task.scheduleDate || 'unscheduled';
    if (!acc[date]) acc[date] = [];
    acc[date].push(task);
    return acc;
  }, {} as Record<string, typeof studentTasks>);

  const monitoringDateFilter = monitoringFilterDate ? toISODateString(monitoringFilterDate) : '';
  const filteredMonitoring = monitoringDateFilter
    ? studentMonitoring.filter((e) => (e as any).entryDate === monitoringDateFilter)
    : studentMonitoring;

  const monitoringByDate = filteredMonitoring.reduce((acc, entry) => {
    const date = (entry as any).entryDate || entry.timestamp.split('T')[0];
    if (!acc[date]) acc[date] = [];
    acc[date].push(entry);
    return acc;
  }, {} as Record<string, typeof studentMonitoring>);

  const getTaskName = (taskId?: string) => {
    if (!taskId) return null;
    const task = studentTasks.find(t => t.id === taskId);
    return task?.title || 'Unknown Task';
  };

  if (loading) {
    return (
      <Shell>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Shell>
    );
  }

  if (!student) {
    return (
      <Shell>
        <div className="flex flex-col items-center justify-center py-20">
          <h2 className="text-xl font-semibold">Student not found</h2>
          <Link to="/" className="mt-4 text-primary hover:underline">Return to Dashboard</Link>
        </div>
      </Shell>
    );
  }

  const handleStatusChange = async (taskId: string, status: string) => {
    try {
      const updateData: any = { status };
      if (status === 'completed') updateData.completed_at = new Date().toISOString();
      const { error } = await supabase.from('tasks').update(updateData).eq('id', taskId);
      if (error) throw error;
      updateTask(taskId, { 
        status: status as 'pending' | 'in-progress' | 'completed' | 'overdue',
        completedAt: status === 'completed' ? new Date().toISOString() : undefined
      });
      toast.success('Task status updated');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update status');
    }
  };

  const handleReschedule = async (taskId: string) => {
    if (!rescheduleDate) {
      toast.error('Please select a new date');
      return;
    }
    try {
      const task = studentTasks.find(t => t.id === taskId);
      const originalDate = (task as any)?.originalScheduleDate || task?.scheduleDate;
      const newDate = toISODateString(rescheduleDate);

      const { error } = await supabase.from('tasks').update({
        schedule_date: newDate,
        original_schedule_date: originalDate,
      } as any).eq('id', taskId);

      if (error) throw error;
      updateTask(taskId, { scheduleDate: newDate } as any);
      toast.success('Task rescheduled!');
      setRescheduleTaskId(null);
      setRescheduleDate(undefined);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to reschedule');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      const { error } = await supabase.from('tasks').delete().eq('id', taskId);
      if (error) throw error;
      removeTask(taskId);
      toast.success('Task deleted');
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete task');
    }
  };

  const priorityColors: Record<string, string> = {
    low: 'bg-muted text-muted-foreground',
    medium: 'bg-warning/20 text-warning',
    high: 'bg-destructive/20 text-destructive',
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-muted text-muted-foreground',
    'in-progress': 'bg-primary/20 text-primary',
    completed: 'bg-green-500/20 text-green-600',
    overdue: 'bg-destructive/20 text-destructive',
  };

  const renderTaskCard = (task: any) => (
    <div
      key={task.id}
      className="flex items-center justify-between rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30"
    >
      <div className="flex items-center gap-4 flex-1 min-w-0">
        <div className="flex flex-col gap-1 flex-1 min-w-0">
          <h3 className="font-medium text-foreground">{task.title}</h3>
          {task.description && (
            <p className="text-sm text-muted-foreground line-clamp-1">{task.description}</p>
          )}
          {(task as any).originalScheduleDate && (task as any).originalScheduleDate !== task.scheduleDate && (
            <p className="text-xs text-warning flex items-center gap-1">
              <CalendarClock className="h-3 w-3" />
              Rescheduled from {formatDateDDMMYYYY((task as any).originalScheduleDate)}
            </p>
          )}
          {task.referenceLinks && task.referenceLinks.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              {(task.referenceLinks as any[]).map((link: any, i: number) => (
                <a key={i} href={link.url} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                  {link.type === 'image' ? <ImageIcon className="h-3 w-3" /> : link.type === 'file' ? <FileIcon className="h-3 w-3" /> : <ExternalLink className="h-3 w-3" />}
                  {link.label || 'Reference'}
                </a>
              ))}
            </div>
          )}
          <div className="flex items-center gap-2 mt-1">
            <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', priorityColors[task.priority] || '')}>
              {task.priority}
            </span>
            {task.scheduleDate && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Calendar className="h-3 w-3" />
                <span>{formatDateDDMMYYYY(task.scheduleDate)}</span>
              </div>
            )}
            {task.deadline && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                <span>Due {formatDateDDMMYYYY(task.deadline)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <Select value={task.status} onValueChange={(value) => handleStatusChange(task.id, value)}>
          <SelectTrigger className={cn('w-32 text-xs', statusColors[task.status] || '')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="in-progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="overdue">Overdue</SelectItem>
          </SelectContent>
        </Select>
        {rescheduleTaskId === task.id ? (
          <div className="flex items-center gap-1">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 w-36 text-xs">
                  <CalendarIcon className="mr-1 h-3 w-3" />
                  {rescheduleDate ? format(rescheduleDate, 'dd/MM/yyyy') : 'Pick date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarPicker
                  mode="single"
                  selected={rescheduleDate}
                  onSelect={setRescheduleDate}
                  initialFocus
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
            <Button size="sm" className="h-8 text-xs" onClick={() => handleReschedule(task.id)}>Save</Button>
            <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setRescheduleTaskId(null)}>✕</Button>
          </div>
        ) : (
          <Button variant="ghost" size="icon" title="Reschedule"
            onClick={() => {
              setRescheduleTaskId(task.id);
              setRescheduleDate(task.scheduleDate ? parse(task.scheduleDate, 'yyyy-MM-dd', new Date()) : undefined);
            }}>
            <CalendarClock className="h-4 w-4 text-muted-foreground" />
          </Button>
        )}
        <Button variant="ghost" size="icon"
          onClick={() => {
            setEditingTask({
              id: task.id, title: task.title, description: task.description,
              deadline: task.deadline, priority: task.priority, scheduleDate: task.scheduleDate,
              estimatedTime: task.estimatedTime, subjectId: task.subjectId,
              topicId: task.topicId, microTopicId: task.microTopicId,
              status: task.status, referenceLinks: task.referenceLinks || [],
            });
            setIsTaskDialogOpen(true);
          }}>
          <Pencil className="h-4 w-4 text-muted-foreground" />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => handleDeleteTask(task.id)}>
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      </div>
    </div>
  );

  return (
    <Shell>
      <div className="space-y-6">
        {isImpersonating && (
          <div className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-2 text-sm">
            Admin view — this student's portal only. Tasks and monitoring entries you add are saved to their prep manager's records.
          </div>
        )}
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
          {!isImpersonating && (
            <Link to="/">
              <Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button>
            </Link>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 font-display text-xl font-bold text-primary">
                {student.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-xl font-bold text-foreground sm:text-2xl truncate">{student.name}</h1>
                <p className="text-sm text-muted-foreground truncate">{student.email}</p>
              </div>
            </div>
          </div>
          </div>
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            <AutoScheduleDialog studentId={student.id} studentName={student.name} onCreated={fetchData} />
            <Dialog open={isMonitoringDialogOpen} onOpenChange={(open) => { setIsMonitoringDialogOpen(open); if (!open) setEditingMonitoringEntry(null); }}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Edit className="mr-2 h-4 w-4" />Add Entry
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingMonitoringEntry ? 'Update Monitoring Entry' : 'Add Monitoring Entry'}</DialogTitle>
                </DialogHeader>
                <MonitoringEntryForm 
                  studentId={student.id} 
                  onSuccess={() => { setIsMonitoringDialogOpen(false); setEditingMonitoringEntry(null); fetchData(); }}
                  editEntry={editingMonitoringEntry}
                />
              </DialogContent>
            </Dialog>
            <Dialog open={isTaskDialogOpen} onOpenChange={(open) => { setIsTaskDialogOpen(open); if (!open) setEditingTask(null); }}>
              <DialogTrigger asChild>
                <Button variant="glow"><Plus className="mr-2 h-4 w-4" />Add Task</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingTask ? 'Edit Task' : 'Create New Task'}</DialogTitle>
                </DialogHeader>
                <TaskForm 
                  studentId={student.id} 
                  onSuccess={() => { setIsTaskDialogOpen(false); setEditingTask(null); fetchData(); }} 
                  editTask={editingTask}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StreakCalculator entries={studentMonitoring} />
          <TaskCompletionChart tasks={studentTasks} />
          <MoodTracker entries={studentMonitoring} />
          <TestMarksChart results={combinedTestResults} />
        </div>

        <SyllabusProgress studentId={student.id} items={studentSyllabus} exams={exams} examIds={studentExamIds} tasks={studentTasks} />

        {/* Tabs */}
        <Tabs defaultValue="tasks" className="space-y-4">
          <TabsList className="w-full bg-muted/50">
            <TabsTrigger value="tasks">Tasks & Timeline</TabsTrigger>
            <TabsTrigger value="pending">Pending Topics ({pendingTasks.length})</TabsTrigger>
            <TabsTrigger value="rescheduled">Rescheduled ({rescheduledTasks.length})</TabsTrigger>
            <TabsTrigger value="monitoring">Monitoring Log</TabsTrigger>
            <TabsTrigger value="syllabus">Syllabus</TabsTrigger>
            <TabsTrigger value="tests">Test Scores</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
            <TabsTrigger value="whatsapp">WhatsApp</TabsTrigger>
            <TabsTrigger value="details">Student Details</TabsTrigger>
          </TabsList>

          <TabsContent value="whatsapp">
            <WhatsAppPanel studentId={student.id} />
          </TabsContent>

          <TabsContent value="tests">
            <ManualTestScoresPanel studentId={student.id} onChange={setManualScores} />
          </TabsContent>


          <TabsContent value="syllabus">
            <StudentSyllabusPanel
              studentId={student.id}
              examIds={studentExamIds}
              tasks={studentTasks}
              onExamsChange={setStudentExamIds}
            />
          </TabsContent>

          <TabsContent value="reports">
            <StudentReportsPanel studentId={student.id} studentName={student.name} />
          </TabsContent>

          <TabsContent value="tasks" className="space-y-4">
            {/* Consolidated Task Copy */}
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">Task Timeline</h3>
              <ConsolidatedTaskCopy studentId={student.id} studentName={student.name} />
            </div>
            {rescheduledTasks.length > 0 && (
              <div className="space-y-3 rounded-xl border border-warning/40 bg-warning/5 p-3">
                <h4 className="text-sm font-semibold text-warning flex items-center gap-2">
                  <CalendarClock className="h-4 w-4" /> Rescheduled tasks (pinned)
                </h4>
                {rescheduledTasks.map(renderTaskCard)}
              </div>
            )}
            {Object.keys(tasksByDate).length > 0 ? (
              <div className="space-y-6">
                {Object.entries(tasksByDate)
                  .sort(([a], [b]) => b.localeCompare(a))
                  .map(([date, dateTasks]) => (
                    <div key={date} className="space-y-3">
                      <h3 className="font-semibold text-foreground flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-primary" />
                        {date === 'unscheduled' ? 'Unscheduled' : formatDateDDMMYYYY(date)}
                        <span className="text-xs text-muted-foreground font-normal">({dateTasks.length} tasks)</span>
                      </h3>
                      {dateTasks.map(renderTaskCard)}
                    </div>
                  ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 py-12">
                <Clock className="h-10 w-10 text-muted-foreground/50" />
                <h3 className="mt-3 font-medium text-foreground">No tasks yet</h3>
                <p className="text-sm text-muted-foreground">Create a task to get started</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="pending" className="space-y-4">
            {pendingTasks.length > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-foreground">Pending & In-Progress Tasks</h3>
                  <span className="text-sm text-muted-foreground">{pendingTasks.length} tasks remaining</span>
                </div>
                {rescheduledTasks.length > 0 && (
                  <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 mb-3">
                    <p className="text-sm font-medium text-warning flex items-center gap-1">
                      <CalendarClock className="h-4 w-4" />
                      {rescheduledTasks.length} task(s) were rescheduled
                    </p>
                  </div>
                )}
                {pendingTasks.map(renderTaskCard)}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 py-12">
                <Clock className="h-10 w-10 text-muted-foreground/50" />
                <h3 className="mt-3 font-medium text-foreground">All caught up!</h3>
                <p className="text-sm text-muted-foreground">No pending tasks</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="rescheduled" className="space-y-4">
            {rescheduledTasks.length > 0 ? (
              <div className="space-y-3">
                <h3 className="font-semibold text-foreground flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-warning" />
                  Rescheduled Tasks ({rescheduledTasks.length})
                </h3>
                {rescheduledTasks.map(renderTaskCard)}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 py-12">
                <CalendarClock className="h-10 w-10 text-muted-foreground/50" />
                <h3 className="mt-3 font-medium text-foreground">No rescheduled tasks</h3>
                <p className="text-sm text-muted-foreground">All tasks are on their original schedule</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="monitoring" className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="space-y-1">
                <Label className="text-xs">Filter by Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="h-9 w-52 justify-start text-left text-sm">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {monitoringFilterDate ? format(monitoringFilterDate, 'dd/MM/yyyy') : 'All dates'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <CalendarPicker
                      mode="single"
                      selected={monitoringFilterDate}
                      onSelect={setMonitoringFilterDate}
                      initialFocus
                      className="p-3 pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
              </div>
              {monitoringFilterDate && (
                <Button variant="ghost" size="sm" className="mt-5" onClick={() => setMonitoringFilterDate(undefined)}>
                  Clear Filter
                </Button>
              )}
            </div>

            {Object.keys(monitoringByDate).length > 0 ? (
              <div className="space-y-6">
                {Object.entries(monitoringByDate)
                  .sort(([a], [b]) => b.localeCompare(a))
                  .map(([date, entries]) => (
                    <div key={date} className="space-y-3">
                      <h3 className="font-semibold text-foreground flex items-center gap-2 border-b border-border pb-2">
                        <Calendar className="h-4 w-4 text-primary" />
                        {formatDateDDMMYYYY(date)}
                        <span className="text-xs text-muted-foreground font-normal">({entries.length} entries)</span>
                      </h3>
                      {entries.map((entry) => (
                        <div key={entry.id} className="rounded-xl border border-border bg-card p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="rounded-full bg-primary/20 px-2 py-0.5 text-xs font-medium text-primary">
                                  {entry.status}
                                </span>
                                {entry.mood && (
                                  <span className="text-lg">
                                    {entry.mood === 'excellent' ? '😄' : entry.mood === 'good' ? '🙂' : entry.mood === 'neutral' ? '😐' : entry.mood === 'struggling' ? '😟' : entry.mood === 'critical' ? '😰' : ''}
                                  </span>
                                )}
                                {(entry as any).taskId && (
                                  <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground">
                                    📋 {getTaskName((entry as any).taskId)}
                                  </span>
                                )}
                              </div>
                              <p className="mt-2 text-sm text-foreground">{entry.notes}</p>
                              
                              {/* Update History */}
                              {(entry as any).updateHistory && (entry as any).updateHistory.length > 0 && (
                                <div className="mt-2">
                                  <button
                                    onClick={() => setShowHistory(showHistory === entry.id ? null : entry.id)}
                                    className="text-xs text-primary hover:underline flex items-center gap-1"
                                  >
                                    <History className="h-3 w-3" />
                                    {(entry as any).updateHistory.length} previous update(s)
                                  </button>
                                  {showHistory === entry.id && (
                                    <div className="mt-2 space-y-2 pl-3 border-l-2 border-muted">
                                      {((entry as any).updateHistory as any[]).map((h: any, i: number) => (
                                        <div key={i} className="text-xs text-muted-foreground">
                                          <span className="font-medium">{formatDateDDMMYYYY(h.updated_at?.split('T')[0])} {h.updated_at ? new Date(h.updated_at).toLocaleTimeString() : ''}</span>
                                          <p>Status: {h.status} | {h.notes}</p>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                title="Edit entry"
                                onClick={() => {
                                  setEditingMonitoringEntry({
                                    id: entry.id,
                                    taskId: (entry as any).taskId,
                                    status: entry.status,
                                    notes: entry.notes,
                                    mood: entry.mood || '',
                                    entryDate: (entry as any).entryDate || entry.timestamp.split('T')[0],
                                  });
                                  setIsMonitoringDialogOpen(true);
                                }}
                              >
                                <Pencil className="h-3 w-3" />
                              </Button>
                              <span className="text-xs text-muted-foreground">
                                {new Date(entry.timestamp).toLocaleTimeString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 py-12">
                <FileText className="h-10 w-10 text-muted-foreground/50" />
                <h3 className="mt-3 font-medium text-foreground">No monitoring entries</h3>
                <p className="text-sm text-muted-foreground">
                  {monitoringFilterDate ? 'No entries for this date' : 'Add an entry to track progress'}
                </p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="details">
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="font-semibold text-foreground mb-4">Student Information</h3>
              <div className="grid gap-4 md:grid-cols-2">
                {Object.entries(student.formData).map(([key, value]) => (
                  <div key={key} className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Field {key}</p>
                    <p className="text-foreground">{value || '-'}</p>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Shell>
  );
}
