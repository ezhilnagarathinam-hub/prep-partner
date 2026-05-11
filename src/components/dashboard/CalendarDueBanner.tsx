import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Bell, Check, X, ChevronDown, ChevronUp } from 'lucide-react';
import { format, parseISO, isToday, isPast } from 'date-fns';
import { toast } from 'sonner';

interface DueEvent {
  id: string;
  title: string;
  event_date: string;
  priority: string;
}

export function CalendarDueBanner() {
  const { user } = useAuth();
  const [events, setEvents] = useState<DueEvent[]>([]);
  const [collapsed, setCollapsed] = useState(false);

  const fetch = async () => {
    if (!user) return;
    const today = format(new Date(), 'yyyy-MM-dd');
    const { data } = await supabase
      .from('calendar_events')
      .select('id, title, event_date, priority, is_completed, is_dismissed')
      .eq('user_id', user.id)
      .lte('event_date', today)
      .order('event_date', { ascending: false });
    if (data) {
      setEvents((data as any[]).filter(e => !e.is_completed && !e.is_dismissed));
    }
  };

  useEffect(() => { fetch(); }, [user]);
  useEffect(() => { if (events.length > 3) setCollapsed(true); }, [events.length]);

  if (events.length === 0) return null;

  const mark = async (id: string, field: 'is_completed' | 'is_dismissed') => {
    const { error } = await supabase.from('calendar_events').update({ [field]: true } as any).eq('id', id);
    if (error) { toast.error(error.message); return; }
    setEvents(prev => prev.filter(e => e.id !== id));
  };

  return (
    <div className="rounded-xl border-2 border-destructive/40 bg-destructive/5 p-4 space-y-2">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-foreground flex items-center gap-2 animate-pulse">
          <Bell className="h-5 w-5 text-destructive" />
          {events.length} calendar alert{events.length > 1 ? 's' : ''} due
        </p>
        {events.length > 3 && (
          <Button variant="ghost" size="sm" onClick={() => setCollapsed(c => !c)}>
            {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </Button>
        )}
      </div>
      {!collapsed && (
        <div className="space-y-1">
          {events.map(e => (
            <div key={e.id} className="flex items-center justify-between rounded-lg bg-background/60 p-2 text-sm">
              <div className="flex-1">
                <span className="font-medium">{e.title}</span>
                <span className="ml-2 text-xs text-muted-foreground">
                  {isToday(parseISO(e.event_date)) ? 'Today' : isPast(parseISO(e.event_date)) ? `Overdue (${format(parseISO(e.event_date), 'dd/MM/yyyy')})` : format(parseISO(e.event_date), 'dd/MM/yyyy')}
                </span>
              </div>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" className="h-7 w-7" title="Mark completed" onClick={() => mark(e.id, 'is_completed')}>
                  <Check className="h-3 w-3 text-success" />
                </Button>
                <Button size="icon" variant="ghost" className="h-7 w-7" title="Dismiss" onClick={() => mark(e.id, 'is_dismissed')}>
                  <X className="h-3 w-3 text-muted-foreground" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}