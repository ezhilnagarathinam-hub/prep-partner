import { useState, useEffect, useRef } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { format } from 'date-fns';
import { MessageSquare, Megaphone, Send, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AdminMessage {
  id: string;
  message: string;
  message_type: string;
  is_read: boolean | null;
  created_at: string;
  sender_id: string;
  recipient_id: string | null;
}

export default function Messages() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<AdminMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [adminId, setAdminId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    loadMessages();
    loadAdminId();

    const channel = supabase
      .channel('pm-messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'admin_messages' }, () => loadMessages())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadAdminId = async () => {
    const { data } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('role', 'admin')
      .limit(1);
    if (data?.[0]) setAdminId(data[0].user_id);
  };

  const loadMessages = async () => {
    if (!user) return;
    // Get messages where PM is recipient, sender, or broadcast
    const { data } = await supabase
      .from('admin_messages')
      .select('*')
      .or(`recipient_id.eq.${user.id},recipient_id.is.null,sender_id.eq.${user.id}`)
      .order('created_at', { ascending: true });

    if (data) {
      setMessages(data);
      // Mark unread as read (only ones sent TO this PM)
      const unread = data.filter(m => !m.is_read && m.recipient_id === user.id && m.sender_id !== user.id);
      if (unread.length > 0) {
        await Promise.all(
          unread.map(m => supabase.from('admin_messages').update({ is_read: true }).eq('id', m.id))
        );
      }
    }
  };

  const handleReply = async () => {
    if (!replyText.trim() || !user || !adminId) return;
    setSending(true);
    try {
      const { error } = await supabase.from('admin_messages').insert({
        sender_id: user.id,
        recipient_id: adminId,
        message: replyText,
        message_type: 'direct',
      });
      if (error) throw error;
      setReplyText('');
    } catch (err: any) {
      console.error('Failed to send reply:', err);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleReply();
    }
  };

  const isFromMe = (msg: AdminMessage) => msg.sender_id === user?.id;

  // Separate announcements from direct conversation
  const announcements = messages.filter(m => m.message_type === 'announcement');
  const directMessages = messages.filter(m => m.message_type === 'direct');

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Messages</h1>
          <p className="text-muted-foreground">Chat with Admin & view announcements</p>
        </div>

        {/* Announcements section */}
        {announcements.length > 0 && (
          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-2">
              <Megaphone className="h-4 w-4" /> Announcements
            </h2>
            <div className="space-y-2">
              {announcements.map(m => (
                <Card key={m.id} className="bg-primary/5 border-primary/20">
                  <CardContent className="p-3">
                    <div className="flex items-center justify-between mb-1">
                      <Badge variant="default" className="text-[10px]">Announcement</Badge>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(m.created_at), 'MMM dd, hh:mm a')}
                      </span>
                    </div>
                    <p className="text-sm whitespace-pre-wrap">{m.message}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Chat section */}
        <Card className="flex flex-col" style={{ height: 'calc(100vh - 340px)', minHeight: '300px' }}>
          <div className="border-b px-4 py-3 flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-primary" />
            <h3 className="font-semibold text-sm">Direct Chat with Admin</h3>
          </div>

          <ScrollArea className="flex-1 p-4">
            <div className="space-y-3">
              {directMessages.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">
                  No direct messages yet. Send a message to start the conversation.
                </p>
              ) : (
                directMessages.map(msg => (
                  <div key={msg.id} className={cn('flex', isFromMe(msg) ? 'justify-end' : 'justify-start')}>
                    <div className={cn(
                      'max-w-[75%] rounded-xl px-4 py-2.5',
                      isFromMe(msg)
                        ? 'bg-primary text-primary-foreground rounded-br-sm'
                        : 'bg-muted rounded-bl-sm'
                    )}>
                      <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                      <p className={cn(
                        'text-[10px] mt-1',
                        isFromMe(msg) ? 'text-primary-foreground/70' : 'text-muted-foreground'
                      )}>
                        {format(new Date(msg.created_at), 'MMM dd, hh:mm a')}
                        {isFromMe(msg) && <span className="ml-1">• You</span>}
                      </p>
                    </div>
                  </div>
                ))
              )}
              <div ref={bottomRef} />
            </div>
          </ScrollArea>

          {/* Reply input */}
          <div className="border-t p-3 flex gap-2">
            <Textarea
              placeholder={adminId ? "Type your reply..." : "No admin found to reply to"}
              value={replyText}
              onChange={e => setReplyText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={!adminId}
              rows={1}
              className="min-h-[40px] max-h-[100px] resize-none"
            />
            <Button 
              onClick={handleReply} 
              disabled={sending || !replyText.trim() || !adminId}
              size="icon"
              className="shrink-0"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
        </Card>
      </div>
    </MainLayout>
  );
}
