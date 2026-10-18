import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useOwnerId } from '@/hooks/useOwnerId';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Loader2, Layers, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { getCompletionPercentage, getTasksForSyllabusUnit, isSyllabusUnitComplete, type SyllabusTaskForProgress } from '@/lib/syllabusProgress';

interface Props { studentId: string; examIds: string[]; tasks: SyllabusTaskForProgress[]; onExamsChange?: (ids: string[]) => void; }

interface Unit {
  key: string;            // dedupe key (subject + topic + micro, normalised)
  subjectName: string;
  topicName: string;
  microName: string | null;
  exams: string[];        // exam ids this unit belongs to
  subjectId: string;
  topicId: string | null;
  microId: string | null;
  references: { examId: string; subjectId: string; topicId: string; microId: string | null }[];
}

const norm = (v: string) => v.trim().toLowerCase().replace(/\s+/g, ' ');

export function StudentSyllabusPanel({ studentId, examIds, tasks, onExamsChange }: Props) {
  const ownerId = useOwnerId();
  const [exams, setExams] = useState<any[]>([]);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    const [{ data: cfg }, { data: progress }] = await Promise.all([
      supabase.from('exam_config').select('exam_data').order('updated_at', { ascending: false }).limit(1),
      supabase.from('student_syllabus_progress').select('*').eq('student_id', studentId),
    ]);
    setExams(((cfg?.[0] as any)?.exam_data as any[]) || []);
    const done = new Set<string>();
    (progress || []).forEach((p: any) => {
      if (p.is_completed) done.add(`${norm(p.subject_name || '')}|${norm(p.topic_name || '')}|${norm(p.micro_topic_name || '')}`);
    });
    setCompleted(done);
    setLoading(false);
  }, [studentId]);

  useEffect(() => { load(); }, [load]);

  /** Flattened, de-duplicated syllabus across every exam the student takes. */
  const units = useMemo<Unit[]>(() => {
    const map = new Map<string, Unit>();
    exams.filter((e: any) => examIds.includes(e.id)).forEach((exam: any) => {
      (exam.subjects || []).forEach((subject: any) => {
        const topics = subject.topics || [];
        if (topics.length === 0) return;
        topics.forEach((topic: any) => {
          const micros = topic.microTopics || [];
          const rows = micros.length ? micros : [null];
          rows.forEach((micro: any) => {
            const key = `${norm(subject.name)}|${norm(topic.name)}|${norm(micro?.name || '')}`;
            const existing = map.get(key);
            if (existing) { if (!existing.exams.includes(exam.id)) existing.exams.push(exam.id); return; }
            map.set(key, {
              key, subjectName: subject.name, topicName: topic.name, microName: micro?.name ?? null,
            exams: [exam.id], subjectId: subject.id, topicId: topic.id ?? null, microId: micro?.id ?? null,
            references: [{ examId: exam.id, subjectId: subject.id, topicId: topic.id, microId: micro?.id ?? null }],
            });
          });
        });
      });
    });
    return Array.from(map.values());
  }, [exams, examIds]);

  const isDone = (u: Unit) => isSyllabusUnitComplete(u, tasks, completed.has(u.key));
  const linkedTasks = (u: Unit) => getTasksForSyllabusUnit(u, tasks);
  const overall = getCompletionPercentage(units.filter(isDone).length, units.length);

  const perExam = examIds.map(eid => {
    const list = units.filter(u => u.exams.includes(eid));
    return {
      id: eid,
      name: exams.find((e: any) => e.id === eid)?.name || eid,
      total: list.length,
      done: list.filter(isDone).length,
      percentage: getCompletionPercentage(list.filter(isDone).length, list.length),
    };
  });

  const bySubject = useMemo(() => {
    const map = new Map<string, Unit[]>();
    units.forEach(u => { const arr = map.get(u.subjectName) || []; arr.push(u); map.set(u.subjectName, arr); });
    return Array.from(map.entries());
  }, [units]);

  const toggle = async (u: Unit, value: boolean) => {
    if (!ownerId) return;
    setSaving(u.key);
    try {
      // A shared topic counts once — mark it for every exam that contains it.
      const { data: rows, error: readError } = await supabase
        .from('student_syllabus_progress')
        .select('id,exam_id,subject_name,topic_name,micro_topic_name')
        .eq('student_id', studentId);
      if (readError) throw readError;
      const matches = (rows || []).filter((r: any) =>
        `${norm(r.subject_name || '')}|${norm(r.topic_name || '')}|${norm(r.micro_topic_name || '')}` === u.key);

      if (matches.length) {
        await supabase.from('student_syllabus_progress')
          .update({ is_completed: value, completed_at: value ? new Date().toISOString() : null } as any)
          .in('id', matches.map((m: any) => m.id));
      } else {
        await supabase.from('student_syllabus_progress').insert(
          u.exams.map(examId => ({
            student_id: studentId, user_id: ownerId, exam_id: examId,
            subject_id: u.subjectId, subject_name: u.subjectName,
            topic_id: u.topicId, topic_name: u.topicName,
            micro_topic_id: u.microId, micro_topic_name: u.microName,
            is_completed: value, completed_at: value ? new Date().toISOString() : null,
          })) as any,
        );
      }
      setCompleted(prev => {
        const next = new Set(prev);
        value ? next.add(u.key) : next.delete(u.key);
        return next;
      });
    } catch (e: any) {
      toast.error(e.message || 'Could not update the syllabus');
    } finally { setSaving(null); }
  };

  const changeExams = async (ids: string[]) => {
    if (!ownerId) return;
    const { error } = await supabase.from('students').update({ exam_ids: ids as any, exam_id: ids[0] || null } as any).eq('id', studentId);
    if (error) { toast.error(error.message); return; }
    onExamsChange?.(ids);
    toast.success('Exams updated — the syllabus now reflects the new selection');
  };

  if (loading) {
    return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base"><Layers className="h-4 w-4" />Exams &amp; combined syllabus</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {exams.map((e: any) => {
              const on = examIds.includes(e.id);
              return (
                <Button
                  key={e.id}
                  size="sm"
                  variant={on ? 'default' : 'outline'}
                  onClick={() => changeExams(on ? examIds.filter(x => x !== e.id) : [...examIds, e.id])}
                >
                  {on ? <X className="mr-1 h-3.5 w-3.5" /> : <Plus className="mr-1 h-3.5 w-3.5" />}{e.name}
                </Button>
              );
            })}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="font-medium">Overall completion (overlapping topics counted once)</span>
                  <span className="font-semibold text-primary">{overall}%</span>
            </div>
            <Progress value={overall} />
            <p className="mt-1 text-xs text-muted-foreground">{units.filter(isDone).length} of {units.length} topics completed</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {perExam.map(e => (
              <div key={e.id} className="rounded-lg border p-3">
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-medium">{e.name}</span>
                  <Badge variant="secondary">{e.percentage}%</Badge>
                </div>
                <Progress value={e.percentage} />
                <p className="mt-1 text-xs text-muted-foreground">{e.done}/{e.total} topics</p>
              </div>
            ))}
            {perExam.length === 0 && <p className="text-sm text-muted-foreground">No exam selected yet.</p>}
          </div>
        </CardContent>
      </Card>

      {units.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No syllabus configured for the selected exam(s) yet.
        </p>
      ) : (
        <Accordion type="multiple" className="space-y-2">
          {bySubject.map(([subject, list]) => {
                    const p = getCompletionPercentage(list.filter(isDone).length, list.length);
            return (
              <AccordionItem key={subject} value={subject} className="rounded-lg border px-3">
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex flex-1 items-center gap-3 pr-3">
                    <span className="text-sm font-medium">{subject}</span>
                    <Badge variant="outline" className="ml-auto">{list.filter(isDone).length}/{list.length} · {p}%</Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="space-y-1 pb-3">
                    {list.map(u => {
                      const matchingTasks = linkedTasks(u);
                      return (
                        <label key={u.key} className="flex flex-wrap items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/50">
                          <Checkbox
                            checked={isDone(u)}
                            disabled={saving === u.key || matchingTasks.length > 0}
                            onCheckedChange={(c) => toggle(u, !!c)}
                          />
                          <span className={isDone(u) ? 'text-muted-foreground line-through' : ''}>
                            {u.topicName}{u.microName ? ` › ${u.microName}` : ''}
                          </span>
                          {matchingTasks.length > 0 && (
                            <Badge variant={isDone(u) ? 'default' : 'outline'} className="ml-auto text-[10px]">
                              {matchingTasks.filter(task => task.status === 'completed').length}/{matchingTasks.length} tasks
                            </Badge>
                          )}
                          {u.exams.length > 1 && (
                            <Badge variant="secondary" className="text-[10px]">
                              shared: {u.exams.map(id => exams.find((e: any) => e.id === id)?.name || id).join(' + ')}
                            </Badge>
                          )}
                        </label>
                      );
                    })}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      )}
    </div>
  );
}