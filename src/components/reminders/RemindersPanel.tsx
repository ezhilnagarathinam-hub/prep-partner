import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { Bell, CheckCircle, Clock, AlertTriangle, Plus, Loader2 } from 'lucide-react';
import { ReminderDialog } from './ReminderDialog';
import { formatDistanceToNow } from 'date-fns';

interface Reminder {
  id: string;
  title: string;
  description: string | null;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
  due_date: string | null;
  student_id: string | null;
  created_at: string;
}

interface RemindersPanelProps {
  studentId?: string;
  compact?: boolean;
}

export function RemindersPanel({ studentId, compact = false }: RemindersPanelProps) {
  const { user } = useAuth();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const fetchReminders = async () => {
    if (!user) return;

    let query = supabase
      .from('reminders')
      .select('*')
      .eq('user_id', user.id)
      .in('status', ['open', 'in-progress'])
      .order('priority', { ascending: false })
      .order('due_date', { ascending: true, nullsFirst: false });

    if (studentId) {
      query = query.eq('student_id', studentId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching reminders:', error);
    } else {
      setReminders((data as Reminder[]) || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchReminders();
  }, [user, studentId]);

  const updateStatus = async (id: string, status: 'resolved' | 'closed') => {
    const { error } = await supabase
      .from('reminders')
      .update({ 
        status, 
        resolved_at: status === 'resolved' ? new Date().toISOString() : null 
      })
      .eq('id', id);

    if (error) {
      toast.error('Failed to update reminder');
    } else {
      toast.success(status === 'resolved' ? 'Marked as resolved' : 'Closed');
      fetchReminders();
    }
  };

  const priorityConfig = {
    low: { color: 'bg-muted text-muted-foreground', icon: Clock },
    medium: { color: 'bg-blue-500/20 text-blue-500', icon: Clock },
    high: { color: 'bg-warning/20 text-warning', icon: AlertTriangle },
    urgent: { color: 'bg-destructive/20 text-destructive', icon: AlertTriangle },
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (compact) {
    return (
      <>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <span className="font-medium">Reminders</span>
            {reminders.length > 0 && (
              <Badge variant="secondary">{reminders.length}</Badge>
            )}
          </div>
          <Button variant="ghost" size="sm" onClick={() => setIsDialogOpen(true)}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        
        {reminders.length > 0 ? (
          <div className="mt-2 space-y-2">
            {reminders.slice(0, 3).map((reminder) => {
              const PriorityIcon = priorityConfig[reminder.priority].icon;
              return (
                <div
                  key={reminder.id}
                  className="flex items-center justify-between rounded-lg bg-muted/50 p-2 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <PriorityIcon className={`h-3 w-3 ${reminder.priority === 'urgent' || reminder.priority === 'high' ? 'text-warning' : 'text-muted-foreground'}`} />
                    <span className="truncate max-w-[150px]">{reminder.title}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => updateStatus(reminder.id, 'resolved')}
                  >
                    <CheckCircle className="h-3 w-3" />
                  </Button>
                </div>
              );
            })}
            {reminders.length > 3 && (
              <p className="text-xs text-muted-foreground text-center">
                +{reminders.length - 3} more
              </p>
            )}
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">No pending reminders</p>
        )}

        <ReminderDialog
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          studentId={studentId}
          onSuccess={fetchReminders}
        />
      </>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Bell className="h-5 w-5 text-primary" />
          Reminders & Tasks
          {reminders.length > 0 && (
            <Badge variant="secondary">{reminders.length}</Badge>
          )}
        </CardTitle>
        <Button variant="outline" size="sm" onClick={() => setIsDialogOpen(true)}>
          <Plus className="mr-1 h-4 w-4" />
          Add
        </Button>
      </CardHeader>
      <CardContent>
        {reminders.length > 0 ? (
          <div className="space-y-3">
            {reminders.map((reminder) => {
              const PriorityIcon = priorityConfig[reminder.priority].icon;
              return (
                <div
                  key={reminder.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-border bg-card p-3"
                >
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge className={priorityConfig[reminder.priority].color}>
                        <PriorityIcon className="mr-1 h-3 w-3" />
                        {reminder.priority}
                      </Badge>
                      <span className="font-medium">{reminder.title}</span>
                    </div>
                    {reminder.description && (
                      <p className="text-sm text-muted-foreground">{reminder.description}</p>
                    )}
                    {reminder.due_date && (
                      <p className="text-xs text-muted-foreground">
                        Due {formatDistanceToNow(new Date(reminder.due_date), { addSuffix: true })}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => updateStatus(reminder.id, 'resolved')}
                  >
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Done
                  </Button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Bell className="h-8 w-8 text-muted-foreground/50" />
            <p className="mt-2 text-muted-foreground">No pending reminders</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => setIsDialogOpen(true)}
            >
              <Plus className="mr-1 h-4 w-4" />
              Add Reminder
            </Button>
          </div>
        )}
      </CardContent>

      <ReminderDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        studentId={studentId}
        onSuccess={fetchReminders}
      />
    </Card>
  );
}
