import { Link } from 'react-router-dom';
import { Calendar, MoreVertical, TrendingUp } from 'lucide-react';
import { Student, Task } from '@/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface StudentCardProps {
  student: Student;
  tasks: Task[];
  onDelete?: () => void;
}

export function StudentCard({ student, tasks, onDelete }: StudentCardProps) {
  const studentTasks = tasks.filter((t) => t.studentId === student.id);

  // Today-only task completion (resets daily)
  const todayISO = new Date().toISOString().slice(0, 10);
  const todaysTasks = studentTasks.filter((t) => (t.scheduleDate || '').slice(0, 10) === todayISO);
  const todaysCompleted = todaysTasks.filter((t) => t.status === 'completed').length;
  const completionRate = todaysTasks.length > 0
    ? Math.round((todaysCompleted / todaysTasks.length) * 100)
    : 0;

  // Carry-forward syllabus completion (persists across days)
  const syllabusPct = (student as any).formData?.syllabusCompletionPercentage
    ?? (student as any).formData?.previousCompletionPercentage
    ?? 0;

  const statusColors = {
    active: 'bg-success/20 text-success',
    completed: 'bg-primary/20 text-primary',
    'on-hold': 'bg-warning/20 text-warning',
  };

  return (
    <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-5 transition-all duration-300 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      
      <div className="relative">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 font-display text-lg font-bold text-primary">
              {student.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <Link to={`/student/${student.id}`}>
                <h3 className="font-semibold text-foreground hover:text-primary transition-colors">
                  {student.name}
                </h3>
              </Link>
              <p className="text-sm text-muted-foreground">{student.email}</p>
            </div>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link to={`/student/${student.id}`}>View Details</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to={`/student/${student.id}/tasks`}>Manage Tasks</Link>
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="text-destructive"
                onClick={onDelete}
              >
                Delete Student
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="mt-4 flex items-center gap-4">
          <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', statusColors[student.status])}>
            {student.status.charAt(0).toUpperCase() + student.status.slice(1)}
          </span>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" />
            <span>Enrolled {new Date(student.enrollmentDate).toLocaleDateString()}</span>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Today's Task Completion</span>
            <span className="font-medium text-foreground">{completionRate}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
            <div 
              className="h-full rounded-full bg-gradient-to-r from-primary to-primary/70 transition-all duration-500"
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Syllabus Completion (carry-forward)</span>
            <span className="font-medium text-foreground">{syllabusPct}%</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-gradient-to-r from-success to-success/70 transition-all duration-500"
              style={{ width: `${syllabusPct}%` }}
            />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-sm">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <TrendingUp className="h-4 w-4 text-success" />
            <span>{todaysCompleted}/{todaysTasks.length} tasks today</span>
          </div>
          <Link 
            to={`/student/${student.id}`}
            className="font-medium text-primary hover:underline"
          >
            View Profile →
          </Link>
        </div>
      </div>
    </div>
  );
}
