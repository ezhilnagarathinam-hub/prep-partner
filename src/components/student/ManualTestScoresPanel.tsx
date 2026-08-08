import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useOwnerId } from '@/hooks/useOwnerId';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Pencil, Trash2, ClipboardList } from 'lucide-react';
import { formatDateDDMMYYYY, toISODateString } from '@/lib/dateUtils';

export interface ManualTestScore {
  id: string;
  test_name: string;
  test_date: string;
  syllabus: string | null;
  score: number;
  max_score: number;
  review: string | null;
}

interface Props {
  studentId: string;
  onChange?: (scores: ManualTestScore[]) => void;
}

const emptyForm = {
  test_name: '',
  test_date: toISODateString(new Date()),
  syllabus: '',
  score: '',
  max_score: '100',
  review: '',
};

export function ManualTestScoresPanel({ studentId, onChange }: Props) {
  const ownerId = useOwnerId();
  const { toast } = useToast();
  const [scores, setScores] = useState<ManualTestScore[]>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('manual_test_scores')
      .select('*')
      .eq('student_id', studentId)
      .order('test_date', { ascending: false });
    if (error) return;
    const rows = (data || []) as ManualTestScore[];
    setScores(rows);
    onChange?.(rows);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  useEffect(() => { load(); }, [load]);

  const resetForm = () => { setForm({ ...emptyForm }); setEditingId(null); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerId) return;
    const score = Number(form.score);
    const maxScore = Number(form.max_score);
    if (!form.test_name.trim()) {
      toast({ title: 'Test name is required', variant: 'destructive' });
      return;
    }
    if (Number.isNaN(score) || Number.isNaN(maxScore) || maxScore <= 0 || score < 0 || score > maxScore) {
      toast({ title: 'Enter a valid score', description: 'Score must be between 0 and the maximum marks.', variant: 'destructive' });
      return;
    }
    setSaving(true);
    const payload = {
      user_id: ownerId,
      student_id: studentId,
      test_name: form.test_name.trim().slice(0, 200),
      test_date: form.test_date,
      syllabus: form.syllabus.trim().slice(0, 1000) || null,
      score,
      max_score: maxScore,
      review: form.review.trim().slice(0, 2000) || null,
    };
    const { error } = editingId
      ? await supabase.from('manual_test_scores').update(payload).eq('id', editingId)
      : await supabase.from('manual_test_scores').insert(payload);
    setSaving(false);
    if (error) {
      toast({ title: 'Could not save score', description: error.message, variant: 'destructive' });
      return;
    }
    toast({ title: editingId ? 'Test score updated' : 'Test score added' });
    setOpen(false);
    resetForm();
    load();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this test score?')) return;
    const { error } = await supabase.from('manual_test_scores').delete().eq('id', id);
    if (error) {
      toast({ title: 'Could not delete', description: error.message, variant: 'destructive' });
      return;
    }
    load();
  };

  const startEdit = (s: ManualTestScore) => {
    setEditingId(s.id);
    setForm({
      test_name: s.test_name,
      test_date: s.test_date,
      syllabus: s.syllabus || '',
      score: String(s.score),
      max_score: String(s.max_score),
      review: s.review || '',
    });
    setOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-semibold text-foreground">Test Scores</h3>
          <p className="text-sm text-muted-foreground">Manually recorded tests with syllabus and review</p>
        </div>
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) resetForm(); }}>
          <DialogTrigger asChild>
            <Button variant="glow" className="w-full sm:w-auto"><Plus className="mr-2 h-4 w-4" />Add Test Score</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? 'Edit Test Score' : 'Add Test Score'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Test Name</Label>
                <Input value={form.test_name} maxLength={200} onChange={(e) => setForm({ ...form, test_name: e.target.value })} placeholder="e.g. Weekly Test 4 - Polity" />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input type="date" value={form.test_date} onChange={(e) => setForm({ ...form, test_date: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Score</Label>
                  <Input type="number" step="0.01" value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Max Marks</Label>
                  <Input type="number" step="0.01" value={form.max_score} onChange={(e) => setForm({ ...form, max_score: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Syllabus Covered</Label>
                <Textarea rows={2} maxLength={1000} value={form.syllabus} onChange={(e) => setForm({ ...form, syllabus: e.target.value })} placeholder="Subjects / topics covered in this test" />
              </div>
              <div className="space-y-2">
                <Label>Review</Label>
                <Textarea rows={3} maxLength={2000} value={form.review} onChange={(e) => setForm({ ...form, review: e.target.value })} placeholder="Performance review, mistakes, next steps" />
              </div>
              <div className="flex justify-end gap-2 border-t pt-4">
                <Button type="button" variant="outline" onClick={() => { setOpen(false); resetForm(); }}>Cancel</Button>
                <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {scores.length > 0 ? (
        <div className="space-y-3">
          {scores.map((s) => {
            const pct = Math.round((Number(s.score) / Number(s.max_score)) * 100);
            return (
              <div key={s.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground break-words">{s.test_name}</p>
                    <p className="text-xs text-muted-foreground">{formatDateDDMMYYYY(s.test_date)}</p>
                    {s.syllabus && <p className="mt-2 text-sm text-muted-foreground break-words"><span className="font-medium text-foreground">Syllabus:</span> {s.syllabus}</p>}
                    {s.review && <p className="mt-1 text-sm text-muted-foreground break-words"><span className="font-medium text-foreground">Review:</span> {s.review}</p>}
                  </div>
                  <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                    <div className="text-right">
                      <p className="font-display text-lg font-bold text-foreground">{s.score}/{s.max_score}</p>
                      <p className={`text-xs font-medium ${pct >= 60 ? 'text-success' : pct >= 40 ? 'text-warning' : 'text-destructive'}`}>{pct}%</p>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => startEdit(s)} title="Edit"><Pencil className="h-3 w-3" /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(s.id)} title="Delete"><Trash2 className="h-3 w-3" /></Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 py-12">
          <ClipboardList className="h-10 w-10 text-muted-foreground/50" />
          <h3 className="mt-3 font-medium text-foreground">No test scores yet</h3>
          <p className="text-sm text-muted-foreground">Add a test score to track performance</p>
        </div>
      )}
    </div>
  );
}
