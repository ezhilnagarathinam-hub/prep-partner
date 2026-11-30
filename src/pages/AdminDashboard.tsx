import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { 
  Users, UserCheck, Send, MessageSquare, 
  AlertTriangle, CheckCircle, Clock, Loader2, Shield
} from 'lucide-react';

interface PPMData {
  id: string;
  email: string;
  full_name: string | null;
  studentCount: number;
  pendingTasks: number;
  completedTasks: number;
  noWorkDays: number;
}

interface Message {
  id: string;
  sender_id: string;
  recipient_id: string | null;
  message: string;
  message_type: string;
  is_read: boolean;
  created_at: string;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [ppms, setPpms] = useState<PPMData[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedPPM, setSelectedPPM] = useState<string>('all');
  const [newMessage, setNewMessage] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [selectedPPMDetail, setSelectedPPMDetail] = useState<PPMData | null>(null);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data: roles } = await supabase
        .from('user_roles')
        .select('user_id')
        .eq('role', 'preparation_manager');

      const ppmIds = (roles || []).map(r => r.user_id);

      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .in('id', ppmIds);

      const { data: allStudents } = await supabase
        .from('students')
        .select('id, user_id, name, status');

      const { data: allTasks } = await supabase
        .from('tasks')
        .select('id, user_id, student_id, status, schedule_date');

      setTotalStudents(allStudents?.length || 0);

      const ppmData: PPMData[] = (profiles || []).map(p => {
        const ppmStudents = (allStudents || []).filter(s => s.user_id === p.id);
        const ppmTasks = (allTasks || []).filter(t => t.user_id === p.id);
        const pendingTasks = ppmTasks.filter(t => t.status === 'pending' || t.status === 'in-progress').length;
        const completedTasks = ppmTasks.filter(t => t.status === 'completed').length;
        
        const last7Days = new Set<string>();
        const today = new Date();
        for (let i = 0; i < 7; i++) {
          const d = new Date(today);
          d.setDate(d.getDate() - i);
          last7Days.add(d.toISOString().split('T')[0]);
        }
        const scheduledDates = new Set(ppmTasks.filter(t => t.schedule_date && last7Days.has(t.schedule_date)).map(t => t.schedule_date));
        const completedDates = new Set(ppmTasks.filter(t => t.status === 'completed' && t.schedule_date && last7Days.has(t.schedule_date)).map(t => t.schedule_date));
        const noWorkDays = [...scheduledDates].filter(d => !completedDates.has(d)).length;

        return {
          id: p.id,
          email: p.email,
          full_name: p.full_name,
          studentCount: ppmStudents.length,
          pendingTasks,
          completedTasks,
          noWorkDays,
        };
      });

      setPpms(ppmData);

      const { data: msgs } = await supabase
        .from('admin_messages')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      setMessages((msgs || []) as Message[]);
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    const channel = supabase
      .channel('admin-messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'admin_messages' }, (payload) => {
        setMessages(prev => [payload.new as Message, ...prev]);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !user) return;
    setSendingMessage(true);
    try {
      const msgData: any = {
        sender_id: user.id,
        message: newMessage,
        message_type: selectedPPM === 'all' ? 'announcement' : 'direct',
        recipient_id: selectedPPM === 'all' ? null : selectedPPM,
      };
      const { error } = await supabase.from('admin_messages').insert(msgData);
      if (error) throw error;
      setNewMessage('');
      toast.success(selectedPPM === 'all' ? 'Announcement sent to all PPMs!' : 'Message sent!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Shield className="h-8 w-8 text-primary" />
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Admin Dashboard</h1>
            <p className="text-muted-foreground">Overview of all preparation managers and students</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-primary/10 p-2"><Users className="h-5 w-5 text-primary" /></div>
                <div>
                  <p className="font-mono text-2xl font-semibold tabular-nums">{totalStudents}</p>
                  <p className="text-sm text-muted-foreground">Total Students</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-success/10 p-2"><UserCheck className="h-5 w-5 text-success" /></div>
                <div>
                  <p className="font-mono text-2xl font-semibold tabular-nums">{ppms.length}</p>
                  <p className="text-sm text-muted-foreground">Prep Managers</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-warning/10 p-2"><Clock className="h-5 w-5 text-warning" /></div>
                <div>
                  <p className="font-mono text-2xl font-semibold tabular-nums">{ppms.reduce((s, p) => s + p.pendingTasks, 0)}</p>
                  <p className="text-sm text-muted-foreground">Total Pending</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-destructive/10 p-2"><AlertTriangle className="h-5 w-5 text-destructive" /></div>
                <div>
                  <p className="font-mono text-2xl font-semibold tabular-nums">{ppms.reduce((s, p) => s + p.noWorkDays, 0)}</p>
                  <p className="text-sm text-muted-foreground">No-Work Days (7d)</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="ppms" className="space-y-4">
          <TabsList>
            <TabsTrigger value="ppms">Prep Managers</TabsTrigger>
            <TabsTrigger value="chat">Messages & Chat</TabsTrigger>
          </TabsList>

          <TabsContent value="ppms" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {ppms.map((ppm) => (
                <Card key={ppm.id} className="cursor-pointer hover:border-primary/50 transition-colors"
                  onClick={() => setSelectedPPMDetail(selectedPPMDetail?.id === ppm.id ? null : ppm)}>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center justify-between">
                      <span>{ppm.full_name || ppm.email}</span>
                      <Badge variant="outline">{ppm.studentCount} students</Badge>
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">{ppm.email}</p>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div>
                        <p className="font-mono text-lg font-semibold tabular-nums text-warning">{ppm.pendingTasks}</p>
                        <p className="text-xs text-muted-foreground">Pending</p>
                      </div>
                      <div>
                        <p className="font-mono text-lg font-semibold tabular-nums text-success">{ppm.completedTasks}</p>
                        <p className="text-xs text-muted-foreground">Completed</p>
                      </div>
                      <div>
                        <p className="font-mono text-lg font-semibold tabular-nums text-destructive">{ppm.noWorkDays}</p>
                        <p className="text-xs text-muted-foreground">No-Work</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {ppms.length === 0 && (
                <div className="col-span-full text-center py-10 text-muted-foreground">
                  No preparation managers found
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="chat" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  Send Message
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Select value={selectedPPM} onValueChange={setSelectedPPM}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select recipient" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">📢 All Prep Managers (Announcement)</SelectItem>
                    {ppms.map(p => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.full_name || p.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Textarea
                  placeholder="Type your message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  rows={3}
                />
                <Button onClick={handleSendMessage} disabled={sendingMessage || !newMessage.trim()}>
                  {sendingMessage ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                  Send
                </Button>
              </CardContent>
            </Card>

            <div className="space-y-3">
              <h3 className="font-semibold">Conversations</h3>
              {messages.length === 0 ? (
                <p className="text-center py-6 text-muted-foreground">No messages yet</p>
              ) : (
                <div className="space-y-2">
                  {messages.map((msg) => {
                    const isFromAdmin = msg.sender_id === user?.id;
                    const ppmName = ppms.find(p => p.id === (isFromAdmin ? msg.recipient_id : msg.sender_id));
                    return (
                      <Card key={msg.id} className="p-3">
                        <div className="flex items-start gap-3">
                          <div className={`flex flex-col items-center gap-1 shrink-0 w-16 text-center`}>
                            <Badge variant={isFromAdmin ? 'default' : 'outline'} className="text-[10px]">
                              {isFromAdmin ? 'You' : 'PM'}
                            </Badge>
                            {!isFromAdmin && ppmName && (
                              <span className="text-[10px] text-muted-foreground truncate w-full">{ppmName.full_name || ppmName.email}</span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <Badge variant={msg.message_type === 'announcement' ? 'default' : 'secondary'} className="text-[10px]">
                                {msg.message_type === 'announcement' ? '📢 Announcement' : '💬 Direct'}
                              </Badge>
                              <span className="text-[10px] text-muted-foreground ml-auto">
                                {new Date(msg.created_at).toLocaleString()}
                              </span>
                            </div>
                            <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
