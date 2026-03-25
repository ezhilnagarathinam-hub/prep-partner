import { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { format } from 'date-fns';
import { MessageSquare, Megaphone } from 'lucide-react';

interface AdminMessage {
  id: string;
  message: string;
  message_type: string;
  is_read: boolean | null;
  created_at: string;
  sender_id: string;
}

export default function Messages() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<AdminMessage[]>([]);

  useEffect(() => {
    if (!user) return;
    loadMessages();

    const channel = supabase
      .channel('pm-messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'admin_messages' }, () => loadMessages())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const loadMessages = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('admin_messages')
      .select('*')
      .or(`recipient_id.eq.${user.id},recipient_id.is.null`)
      .order('created_at', { ascending: false });

    if (data) {
      setMessages(data);
      // Mark unread as read
      const unread = data.filter(m => !m.is_read && m.recipient_id === user.id);
      if (unread.length > 0) {
        await Promise.all(
          unread.map(m => supabase.from('admin_messages').update({ is_read: true }).eq('id', m.id))
        );
      }
    }
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Messages from Admin</h1>
          <p className="text-muted-foreground">Announcements and direct messages from the administrator</p>
        </div>

        <div className="space-y-3">
          {messages.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                No messages yet
              </CardContent>
            </Card>
          ) : (
            <ScrollArea className="max-h-[calc(100vh-200px)]">
              <div className="space-y-3">
                {messages.map(m => (
                  <Card key={m.id} className={!m.is_read ? 'border-primary/30 bg-primary/5' : ''}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5">
                          {m.message_type === 'announcement' ? (
                            <Megaphone className="h-5 w-5 text-primary" />
                          ) : (
                            <MessageSquare className="h-5 w-5 text-blue-500" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant={m.message_type === 'announcement' ? 'default' : 'secondary'}>
                              {m.message_type === 'announcement' ? 'Announcement' : 'Direct Message'}
                            </Badge>
                            {!m.is_read && <Badge variant="destructive" className="text-[10px]">New</Badge>}
                            <span className="text-xs text-muted-foreground ml-auto">
                              {format(new Date(m.created_at), 'MMM dd, yyyy hh:mm a')}
                            </span>
                          </div>
                          <p className="text-sm whitespace-pre-wrap">{m.message}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
