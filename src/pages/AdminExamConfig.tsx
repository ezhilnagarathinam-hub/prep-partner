import { useState, useEffect, useCallback } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Plus, Trash2, BookOpen, GraduationCap, Loader2, Save, Settings2, Link as LinkIcon, X, ChevronDown } from 'lucide-react';
import { SyllabusPDFParser } from '@/components/admin/SyllabusPDFParser';
import { ExamConfigApprovals } from '@/components/admin/ExamConfigApprovals';
import { persistExamConfig } from '@/lib/examConfigSync';

interface RefLink { url: string; label: string; type: 'link' | 'image' | 'file'; }
interface MicroTopic { id: string; name: string; topicId: string; estimatedTime?: number; description?: string; referenceLinks?: RefLink[]; }
interface Topic { id: string; name: string; subjectId: string; microTopics: MicroTopic[]; estimatedTime?: number; description?: string; referenceLinks?: RefLink[]; }
interface Subject { id: string; name: string; examId: string; topics: Topic[]; }
interface Exam { id: string; name: string; description?: string; subjects: Subject[]; }

export default function AdminExamConfig() {
  const { user } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newExamName, setNewExamName] = useState('');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newTopicName, setNewTopicName] = useState('');
  const [newMicroTopicName, setNewMicroTopicName] = useState('');
  const [selectedExam, setSelectedExam] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [editingLeaf, setEditingLeaf] = useState<string | null>(null);

  const fetchConfig = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.from('exam_config').select('*').order('updated_at', { ascending: false }).limit(1);
    if (error) toast.error(error.message || 'Could not load exam configuration');
    if (data && data.length > 0) {
      setExams((data[0] as any).exam_data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchConfig(); }, [fetchConfig]);

  useEffect(() => {
    const channel = supabase
      .channel('admin-shared-exam-config')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'exam_config' }, fetchConfig)
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [fetchConfig]);

  const saveConfig = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await persistExamConfig(exams, user.id);
      await fetchConfig();
      toast.success('Exam configuration saved! All Prep Managers will see these changes.');
    } catch (err: any) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const addExam = () => {
    if (!newExamName.trim()) return;
    setExams([...exams, { id: crypto.randomUUID(), name: newExamName, subjects: [] }]);
    setNewExamName('');
  };

  const addSubject = (examId: string) => {
    if (!newSubjectName.trim()) return;
    setExams(exams.map(e => e.id === examId ? { ...e, subjects: [...e.subjects, { id: crypto.randomUUID(), name: newSubjectName, examId, topics: [] }] } : e));
    setNewSubjectName('');
  };

  const addTopic = (examId: string, subjectId: string) => {
    if (!newTopicName.trim()) return;
    setExams(exams.map(e => e.id === examId ? {
      ...e, subjects: e.subjects.map(s => s.id === subjectId ? { ...s, topics: [...s.topics, { id: crypto.randomUUID(), name: newTopicName, subjectId, microTopics: [] }] } : s)
    } : e));
    setNewTopicName('');
  };

  const addMicroTopic = (examId: string, subjectId: string, topicId: string) => {
    if (!newMicroTopicName.trim()) return;
    setExams(exams.map(e => e.id === examId ? {
      ...e, subjects: e.subjects.map(s => s.id === subjectId ? {
        ...s, topics: s.topics.map(t => t.id === topicId ? { ...t, microTopics: [...t.microTopics, { id: crypto.randomUUID(), name: newMicroTopicName, topicId, estimatedTime: 30, referenceLinks: [] }] } : t)
      } : s)
    } : e));
    setNewMicroTopicName('');
  };

  const updateMicroTopic = (examId: string, subjectId: string, topicId: string, mtId: string, patch: Partial<MicroTopic>) => {
    setExams(exams.map(e => e.id !== examId ? e : {
      ...e, subjects: e.subjects.map(s => s.id !== subjectId ? s : {
        ...s, topics: s.topics.map(t => t.id !== topicId ? t : {
          ...t, microTopics: t.microTopics.map(mt => mt.id !== mtId ? mt : { ...mt, ...patch })
        })
      })
    }));
  };

  const updateTopic = (examId: string, subjectId: string, topicId: string, patch: Partial<Topic>) => {
    setExams(exams.map(e => e.id !== examId ? e : {
      ...e, subjects: e.subjects.map(s => s.id !== subjectId ? s : {
        ...s, topics: s.topics.map(t => t.id !== topicId ? t : { ...t, ...patch })
      })
    }));
  };

  const renderRefLinksEditor = (links: RefLink[], onChange: (links: RefLink[]) => void) => (
    <div className="space-y-1">
      {links.map((l, i) => (
        <div key={i} className="flex gap-1 items-center">
          <select
            value={l.type}
            onChange={(e) => { const next = [...links]; next[i] = { ...l, type: e.target.value as any }; onChange(next); }}
            className="h-7 text-xs rounded border border-input bg-background px-1"
          >
            <option value="link">🔗</option>
            <option value="image">🖼️</option>
            <option value="file">📎</option>
          </select>
          <Input value={l.label} onChange={(e) => { const next = [...links]; next[i] = { ...l, label: e.target.value }; onChange(next); }} placeholder="Label" className="h-7 text-xs" />
          <Input value={l.url} onChange={(e) => { const next = [...links]; next[i] = { ...l, url: e.target.value }; onChange(next); }} placeholder="URL" className="h-7 text-xs flex-[2]" />
          <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => onChange(links.filter((_, idx) => idx !== i))}>
            <X className="h-3 w-3" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="ghost" size="sm" className="h-6 text-xs" onClick={() => onChange([...links, { url: '', label: '', type: 'link' }])}>
        <LinkIcon className="h-3 w-3 mr-1" />Add reference
      </Button>
    </div>
  );

  if (loading) {
    return <AdminLayout><div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></AdminLayout>;
  }

  return (
    <AdminLayout>
      <div className="max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Exam Configuration</h1>
            <p className="mt-1 text-muted-foreground">Centralized exam/syllabus config. Changes reflect for all Prep Managers.</p>
          </div>
          <Button onClick={saveConfig} disabled={saving}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save Configuration
          </Button>
        </div>

        <Tabs defaultValue="config" className="space-y-4">
        <TabsList>
          <TabsTrigger value="config">Syllabus</TabsTrigger>
          <TabsTrigger value="approvals">PM Approvals</TabsTrigger>
        </TabsList>
        <TabsContent value="config" className="space-y-6">
        <div className="rounded-xl border border-border bg-card p-4 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-foreground">Import from PDF</h3>
            <p className="text-xs text-muted-foreground">Upload a syllabus PDF — AI splits it into Subjects → Topics → Microtopics, fully editable.</p>
          </div>
          <SyllabusPDFParser existingExams={exams} onImport={(exam, mode, targetExamId) => {
            if (mode === 'replace' || !targetExamId) {
              setExams([...exams, exam]);
              toast.success('Imported as new exam — remember to Save.');
              return;
            }
            const target = exams.find(e => e.id === targetExamId);
            if (!target) { toast.error('Target exam not found'); return; }
            const bySubjectName = new Map(target.subjects.map(s => [s.name.trim().toLowerCase(), s]));
            (exam.subjects as any[]).forEach((incoming: any) => {
              const key = incoming.name.trim().toLowerCase();
              const existing = bySubjectName.get(key);
              if (existing) {
                // Merge topics into existing subject (append; no dedupe by topic name to keep simple)
                existing.topics = [...existing.topics, ...incoming.topics.map((t: any) => ({ ...t, subjectId: existing.id }))];
              } else {
                bySubjectName.set(key, { ...incoming, examId: target.id });
              }
            });
            const mergedSubjects = Array.from(bySubjectName.values());
            const merged = { ...target, subjects: mergedSubjects };
            setExams(exams.map(e => e.id === target.id ? merged : e));
            toast.success(`Merged into "${target.name}" — remember to Save.`);
          }} />
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="font-semibold text-foreground flex items-center gap-2">
            <GraduationCap className="h-5 w-5" />Exam Configuration
          </h2>
          <Separator className="my-4" />
          
          <div className="flex gap-2 mb-6">
            <Input placeholder="New exam name (e.g., UPSC, SSC)" value={newExamName} onChange={(e) => setNewExamName(e.target.value)} className="bg-muted/50" />
            <Button onClick={addExam}><Plus className="h-4 w-4 mr-1" />Add Exam</Button>
          </div>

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
                  <div className="flex gap-2">
                    <Input placeholder="Add subject" value={selectedExam === exam.id ? newSubjectName : ''} onChange={(e) => { setSelectedExam(exam.id); setNewSubjectName(e.target.value); }} className="bg-muted/50" />
                    <Button size="sm" onClick={() => addSubject(exam.id)}><Plus className="h-4 w-4" /></Button>
                    <Button size="sm" variant="destructive" onClick={() => setExams(exams.filter(e => e.id !== exam.id))}><Trash2 className="h-4 w-4" /></Button>
                  </div>

                  {exam.subjects.map((subject) => (
                    <div key={subject.id} className="ml-4 border-l-2 border-primary/30 pl-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm flex items-center gap-2">
                          <BookOpen className="h-4 w-4 text-primary" />{subject.name}
                        </span>
                        <Button size="sm" variant="ghost" onClick={() => setExams(exams.map(e => e.id === exam.id ? { ...e, subjects: e.subjects.filter(s => s.id !== subject.id) } : e))}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </div>
                      
                      <div className="flex gap-2">
                        <Input placeholder="Add topic" value={selectedSubject === subject.id ? newTopicName : ''} onChange={(e) => { setSelectedSubject(subject.id); setNewTopicName(e.target.value); }} className="bg-muted/50 h-8 text-sm" />
                        <Button size="sm" variant="outline" onClick={() => addTopic(exam.id, subject.id)}><Plus className="h-3 w-3" /></Button>
                      </div>

                      {subject.topics.map((topic) => (
                        <div key={topic.id} className="ml-4 space-y-1">
                          <div className="flex items-center justify-between text-sm">
                            <span>{topic.name}</span>
                            <Button size="sm" variant="ghost" className="h-6" onClick={() => setExams(exams.map(e => e.id === exam.id ? { ...e, subjects: e.subjects.map(s => s.id === subject.id ? { ...s, topics: s.topics.filter(t => t.id !== topic.id) } : s) } : e))}>
                              <Trash2 className="h-3 w-3 text-destructive" />
                            </Button>
                          </div>
                          <div className="flex gap-2">
                            <Input placeholder="Add micro-topic" value={selectedTopic === topic.id ? newMicroTopicName : ''} onChange={(e) => { setSelectedTopic(topic.id); setNewMicroTopicName(e.target.value); }} className="bg-muted/50 h-7 text-xs" />
                            <Button size="sm" variant="outline" className="h-7" onClick={() => addMicroTopic(exam.id, subject.id, topic.id)}><Plus className="h-3 w-3" /></Button>
                          </div>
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
                                  <button onClick={() => setExams(exams.map(e => e.id === exam.id ? { ...e, subjects: e.subjects.map(s => s.id === subject.id ? { ...s, topics: s.topics.map(t => t.id === topic.id ? { ...t, microTopics: t.microTopics.filter(m => m.id !== mt.id) } : t) } : s) } : e))}>
                                    <Trash2 className="h-3 w-3 text-destructive" />
                                  </button>
                                </div>
                                <CollapsibleContent className="space-y-2 p-2 rounded border border-border mt-1">
                                  <div className="grid grid-cols-2 gap-2">
                                    <Input value={mt.name} onChange={(e) => updateMicroTopic(exam.id, subject.id, topic.id, mt.id, { name: e.target.value })} placeholder="Name" className="h-7 text-xs" />
                                    <Input type="number" min={5} step={5} value={mt.estimatedTime ?? 30} onChange={(e) => updateMicroTopic(exam.id, subject.id, topic.id, mt.id, { estimatedTime: Number(e.target.value) })} placeholder="Mins" className="h-7 text-xs" />
                                  </div>
                                  <Input value={mt.description ?? ''} onChange={(e) => updateMicroTopic(exam.id, subject.id, topic.id, mt.id, { description: e.target.value })} placeholder="Default task description" className="h-7 text-xs" />
                                  {renderRefLinksEditor(mt.referenceLinks ?? [], (links) => updateMicroTopic(exam.id, subject.id, topic.id, mt.id, { referenceLinks: links }))}
                                </CollapsibleContent>
                              </Collapsible>
                            ))}
                          </div>
                          {/* Topic-level defaults */}
                          <Collapsible className="ml-2">
                            <CollapsibleTrigger asChild>
                              <button type="button" className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1">
                                <Settings2 className="h-3 w-3" /> Topic defaults
                              </button>
                            </CollapsibleTrigger>
                            <CollapsibleContent className="space-y-2 p-2 rounded border border-border mt-1">
                              <div className="grid grid-cols-2 gap-2">
                                <Input type="number" min={5} step={5} value={topic.estimatedTime ?? 30} onChange={(e) => updateTopic(exam.id, subject.id, topic.id, { estimatedTime: Number(e.target.value) })} placeholder="Mins" className="h-7 text-xs" />
                                <Input value={topic.description ?? ''} onChange={(e) => updateTopic(exam.id, subject.id, topic.id, { description: e.target.value })} placeholder="Default description" className="h-7 text-xs" />
                              </div>
                              {renderRefLinksEditor(topic.referenceLinks ?? [], (links) => updateTopic(exam.id, subject.id, topic.id, { referenceLinks: links }))}
                            </CollapsibleContent>
                          </Collapsible>
                        </div>
                      ))}
                    </div>
                  ))}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
        </TabsContent>
        <TabsContent value="approvals">
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="font-semibold text-foreground mb-1">Prep Manager Change Requests</h2>
            <p className="text-xs text-muted-foreground mb-4">Review PM-proposed syllabus changes. Approving replaces the live exam configuration.</p>
            <ExamConfigApprovals onApproved={fetchConfig} />
          </div>
        </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
