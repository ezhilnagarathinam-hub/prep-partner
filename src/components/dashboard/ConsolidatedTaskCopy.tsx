import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Copy, ClipboardList } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { useAppStore } from '@/stores/appStore';
import { formatDateDDMMYYYY } from '@/lib/dateUtils';
import { cn } from '@/lib/utils';

interface ConsolidatedTaskCopyProps {
  studentId: string;
  studentName: string;
}

export function ConsolidatedTaskCopy({ studentId, studentName }: ConsolidatedTaskCopyProps) {
  const { tasks, exams, students } = useAppStore();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const student = students.find(s => s.id === studentId);
  const exam = exams.find(e => e.id === student?.examId);

  const dateStr = selectedDate.toISOString().split('T')[0];
  const dateTasks = tasks.filter(t => t.studentId === studentId && t.scheduleDate === dateStr);

  const copyTasks = () => {
    if (dateTasks.length === 0) {
      toast.error('No tasks scheduled for this date');
      return;
    }

    let text = `📅 *Task of the Day - ${formatDateDDMMYYYY(dateStr)}*\n`;
    text += `👤 Student: ${studentName}\n\n`;

    dateTasks.forEach((task, index) => {
      text += `${index + 1}. ${task.title}\n`;
      if (task.description) text += `   📝 ${task.description}\n`;
      text += `   ⏱️ ${task.estimatedTime} mins\n`;
      const subject = exam?.subjects.find(s => s.id === task.subjectId);
      if (subject) text += `   📚 ${subject.name}\n`;
      text += `   🔖 Status: ${task.status}\n`;
      text += `   🎯 Priority: ${task.priority}\n`;
      // Include reference links
      const links = (task as any).referenceLinks || [];
      if (links.length > 0) {
        text += `   🔗 References:\n`;
        links.forEach((link: any) => {
          text += `      ${link.type === 'image' ? '🖼️' : link.type === 'file' ? '📎' : '🔗'} ${link.label || link.url}: ${link.url}\n`;
        });
      }
      text += '\n';
    });

    text += `\n📊 Total: ${dateTasks.length} tasks | ⏱️ ${dateTasks.reduce((s, t) => s + t.estimatedTime, 0)} mins total`;
    
    navigator.clipboard.writeText(text);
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
        Copy Tasks ({dateTasks.length})
      </Button>
    </div>
  );
}
