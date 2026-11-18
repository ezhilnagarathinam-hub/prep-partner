import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { format } from 'date-fns';
import { Megaphone, Send, Loader2, Shield, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { AttachmentBubble, AttachmentPicker, PendingAttachment, uploadAttachment } from './ChatAttachment';

interface AdminMessage { id: string; message: string; message_type: string; is_read: boolean | null; created_at: string; sender_id: string; recipient_id: string | null; }
interface ChatMessage {
  id: string; sender_id: string; recipient_id: string; message: string; created_at: string; is_read: boolean | null;
  attachment_path?: string | null; attachment_type?: string | null; attachment_name?: string | null;
}
interface Contact { id: string; name: string; role: 'admin' | 'preparation_manager' | 'exam_editor'; isAdmin: boolean; unread: number; }

export function ChatPanel() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState<AdminMessage[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [thread, setThread] = useState<ChatMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [pending, setPending] = useState<PendingAttachment | null>(null);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadAnnouncements = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('admin_messages')
      .select('*')
      .eq('message_type', 'announcement')
      .or(`recipient_id.eq.${user.id},recipient_id.is.null`)
      .order('created_at', { ascending: false })
      .limit(20);
    setAnnouncements((data || []) as AdminMessage[]);
  }, [user]);

  const loadContacts = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data: contactRows, error: contactError } = await (supabase as any).rpc('list_chat_contacts');
    if (contactError) {
      console.error('Could not load chat contacts:', contactError.message);
      setContacts([]);
      setLoading(false);
      return;
    }
    const contactsById = new Map<string, Contact>();
    (contactRows || [])
      .filter((row: any) => row.profile_id !== user.id)
      .forEach((row: any) => {
        const contact: Contact = {
        id: row.profile_id,
        name: row.contact_name || row.contact_email || 'User',
        role: row.contact_role,
        isAdmin: row.contact_role === 'admin',
        unread: 0,
        };
        const existing = contactsById.get(contact.id);
        const roleRank = { admin: 3, exam_editor: 2, preparation_manager: 1 };
        if (!existing || roleRank[contact.role] > roleRank[existing.role]) contactsById.set(contact.id, contact);
      });
    const list = Array.from(contactsById.values());
    const seen = new Set<string>();
    const uniq = list.filter(c => { if (seen.has(c.id)) return false; seen.add(c.id); return true; });

    const { data: unread } = await supabase
      .from('chat_messages')
      .select('sender_id')
      .eq('recipient_id', user.id)
      .eq('is_read', false);
    const counts = new Map<string, number>();
    (unread || []).forEach((m: any) => counts.set(m.sender_id, (counts.get(m.sender_id) || 0) + 1));
    uniq.forEach(c => { c.unread = counts.get(c.id) || 0; });
    uniq.sort((a, b) => (b.unread - a.unread) || (a.isAdmin ? -1 : b.isAdmin ? 1 : a.name.localeCompare(b.name)));

    setContacts(uniq);
    if (!activeId && uniq.length > 0) setActiveId(uniq[0].id);
    setLoading(false);
  }, [user, activeId]);

  const loadThread = useCallback(async (otherId: string) => {
    if (!user) return;
    const { data } = await supabase
      .from('chat_messages')
      .select('*')
      .or(`and(sender_id.eq.${user.id},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${user.id})`)
      .order('created_at', { ascending: true });
    setThread((data || []) as ChatMessage[]);

    const unreadIds = (data || []).filter((m: any) => !m.is_read && m.recipient_id === user.id).map((m: any) => m.id);
    if (unreadIds.length) {
      await supabase.from('chat_messages').update({ is_read: true } as any).in('id', unreadIds);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    loadAnnouncements();
    loadContacts();
    const ch = supabase
      .channel('chat-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chat_messages' }, () => {
        loadContacts();
        if (activeId) loadThread(activeId);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'admin_messages' }, () => loadAnnouncements())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, loadAnnouncements, loadContacts, loadThread, activeId]);

  useEffect(() => { if (activeId) loadThread(activeId); }, [activeId, loadThread]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [thread]);

  const send = async () => {
    if (!user || !activeId || (!replyText.trim() && !pending)) return;
    setSending(true);
    try {
      let attachment: Record<string, string> = {};
      if (pending) attachment = await uploadAttachment(user.id, pending);
      const { error } = await supabase.from('chat_messages').insert({
        sender_id: user.id,
        recipient_id: activeId,
        message: replyText.trim() || (pending ? `[${pending.type}] ${pending.name}` : ''),
        ...attachment,
      } as any);
      if (error) throw error;
      setReplyText('');
      setPending(null);
      loadThread(activeId);
    } catch (e: any) {
      toast.error(e.message || 'Could not send the message');
    } finally { setSending(false); }
  };

  const activeContact = contacts.find(c => c.id === activeId);

  return (
    <Tabs defaultValue="chat" className="space-y-4">
      <TabsList>
        <TabsTrigger value="chat">Direct Chat</TabsTrigger>
        <TabsTrigger value="announcements">
          Announcements {announcements.length > 0 && <Badge variant="secondary" className="ml-2">{announcements.length}</Badge>}
        </TabsTrigger>
      </TabsList>

      <TabsContent value="chat">
        <Card className="flex overflow-hidden" style={{ height: 'calc(100vh - 280px)', minHeight: '460px' }}>
          <div className="w-64 border-r flex flex-col">
            <div className="p-3 border-b font-semibold text-sm">Contacts</div>
            <ScrollArea className="flex-1">
              {loading ? (
                <div className="p-4 flex justify-center"><Loader2 className="h-4 w-4 animate-spin" /></div>
              ) : contacts.length === 0 ? (
                <p className="p-4 text-xs text-muted-foreground">No contacts yet.</p>
              ) : (
                contacts.map(c => (
                  <button
                    key={c.id}
                    onClick={() => setActiveId(c.id)}
                    className={cn(
                      'w-full text-left p-3 border-b flex items-center gap-2 hover:bg-muted/50 transition-colors',
                      activeId === c.id && 'bg-muted',
                    )}
                  >
                    {c.isAdmin ? <Shield className="h-4 w-4 text-primary shrink-0" /> : <User className="h-4 w-4 text-muted-foreground shrink-0" />}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{c.name}</p>
                      <p className="text-[10px] text-muted-foreground">{c.role === 'admin' ? 'Admin' : c.role === 'exam_editor' ? 'Exam Editor' : 'Prep Manager'}</p>
                    </div>
                    {c.unread > 0 && <Badge className="h-5 min-w-[20px] px-1 text-[10px]">{c.unread}</Badge>}
                  </button>
                ))
              )}
            </ScrollArea>
          </div>

          <div className="flex-1 flex flex-col">
            {!activeContact ? (
              <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">Select a contact to start chatting</div>
            ) : (
              <>
                <div className="border-b px-4 py-3 flex items-center gap-2">
                  {activeContact.isAdmin ? <Shield className="h-4 w-4 text-primary" /> : <User className="h-4 w-4" />}
                  <h3 className="font-semibold text-sm">{activeContact.name}</h3>
                  <Badge variant="outline" className="text-[10px]">{activeContact.role === 'admin' ? 'Admin' : activeContact.role === 'exam_editor' ? 'Exam Editor' : 'Prep Manager'}</Badge>
                </div>
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-3">
                    {thread.length === 0 ? (
                      <p className="text-center text-sm text-muted-foreground py-8">No messages yet. Say hi 👋</p>
                    ) : thread.map(msg => {
                      const mine = msg.sender_id === user?.id;
                      return (
                        <div key={msg.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                          <div className={cn(
                            'max-w-[75%] rounded-xl px-4 py-2.5',
                            mine ? 'bg-primary text-primary-foreground rounded-br-sm' : 'bg-muted rounded-bl-sm',
                          )}>
                            {msg.message && <p className="text-sm whitespace-pre-wrap">{msg.message}</p>}
                            {msg.attachment_path && (
                              <AttachmentBubble path={msg.attachment_path} type={msg.attachment_type} name={msg.attachment_name} />
                            )}
                            <p className={cn('text-[10px] mt-1', mine ? 'text-primary-foreground/70' : 'text-muted-foreground')}>
                              {format(new Date(msg.created_at), 'dd/MM/yyyy hh:mm a')}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={bottomRef} />
                  </div>
                </ScrollArea>
                <div className="border-t p-3 space-y-2">
                  <AttachmentPicker pending={pending} onChange={setPending} disabled={sending} />
                  <div className="flex gap-2">
                    <Textarea
                      placeholder={`Message ${activeContact.name}...`}
                      value={replyText}
                      onChange={e => setReplyText(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
                      rows={1}
                      className="min-h-[40px] max-h-[100px] resize-none"
                    />
                    <Button onClick={send} disabled={sending || (!replyText.trim() && !pending)} size="icon" className="shrink-0">
                      {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </Card>
      </TabsContent>

      <TabsContent value="announcements" className="space-y-2">
        {announcements.length === 0 ? (
          <p className="text-sm text-muted-foreground">No announcements yet.</p>
        ) : announcements.map(m => (
          <Card key={m.id} className="bg-primary/5 border-primary/20">
            <CardContent className="p-3">
              <div className="flex items-center justify-between mb-1">
                <Badge variant="default" className="text-[10px]"><Megaphone className="h-3 w-3 mr-1" />Announcement</Badge>
                <span className="text-xs text-muted-foreground">{format(new Date(m.created_at), 'dd/MM/yyyy hh:mm a')}</span>
              </div>
              <p className="text-sm whitespace-pre-wrap">{m.message}</p>
            </CardContent>
          </Card>
        ))}
      </TabsContent>
    </Tabs>
  );
}