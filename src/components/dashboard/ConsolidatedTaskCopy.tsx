import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Copy, ClipboardList, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { useAppStore } from '@/stores/appStore';
import { formatDateDDMMYYYY } from '@/lib/dateUtils';
import { cn } from '@/lib/utils';

interface ConsolidatedTaskCopyProps {
  studentId: string;
  studentName: string;
}

function copyKey(studentId: string, dateStr: string) {
  return `task-copied:${studentId}:${dateStr}`;
}

export function ConsolidatedTaskCopy({ studentId, studentName }: ConsolidatedTaskCopyProps) {
  const { tasks, exams, students } = useAppStore();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const student = students.find(s => s.id === studentId);
  const exam = exams.find(e => e.id === student?.examId);

  const dateStr = selectedDate.toISOString().split('T')[0];
  const dateTasks = tasks.filter(t => t.studentId === studentId && t.scheduleDate === dateStr);

  const [copied, setCopied] = useState(false);
  useEffect(() => {
    setCopied(!!localStorage.getItem(copyKey(studentId, dateStr)));
  }, [studentId, dateStr]);

  const isPastDate = dateStr < new Date().toISOString().split('T')[0];
  const isBirthdayToday = (() => {
    const dob = (student as any)?.dob as string | undefined;
    if (!dob) return false;
    const today = new Date();
    return dob.slice(5, 10) === `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
      && dateStr === today.toISOString().split('T')[0];
  })();

  const copyTasks = () => {
    if (dateTasks.length === 0) {
      toast.error('No tasks scheduled for this date');
      return;
    }

    let text = '';
    if (isBirthdayToday) {
      const msg = ((student as any)?.birthdayMessage || 'Wishing you a very Happy Birthday! 🎂').trim();
      text += `🎂 Happy Birthday, ${studentName}! 🎉\n${msg}\n\n`;
    }
    text += `${studentName} — ${formatDateDDMMYYYY(dateStr)}\n\n`;

    dateTasks.forEach((task, index) => {
      const subject = exam?.subjects.find(s => s.id === task.subjectId);
      text += `Task ${index + 1}: ${task.title}`;
      if (subject) text += ` (${subject.name})`;
      text += ` — ${task.estimatedTime} mins — Priority: ${(task.priority || 'medium').toUpperCase()}\n`;
      if (task.description) text += `   ${task.description}\n`;
    });

    const tasksWithRefs = dateTasks.filter(t => ((t as any).referenceLinks || []).length > 0);
    if (tasksWithRefs.length > 0) {
      text += `\nReferences:\n`;
      dateTasks.forEach((task, index) => {
        const links = ((task as any).referenceLinks || []) as any[];
        if (links.length === 0) return;
        text += `Task ${index + 1}:\n`;
        links.forEach(link => {
          const icon = link.type === 'image' ? '🖼️' : link.type === 'file' ? '📎' : '🔗';
          text += `  ${icon} ${link.label || link.url}: ${link.url}\n`;
        });
      });
    }

    text += `\n📊 Total: ${dateTasks.length} tasks | ⏱️ ${dateTasks.reduce((s, t) => s + t.estimatedTime, 0)} mins`;

    navigator.clipboard.writeText(text);
    localStorage.setItem(copyKey(studentId, dateStr), new Date().toISOString());
    setCopied(true);
    toast.success('Tasks copied! Paste in WhatsApp');
  };

  return (
    <div className="flex items-center gap-2">
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="h-8">
            <CalendarIcon className="mr-1 h-3 w-3" />
            {format(selectedDate, 'dd/MM/yyyy')}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={(d) => d && setSelectedDate(d)}
            initialFocus
            className="p-3 pointer-events-auto"
          />
        </PopoverContent>
      </Popover>
      <Button variant="outline" size="sm" className="h-8" onClick={copyTasks}>
        <Copy className="mr-1 h-3 w-3" />
        {isPastDate && !copied && dateTasks.length > 0 ? 'Copy past schedule' : 'Copy Tasks'} ({dateTasks.length})
      </Button>
      {isPastDate && !copied && dateTasks.length > 0 && (
        <span className="text-xs text-warning flex items-center gap-1">
          <AlertCircle className="h-3 w-3" /> Not copied yet
        </span>
      )}
      {copied && <span className="text-xs text-success">✓ Copied</span>}
    </div>
  );
}
