import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { CheckCircle, XCircle, Clock, Loader2, ChevronDown } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface Proposal {
  id: string;
  proposed_by: string;
  exam_data: any;
  status: string;
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
}

interface Props { onApproved: () => void; }

export function ExamConfigApprovals({ onApproved }: Props) {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('exam_config_proposals')
      .select('*')
      .order('created_at', { ascending: false });
    const all = (data || []) as Proposal[];
    setProposals(all);

    const ids = Array.from(new Set(all.map(p => p.proposed_by)));
    if (ids.length) {
      const { data: profs } = await supabase.from('profiles').select('id,full_name,email').in('id', ids);
      const map: Record<string, string> = {};
      (profs || []).forEach((p: any) => { map[p.id] = p.full_name || p.email; });
      setNames(map);
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const decide = async (p: Proposal, status: 'approved' | 'rejected') => {
    setBusyId(p.id);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await supabase
        .from('exam_config_proposals')
        .update({ status, admin_note: notes[p.id] || null, reviewed_at: new Date().toISOString(), reviewed_by: user?.id } as any)
        .eq('id', p.id);
      if (error) throw error;

      if (status === 'approved') {
        const { data: existing } = await supabase.from('exam_config').select('id').limit(1);
        if (existing && existing.length > 0) {
          await supabase.from('exam_config').update({ exam_data: p.exam_data as any, updated_by: user?.id } as any).eq('id', existing[0].id);
        } else {
          await supabase.from('exam_config').insert({ exam_data: p.exam_data as any, updated_by: user?.id } as any);
        }
        toast.success('Approved and applied to global exam config.');
        onApproved();
      } else {
        toast.success('Proposal rejected.');
      }
      load();
    } catch (err: any) {
      toast.error(err.message || 'Failed');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <div className="py-8 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  const pending = proposals.filter(p => p.status === 'pending');
  const history = proposals.filter(p => p.status !== 'pending');

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-semibold text-foreground mb-2">Pending Approvals ({pending.length})</h3>
        {pending.length === 0 ? (
          <p className="text-sm text-muted-foreground">No pending proposals.</p>
        ) : (
          <div className="space-y-3">
            {pending.map(p => (
              <div key={p.id} className="rounded-lg border border-border p-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className="font-medium text-sm">{names[p.proposed_by] || 'Unknown PM'}</p>
                    <p className="text-xs text-muted-foreground">Submitted {new Date(p.created_at).toLocaleString('en-GB')}</p>
                  </div>
                  <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />Pending</Badge>
                </div>
                <Collapsible>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="text-xs"><ChevronDown className="h-3 w-3 mr-1" />Preview proposed syllabus</Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-2 rounded border border-border p-2 max-h-64 overflow-y-auto text-xs">
                    {(p.exam_data || []).map((e: any) => (
                      <div key={e.id} className="mb-2">
                        <div className="font-semibold">📘 {e.name} <span className="text-muted-foreground">({e.subjects?.length || 0} subjects)</span></div>
                        {(e.subjects || []).map((s: any) => (
                          <div key={s.id} className="ml-3 text-muted-foreground">• {s.name} ({s.topics?.length || 0} topics)</div>
                        ))}
                      </div>
                    ))}
                  </CollapsibleContent>
                </Collapsible>
                <Textarea
                  placeholder="Admin note (optional)"
                  value={notes[p.id] || ''}
                  onChange={(e) => setNotes({ ...notes, [p.id]: e.target.value })}
                  className="mt-2 min-h-[60px] text-xs"
                />
                <div className="flex gap-2 mt-2">
                  <Button size="sm" onClick={() => decide(p, 'approved')} disabled={busyId === p.id}>
                    <CheckCircle className="h-4 w-4 mr-1" />Approve & Apply
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => decide(p, 'rejected')} disabled={busyId === p.id}>
                    <XCircle className="h-4 w-4 mr-1" />Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div>
          <h3 className="font-semibold text-foreground mb-2">History</h3>
          <div className="space-y-1">
            {history.slice(0, 10).map(p => (
              <div key={p.id} className="flex items-center justify-between rounded border border-border px-3 py-2 text-xs">
                <span>{names[p.proposed_by] || 'PM'} • {new Date(p.created_at).toLocaleDateString('en-GB')}</span>
                <Badge variant={p.status === 'approved' ? 'default' : 'destructive'}>{p.status}</Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
