import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CalendarDays, AlertTriangle, Clock } from 'lucide-react';
import { format, parseISO, differenceInDays, isToday, isTomorrow, isPast } from 'date-fns';
import { Link } from 'react-router-dom';

interface CalendarEvent {
  id: string;
  title: string;
  event_date: string;
  event_time: string | null;
  event_type: string;
  priority: string;
  color: string | null;
}

export function CalendarAlerts() {
  const { user } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  useEffect(() => {
    if (!user) return;
    const fetchUpcoming = async () => {
      const today = format(new Date(), 'yyyy-MM-dd');
      const { data } = await supabase
        .from('calendar_events')
        .select('id, title, event_date, event_time, event_type, priority, color')
        .gte('event_date', today)
        .order('event_date', { ascending: true })
        .limit(10);
      if (data) setEvents(data as CalendarEvent[]);
    };
    fetchUpcoming();
  }, [user]);

  if (events.length === 0) return null;

  const getDateLabel = (dateStr: string) => {
    const date = parseISO(dateStr);
    if (isToday(date)) return 'Today';
    if (isTomorrow(date)) return 'Tomorrow';
    const days = differenceInDays(date, new Date());
    if (days <= 7) return `In ${days} days`;
    return format(date, 'dd/MM/yyyy');
  };

  const urgentEvents = events.filter(e => e.event_type === 'urgent_reminder' || e.priority === 'urgent');
  const upcomingEvents = events.filter(e => e.event_type !== 'urgent_reminder' && e.priority !== 'urgent');

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-primary" />
          Upcoming Events & Reminders
          <Link to="/calendar" className="ml-auto text-xs text-primary hover:underline font-normal">
            View Calendar →
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {urgentEvents.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {urgentEvents.map(e => (
              <Badge key={e.id} variant="destructive" className="py-1 px-3 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                {e.title} — {getDateLabel(e.event_date)}
              </Badge>
            ))}
          </div>
        )}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {upcomingEvents.slice(0, 6).map(e => (
            <div
              key={e.id}
              className="flex items-center gap-2 rounded-lg border border-border p-2 text-sm"
            >
              <div
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: e.color || 'hsl(var(--primary))' }}
              />
              <span className="truncate flex-1 font-medium">{e.title}</span>
              <span className="text-xs text-muted-foreground whitespace-nowrap flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {getDateLabel(e.event_date)}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
