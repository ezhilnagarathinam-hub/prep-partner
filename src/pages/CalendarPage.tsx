import { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Plus, CalendarDays, Clock, AlertTriangle, Trash2, Edit, Loader2 } from 'lucide-react';
import { format, isSameDay, parseISO } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface CalendarEvent {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  event_time: string | null;
  event_type: string;
  priority: string;
  is_all_day: boolean;
  color: string | null;
  student_id: string | null;
}

export default function CalendarPage() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [eventType, setEventType] = useState('event');
  const [priority, setPriority] = useState('medium');
  const [isAllDay, setIsAllDay] = useState(false);
  const [color, setColor] = useState('#6366f1');

  useEffect(() => {
    if (user) fetchEvents();
  }, [user]);

  const fetchEvents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('calendar_events')
      .select('*')
      .order('event_date', { ascending: true });

    if (error) {
      console.error('Error fetching events:', error);
    } else {
      setEvents((data || []) as CalendarEvent[]);
    }
    setLoading(false);
  };

  const openCreateDialog = (date?: Date) => {
    setEditingEvent(null);
    setTitle('');
    setDescription('');
    setEventDate(date ? format(date, 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd'));
    setEventTime('');
    setEventType('event');
    setPriority('medium');
    setIsAllDay(false);
    setColor('#6366f1');
    setIsDialogOpen(true);
  };

  const openEditDialog = (event: CalendarEvent) => {
    setEditingEvent(event);
    setTitle(event.title);
    setDescription(event.description || '');
    setEventDate(event.event_date);
    setEventTime(event.event_time || '');
    setEventType(event.event_type);
    setPriority(event.priority);
    setIsAllDay(event.is_all_day);
    setColor(event.color || '#6366f1');
    setIsDialogOpen(true);
  };

  const handleSave = async () => {
    if (!user || !title.trim()) {
      toast.error('Please enter a title');
      return;
    }
    setSaving(true);

    const payload = {
      user_id: user.id,
      title: title.trim(),
      description: description.trim() || null,
      event_date: eventDate,
      event_time: eventTime || null,
      event_type: eventType,
      priority,
      is_all_day: isAllDay,
      color,
    };

    if (editingEvent) {
      const { error } = await supabase
        .from('calendar_events')
        .update(payload)
        .eq('id', editingEvent.id);
      if (error) {
        toast.error('Failed to update event');
      } else {
        toast.success('Event updated');
      }
    } else {
      const { error } = await supabase
        .from('calendar_events')
        .insert(payload);
      if (error) {
        toast.error('Failed to create event');
      } else {
        toast.success('Event created');
      }
    }

    setSaving(false);
    setIsDialogOpen(false);
    fetchEvents();
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('calendar_events').delete().eq('id', id);
    if (error) {
      toast.error('Failed to delete event');
    } else {
      toast.success('Event deleted');
      fetchEvents();
    }
  };

  const selectedDateEvents = events.filter(e => 
    isSameDay(parseISO(e.event_date), selectedDate)
  );

  const urgentReminders = events.filter(e => 
    e.event_type === 'urgent_reminder' && parseISO(e.event_date) >= new Date()
  );

  // Get dates that have events for calendar highlighting
  const eventDates = events.map(e => parseISO(e.event_date));

  const priorityConfig: Record<string, { label: string; class: string }> = {
    low: { label: 'Low', class: 'bg-muted text-muted-foreground' },
    medium: { label: 'Medium', class: 'bg-primary/20 text-primary' },
    high: { label: 'High', class: 'bg-warning/20 text-warning' },
    urgent: { label: 'Urgent', class: 'bg-destructive/20 text-destructive' },
  };

  const typeConfig: Record<string, { label: string; icon: typeof CalendarDays }> = {
    event: { label: 'Event', icon: CalendarDays },
    reminder: { label: 'Reminder', icon: Clock },
    urgent_reminder: { label: 'Urgent Reminder', icon: AlertTriangle },
  };

  const colorOptions = [
    '#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ef4444', '#14b8a6'
  ];

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Calendar</h1>
            <p className="mt-1 text-muted-foreground">Manage events and urgent reminders</p>
          </div>
          <Button variant="glow" onClick={() => openCreateDialog(selectedDate)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Event
          </Button>
        </div>

        {/* Urgent Reminders Strip */}
        {urgentReminders.length > 0 && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-4 w-4" />
                Urgent Reminders ({urgentReminders.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {urgentReminders.map(r => (
                  <Badge key={r.id} variant="destructive" className="py-1 px-3">
                    {r.title} — {format(parseISO(r.event_date), 'dd/MM/yyyy')}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
          {/* Calendar */}
          <Card>
            <CardContent className="p-4">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(d) => d && setSelectedDate(d)}
                modifiers={{ hasEvent: eventDates }}
                modifiersClassNames={{ hasEvent: 'bg-primary/20 font-bold' }}
                className="rounded-md"
              />
            </CardContent>
          </Card>

          {/* Events for selected date */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">
                  {format(selectedDate, 'EEEE, MMMM dd, yyyy')}
                </CardTitle>
                <Button size="sm" variant="outline" onClick={() => openCreateDialog(selectedDate)}>
                  <Plus className="mr-1 h-3 w-3" />
                  Add
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : selectedDateEvents.length > 0 ? (
                <ScrollArea className="h-[400px]">
                  <div className="space-y-3">
                    {selectedDateEvents.map(event => {
                      const TypeIcon = typeConfig[event.event_type]?.icon || CalendarDays;
                      return (
                        <div
                          key={event.id}
                          className="flex items-start gap-3 rounded-lg border border-border p-3 hover:border-primary/30 transition-colors"
                        >
                          <div
                            className="mt-1 h-3 w-3 rounded-full shrink-0"
                            style={{ backgroundColor: event.color || '#6366f1' }}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium text-foreground truncate">{event.title}</h4>
                              <Badge className={priorityConfig[event.priority]?.class || ''} variant="secondary">
                                {priorityConfig[event.priority]?.label || event.priority}
                              </Badge>
                            </div>
                            {event.description && (
                              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{event.description}</p>
                            )}
                            <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                              <TypeIcon className="h-3 w-3" />
                              <span>{typeConfig[event.event_type]?.label || event.event_type}</span>
                              {event.event_time && (
                                <>
                                  <Clock className="h-3 w-3 ml-1" />
                                  <span>{event.event_time}</span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEditDialog(event)}>
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleDelete(event.id)}>
                              <Trash2 className="h-3 w-3 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <CalendarDays className="h-10 w-10 mb-3 opacity-50" />
                  <p className="font-medium">No events on this date</p>
                  <p className="text-sm">Click "Add" to create one</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Create/Edit Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingEvent ? 'Edit Event' : 'New Event'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Title *</Label>
                <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Event title" className="bg-muted/50" />
              </div>

              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Details..." className="bg-muted/50" rows={2} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date *</Label>
                  <Input type="date" value={eventDate} onChange={e => setEventDate(e.target.value)} className="bg-muted/50" />
                </div>
                <div className="space-y-2">
                  <Label>Time</Label>
                  <Input type="time" value={eventTime} onChange={e => setEventTime(e.target.value)} className="bg-muted/50" disabled={isAllDay} />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Switch checked={isAllDay} onCheckedChange={setIsAllDay} />
                <Label>All Day Event</Label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select value={eventType} onValueChange={setEventType}>
                    <SelectTrigger className="bg-muted/50"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="event">Event</SelectItem>
                      <SelectItem value="reminder">Reminder</SelectItem>
                      <SelectItem value="urgent_reminder">🔴 Urgent Reminder</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select value={priority} onValueChange={setPriority}>
                    <SelectTrigger className="bg-muted/50"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Color</Label>
                <div className="flex gap-2">
                  {colorOptions.map(c => (
                    <button
                      key={c}
                      type="button"
                      className={`h-7 w-7 rounded-full border-2 transition-all ${color === c ? 'border-foreground scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: c }}
                      onClick={() => setColor(c)}
                    />
                  ))}
                </div>
              </div>

              <Button className="w-full" onClick={handleSave} disabled={saving}>
                {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : editingEvent ? 'Update Event' : 'Create Event'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}
