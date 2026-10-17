import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, CheckCircle, Clock, AlertTriangle, Plus, Search, Pin } from 'lucide-react';
import { MainLayout } from '@/components/layout/MainLayout';
import { StatsCard } from '@/components/dashboard/StatsCard';
import { StudentCard } from '@/components/dashboard/StudentCard';
import { DailyStudentReport } from '@/components/dashboard/DailyStudentReport';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { EnrollmentForm } from '@/components/forms/EnrollmentForm';
import { useAppStore } from '@/stores/appStore';
import { useSupabaseData } from '@/hooks/useSupabaseData';
import { differenceInDays, isToday, parseISO, startOfDay } from 'date-fns';
import { PinnedRemindersPanel } from '@/components/dashboard/PinnedRemindersPanel';
import { RemindersPanel } from '@/components/reminders/RemindersPanel';
import { CalendarAlerts } from '@/components/dashboard/CalendarAlerts';
import { BirthdayBanner } from '@/components/dashboard/BirthdayBanner';
import { CalendarDueBanner } from '@/components/dashboard/CalendarDueBanner';
import { useSharedExamConfig } from '@/hooks/useSharedExamConfig';

export default function Dashboard() {
  useSharedExamConfig();
  useSupabaseData(); // Fetch data from Supabase on mount
  const { students, tasks, monitoringEntries, removeStudent, pinnedReminders } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [isEnrollDialogOpen, setIsEnrollDialogOpen] = useState(false);

  const filteredStudents = students.filter(
    (student) =>
      student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const today = startOfDay(new Date());

  // Calculate student-based stats
  const getStudentStatus = (studentId: string) => {
    const studentTasks = tasks.filter(t => t.studentId === studentId);
    if (studentTasks.length === 0) return 'no-tasks';
    
    const completedTasks = studentTasks.filter(t => t.status === 'completed');
    const pendingTasks = studentTasks.filter(t => t.status === 'pending' || t.status === 'in-progress');
    const overdueTasks = studentTasks.filter(t => {
      if (t.status === 'completed') return false;
      const deadline = parseISO(t.deadline);
      return differenceInDays(today, deadline) > 3;
    });

    if (overdueTasks.length > 0) return 'overdue';
    if (completedTasks.length === studentTasks.length) return 'completed';
    if (pendingTasks.length > 0) return 'pending';
    return 'no-tasks';
  };

  const completedStudents = students.filter(s => getStudentStatus(s.id) === 'completed').length;
  const pendingStudents = students.filter(s => getStudentStatus(s.id) === 'pending').length;
  const overdueStudents = students.filter(s => getStudentStatus(s.id) === 'overdue').length;
  const activeStudents = students.filter((s) => s.status === 'active').length;

  // Pinned tasks across all students
  const pinnedTasks = tasks.filter(t => t.isPinned);
  const unresolvedReminders = pinnedReminders.filter(r => !r.isResolved);

  return (
    <MainLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Dashboard</h1>
            <p className="mt-1 text-muted-foreground">
              Welcome back! Here's your preparation overview.
            </p>
          </div>
          <Dialog open={isEnrollDialogOpen} onOpenChange={setIsEnrollDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="glow" size="lg">
                <Plus className="h-5 w-5" />
                Enroll Student
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle className="font-display text-xl">Enroll New Student</DialogTitle>
              </DialogHeader>
              <EnrollmentForm onSuccess={() => setIsEnrollDialogOpen(false)} />
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Grid - Student Based */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            title="Total Students"
            value={students.length}
            subtitle={`${activeStudents} active`}
            icon={<Users className="h-6 w-6" />}
            variant="primary"
          />
          <StatsCard
            title="Students Completed"
            value={completedStudents}
            subtitle="All tasks done"
            icon={<CheckCircle className="h-6 w-6" />}
            variant="success"
          />
          <StatsCard
            title="Students Pending"
            value={pendingStudents}
            subtitle="Tasks in progress"
            icon={<Clock className="h-6 w-6" />}
            variant="warning"
          />
          <StatsCard
            title="Overdue (>3 days)"
            value={overdueStudents}
            subtitle="Needs attention"
            icon={<AlertTriangle className="h-6 w-6" />}
            variant="default"
          />
        </div>

        {/* Birthday Banner */}
        <BirthdayBanner students={students} />

        {/* Blinking due-event banner */}
        <CalendarDueBanner />

        {/* Calendar Alerts */}
        <CalendarAlerts />

        {/* Reminders Panel */}
        <RemindersPanel />

        {/* Pinned Reminders Section */}
        {(pinnedTasks.length > 0 || unresolvedReminders.length > 0) && (
          <PinnedRemindersPanel 
            pinnedTasks={pinnedTasks} 
            reminders={unresolvedReminders}
            students={students}
          />
        )}

        {/* Daily Student Report */}
        <DailyStudentReport
          students={students}
          tasks={tasks}
          monitoringEntries={monitoringEntries}
        />

        {/* Students Section */}
        <div className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display text-xl font-semibold text-foreground">All Students</h2>
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search students..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-muted/50 pl-9"
              />
            </div>
          </div>

          {filteredStudents.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredStudents.map((student) => (
                <StudentCard
                  key={student.id}
                  student={student}
                  tasks={tasks}
                  onDelete={() => removeStudent(student.id)}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 py-16">
              <Users className="h-12 w-12 text-muted-foreground/50" />
              <h3 className="mt-4 font-semibold text-foreground">No students found</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {searchQuery ? 'Try a different search term' : 'Get started by enrolling your first student'}
              </p>
              {!searchQuery && (
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => setIsEnrollDialogOpen(true)}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Enroll Student
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
