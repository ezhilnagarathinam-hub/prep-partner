import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/appStore';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { toast } from 'sonner';
import { Loader2, CalendarIcon, CheckCircle2 } from 'lucide-react';
import { format, parse } from 'date-fns';
import { cn } from '@/lib/utils';
import { toISODateString, formatDateDDMMYYYY } from '@/lib/dateUtils';

interface MonitoringEntryFormProps {
  studentId: string;
  onSuccess?: () => void;
  editEntry?: {
    id: string;
    taskId?: string;
    status: string;
    notes: string;
    mood: string;
    entryDate: string;
  };
}

const moodOptions = [
  { value: 'excellent', label: '😄 Excellent' },
  { value: 'good', label: '🙂 Good' },
  { value: 'neutral', label: '😐 Neutral' },
  { value: 'struggling', label: '😟 Struggling' },
  { value: 'critical', label: '😰 Critical' },
];

export function MonitoringEntryForm({ studentId, onSuccess, editEntry }: MonitoringEntryFormProps) {
  const { user } = useAuth();
  const { tasks } = useAppStore();
  const studentTasks = tasks.filter((t) => t.studentId === studentId);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(
    editEntry?.entryDate ? parse(editEntry.entryDate, 'yyyy-MM-dd', new Date()) : new Date()
  );

  const [formData, setFormData] = useState({
    taskId: editEntry?.taskId || '',
    status: editEntry?.status || '',
    notes: editEntry?.notes || '',
    mood: (editEntry?.mood || '') as 'excellent' | 'good' | 'neutral' | 'struggling' | 'critical' | '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast.error('You must be logged in');
      return;
    }

    if (!formData.status || !formData.notes) {
      toast.error('Please fill in status and notes');
      return;
    }

    setIsSubmitting(true);
    const entryDate = toISODateString(selectedDate);

    try {
      if (editEntry) {
        // Fetch current entry to preserve history
        const { data: current } = await supabase
          .from('monitoring_entries')
          .select('notes, status, mood, update_history')
          .eq('id', editEntry.id)
          .single();

        const history = (current as any)?.update_history || [];
        history.push({
          notes: current?.notes,
          status: current?.status,
          mood: current?.mood,
          updated_at: new Date().toISOString(),
        });

        const { error } = await supabase
          .from('monitoring_entries')
          .update({
            task_id: formData.taskId || null,
            entry_date: entryDate,
            status: formData.status,
            notes: formData.notes,
            mood: formData.mood || null,
            update_history: history,
          } as any)
          .eq('id', editEntry.id);

        if (error) throw error;
        toast.success('Entry updated! Previous version saved in history.');
      } else {
        const { error } = await supabase.from('monitoring_entries').insert({
          student_id: studentId,
          user_id: user.id,
          task_id: formData.taskId || null,
          entry_date: entryDate,
          status: formData.status,
          notes: formData.notes,
          mood: formData.mood || null,
        } as any);

        if (error) throw error;
        toast.success('Monitoring entry added!');
      }

      setFormData({ taskId: '', status: '', notes: '', mood: '' });
      onSuccess?.();
    } catch (err: any) {
      console.error('Error saving monitoring entry:', err);
      toast.error(err.message || 'Failed to save entry');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Date Picker */}
      <div className="space-y-2">
        <Label>Entry Date *</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn('w-full justify-start text-left font-normal', !selectedDate && 'text-muted-foreground')}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {selectedDate ? format(selectedDate, 'dd/MM/yyyy') : 'Pick a date'}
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
        <p className="text-xs text-muted-foreground">Change the date if entering data for a previous day</p>
      </div>

      {/* Task Selection */}
      {studentTasks.length > 0 && (
        <div className="space-y-2">
          <Label>Related Task *</Label>
          <Select
            value={formData.taskId}
            onValueChange={(value) => setFormData((prev) => ({ ...prev, taskId: value }))}
          >
            <SelectTrigger className="bg-muted/50">
              <SelectValue placeholder="Select a task to report on" />
            </SelectTrigger>
            <SelectContent>
              {studentTasks.map((task) => (
                <SelectItem key={task.id} value={task.id}>
                  <div className="flex items-center gap-2">
                    {task.status === 'completed' && <CheckCircle2 className="h-3 w-3 text-green-500" />}
                    {task.title}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Status */}
      <div className="space-y-2">
        <Label>Current Status *</Label>
        <Select
          value={formData.status}
          onValueChange={(value) => setFormData((prev) => ({ ...prev, status: value }))}
        >
          <SelectTrigger className="bg-muted/50">
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="on-track">On Track</SelectItem>
            <SelectItem value="ahead">Ahead of Schedule</SelectItem>
            <SelectItem value="behind">Behind Schedule</SelectItem>
            <SelectItem value="needs-attention">Needs Attention</SelectItem>
            <SelectItem value="completed">Milestone Completed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Mood */}
      <div className="space-y-2">
        <Label>Student Mood</Label>
        <Select
          value={formData.mood}
          onValueChange={(value: typeof formData.mood) =>
            setFormData((prev) => ({ ...prev, mood: value }))
          }
        >
          <SelectTrigger className="bg-muted/50">
            <SelectValue placeholder="Select mood" />
          </SelectTrigger>
          <SelectContent>
            {moodOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Notes */}
      <div className="space-y-2">
        <Label>Notes *</Label>
        <Textarea
          placeholder="Enter monitoring notes..."
          value={formData.notes}
          onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
          className="bg-muted/50"
          rows={4}
        />
      </div>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Saving...
          </>
        ) : editEntry ? (
          'Update Entry'
        ) : (
          'Add Entry'
        )}
      </Button>
    </form>
  );
}
