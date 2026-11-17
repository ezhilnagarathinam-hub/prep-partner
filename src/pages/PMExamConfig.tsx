import { useState, useEffect, useCallback } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import {
  Plus, Trash2, BookOpen, GraduationCap, Loader2, Save, Settings2,
  Link as LinkIcon, X, ChevronDown, Clock, CheckCircle, XCircle, Eye, Pencil,
} from 'lucide-react';
import { SyllabusPDFParser } from '@/components/admin/SyllabusPDFParser';

interface RefLink { url: string; label: string; type: 'link' | 'image' | 'file'; }
interface MicroTopic { id: string; name: string; topicId: string; estimatedTime?: number; description?: string; referenceLinks?: RefLink[]; }
interface Topic { id: string; name: string; subjectId: string; microTopics: MicroTopic[]; estimatedTime?: number; description?: string; referenceLinks?: RefLink[]; }
interface Subject { id: string; name: string; examId: string; topics: Topic[]; }
interface Exam { id: string; name: string; description?: string; subjects: Subject[]; }

interface Proposal {
  id: string;
  exam_data: any;
  status: 'pending' | 'approved' | 'rejected';
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
}

export default function PMExamConfig() {
  const { user } = useAuth();
  const [approved, setApproved] = useState<Exam[]>([]);
  const [draft, setDraft] = useState<Exam[] | null>(null);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [newExamName, setNewExamName] = useState('');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newTopicName, setNewTopicName] = useState('');
  const [newMicroTopicName, setNewMicroTopicName] = useState('');
  const [selectedExam, setSelectedExam] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');

  const fetchAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const [{ data: cfg }, { data: props }] = await Promise.all([
      supabase.from('exam_config').select('*').order('updated_at', { ascending: false }).limit(1),
      supabase.from('exam_config_proposals').select('*').eq('proposed_by', user.id).order('created_at', { ascending: false }),
    ]);
    if (cfg && cfg.length > 0) setApproved(((cfg[0] as any).exam_data || []) as Exam[]);
    setProposals((props || []) as Proposal[]);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`pm-shared-exam-config-${user?.id || 'guest'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'exam_config' }, fetchAll)
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [fetchAll, user]);

  const exams = draft ?? approved;
  const editing = draft !== null;
  const pending = proposals.find(p => p.status === 'pending');
  const rejected = proposals.find(p => p.status === 'rejected');

  const setExams = (next: Exam[]) => setDraft(next);
  const startEditing = () => setDraft(JSON.parse(JSON.stringify(approved)));
  const cancelEditing = () => setDraft(null);

  const submitProposal = async () => {
    if (!user || !draft) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.from('exam_config_proposals').insert({
        proposed_by: user.id,
        exam_data: draft as any,
        status: 'pending',
      } as any);
      if (error) throw error;
      toast.success('Proposal submitted! Awaiting admin approval.');
      setDraft(null);
      fetchAll();
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  };

  // tree mutators (same as Admin)
  const addExam = () => { if (!newExamName.trim()) return; setExams([...exams, { id: crypto.randomUUID(), name: newExamName, subjects: [] }]); setNewExamName(''); };
  const addSubject = (examId: string) => { if (!newSubjectName.trim()) return; setExams(exams.map(e => e.id === examId ? { ...e, subjects: [...e.subjects, { id: crypto.randomUUID(), name: newSubjectName, examId, topics: [] }] } : e)); setNewSubjectName(''); };
  const addTopic = (examId: string, subjectId: string) => { if (!newTopicName.trim()) return; setExams(exams.map(e => e.id === examId ? { ...e, subjects: e.subjects.map(s => s.id === subjectId ? { ...s, topics: [...s.topics, { id: crypto.randomUUID(), name: newTopicName, subjectId, microTopics: [] }] } : s) } : e)); setNewTopicName(''); };
  const addMicroTopic = (examId: string, subjectId: string, topicId: string) => { if (!newMicroTopicName.trim()) return; setExams(exams.map(e => e.id === examId ? { ...e, subjects: e.subjects.map(s => s.id === subjectId ? { ...s, topics: s.topics.map(t => t.id === topicId ? { ...t, microTopics: [...t.microTopics, { id: crypto.randomUUID(), name: newMicroTopicName, topicId, estimatedTime: 30, referenceLinks: [] }] } : t) } : s) } : e)); setNewMicroTopicName(''); };
  const updateMicroTopic = (examId: string, subjectId: string, topicId: string, mtId: string, patch: Partial<MicroTopic>) => setExams(exams.map(e => e.id !== examId ? e : { ...e, subjects: e.subjects.map(s => s.id !== subjectId ? s : { ...s, topics: s.topics.map(t => t.id !== topicId ? t : { ...t, microTopics: t.microTopics.map(mt => mt.id !== mtId ? mt : { ...mt, ...patch }) }) }) }));
  const updateTopic = (examId: string, subjectId: string, topicId: string, patch: Partial<Topic>) => setExams(exams.map(e => e.id !== examId ? e : { ...e, subjects: e.subjects.map(s => s.id !== subjectId ? s : { ...s, topics: s.topics.map(t => t.id !== topicId ? t : { ...t, ...patch }) }) }));

  const renderRefLinksEditor = (links: RefLink[], onChange: (links: RefLink[]) => void) => (
    <div className="space-y-1">
      {links.map((l, i) => (
        <div key={i} className="flex gap-1 items-center">
          <select value={l.type} onChange={(e) => { const n = [...links]; n[i] = { ...l, type: e.target.value as any }; onChange(n); }} className="h-7 text-xs rounded border border-input bg-background px-1">
            <option value="link">🔗</option>
            <option value="image">🖼️</option>
            <option value="file">📎</option>
          </select>
          <Input value={l.label} onChange={(e) => { const n = [...links]; n[i] = { ...l, label: e.target.value }; onChange(n); }} placeholder="Label" className="h-7 text-xs" />
          <Input value={l.url} onChange={(e) => { const n = [...links]; n[i] = { ...l, url: e.target.value }; onChange(n); }} placeholder="URL" className="h-7 text-xs flex-[2]" />
          <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => onChange(links.filter((_, idx) => idx !== i))}><X className="h-3 w-3" /></Button>
        </div>
      ))}
      <Button type="button" variant="ghost" size="sm" className="h-6 text-xs" onClick={() => onChange([...links, { url: '', label: '', type: 'link' }])}>
        <LinkIcon className="h-3 w-3 mr-1" />Add reference
      </Button>
    </div>
  );

  if (loading) return <MainLayout><div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></MainLayout>;

  return (
    <MainLayout>
      <div className="max-w-4xl space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Exam Configuration</h1>
            <p className="mt-1 text-muted-foreground">
              {editing ? 'Editing a proposed change. Submit for admin approval.' : 'Approved syllabus (admin-managed). Propose changes for review.'}
            </p>
          </div>
          <div className="flex gap-2">
            {!editing && !pending && (
              <Button onClick={startEditing} disabled={!!pending}><Pencil className="mr-2 h-4 w-4" />Propose Changes</Button>
            )}
            {editing && (
              <>
                <Button variant="outline" onClick={cancelEditing}>Cancel</Button>
                <Button onClick={submitProposal} disabled={submitting}>
                  {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Submit for Approval
                </Button>
              </>
            )}
          </div>
        </div>

        {pending && !editing && (
          <div className="rounded-xl border border-amber-300/40 bg-amber-50/40 dark:bg-amber-950/20 p-4 flex items-start gap-3">
            <Clock className="h-5 w-5 text-amber-600 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold text-foreground">Approval Waiting</p>
              <p className="text-sm text-muted-foreground">You have a pending proposal submitted on {new Date(pending.created_at).toLocaleDateString('en-GB')}. The admin will review it shortly.</p>
            </div>
          </div>
        )}

        {rejected && !editing && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 flex items-start gap-3">
            <XCircle className="h-5 w-5 text-destructive mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold text-foreground">Last proposal rejected</p>
              {rejected.admin_note && <p className="text-sm text-muted-foreground">Admin note: {rejected.admin_note}</p>}
            </div>
          </div>
        )}

        {editing && (
          <div className="rounded-xl border border-border bg-card p-4 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-foreground">Import from PDF or paste text</h3>
              <p className="text-xs text-muted-foreground">AI splits content into Subjects → Topics → Microtopics.</p>
            </div>
            <SyllabusPDFParser existingExams={exams} onImport={(exam, mode, targetExamId) => {
              if (mode === 'replace' || !targetExamId) {
                setExams([...exams, exam]);
                toast.success('Added — remember to submit.');
                return;
              }
              const target = exams.find(e => e.id === targetExamId);
              if (!target) { toast.error('Target exam not found'); return; }
              const bySubjectName = new Map(target.subjects.map((s: any) => [s.name.trim().toLowerCase(), s]));
              (exam.subjects as any[]).forEach((incoming: any) => {
                const key = incoming.name.trim().toLowerCase();
                const existing = bySubjectName.get(key);
                if (existing) {
                  existing.topics = [...existing.topics, ...incoming.topics.map((t: any) => ({ ...t, subjectId: existing.id }))];
                } else {
                  bySubjectName.set(key, { ...incoming, examId: target.id });
                }
              });
              const merged = { ...target, subjects: Array.from(bySubjectName.values()) };
              setExams(exams.map((e: any) => e.id === target.id ? merged : e));
              toast.success(`Merged into "${target.name}".`);
            }} />
          </div>
        )}

        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="font-semibold text-foreground flex items-center gap-2">
            <GraduationCap className="h-5 w-5" />Syllabus Tree
            {!editing && <Badge variant="outline" className="ml-2"><Eye className="h-3 w-3 mr-1" />Read-only</Badge>}
          </h2>
          <Separator className="my-4" />

          {editing && (
            <div className="flex gap-2 mb-6">
              <Input placeholder="New exam name" value={newExamName} onChange={(e) => setNewExamName(e.target.value)} className="bg-muted/50" />
              <Button onClick={addExam}><Plus className="h-4 w-4 mr-1" />Add Exam</Button>
            </div>
          )}

          {exams.length === 0 && <p className="text-sm text-muted-foreground py-6 text-center">No syllabus configured yet.</p>}

          <Accordion type="single" collapsible className="space-y-2">
            {exams.map((exam) => (
              <AccordionItem key={exam.id} value={exam.id} className="border border-border rounded-lg px-4">
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex items-center justify-between w-full pr-4">
                    <span className="font-medium">{exam.name}</span>
                    <span className="text-xs text-muted-foreground">{exam.subjects.length} subjects</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="space-y-4 pb-4">
                  {editing && (
                    <div className="flex gap-2">
                      <Input placeholder="Add subject" value={selectedExam === exam.id ? newSubjectName : ''} onChange={(e) => { setSelectedExam(exam.id); setNewSubjectName(e.target.value); }} className="bg-muted/50" />
                      <Button size="sm" onClick={() => addSubject(exam.id)}><Plus className="h-4 w-4" /></Button>
                      <Button size="sm" variant="destructive" onClick={() => setExams(exams.filter(e => e.id !== exam.id))}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  )}

                  {exam.subjects.map((subject) => (
                    <div key={subject.id} className="ml-4 border-l-2 border-primary/30 pl-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm flex items-center gap-2"><BookOpen className="h-4 w-4 text-primary" />{subject.name}</span>
                        {editing && (
                          <Button size="sm" variant="ghost" onClick={() => setExams(exams.map(e => e.id === exam.id ? { ...e, subjects: e.subjects.filter(s => s.id !== subject.id) } : e))}>
                            <Trash2 className="h-3 w-3 text-destructive" />
                          </Button>
                        )}
                      </div>

                      {editing && (
                        <div className="flex gap-2">
                          <Input placeholder="Add topic" value={selectedSubject === subject.id ? newTopicName : ''} onChange={(e) => { setSelectedSubject(subject.id); setNewTopicName(e.target.value); }} className="bg-muted/50 h-8 text-sm" />
                          <Button size="sm" variant="outline" onClick={() => addTopic(exam.id, subject.id)}><Plus className="h-3 w-3" /></Button>
                        </div>
                      )}

                      {subject.topics.map((topic) => (
                        <div key={topic.id} className="ml-4 space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <span>{topic.name}</span>
                            {editing && (
                              <Button size="sm" variant="ghost" className="h-6" onClick={() => setExams(exams.map(e => e.id === exam.id ? { ...e, subjects: e.subjects.map(s => s.id === subject.id ? { ...s, topics: s.topics.filter(t => t.id !== topic.id) } : s) } : e))}>
                                <Trash2 className="h-3 w-3 text-destructive" />
                              </Button>
                            )}
                          </div>
                          {editing && (
                            <div className="flex gap-2">
                              <Input placeholder="Add micro-topic" value={selectedTopic === topic.id ? newMicroTopicName : ''} onChange={(e) => { setSelectedTopic(topic.id); setNewMicroTopicName(e.target.value); }} className="bg-muted/50 h-7 text-xs" />
                              <Button size="sm" variant="outline" className="h-7" onClick={() => addMicroTopic(exam.id, subject.id, topic.id)}><Plus className="h-3 w-3" /></Button>
                            </div>
                          )}
                          <div className="flex flex-wrap gap-1 ml-2">
                            {topic.microTopics.map((mt) => (
                              <Collapsible key={mt.id} className="w-full">
                                <div className="flex items-center justify-between rounded bg-muted/40 px-2 py-1 text-xs w-full">
                                  <span className="flex items-center gap-2">
                                    <CollapsibleTrigger asChild>
                                      <button type="button" className="flex items-center gap-1 hover:text-primary">
                                        <ChevronDown className="h-3 w-3" />{mt.name}
                                      </button>
                                    </CollapsibleTrigger>
                                    <span className="text-muted-foreground">⏱ {mt.estimatedTime || 30}m</span>
                                    {(mt.referenceLinks?.length ?? 0) > 0 && <span className="text-muted-foreground">🔗 {mt.referenceLinks?.length}</span>}
                                  </span>
                                  {editing && (
                                    <button onClick={() => setExams(exams.map(e => e.id === exam.id ? { ...e, subjects: e.subjects.map(s => s.id === subject.id ? { ...s, topics: s.topics.map(t => t.id === topic.id ? { ...t, microTopics: t.microTopics.filter(m => m.id !== mt.id) } : t) } : s) } : e))}>
                                      <Trash2 className="h-3 w-3 text-destructive" />
                                    </button>
                                  )}
                                </div>
                                {editing && (
                                  <CollapsibleContent className="space-y-2 p-2 rounded border border-border mt-1">
                                    <div className="grid grid-cols-2 gap-2">
                                      <Input value={mt.name} onChange={(e) => updateMicroTopic(exam.id, subject.id, topic.id, mt.id, { name: e.target.value })} placeholder="Name" className="h-7 text-xs" />
                                      <Input type="number" min={5} step={5} value={mt.estimatedTime ?? 30} onChange={(e) => updateMicroTopic(exam.id, subject.id, topic.id, mt.id, { estimatedTime: Number(e.target.value) })} placeholder="Mins" className="h-7 text-xs" />
                                    </div>
                                    <Input value={mt.description ?? ''} onChange={(e) => updateMicroTopic(exam.id, subject.id, topic.id, mt.id, { description: e.target.value })} placeholder="Default description" className="h-7 text-xs" />
                                    {renderRefLinksEditor(mt.referenceLinks ?? [], (links) => updateMicroTopic(exam.id, subject.id, topic.id, mt.id, { referenceLinks: links }))}
                                  </CollapsibleContent>
                                )}
                              </Collapsible>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        {proposals.length > 0 && (
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-semibold text-foreground flex items-center gap-2"><Settings2 className="h-5 w-5" />My Proposal History</h2>
            <Separator className="my-4" />
            <div className="space-y-2">
              {proposals.map(p => (
                <div key={p.id} className="flex items-center justify-between rounded border border-border px-3 py-2 text-sm">
                  <span>{new Date(p.created_at).toLocaleDateString('en-GB')}</span>
                  <Badge variant={p.status === 'approved' ? 'default' : p.status === 'rejected' ? 'destructive' : 'secondary'}>
                    {p.status === 'approved' ? <CheckCircle className="h-3 w-3 mr-1" /> : p.status === 'rejected' ? <XCircle className="h-3 w-3 mr-1" /> : <Clock className="h-3 w-3 mr-1" />}
                    {p.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
