import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

export interface ParsedTask {
  title: string;
  description: string;
  estimatedTime: number;
  priority: 'low' | 'medium' | 'high';
  subjectId: string;
  topicId: string;
  microTopicId: string;
  referenceLinks: { url: string; label: string; type: 'link' | 'image' | 'file' }[];
}

interface Props {
  subjects: any[]; // aggregated subjects (with topics -> microTopics)
  onParsed: (tasks: ParsedTask[], mode: 'replace' | 'append') => void;
}

const norm = (s: string) => (s || '').trim().toLowerCase();
const nameMatches = (candidate: string, name: string) =>
  // supports "Old Name / New Name" alias style
  norm(name).split('/').map(p => p.trim()).includes(norm(candidate));

export function TaskParserDialog({ subjects, onParsed }: Props) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<ParsedTask[] | null>(null);

  const syllabusForAI = subjects.map((s: any) => ({
    subject: s.name,
    topics: (s.topics || []).map((t: any) => ({
      topic: t.name,
      microTopics: (t.microTopics || []).map((m: any) => m.name),
    })),
  }));

  const mapToIds = (t: any): ParsedTask => {
    const subject = subjects.find((s: any) => nameMatches(t.subject_name, s.name));
    const topic = subject?.topics?.find((tp: any) => nameMatches(t.topic_name, tp.name));
    const micro = topic?.microTopics?.find((m: any) => nameMatches(t.micro_topic_name, m.name));
    return {
      title: t.title || '',
      description: t.description || '',
      estimatedTime: Number(t.estimated_time) > 0 ? Number(t.estimated_time) : 30,
      priority: ['low', 'medium', 'high'].includes(t.priority) ? t.priority : 'medium',
      subjectId: subject?.id || '',
      topicId: topic?.id || '',
      microTopicId: micro?.id || '',
      referenceLinks: (t.references || [])
        .filter((r: any) => r?.url)
        .map((r: any) => ({
          url: r.url,
          label: r.label || '',
          type: (['link', 'image', 'file'].includes(r.type) ? r.type : 'link') as 'link' | 'image' | 'file',
        })),
    };
  };

  const parse = async () => {
    if (!text.trim()) { toast.error('Paste the task list first'); return; }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('parse-tasks', {
        body: { text, syllabus: syllabusForAI },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Parsing failed');
      const mapped = (data.tasks || []).map(mapToIds).filter((t: ParsedTask) => t.title.trim());
      if (mapped.length === 0) { toast.message('No tasks could be detected in the pasted text.'); return; }
      setPreview(mapped);
    } catch (e: any) {
      toast.error(e.message || 'Task parsing failed');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => { setText(''); setPreview(null); };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Sparkles className="mr-2 h-4 w-4" /> Paste &amp; parse tasks
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Task parser</DialogTitle>
        </DialogHeader>

        {!preview ? (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Paste the full task list (with timings, notes and reference links). Each task is split into its own row with details filled into the right columns.
            </p>
            <Textarea
              rows={12}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={'Task 1: Revise Indian Polity — Fundamental Rights, 45 mins, high priority\n  https://example.com/notes.pdf\nTask 2: Practice 20 MCQs on Modern History, 30 mins'}
              className="bg-background text-sm"
            />
            <Button type="button" onClick={parse} disabled={loading} className="w-full">
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
              Parse tasks
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm font-medium">{preview.length} task(s) detected</p>
            <div className="space-y-2 max-h-[45vh] overflow-y-auto">
              {preview.map((t, i) => {
                const subject = subjects.find((s: any) => s.id === t.subjectId);
                return (
                  <div key={i} className="rounded-lg border border-border p-3 text-sm">
                    <div className="font-medium">Task {i + 1}: {t.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {t.estimatedTime} mins · {t.priority}
                      {subject ? ` · ${subject.name}` : ' · no syllabus match'}
                    </div>
                    {t.description && <p className="text-xs mt-1">{t.description}</p>}
                    {t.referenceLinks.length > 0 && (
                      <p className="text-xs text-muted-foreground mt-1">{t.referenceLinks.length} reference(s)</p>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" className="flex-1" onClick={() => setPreview(null)}>Back</Button>
              <Button type="button" variant="outline" className="flex-1" onClick={() => { onParsed(preview, 'append'); setOpen(false); reset(); }}>Append</Button>
              <Button type="button" className="flex-1" onClick={() => { onParsed(preview, 'replace'); setOpen(false); reset(); }}>Use these tasks</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}