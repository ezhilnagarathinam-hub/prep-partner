import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { CalendarIcon, ChevronDown, Loader2, MessageCircle, Send } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/appStore';
import { useOwnerId } from '@/hooks/useOwnerId';
import { formatDateDDMMYYYY } from '@/lib/dateUtils';

type MessageType = 'task' | 'day_plan' | 'monitoring' | 'custom';

interface LogRow {
  id: string;
  recipient_number: string;
  message: string;
  message_type: string;
  sent_at: string;
}

const TYPE_LABEL: Record<string, string> = {
  task: 'Task',
  day_plan: 'Day plan',
  monitoring: 'Monitoring',
  custom: 'Custom',
};

/** Strips formatting and adds the default country code when missing. */
export function normalizeNumber(raw: string): string {
  let digits = (raw || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.length === 10) digits = `91${digits}`;
  return digits;
}

export function WhatsAppPanel({ studentId }: { studentId: string }) {
  const ownerId = useOwnerId();
  const { students, tasks, monitoringEntries, exams } = useAppStore();
  const student = students.find((s) => s.id === studentId);

  const [number, setNumber] = useState('');
  const [messageType, setMessageType] = useState<MessageType>('day_plan');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [taskId, setTaskId] = useState<string>('');
  const [entryId, setEntryId] = useState<string>('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [logs, setLogs] = useState<LogRow[]>([]);

  useEffect(() => { setNumber(student?.phone || ''); }, [student?.phone]);

  const studentTasks = useMemo(
    () => tasks.filter((t) => t.studentId === studentId).sort((a, b) => (b.scheduleDate || '').localeCompare(a.scheduleDate || '')),
    [tasks, studentId],
  );
  const studentEntries = useMemo(
    () => monitoringEntries.filter((e) => e.studentId === studentId).sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [monitoringEntries, studentId],
  );

  const dateStr = format(selectedDate, 'yyyy-MM-dd');
  const dateTasks = useMemo(
    () => studentTasks.filter((t) => t.scheduleDate === dateStr),
    [studentTasks, dateStr],
  );

  const subjectName = useCallback((task: any) => {
    for (const exam of exams) {
      const subject = exam.subjects?.find((s: any) => s.id === task.subjectId);
      if (subject) return subject.name;
    }
    return '';
  }, [exams]);

  const buildTaskMessage = useCallback((task: any, index?: number) => {
    const subject = subjectName(task);
    let text = `${index != null ? `Task ${index + 1}` : 'Task'}: ${task.title}`;
    if (subject) text += ` (${subject})`;
    text += ` — ${task.estimatedTime || 0} mins — Priority: ${(task.priority || 'medium').toUpperCase()}\n`;
    if (task.description) text += `   ${task.description}\n`;
    return text;
  }, [subjectName]);

  const buildReferences = useCallback((list: any[]) => {
    const withRefs = list.filter((t) => ((t as any).referenceLinks || []).length > 0);
    if (withRefs.length === 0) return '';
    let text = `\nReferences:\n`;
    list.forEach((task, index) => {
      const links = ((task as any).referenceLinks || []) as any[];
      if (links.length === 0) return;
      text += `Task ${index + 1}:\n`;
      links.forEach((link) => {
        const icon = link.type === 'image' ? '🖼️' : link.type === 'file' ? '📎' : '🔗';
        text += `  ${icon} ${link.label || link.url}: ${link.url}\n`;
      });
    });
    return text;
  }, []);

  const generate = useCallback(() => {
    if (!student) return '';
    if (messageType === 'day_plan') {
      if (dateTasks.length === 0) return `${student.name} — ${formatDateDDMMYYYY(dateStr)}\n\nNo tasks scheduled for this date.`;
      let text = `${student.name} — ${formatDateDDMMYYYY(dateStr)}\n\n`;
      dateTasks.forEach((t, i) => { text += buildTaskMessage(t, i); });
      text += buildReferences(dateTasks);
      text += `\n📊 Total: ${dateTasks.length} tasks | ⏱️ ${dateTasks.reduce((s, t) => s + (t.estimatedTime || 0), 0)} mins`;
      return text;
    }
    if (messageType === 'task') {
      const task = studentTasks.find((t) => t.id === taskId);
      if (!task) return '';
      let text = `${student.name} — ${formatDateDDMMYYYY(task.scheduleDate || task.deadline)}\n\n`;
      text += buildTaskMessage(task, 0);
      text += buildReferences([task]);
      return text;
    }
    if (messageType === 'monitoring') {
      const entry = studentEntries.find((e) => e.id === entryId);
      if (!entry) return '';
      let text = `${student.name} — Monitoring update (${formatDateDDMMYYYY(entry.timestamp)})\n\n`;
      text += `Status: ${entry.status}\n`;
      if (entry.mood) text += `Mood: ${entry.mood}\n`;
      if (entry.hoursWorked != null) text += `Hours worked: ${entry.hoursWorked}\n`;
      if (entry.notes) text += `\n${entry.notes}\n`;
      return text;
    }
    return message;
  }, [student, messageType, dateTasks, dateStr, studentTasks, taskId, studentEntries, entryId, message, buildTaskMessage, buildReferences]);

  useEffect(() => {
    if (messageType === 'custom') return;
    setMessage(generate());
  }, [messageType, dateStr, taskId, entryId, generate]);

  const loadLogs = useCallback(async () => {
    const { data } = await supabase
      .from('whatsapp_send_log')
      .select('id,recipient_number,message,message_type,sent_at')
      .eq('student_id', studentId)
      .order('sent_at', { ascending: false })
      .limit(100);
    setLogs((data || []) as LogRow[]);
  }, [studentId]);

  useEffect(() => { loadLogs(); }, [loadLogs]);

  const send = async () => {
    const digits = normalizeNumber(number);
    if (!digits) { toast.error('Enter a valid WhatsApp number'); return; }
    if (!message.trim()) { toast.error('Message is empty'); return; }
    if (!ownerId) { toast.error('Not signed in'); return; }
    setSending(true);
    try {
      const sourceId = messageType === 'task' ? taskId : messageType === 'monitoring' ? entryId : messageType === 'day_plan' ? dateStr : null;
      const { error } = await supabase.from('whatsapp_send_log').insert({
        user_id: ownerId,
        student_id: studentId,
        recipient_number: digits,
        message: message.trim(),
        message_type: messageType,
        source_id: sourceId,
      });
      if (error) throw error;
      window.open(`https://wa.me/${digits}?text=${encodeURIComponent(message.trim())}`, '_blank');
      toast.success('WhatsApp opened and send logged');
      loadLogs();
    } catch (e: any) {
      toast.error(e.message || 'Could not log the WhatsApp send');
    } finally {
      setSending(false);
    }
  };

  if (!student) return null;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-primary" /> Send on WhatsApp
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="wa-number">WhatsApp number</Label>
              <Input id="wa-number" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="e.g. 9876543210" />
              <p className="text-xs text-muted-foreground">Country code 91 is added automatically for 10-digit numbers.</p>
            </div>
            <div className="space-y-1.5">
              <Label>Message type</Label>
              <Select value={messageType} onValueChange={(v) => setMessageType(v as MessageType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="day_plan">Day plan</SelectItem>
                  <SelectItem value="task">Single task</SelectItem>
                  <SelectItem value="monitoring">Monitoring update</SelectItem>
                  <SelectItem value="custom">Custom message</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {messageType === 'day_plan' && (
            <div className="space-y-1.5">
              <Label>Schedule date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start sm:w-52">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(selectedDate, 'dd/MM/yyyy')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={selectedDate} onSelect={(d) => d && setSelectedDate(d)} initialFocus className="p-3 pointer-events-auto" />
                </PopoverContent>
              </Popover>
            </div>
          )}

          {messageType === 'task' && (
            <div className="space-y-1.5">
              <Label>Task</Label>
              <Select value={taskId} onValueChange={setTaskId}>
                <SelectTrigger><SelectValue placeholder="Select a task" /></SelectTrigger>
                <SelectContent>
                  {studentTasks.length === 0 ? (
                    <SelectItem value="none" disabled>No tasks yet</SelectItem>
                  ) : studentTasks.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {formatDateDDMMYYYY(t.scheduleDate || t.deadline)} — {t.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {messageType === 'monitoring' && (
            <div className="space-y-1.5">
              <Label>Monitoring entry</Label>
              <Select value={entryId} onValueChange={setEntryId}>
                <SelectTrigger><SelectValue placeholder="Select an entry" /></SelectTrigger>
                <SelectContent>
                  {studentEntries.length === 0 ? (
                    <SelectItem value="none" disabled>No entries yet</SelectItem>
                  ) : studentEntries.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {formatDateDDMMYYYY(e.timestamp)} — {e.status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="wa-message">Message</Label>
            <Textarea id="wa-message" value={message} onChange={(e) => setMessage(e.target.value)} rows={10} className="font-mono text-xs" placeholder="Type your message..." />
          </div>

          <Button onClick={send} disabled={sending} className="w-full sm:w-auto">
            {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
            Open WhatsApp & log
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Send history ({logs.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing sent from the portal yet.</p>
          ) : logs.map((log) => (
            <Collapsible key={log.id} className="rounded-lg border">
              <CollapsibleTrigger className="flex w-full items-center gap-2 p-3 text-left hover:bg-muted/50 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="text-[10px]">{TYPE_LABEL[log.message_type] || log.message_type}</Badge>
                    <span className="text-xs text-muted-foreground">{format(new Date(log.sent_at), 'dd/MM/yyyy hh:mm a')}</span>
                    <span className="text-xs text-muted-foreground">+{log.recipient_number}</span>
                  </div>
                  <p className="mt-1 truncate text-sm">{log.message.split('\n')[0]}</p>
                </div>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <pre className="whitespace-pre-wrap break-words border-t p-3 text-xs text-muted-foreground">{log.message}</pre>
              </CollapsibleContent>
            </Collapsible>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}