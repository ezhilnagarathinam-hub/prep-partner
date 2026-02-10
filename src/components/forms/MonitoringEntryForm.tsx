import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/appStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface MonitoringEntryFormProps {
  studentId: string;
  onSuccess?: () => void;
}

const moodOptions = [
  { value: 'excellent', label: '😄 Excellent' },
  { value: 'good', label: '🙂 Good' },
  { value: 'neutral', label: '😐 Neutral' },
  { value: 'struggling', label: '😟 Struggling' },
  { value: 'critical', label: '😰 Critical' },
];

function formatDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function MonitoringEntryForm({ studentId, onSuccess }: MonitoringEntryFormProps) {
  const { user } = useAuth();
  const { tasks } = useAppStore();
  const studentTasks = tasks.filter((t) => t.studentId === studentId);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    taskId: '',
    status: '',
    notes: '',
    mood: '' as 'excellent' | 'good' | 'neutral' | 'struggling' | 'critical' | '',
    entryDate: formatDateString(new Date()),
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

    try {
      const { error } = await supabase.from('monitoring_entries').insert({
        student_id: studentId,
        user_id: user.id,
        task_id: formData.taskId || null,
        entry_date: formData.entryDate,
        status: formData.status,
        notes: formData.notes,
        mood: formData.mood || null,
      } as any);

      if (error) throw error;

      toast.success('Monitoring entry added!');
      setFormData({ taskId: '', status: '', notes: '', mood: '', entryDate: formatDateString(new Date()) });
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
      <div className="space-y-2">
        <Label htmlFor="entryDate">Entry Date *</Label>
        <Input
          id="entryDate"
          type="date"
          value={formData.entryDate}
          onChange={(e) => setFormData((prev) => ({ ...prev, entryDate: e.target.value }))}
          className="bg-muted/50"
        />
        <p className="text-xs text-muted-foreground">Change the date if entering data for a previous day</p>
      </div>

      {studentTasks.length > 0 && (
        <div className="space-y-2">
          <Label htmlFor="task">Related Task (Optional)</Label>
          <Select
            value={formData.taskId}
            onValueChange={(value) => setFormData((prev) => ({ ...prev, taskId: value }))}
          >
            <SelectTrigger className="bg-muted/50">
              <SelectValue placeholder="Select a task" />
            </SelectTrigger>
            <SelectContent>
              {studentTasks.map((task) => (
                <SelectItem key={task.id} value={task.id}>
                  {task.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="status">Current Status *</Label>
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

      <div className="space-y-2">
        <Label htmlFor="mood">Student Mood</Label>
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

      <div className="space-y-2">
        <Label htmlFor="notes">Notes *</Label>
        <Textarea
          id="notes"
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
        ) : (
          'Add Entry'
        )}
      </Button>
    </form>
  );
}
