import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Moon, User, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { Student, Task, MonitoringEntry } from '@/types';

interface DailyStudentReportProps {
  students: Student[];
  tasks: Task[];
  monitoringEntries: MonitoringEntry[];
  selectedDate?: Date;
}

interface StudentStatus {
  student: Student;
  completedToday: number;
  totalTasks: number;
  hasActivityToday: boolean;
  allTasksCompleted: boolean;
}

export function DailyStudentReport({
  students,
  tasks,
  monitoringEntries,
  selectedDate = new Date(),
}: DailyStudentReportProps) {
  const today = selectedDate.toDateString();

  const studentStatuses = useMemo(() => {
    return students.map((student): StudentStatus => {
      const studentTasks = tasks.filter((t) => t.studentId === student.id);
      const completedTasks = studentTasks.filter((t) => t.status === 'completed');
      
      // Check if any task was completed today
      const completedToday = studentTasks.filter((t) => {
        if (t.status !== 'completed') return false;
        // Check monitoring entries for completion today
        const todayEntries = monitoringEntries.filter(
          (e) => e.studentId === student.id && new Date(e.timestamp).toDateString() === today
        );
        return todayEntries.length > 0;
      }).length;

      // Check if there's any activity today (monitoring entries)
      const hasActivityToday = monitoringEntries.some(
        (e) => e.studentId === student.id && new Date(e.timestamp).toDateString() === today
      );

      const allTasksCompleted = studentTasks.length > 0 && completedTasks.length === studentTasks.length;

      return {
        student,
        completedToday,
        totalTasks: studentTasks.length,
        hasActivityToday,
        allTasksCompleted,
      };
    });
  }, [students, tasks, monitoringEntries, today]);

  const fullyCompleted = studentStatuses.filter((s) => s.allTasksCompleted && s.totalTasks > 0);
  const pendingStudents = studentStatuses.filter((s) => !s.allTasksCompleted && s.hasActivityToday);
  const noWorkToday = studentStatuses.filter((s) => !s.hasActivityToday && !s.allTasksCompleted);

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const StudentRow = ({ status, type }: { status: StudentStatus; type: 'completed' | 'pending' | 'nowork' }) => (
    <Link
      to={`/students/${status.student.id}`}
      className="flex items-center justify-between rounded-lg border border-border/50 bg-background/50 p-3 transition-all hover:border-primary/30 hover:bg-muted/50"
    >
      <div className="flex items-center gap-3">
        <div className={`flex h-9 w-9 items-center justify-center rounded-full ${
          type === 'completed' ? 'bg-success/20 text-success' :
          type === 'pending' ? 'bg-warning/20 text-warning' :
          'bg-muted text-muted-foreground'
        }`}>
          <User className="h-4 w-4" />
        </div>
        <div>
          <p className="font-medium text-foreground">{status.student.name}</p>
          <p className="text-xs text-muted-foreground">
            {status.completedToday > 0 && `${status.completedToday} task(s) completed today • `}
            {status.totalTasks} total tasks
          </p>
        </div>
      </div>
      <ChevronRight className="h-4 w-4 text-muted-foreground" />
    </Link>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold text-foreground">Daily Student Report</h2>
        <Badge variant="outline" className="text-xs">
          {formatDate(selectedDate)}
        </Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Fully Completed */}
        <Card className="border-success/30 bg-gradient-to-br from-success/5 to-transparent">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-success/20">
                <CheckCircle2 className="h-4 w-4 text-success" />
              </div>
              <div>
                <span className="text-foreground">Fully Completed</span>
                <p className="text-xs font-normal text-muted-foreground">All tasks done</p>
              </div>
              <Badge className="ml-auto bg-success/20 text-success hover:bg-success/30">
                {fullyCompleted.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[200px] pr-3">
              {fullyCompleted.length > 0 ? (
                <div className="space-y-2">
                  {fullyCompleted.map((status) => (
                    <StudentRow key={status.student.id} status={status} type="completed" />
                  ))}
                </div>
              ) : (
                <div className="flex h-[180px] flex-col items-center justify-center text-center">
                  <CheckCircle2 className="h-8 w-8 text-muted-foreground/30" />
                  <p className="mt-2 text-sm text-muted-foreground">No students fully completed</p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Pending / In Progress */}
        <Card className="border-warning/30 bg-gradient-to-br from-warning/5 to-transparent">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-warning/20">
                <Clock className="h-4 w-4 text-warning" />
              </div>
              <div>
                <span className="text-foreground">In Progress</span>
                <p className="text-xs font-normal text-muted-foreground">Active today</p>
              </div>
              <Badge className="ml-auto bg-warning/20 text-warning hover:bg-warning/30">
                {pendingStudents.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[200px] pr-3">
              {pendingStudents.length > 0 ? (
                <div className="space-y-2">
                  {pendingStudents.map((status) => (
                    <StudentRow key={status.student.id} status={status} type="pending" />
                  ))}
                </div>
              ) : (
                <div className="flex h-[180px] flex-col items-center justify-center text-center">
                  <Clock className="h-8 w-8 text-muted-foreground/30" />
                  <p className="mt-2 text-sm text-muted-foreground">No active students today</p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        {/* No Work Today */}
        <Card className="border-muted bg-gradient-to-br from-muted/20 to-transparent">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
                <Moon className="h-4 w-4 text-muted-foreground" />
              </div>
              <div>
                <span className="text-foreground">No Work Today</span>
                <p className="text-xs font-normal text-muted-foreground">Inactive students</p>
              </div>
              <Badge variant="secondary" className="ml-auto">
                {noWorkToday.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[200px] pr-3">
              {noWorkToday.length > 0 ? (
                <div className="space-y-2">
                  {noWorkToday.map((status) => (
                    <StudentRow key={status.student.id} status={status} type="nowork" />
                  ))}
                </div>
              ) : (
                <div className="flex h-[180px] flex-col items-center justify-center text-center">
                  <Moon className="h-8 w-8 text-muted-foreground/30" />
                  <p className="mt-2 text-sm text-muted-foreground">All students active!</p>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
