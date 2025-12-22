import { useState } from 'react';
import { useAppStore } from '@/stores/appStore';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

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

export function MonitoringEntryForm({ studentId, onSuccess }: MonitoringEntryFormProps) {
  const { addMonitoringEntry, tasks } = useAppStore();
  const studentTasks = tasks.filter((t) => t.studentId === studentId);
  
  const [formData, setFormData] = useState({
    taskId: '',
    status: '',
    notes: '',
    mood: '' as 'excellent' | 'good' | 'neutral' | 'struggling' | 'critical' | '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.status || !formData.notes) {
      toast.error('Please fill in status and notes');
      return;
    }

    addMonitoringEntry({
      id: crypto.randomUUID(),
      studentId,
      taskId: formData.taskId || undefined,
      timestamp: new Date().toISOString(),
      status: formData.status,
      notes: formData.notes,
      mood: formData.mood || undefined,
    });

    toast.success('Monitoring entry added!');
    setFormData({ taskId: '', status: '', notes: '', mood: '' });
    onSuccess?.();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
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

      <Button type="submit" className="w-full">
        Add Entry
      </Button>
    </form>
  );
}
