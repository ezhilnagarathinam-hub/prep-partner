import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useOwnerId } from '@/hooks/useOwnerId';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Loader2, FileText, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { formatDateDDMMYYYY } from '@/lib/dateUtils';

interface Props { studentId: string; studentName: string; }

export function StudentReportsPanel({ studentId, studentName }: Props) {
  const ownerId = useOwnerId();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('reports').select('*').eq('student_id', studentId).order('generated_at', { ascending: false });
    setReports(data || []);
    setLoading(false);
  }, [studentId]);

  useEffect(() => { load(); }, [load]);

  const generate = async () => {
    if (!ownerId) return;
    setGenerating(true);
    try {
      const [{ data: tasks }, { data: monitoring }, { data: progress }] = await Promise.all([
        supabase.from('tasks').select('*').eq('student_id', studentId),
        supabase.from('monitoring_entries').select('*').eq('student_id', studentId),
        supabase.from('student_syllabus_progress').select('*').eq('student_id', studentId),
      ]);
      const all = tasks || [];
      const done = all.filter((t: any) => t.status === 'completed');
      const rate = all.length ? Math.round((done.length / all.length) * 100) : 0;
      const rescheduled = all.filter((t: any) => t.original_schedule_date && t.original_schedule_date !== t.schedule_date);
      const pending = all.filter((t: any) => t.status !== 'completed');
      const moods = (monitoring || []).filter((m: any) => m.mood);
      const lastMood = moods[moods.length - 1]?.mood || 'not recorded';
      const hours = (monitoring || []).reduce((s: number, m: any) => s + Number(m.hours_worked || 0), 0);
      const topicsDone = (progress || []).filter((p: any) => p.is_completed);
      const coverage = (progress || []).length ? Math.round((topicsDone.length / (progress || []).length) * 100) : 0;

      const verdict = rate >= 80
        ? `${studentName} is performing strongly. Tasks are being closed on schedule and the pace is comfortably ahead of the plan.`
        : rate >= 50
          ? `${studentName} is making steady but uneven progress. A good share of the plan is being completed, yet slippage is visible on the harder topics.`
          : `${studentName} is falling behind the plan. Most scheduled work is not being completed, so the current schedule needs to be simplified and revisited.`;

      const analysis = [
        `Performance report for ${studentName} — ${formatDateDDMMYYYY(new Date().toISOString().slice(0, 10))}`,
        '',
        'Summary in plain words',
        verdict,
        '',
        'What the numbers show',
        `• Task completion: ${done.length} of ${all.length} tasks finished (${rate}%).`,
        `• Pending work: ${pending.length} task(s) still open.`,
        `• Rescheduling: ${rescheduled.length} task(s) had to be moved to a later date${rescheduled.length > 3 ? ' — this is high and points to over-scheduling or difficulty with those topics.' : '.'}`,
        `• Syllabus coverage: ${topicsDone.length} topic(s) completed, about ${coverage}% of the mapped syllabus.`,
        `• Study effort logged: roughly ${Math.round(hours)} hour(s) across ${(monitoring || []).length} monitoring check-in(s).`,
        `• Latest recorded mood: ${lastMood}.`,
        '',
        'What to do next',
        rate >= 80
          ? '• Keep the current rhythm and start adding revision and test practice on completed topics.'
          : '• Cut the daily load to 2–3 achievable tasks and rebuild consistency before increasing volume.',
        rescheduled.length > 3
          ? '• Revisit the repeatedly postponed topics together — break them into smaller micro topics with clearer references.'
          : '• Continue the current topic sequencing; it is being followed well.',
        moods.length === 0
          ? '• Capture mood during monitoring check-ins so motivation dips can be spotted early.'
          : '• Keep tracking mood during check-ins and respond quickly to low-mood stretches.',
      ].join('\n');

      const { error } = await supabase.from('reports').insert({
        student_id: studentId, user_id: ownerId, completion_rate: rate,
        ai_analysis: analysis, status: 'draft',
      } as any);
      if (error) throw error;
      toast.success('Report generated and saved to history');
      load();
    } catch (e: any) {
      toast.error(e.message || 'Could not generate the report');
    } finally { setGenerating(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-foreground">Report history</h3>
        <Button size="sm" onClick={generate} disabled={generating}>
          {generating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
          Generate report
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
      ) : reports.length === 0 ? (
        <Card><CardContent className="py-10 text-center text-sm text-muted-foreground">
          <FileText className="mx-auto mb-2 h-6 w-6" />No reports generated yet.
        </CardContent></Card>
      ) : (
        <Accordion type="multiple" className="space-y-2">
          {reports.map(r => (
            <AccordionItem key={r.id} value={r.id} className="rounded-lg border px-3">
              <AccordionTrigger className="hover:no-underline">
                <div className="flex flex-1 items-center gap-3 pr-3 text-sm">
                  <span className="font-medium">{formatDateDDMMYYYY(String(r.generated_at).slice(0, 10))}</span>
                  <Badge variant="secondary">{r.completion_rate ?? 0}% completion</Badge>
                  <Badge variant="outline" className="ml-auto">{r.status}</Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <pre className="whitespace-pre-wrap font-sans text-sm text-muted-foreground">{r.ai_analysis}</pre>
                {r.ppm_review && <p className="mt-2 rounded-md bg-muted p-2 text-sm"><b>Manager review:</b> {r.ppm_review}</p>}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </div>
  );
}
