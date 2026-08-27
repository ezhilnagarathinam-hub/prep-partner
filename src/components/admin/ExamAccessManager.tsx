import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Loader2, Trash2, UserPlus, KeyRound } from 'lucide-react';

interface Editor {
  id: string;
  email: string;
  full_name: string | null;
  created_at?: string;
}

const call = async (body: Record<string, unknown>) => {
  const { data, error } = await supabase.functions.invoke('admin-manage-ppm', { body });
  if (error) throw new Error(error.message);
  if ((data as any)?.error) throw new Error((data as any).error);
  return data as any;
};

export function ExamAccessManager() {
  const [editors, setEditors] = useState<Editor[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetFor, setResetFor] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await call({ action: 'list_exam_editors' });
      setEditors(res.editors || []);
    } catch (e: any) {
      toast.error(e.message || 'Failed to load exam editors');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const create = async () => {
    if (!name.trim() || !email.trim() || password.length < 6) {
      toast.error('Enter name, email and a password of at least 6 characters');
      return;
    }
    setBusy(true);
    try {
      await call({ action: 'create_exam_editor', name: name.trim(), email: email.trim(), password });
      toast.success('Exam editor created. Share the credentials with them.');
      setName(''); setEmail(''); setPassword('');
      load();
    } catch (e: any) {
      toast.error(e.message || 'Failed to create user');
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async (userId: string) => {
    if (newPassword.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setBusy(true);
    try {
      await call({ action: 'update_exam_editor', userId, password: newPassword });
      toast.success('Password updated');
      setResetFor(null); setNewPassword('');
    } catch (e: any) {
      toast.error(e.message || 'Failed to update password');
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (userId: string) => {
    if (!window.confirm('Remove exam configuration access for this user?')) return;
    setBusy(true);
    try {
      await call({ action: 'revoke_exam_editor', userId });
      toast.success('Access revoked');
      load();
    } catch (e: any) {
      toast.error(e.message || 'Failed to revoke access');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (userId: string) => {
    if (!window.confirm('Delete this user and their login completely?')) return;
    setBusy(true);
    try {
      await call({ action: 'delete_exam_editor', userId });
      toast.success('User deleted');
      load();
    } catch (e: any) {
      toast.error(e.message || 'Failed to delete user');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-border p-4">
        <h3 className="mb-1 font-semibold text-foreground">Add exam configuration user</h3>
        <p className="mb-3 text-sm text-muted-foreground">
          These users can sign in and edit exams, subjects, topics and microtopics only — no student or manager data.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <Label className="text-xs">Full name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Team member name" />
          </div>
          <div>
            <Label className="text-xs">Login email</Label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@eadreamss.com" />
          </div>
          <div>
            <Label className="text-xs">Password</Label>
            <Input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="min 6 characters" />
          </div>
        </div>
        <Button className="mt-3" onClick={create} disabled={busy}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}
          Create user
        </Button>
      </div>

      <div>
        <h3 className="mb-2 font-semibold text-foreground">Exam editors ({editors.length})</h3>
        {loading ? (
          <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : editors.length === 0 ? (
          <p className="text-sm text-muted-foreground">No exam editors yet.</p>
        ) : (
          <div className="space-y-2">
            {editors.map((ed) => (
              <div key={ed.id} className="rounded-lg border border-border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{ed.full_name || ed.email}</p>
                    <p className="truncate text-xs text-muted-foreground">{ed.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">Exam config only</Badge>
                    <Button size="sm" variant="outline" onClick={() => { setResetFor(resetFor === ed.id ? null : ed.id); setNewPassword(''); }}>
                      <KeyRound className="mr-1 h-3.5 w-3.5" />Password
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => revoke(ed.id)} disabled={busy}>Revoke</Button>
                    <Button size="sm" variant="destructive" onClick={() => remove(ed.id)} disabled={busy}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                {resetFor === ed.id && (
                  <div className="mt-3 flex flex-wrap items-end gap-2">
                    <div className="flex-1 min-w-[180px]">
                      <Label className="text-xs">New password</Label>
                      <Input value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="min 6 characters" />
                    </div>
                    <Button size="sm" onClick={() => resetPassword(ed.id)} disabled={busy}>Update</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
