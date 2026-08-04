import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useOwnerId } from '@/hooks/useOwnerId';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/appStore';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Loader2, CalendarIcon, CheckCircle2 } from 'lucide-react';
import { format, parse } from 'date-fns';
import { cn } from '@/lib/utils';
import { toISODateString, formatDateDDMMYYYY } from '@/lib/dateUtils';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { subDays } from 'date-fns';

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

type FormStep = 'overall' | 'individual';

export function MonitoringEntryForm({ studentId, onSuccess, editEntry }: MonitoringEntryFormProps) {
  const { user } = useAuth();
  const ownerId = useOwnerId();
  const { tasks } = useAppStore();
  const studentTasks = tasks.filter((t) => t.studentId === studentId);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState<FormStep>(editEntry ? 'overall' : 'overall');
  const [selectedDate, setSelectedDate] = useState<Date>(
    editEntry?.entryDate ? parse(editEntry.entryDate, 'yyyy-MM-dd', new Date()) : new Date()
  );
  const [entryTime, setEntryTime] = useState<string>(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });

  // Overall entry form
  const [overallData, setOverallData] = useState({
    status: editEntry?.status || '',
    notes: editEntry?.notes || '',
    mood: (editEntry?.mood || '') as string,
  });

  // Individual task entries
  const dateStr = toISODateString(selectedDate);
  const dayTasks = studentTasks.filter(t => t.scheduleDate === dateStr || !t.scheduleDate);
  // Previous day's incomplete tasks (for carry-over progress capture)
  const prevDayStr = toISODateString(subDays(selectedDate, 1));
  const prevDayTasks = studentTasks.filter(
    (t) => t.scheduleDate === prevDayStr && t.status !== 'completed'
  );
  const allReviewTasks = [
    ...prevDayTasks.map((t) => ({ ...t, _prev: true })),
    ...dayTasks.filter((d) => !prevDayTasks.find((p) => p.id === d.id)).map((t) => ({ ...t, _prev: false })),
  ];
  const [taskEntries, setTaskEntries] = useState<Record<string, { status: string; notes: string; mood: string; completed: boolean; percent: number }>>({});

  const updateTaskEntry = (taskId: string, field: string, value: string | boolean) => {
    setTaskEntries(prev => ({
      ...prev,
      [taskId]: { ...prev[taskId], [field]: value as any }
    }));
  };

  const updateTaskPercent = (taskId: string, value: number) => {
    setTaskEntries((prev) => ({
      ...prev,
      [taskId]: { ...prev[taskId], percent: value },
    }));
  };

  const handleSubmitOverall = async () => {
    if (!user) { toast.error('You must be logged in'); return; }
    if (!overallData.status || !overallData.notes) { toast.error('Please fill in status and notes'); return; }

    setIsSubmitting(true);
    const entryDate = toISODateString(selectedDate);

    try {
      if (editEntry) {
        const { data: current } = await supabase
          .from('monitoring_entries')
          .select('notes, status, mood, update_history')
          .eq('id', editEntry.id)
          .single();

        const history = (current as any)?.update_history || [];
        history.push({
          notes: current?.notes, status: current?.status, mood: current?.mood,
          updated_at: new Date().toISOString(),
        });

        const { error } = await supabase
          .from('monitoring_entries')
          .update({
            entry_date: entryDate, status: overallData.status,
            notes: overallData.notes, mood: overallData.mood || null,
            update_history: history,
          } as any)
          .eq('id', editEntry.id);
        if (error) throw error;
        toast.success('Entry updated! Previous version saved in history.');
      } else {
        const { error } = await supabase.from('monitoring_entries').insert({
          student_id: studentId, user_id: ownerId ?? user.id, task_id: null,
          entry_date: entryDate, status: overallData.status,
          notes: overallData.notes, mood: overallData.mood || null,
          entry_time: entryTime || null,
        } as any);
        if (error) throw error;
        toast.success('Overall monitoring entry added!');
      }

      // Ask to add individual entries
      if (!editEntry && dayTasks.length > 0) {
        setStep('individual');
        return;
      }

      onSuccess?.();
    } catch (err: any) {
      console.error('Error saving monitoring entry:', err);
      toast.error(err.message || 'Failed to save entry');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitIndividual = async () => {
    if (!user) return;
    setIsSubmitting(true);
    const entryDate = toISODateString(selectedDate);

    try {
      const entries = Object.entries(taskEntries)
        .filter(([_, v]) => v.status || typeof v.percent === 'number' || v.notes)
        .map(([taskId, v]) => ({
          student_id: studentId, user_id: ownerId ?? user.id, task_id: taskId,
          entry_date: entryDate, status: v.status || 'on-track',
          notes: `${v.notes || ''}${typeof v.percent === 'number' ? `\n[Completion: ${v.percent}%]` : ''}`.trim(),
          mood: v.mood || null,
          entry_time: entryTime || null,
        } as any));

      if (entries.length === 0) {
        toast.info('No individual task reports to save. Skipping.');
        onSuccess?.();
        return;
      }

      const { error } = await supabase.from('monitoring_entries').insert(entries);
      if (error) throw error;

      // Update task statuses if completed
      for (const [taskId, v] of Object.entries(taskEntries)) {
        if (v.completed || v.percent === 100) {
          await supabase.from('tasks').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', taskId);
        }
      }

      toast.success(`${entries.length} individual task report(s) saved!`);
      onSuccess?.();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save individual entries');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (step === 'individual') {
    return (
      <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
        <div className="rounded-lg bg-success/10 border border-success/30 p-3">
          <p className="text-sm font-medium text-success">✅ Overall entry saved! Now slide the completion % for each scheduled task (logged 2-3× per day; the system combines them into one consolidated daily report).</p>
        </div>

        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm">Scheduled Tasks to Review ({allReviewTasks.length})</h3>
          <Button variant="ghost" size="sm" onClick={() => onSuccess?.()}>Skip</Button>
        </div>

        {allReviewTasks.length === 0 && (
          <p className="text-xs text-muted-foreground">No scheduled tasks to review for this date.</p>
        )}

        {allReviewTasks.map((task: any) => (
          <div key={task.id} className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-medium">{task.title}</h4>
                {task._prev && (
                  <span className="rounded bg-warning/20 px-1.5 py-0.5 text-[10px] font-medium text-warning">
                    Yesterday
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={taskEntries[task.id]?.completed || false}
                  onCheckedChange={(c) => updateTaskEntry(task.id, 'completed', !!c)}
                />
                <span className="text-xs text-muted-foreground">Completed</span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Completion %</span>
                <span className="font-semibold text-foreground">{taskEntries[task.id]?.percent ?? 0}%</span>
              </div>
              <Slider
                value={[taskEntries[task.id]?.percent ?? 0]}
                onValueChange={(v) => updateTaskPercent(task.id, v[0])}
                max={100}
                step={5}
              />
            </div>

            <Select
              value={taskEntries[task.id]?.status || ''}
              onValueChange={(v) => updateTaskEntry(task.id, 'status', v)}
            >
              <SelectTrigger className="bg-background h-8 text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="on-track">On Track</SelectItem>
                <SelectItem value="ahead">Ahead</SelectItem>
                <SelectItem value="behind">Behind</SelectItem>
                <SelectItem value="needs-attention">Needs Attention</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>

            <Textarea
              placeholder={`Quick note for "${task.title}"...`}
              value={taskEntries[task.id]?.notes || ''}
              onChange={(e) => updateTaskEntry(task.id, 'notes', e.target.value)}
              className="bg-background text-xs"
              rows={2}
            />
          </div>
        ))}

        <Button onClick={handleSubmitIndividual} className="w-full" disabled={isSubmitting}>
          {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : `Save Progress Updates`}
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); handleSubmitOverall(); }} className="space-y-4">
      {/* Date Picker */}
      <div className="space-y-2">
        <Label>Entry Date *</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className={cn('w-full justify-start text-left font-normal', !selectedDate && 'text-muted-foreground')}>
              <CalendarIcon className="mr-2 h-4 w-4" />
              {selectedDate ? format(selectedDate, 'dd/MM/yyyy') : 'Pick a date'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={selectedDate} onSelect={(d) => d && setSelectedDate(d)} initialFocus className="p-3 pointer-events-auto" />
          </PopoverContent>
        </Popover>
        <p className="text-xs text-muted-foreground">Change the date if entering data for a previous day</p>
      </div>

      <div className="space-y-2">
        <Label>Entry Time</Label>
        <Input type="time" value={entryTime} onChange={(e) => setEntryTime(e.target.value)} className="bg-muted/50" />
        <p className="text-xs text-muted-foreground">Capture multiple in-between reports for the same student per day</p>
      </div>

      {dayTasks.length > 0 && !editEntry && (
        <div className="rounded-lg bg-primary/5 border border-primary/20 p-3">
          <p className="text-xs text-primary">
            📋 {dayTasks.length} task(s) scheduled for this date. After the overall entry, you'll be prompted to add individual task reports.
          </p>
        </div>
      )}

      {/* Status */}
      <div className="space-y-2">
        <Label>Overall Status *</Label>
        <Select value={overallData.status} onValueChange={(v) => setOverallData(p => ({ ...p, status: v }))}>
          <SelectTrigger className="bg-muted/50"><SelectValue placeholder="Select status" /></SelectTrigger>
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
        <Select value={overallData.mood} onValueChange={(v) => setOverallData(p => ({ ...p, mood: v }))}>
          <SelectTrigger className="bg-muted/50"><SelectValue placeholder="Select mood" /></SelectTrigger>
          <SelectContent>
            {moodOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Notes */}
      <div className="space-y-2">
        <Label>Overall Notes *</Label>
        <Textarea
          placeholder="Enter overall monitoring notes..."
          value={overallData.notes}
          onChange={(e) => setOverallData(p => ({ ...p, notes: e.target.value }))}
          className="bg-muted/50"
          rows={4}
        />
      </div>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : editEntry ? 'Update Entry' : 'Save Overall Entry & Continue'}
      </Button>
    </form>
  );
}
