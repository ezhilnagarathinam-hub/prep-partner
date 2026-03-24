import { useState, useEffect, useCallback } from 'react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Plus, Trash2, BookOpen, GraduationCap, Loader2, Save } from 'lucide-react';

interface MicroTopic { id: string; name: string; topicId: string; }
interface Topic { id: string; name: string; subjectId: string; microTopics: MicroTopic[]; }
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

  const fetchConfig = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('exam_config').select('*').order('created_at', { ascending: false }).limit(1);
    if (data && data.length > 0) {
      setExams((data[0] as any).exam_data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchConfig(); }, [fetchConfig]);

  const saveConfig = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const { data: existing } = await supabase.from('exam_config').select('id').limit(1);
      if (existing && existing.length > 0) {
        await supabase.from('exam_config').update({ exam_data: exams as any, updated_by: user.id } as any).eq('id', existing[0].id);
      } else {
        await supabase.from('exam_config').insert({ exam_data: exams as any, updated_by: user.id } as any);
      }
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
        ...s, topics: s.topics.map(t => t.id === topicId ? { ...t, microTopics: [...t.microTopics, { id: crypto.randomUUID(), name: newMicroTopicName, topicId }] } : t)
      } : s)
    } : e));
    setNewMicroTopicName('');
  };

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
                              <span key={mt.id} className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs">
                                {mt.name}
                                <button onClick={() => setExams(exams.map(e => e.id === exam.id ? { ...e, subjects: e.subjects.map(s => s.id === subject.id ? { ...s, topics: s.topics.map(t => t.id === topic.id ? { ...t, microTopics: t.microTopics.filter(m => m.id !== mt.id) } : t) } : s) } : e))}>
                                  <Trash2 className="h-3 w-3 text-destructive" />
                                </button>
                              </span>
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
      </div>
    </AdminLayout>
  );
}
