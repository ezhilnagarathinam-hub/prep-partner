import { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { format, isToday, isTomorrow, differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { Link } from 'react-router-dom';

interface Notification {
  id: string;
  type: 'admin_message' | 'calendar' | 'pending_student' | 'reminder';
  title: string;
  description: string;
  time: string;
  isRead: boolean;
  link?: string;
}

export function NotificationBell() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    loadNotifications();
    
    const channel = supabase
      .channel('pm-notifications')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'admin_messages' }, () => loadNotifications())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const loadNotifications = async () => {
    if (!user) return;
    const allNotifs: Notification[] = [];

    // 1. Admin messages (broadcast or direct)
    const { data: messages } = await supabase
      .from('admin_messages')
      .select('*')
      .or(`recipient_id.eq.${user.id},recipient_id.is.null`)
      .order('created_at', { ascending: false })
      .limit(10);

    messages?.forEach(m => {
      allNotifs.push({
        id: `msg-${m.id}`,
        type: 'admin_message',
        title: m.message_type === 'announcement' ? '📢 Admin Announcement' : '💬 Admin Message',
        description: m.message.substring(0, 80) + (m.message.length > 80 ? '...' : ''),
        time: m.created_at,
        isRead: m.is_read ?? false,
        link: '/messages',
      });
    });

    // 2. Calendar events (today/tomorrow)
    const today = format(new Date(), 'yyyy-MM-dd');
    const tomorrow = format(new Date(Date.now() + 86400000), 'yyyy-MM-dd');
    const { data: events } = await supabase
      .from('calendar_events')
      .select('*')
      .eq('user_id', user.id)
      .in('event_date', [today, tomorrow])
      .order('event_date');

    events?.forEach(e => {
      const label = e.event_date === today ? 'Today' : 'Tomorrow';
      allNotifs.push({
        id: `cal-${e.id}`,
        type: 'calendar',
        title: `📅 ${label}: ${e.title}`,
        description: e.description || '',
        time: e.created_at,
        isRead: true,
        link: '/calendar',
      });
    });

    // 3. Students with pending tasks > 1 day
    const { data: tasks } = await supabase
      .from('tasks')
      .select('id, title, student_id, schedule_date, status')
      .eq('user_id', user.id)
      .eq('status', 'pending');

    const pendingByStudent = new Map<string, number>();
    tasks?.forEach(t => {
      if (t.schedule_date) {
        const days = differenceInDays(new Date(), new Date(t.schedule_date));
        if (days > 1) {
          pendingByStudent.set(t.student_id || '', (pendingByStudent.get(t.student_id || '') || 0) + 1);
        }
      }
    });

    if (pendingByStudent.size > 0) {
      const { data: students } = await supabase
        .from('students')
        .select('id, name')
        .eq('user_id', user.id)
        .in('id', Array.from(pendingByStudent.keys()));

      students?.forEach(s => {
        const count = pendingByStudent.get(s.id) || 0;
        allNotifs.push({
          id: `pending-${s.id}`,
          type: 'pending_student',
          title: `⚠️ ${s.name} has ${count} overdue task(s)`,
          description: `Pending for more than 1 day`,
          time: new Date().toISOString(),
          isRead: false,
          link: `/student/${s.id}`,
        });
      });
    }

    // 4. Active reminders
    const { data: reminders } = await supabase
      .from('reminders')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'open')
      .order('due_date')
      .limit(5);

    reminders?.forEach(r => {
      allNotifs.push({
        id: `rem-${r.id}`,
        type: 'reminder',
        title: `🔔 ${r.title}`,
        description: r.description || '',
        time: r.due_date || r.created_at,
        isRead: false,
      });
    });

    setNotifications(allNotifs);
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const typeColors: Record<string, string> = {
    admin_message: 'bg-primary/10 text-primary',
    calendar: 'bg-blue-500/10 text-blue-600',
    pending_student: 'bg-destructive/10 text-destructive',
    reminder: 'bg-amber-500/10 text-amber-600',
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="relative p-2 rounded-lg hover:bg-accent transition-colors">
          <Bell className="h-5 w-5 text-muted-foreground" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="border-b px-4 py-3">
          <h4 className="font-semibold text-sm">Notifications</h4>
          <p className="text-xs text-muted-foreground">{unreadCount} unread</p>
        </div>
        <ScrollArea className="max-h-80">
          {notifications.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">No notifications</div>
          ) : (
            <div className="divide-y">
              {notifications.map(n => {
                const content = (
                  <div key={n.id} className={cn('px-4 py-3 hover:bg-accent/50 transition-colors cursor-pointer', !n.isRead && 'bg-accent/20')}>
                    <div className="flex items-start gap-2">
                      <Badge variant="outline" className={cn('text-[10px] px-1.5 shrink-0 mt-0.5', typeColors[n.type])}>
                        {n.type === 'admin_message' ? 'Admin' : n.type === 'calendar' ? 'Calendar' : n.type === 'pending_student' ? 'Alert' : 'Reminder'}
                      </Badge>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{n.title}</p>
                        {n.description && <p className="text-xs text-muted-foreground truncate">{n.description}</p>}
                      </div>
                    </div>
                  </div>
                );
                return n.link ? <Link key={n.id} to={n.link} onClick={() => setOpen(false)}>{content}</Link> : <div key={n.id}>{content}</div>;
              })}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
