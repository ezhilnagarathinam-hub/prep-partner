import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Users, UserPlus, Trash2, Download, KeyRound, ArrowLeftRight, Loader2, ArrowLeft, Mail, Copy, ExternalLink } from 'lucide-react';
import { DataExportDialog } from '@/components/admin/DataExportDialog';

interface PPM { id: string; email: string; full_name: string | null; contact_email: string | null; studentCount: number }

interface DetailData {
  profile: any;
  students: any[];
  tasks: any[];
  reports: any[];
  monitoring: any[];
  adminMessages: any[];
  chatMessages: any[];
}

function fmtDate(v?: string | null) {
  if (!v) return '-';
  const d = new Date(v);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function download(name: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function AdminPPMManagement() {
  const navigate = useNavigate();
  const [ppms, setPpms] = useState<PPM[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [phone, setPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  const [credOpen, setCredOpen] = useState<PPM | null>(null);
  const [credName, setCredName] = useState('');
  const [credDob, setCredDob] = useState('');
  const [credPassword, setCredPassword] = useState('');
  const [credContact, setCredContact] = useState('');

  const [mailOpen, setMailOpen] = useState<PPM | null>(null);
  const [mailTo, setMailTo] = useState('');
  const [mailPassword, setMailPassword] = useState('');

  const [detailId, setDetailId] = useState<string | null>(null);
  const [detail, setDetail] = useState<DetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [transferTo, setTransferTo] = useState('');

  const call = useCallback(async (payload: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke('admin-manage-ppm', { body: payload });
    if (error) {
      const msg = (data as any)?.error || error.message;
      throw new Error(msg);
    }
    if ((data as any)?.error) throw new Error((data as any).error);
    return data as any;
  }, []);

  const fetchPPMs = useCallback(async () => {
    setLoading(true);
    try {
      const { data: roles } = await supabase.from('user_roles').select('user_id').eq('role', 'preparation_manager');
      const ids = (roles || []).map(r => r.user_id);
      const { data: profiles } = await supabase.from('profiles').select('*').in('id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000']);
      const { data: students } = await supabase.from('students').select('id, user_id');
      setPpms((profiles || []).map(p => ({
        id: p.id,
        email: p.email,
        full_name: p.full_name,
        contact_email: (p as any).contact_email ?? null,
        studentCount: (students || []).filter(s => s.user_id === p.id).length,
      })));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchPPMs(); }, [fetchPPMs]);

  const loadDetail = useCallback(async (id: string) => {
    setDetailId(id);
    setDetail(null);
    setSelectedStudents([]);
    setDetailLoading(true);
    try {
      const res = await call({ action: 'ppm_detail', ppmId: id });
      setDetail(res);
    } catch (e: any) {
      toast.error(e.message);
      setDetailId(null);
    } finally {
      setDetailLoading(false);
    }
  }, [call]);

  const previewUsername = name ? `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '')}@eadreamss.com` : '';
  const previewPassword = name && dob
    ? `${name.trim().toLowerCase().replace(/[^a-z]/g, '').slice(0, 5)}@${String(new Date(dob).getDate()).padStart(2, '0')}`
    : '';

  const handleCreate = async () => {
    if (!name.trim() || !dob) { toast.error('Name and date of birth are required'); return; }
    setBusy(true);
    try {
      const res = await call({ action: 'create_ppm', name, dob, phone });
      if (contactEmail.trim()) {
        await call({ action: 'set_contact_email', ppmId: res.id, contactEmail: contactEmail.trim() });
      }
      toast.success(`Created ${res.email} — password: ${res.password}`, { duration: 10000 });
      setCreateOpen(false);
      setName(''); setDob(''); setPhone(''); setContactEmail('');
      fetchPPMs();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const handleUpdateCreds = async () => {
    if (!credOpen) return;
    setBusy(true);
    try {
      const res = await call({
        action: 'update_credentials',
        ppmId: credOpen.id,
        name: credName || undefined,
        dob: credDob || undefined,
        password: credPassword || undefined,
      });
      if (credContact.trim()) {
        await call({ action: 'set_contact_email', ppmId: credOpen.id, contactEmail: credContact.trim() });
      }
      toast.success(`Updated${res.email ? ` — ${res.email}` : ''}${res.password ? ` / ${res.password}` : ''}`, { duration: 10000 });
      setCredOpen(null); setCredName(''); setCredDob(''); setCredPassword(''); setCredContact('');
      fetchPPMs();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const mailBody = useMemo(() => {
    if (!mailOpen) return '';
    return `Hello ${mailOpen.full_name || 'there'},\n\nYour EA Dreamss preparation manager account is ready.\n\nPortal: ${window.location.origin}/auth\nUsername: ${mailOpen.email}\nPassword: ${mailPassword || '(shared separately by your admin)'}\n\nPlease sign in and keep these details confidential. Contact your admin if you need the password reset.\n\n— EA Dreamss Admin Team`;
  }, [mailOpen, mailPassword]);

  const handleSendCredentials = async () => {
    if (!mailOpen) return;
    if (!mailTo.trim()) { toast.error('Enter the recipient email address'); return; }
    setBusy(true);
    try {
      const res = await call({
        action: 'send_credentials',
        ppmId: mailOpen.id,
        contactEmail: mailTo.trim(),
        password: mailPassword || undefined,
        portalUrl: `${window.location.origin}/auth`,
      });
      if (res.sent) {
        toast.success(`Credentials emailed to ${res.to}`);
        setMailOpen(null);
      } else {
        toast.error('Email sending is not configured yet — use "Open in mail app" or copy the message below.', { duration: 8000 });
      }
      fetchPPMs();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const [exportPpm, setExportPpm] = useState<PPM | null>(null);
  const [exportStudents, setExportStudents] = useState<{ id: string; name: string }[]>([]);

  const handleExport = async (ppm: PPM) => {
    setBusy(true);
    try {
      const { data } = await supabase.from('students').select('id,name').eq('user_id', ppm.id).order('name');
      setExportStudents((data || []) as { id: string; name: string }[]);
      setExportPpm(ppm);
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const handleDelete = async (ppm: PPM) => {
    if (!window.confirm(`Step 1 of 2 — Remove ${ppm.full_name || ppm.email}? All their data will be downloaded first, then their login is deleted permanently.`)) return;
    if (ppm.studentCount > 0 && !window.confirm(`${ppm.studentCount} student(s) are still assigned to this manager. Consider transferring them first. Continue?`)) return;
    if (!window.confirm(`Step 2 of 2 — This cannot be undone. Confirm permanent removal of ${ppm.full_name || ppm.email}.`)) return;
    setBusy(true);
    try {
      const res = await call({ action: 'delete_ppm', ppmId: ppm.id, confirmed: true, force: true });
      download(`ppm-${ppm.full_name || ppm.email}-archive.json`, res.archive);
      toast.success('Manager removed and data archived');
      if (detailId === ppm.id) { setDetailId(null); setDetail(null); }
      fetchPPMs();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const handleDeleteStudent = async (student: any) => {
    if (!window.confirm(`Delete aspirant "${student.name}"? Their tasks, monitoring entries, reports and syllabus progress will be removed. A backup is downloaded first.`)) return;
    if (!window.confirm(`This cannot be undone. Confirm deletion of "${student.name}".`)) return;
    setBusy(true);
    try {
      const res = await call({ action: 'delete_student', studentId: student.id, confirmed: true });
      download(`student-${student.name}-archive.json`, res.archive);
      toast.success('Aspirant deleted and data archived');
      if (detailId) loadDetail(detailId);
      fetchPPMs();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const handleTransfer = async () => {
    if (!transferTo || selectedStudents.length === 0) { toast.error('Select students and a target manager'); return; }
    setBusy(true);
    try {
      await call({ action: 'transfer_students', studentIds: selectedStudents, toPpmId: transferTo });
      toast.success('Students transferred');
      setTransferTo('');
      if (detailId) loadDetail(detailId);
      fetchPPMs();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const studentStats = useMemo(() => {
    if (!detail) return {} as Record<string, { total: number; done: number }>;
    const map: Record<string, { total: number; done: number }> = {};
    for (const t of detail.tasks || []) {
      if (!t.student_id) continue;
      map[t.student_id] = map[t.student_id] || { total: 0, done: 0 };
      map[t.student_id].total++;
      if (t.status === 'completed') map[t.student_id].done++;
    }
    return map;
  }, [detail]);

  if (detailId) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <Button variant="ghost" onClick={() => { setDetailId(null); setDetail(null); }}>
            <ArrowLeft className="mr-2 h-4 w-4" />Back to Prep Managers
          </Button>
          {detailLoading || !detail ? (
            <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : (
            <>
              <div>
                <h1 className="font-display text-2xl font-bold">{detail.profile?.full_name || detail.profile?.email}</h1>
                <p className="text-sm text-muted-foreground">{detail.profile?.email}</p>
              </div>

              <div className="grid gap-4 md:grid-cols-4">
                {[
                  ['Students', detail.students?.length || 0],
                  ['Tasks', detail.tasks?.length || 0],
                  ['Reports', detail.reports?.length || 0],
                  ['Monitoring logs', detail.monitoring?.length || 0],
                ].map(([label, value]) => (
                  <Card key={label as string}><CardContent className="pt-6">
                    <p className="text-2xl font-bold">{value as number}</p>
                    <p className="text-sm text-muted-foreground">{label as string}</p>
                  </CardContent></Card>
                ))}
              </div>

              <Tabs defaultValue="students" className="space-y-4">
                <TabsList>
                  <TabsTrigger value="students">Students</TabsTrigger>
                  <TabsTrigger value="reports">Reports</TabsTrigger>
                  <TabsTrigger value="monitoring">Monitoring</TabsTrigger>
                  <TabsTrigger value="messages">Messages</TabsTrigger>
                </TabsList>

                <TabsContent value="students" className="space-y-4">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center gap-2">
                        <ArrowLeftRight className="h-4 w-4" />Transfer selected students
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center gap-3">
                      <Select value={transferTo} onValueChange={setTransferTo}>
                        <SelectTrigger className="w-64"><SelectValue placeholder="Move to prep manager" /></SelectTrigger>
                        <SelectContent>
                          {ppms.filter(p => p.id !== detailId).map(p => (
                            <SelectItem key={p.id} value={p.id}>{p.full_name || p.email}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button onClick={handleTransfer} disabled={busy || !transferTo || selectedStudents.length === 0}>
                        {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Transfer {selectedStudents.length || ''}
                      </Button>
                    </CardContent>
                  </Card>

                  <div className="space-y-2">
                    {(detail.students || []).map(s => {
                      const st = studentStats[s.id] || { total: 0, done: 0 };
                      const pct = st.total ? Math.round((st.done / st.total) * 100) : 0;
                      return (
                        <Card key={s.id} className="p-3">
                          <div className="flex items-center gap-3">
                            <Checkbox
                              checked={selectedStudents.includes(s.id)}
                              onCheckedChange={(c) => setSelectedStudents(prev => c ? [...prev, s.id] : prev.filter(i => i !== s.id))}
                            />
                            <div className="flex-1 min-w-0">
                              <button
                                className="font-medium truncate text-left hover:text-primary hover:underline"
                                onClick={() => navigate(`/admin/student/${s.id}`)}
                              >
                                {s.name}
                              </button>
                              <p className="text-xs text-muted-foreground truncate">{s.email || s.phone || '-'} · enrolled {fmtDate(s.enrollment_date)}</p>
                            </div>
                            <Badge variant="outline">{st.done}/{st.total} tasks · {pct}%</Badge>
                            <Badge variant={s.status === 'active' ? 'default' : 'secondary'}>{s.status}</Badge>
                            <Button size="sm" variant="secondary" onClick={() => navigate(`/admin/student/${s.id}`)}>
                              <ExternalLink className="mr-1 h-3.5 w-3.5" />Open portal
                            </Button>
                            <Button size="sm" variant="destructive" disabled={busy} onClick={() => handleDeleteStudent(s)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </Card>
                      );
                    })}
                    {(detail.students || []).length === 0 && (
                      <p className="text-center py-8 text-muted-foreground">No students assigned</p>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="reports" className="space-y-2">
                  {(detail.reports || []).map(r => (
                    <Card key={r.id} className="p-3">
                      <div className="flex items-center justify-between text-sm">
                        <span>{detail.students?.find(s => s.id === r.student_id)?.name || 'Student'}</span>
                        <span className="text-muted-foreground">{fmtDate(r.generated_at)} · {r.completion_rate ?? 0}%</span>
                      </div>
                      {r.ai_analysis && <p className="mt-2 text-xs text-muted-foreground whitespace-pre-wrap line-clamp-4">{r.ai_analysis}</p>}
                    </Card>
                  ))}
                  {(detail.reports || []).length === 0 && <p className="text-center py-8 text-muted-foreground">No reports yet</p>}
                </TabsContent>

                <TabsContent value="monitoring" className="space-y-2">
                  {(detail.monitoring || []).slice(0, 100).map(m => (
                    <Card key={m.id} className="p-3 text-sm">
                      <div className="flex justify-between">
                        <span className="font-medium">{detail.students?.find(s => s.id === m.student_id)?.name || 'Student'}</span>
                        <span className="text-xs text-muted-foreground">{fmtDate(m.entry_date)} {m.entry_time || ''}</span>
                      </div>
                      <p className="text-xs text-muted-foreground whitespace-pre-wrap mt-1">{m.notes}</p>
                    </Card>
                  ))}
                  {(detail.monitoring || []).length === 0 && <p className="text-center py-8 text-muted-foreground">No monitoring entries</p>}
                </TabsContent>

                <TabsContent value="messages" className="space-y-2">
                  {[...(detail.adminMessages || []), ...(detail.chatMessages || [])]
                    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                    .map(m => (
                      <Card key={m.id} className="p-3">
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{m.sender_id === detailId ? 'From manager' : 'To manager'}</span>
                          <span>{fmtDate(m.created_at)}</span>
                        </div>
                        <p className="text-sm whitespace-pre-wrap mt-1">{m.message}</p>
                      </Card>
                    ))}
                  {(detail.adminMessages || []).length + (detail.chatMessages || []).length === 0 && (
                    <p className="text-center py-8 text-muted-foreground">No messages</p>
                  )}
                </TabsContent>
              </Tabs>
            </>
          )}
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Users className="h-8 w-8 text-primary" />
            <div>
              <h1 className="font-display text-3xl font-bold">Prep Managers</h1>
              <p className="text-muted-foreground">Create logins, transfer students and review each manager's work</p>
            </div>
          </div>
          <Button onClick={() => setCreateOpen(true)}><UserPlus className="mr-2 h-4 w-4" />Add Prep Manager</Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {ppms.map(p => (
              <Card key={p.id} className="hover:border-primary/50 transition-colors">
                <CardHeader className="pb-3 cursor-pointer" onClick={() => loadDetail(p.id)}>
                  <CardTitle className="text-base flex items-center justify-between gap-2">
                    <span className="truncate">{p.full_name || p.email}</span>
                    <Badge variant="outline">{p.studentCount} students</Badge>
                  </CardTitle>
                  <p className="text-xs text-muted-foreground truncate">{p.email}</p>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={() => loadDetail(p.id)}>View</Button>
                  <Button size="sm" variant="outline" onClick={() => { setCredOpen(p); setCredName(p.full_name || ''); setCredDob(''); setCredPassword(''); }}>
                    <KeyRound className="mr-1 h-3.5 w-3.5" />Credentials
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => { setMailOpen(p); setMailTo(p.contact_email || ''); setMailPassword(''); }}>
                    <Mail className="mr-1 h-3.5 w-3.5" />Email login
                  </Button>
                  <Button size="sm" variant="outline" disabled={busy} onClick={() => handleExport(p)}>
                    <Download className="mr-1 h-3.5 w-3.5" />Data
                  </Button>
                  <Button size="sm" variant="destructive" disabled={busy} onClick={() => handleDelete(p)}>
                    <Trash2 className="mr-1 h-3.5 w-3.5" />Remove
                  </Button>
                </CardContent>
              </Card>
            ))}
            {ppms.length === 0 && <p className="col-span-full text-center py-10 text-muted-foreground">No preparation managers yet</p>}
          </div>
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Prep Manager</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Full name *</Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="Ramesh Kumar" />
            </div>
            <div className="space-y-1.5">
              <Label>Date of birth *</Label>
              <Input type="date" value={dob} onChange={e => setDob(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input value={phone} onChange={e => setPhone(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Contact email (for sending the login)</Label>
              <Input type="email" value={contactEmail} onChange={e => setContactEmail(e.target.value)} placeholder="ramesh@gmail.com" />
            </div>
            {previewUsername && (
              <div className="rounded-md bg-muted p-3 text-sm">
                <p>Username: <span className="font-mono font-medium">{previewUsername}</span></p>
                <p>Password: <span className="font-mono font-medium">{previewPassword || '—'}</span></p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={busy}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!credOpen} onOpenChange={(o) => !o && setCredOpen(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Change credentials</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Name (updates the username)</Label>
              <Input value={credName} onChange={e => setCredName(e.target.value)} />
              {credName && <p className="text-xs text-muted-foreground font-mono">{credName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '')}@eadreamss.com</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Date of birth (regenerates the password)</Label>
              <Input type="date" value={credDob} onChange={e => setCredDob(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Or set a custom password</Label>
              <Input value={credPassword} onChange={e => setCredPassword(e.target.value)} placeholder="Leave blank to use name@dob rule" />
            </div>
            <div className="space-y-1.5">
              <Label>Contact email</Label>
              <Input type="email" value={credContact} onChange={e => setCredContact(e.target.value)} placeholder={credOpen?.contact_email || 'ramesh@gmail.com'} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCredOpen(null)}>Cancel</Button>
            <Button onClick={handleUpdateCreds} disabled={busy}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!mailOpen} onOpenChange={(o) => !o && setMailOpen(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Email login credentials</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Send to</Label>
              <Input type="email" value={mailTo} onChange={e => setMailTo(e.target.value)} placeholder="manager's personal email" />
            </div>
            <div className="space-y-1.5">
              <Label>Password to include (optional — also resets it)</Label>
              <Input value={mailPassword} onChange={e => setMailPassword(e.target.value)} placeholder="Leave blank to keep the current password" />
            </div>
            <div className="rounded-md bg-muted p-3 text-xs whitespace-pre-wrap font-mono">{mailBody}</div>
          </div>
          <DialogFooter className="flex-wrap gap-2">
            <Button variant="outline" onClick={() => { navigator.clipboard.writeText(mailBody); toast.success('Message copied'); }}>
              <Copy className="mr-1 h-3.5 w-3.5" />Copy
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                window.open(`mailto:${mailTo}?subject=${encodeURIComponent('Your EA Dreamss preparation manager login')}&body=${encodeURIComponent(mailBody)}`);
              }}
            >
              <ExternalLink className="mr-1 h-3.5 w-3.5" />Open in mail app
            </Button>
            <Button onClick={handleSendCredentials} disabled={busy}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}<Mail className="mr-1 h-3.5 w-3.5" />Send email
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {exportPpm && (
        <DataExportDialog
          open={!!exportPpm}
          onOpenChange={(v) => { if (!v) setExportPpm(null); }}
          managerName={exportPpm.full_name || exportPpm.email}
          students={exportStudents}
          fetchArchive={async (includeAi) => {
            const res = await call({ action: 'export_ppm_data', ppmId: exportPpm.id, includeAi });
            return res.archive;
          }}
        />
      )}
    </AdminLayout>
  );
}