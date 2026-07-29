import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from 'sonner';
import { useAppStore } from '@/stores/appStore';
import { useAuth } from '@/hooks/useAuth';
import { persistExamConfig } from '@/lib/examConfigSync';

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  name: string;
  subjects: any[]; // aggregated subjects with _examId
  onResolved: (ids: { subjectId: string; topicId: string; microTopicId: string }) => void;
}

export function SyllabusAddDialog({ open, onOpenChange, name, subjects, onResolved }: Props) {
  const { user } = useAuth();
  const { addTopic, addMicroTopic, updateTopic } = useAppStore();
  const [mode, setMode] = useState<'new-topic' | 'new-micro' | 'alias'>('new-topic');
  const [subjectId, setSubjectId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [microTopicId, setMicroTopicId] = useState('');
  const [saving, setSaving] = useState(false);

  const subject = subjects.find((s: any) => s.id === subjectId);
  const topic = subject?.topics?.find((t: any) => t.id === topicId);
  const examId = subject?._examId || subject?.examId;

  const submit = async () => {
    if (!user) return;
    if (!subjectId || !examId) { toast.error('Select a subject'); return; }
    setSaving(true);
    try {
      let resolved = { subjectId, topicId: '', microTopicId: '' };

      if (mode === 'new-topic') {
        const id = crypto.randomUUID();
        addTopic(examId, subjectId, { id, name, subjectId, microTopics: [] } as any);
        resolved = { subjectId, topicId: id, microTopicId: '' };
      } else if (mode === 'new-micro') {
        if (!topicId) { toast.error('Select the parent topic'); setSaving(false); return; }
        const id = crypto.randomUUID();
        addMicroTopic(examId, subjectId, topicId, { id, name, topicId } as any);
        resolved = { subjectId, topicId, microTopicId: id };
      } else {
        if (!topicId) { toast.error('Select the existing topic'); setSaving(false); return; }
        if (microTopicId) {
          const mt = topic?.microTopics?.find((m: any) => m.id === microTopicId);
          const merged = `${mt?.name} / ${name}`;
          const updatedMicros = (topic?.microTopics || []).map((m: any) =>
            m.id === microTopicId ? { ...m, name: merged } : m
          );
          updateTopic(examId, subjectId, topicId, { microTopics: updatedMicros } as any);
          resolved = { subjectId, topicId, microTopicId };
        } else {
          updateTopic(examId, subjectId, topicId, { name: `${topic?.name} / ${name}` } as any);
          resolved = { subjectId, topicId, microTopicId: '' };
        }
      }

      const exams = useAppStore.getState().exams;
      const result = await persistExamConfig(exams, user.id);
      toast.success(
        result === 'saved'
          ? 'Exam configuration updated'
          : 'Change submitted to admin for approval (applied locally for this task)'
      );
      onResolved(resolved);
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message || 'Could not update the syllabus');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>"{name}" is not in the syllabus</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <RadioGroup value={mode} onValueChange={(v: any) => setMode(v)} className="space-y-2">
            <div className="flex items-center gap-2">
              <RadioGroupItem value="new-topic" id="m1" />
              <Label htmlFor="m1" className="font-normal">It is a new topic</Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="new-micro" id="m2" />
              <Label htmlFor="m2" className="font-normal">It is a new micro topic</Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="alias" id="m3" />
              <Label htmlFor="m3" className="font-normal">It is another name for an existing one</Label>
            </div>
          </RadioGroup>

          <div className="space-y-2">
            <Label className="text-xs">Subject</Label>
            <Select value={subjectId} onValueChange={(v) => { setSubjectId(v); setTopicId(''); setMicroTopicId(''); }}>
              <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
              <SelectContent>
                {subjects.map((s: any) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}{s._examName ? ` — ${s._examName}` : ''}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {mode !== 'new-topic' && subject && (
            <div className="space-y-2">
              <Label className="text-xs">{mode === 'new-micro' ? 'Parent topic' : 'Existing topic'}</Label>
              <Select value={topicId} onValueChange={(v) => { setTopicId(v); setMicroTopicId(''); }}>
                <SelectTrigger><SelectValue placeholder="Select topic" /></SelectTrigger>
                <SelectContent>
                  {(subject.topics || []).map((t: any) => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {mode === 'alias' && topic && (topic.microTopics || []).length > 0 && (
            <div className="space-y-2">
              <Label className="text-xs">Micro topic (optional — leave empty to alias the topic)</Label>
              <Select value={microTopicId} onValueChange={setMicroTopicId}>
                <SelectTrigger><SelectValue placeholder="Select micro topic" /></SelectTrigger>
                <SelectContent>
                  {topic.microTopics.map((m: any) => (
                    <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">The name becomes "existing name / {name}" so both stay searchable.</p>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="button" className="flex-1" disabled={saving} onClick={submit}>Save to syllabus</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}