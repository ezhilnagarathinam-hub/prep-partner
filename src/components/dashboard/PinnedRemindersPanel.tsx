import { Link } from 'react-router-dom';
import { Pin, ExternalLink, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/stores/appStore';
import { Task, Student, PinnedReminder } from '@/types';
import { cn } from '@/lib/utils';

interface PinnedRemindersPanelProps {
  pinnedTasks: Task[];
  reminders: PinnedReminder[];
  students: Student[];
}

export function PinnedRemindersPanel({ pinnedTasks, reminders, students }: PinnedRemindersPanelProps) {
  const { toggleTaskPin, resolvePinnedReminder } = useAppStore();

  const getStudentName = (studentId: string) => {
    return students.find(s => s.id === studentId)?.name || 'Unknown';
  };

  return (
    <div className="rounded-xl border border-warning/30 bg-warning/5 p-4">
      <div className="flex items-center gap-2 mb-4">
        <Pin className="h-5 w-5 text-warning" />
        <h3 className="font-semibold text-foreground">Pinned Reminders & Tasks</h3>
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {pinnedTasks.map((task) => (
          <div
            key={task.id}
            className="flex items-start justify-between rounded-lg border border-border bg-card p-3"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {getStudentName(task.studentId)}
                </span>
              </div>
              <p className="font-medium text-foreground text-sm truncate">{task.title}</p>
              {task.pinnedNote && (
                <p className="text-xs text-warning mt-1">{task.pinnedNote}</p>
              )}
            </div>
            <div className="flex items-center gap-1">
              <Link to={`/student/${task.studentId}`}>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => toggleTaskPin(task.id)}
              >
                <Check className="h-4 w-4 text-success" />
              </Button>
            </div>
          </div>
        ))}

        {reminders.map((reminder) => (
          <div
            key={reminder.id}
            className="flex items-start justify-between rounded-lg border border-primary/30 bg-primary/5 p-3"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {getStudentName(reminder.studentId)}
                </span>
              </div>
              <p className="font-medium text-foreground text-sm">{reminder.note}</p>
            </div>
            <div className="flex items-center gap-1">
              <Link to={`/student/${reminder.studentId}`}>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => resolvePinnedReminder(reminder.id)}
              >
                <Check className="h-4 w-4 text-success" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
