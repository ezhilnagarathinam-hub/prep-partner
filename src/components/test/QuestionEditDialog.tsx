import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface QuestionOption {
  text: string;
  is_correct: boolean;
}

interface QuestionEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  question: {
    id: string;
    question_text: string;
    question_type: 'mcq' | 'descriptive';
    options?: QuestionOption[];
    correct_answer?: string;
    explanation?: string;
    marks: number;
    difficulty?: string;
    topic?: string;
    micro_topic?: string;
    subject_id?: string;
  };
  onSaved: () => void;
}

export function QuestionEditDialog({ open, onOpenChange, question, onSaved }: QuestionEditDialogProps) {
  const [questionText, setQuestionText] = useState(question.question_text);
  const [questionType, setQuestionType] = useState(question.question_type);
  const [options, setOptions] = useState<QuestionOption[]>(question.options || []);
  const [correctAnswer, setCorrectAnswer] = useState(question.correct_answer || '');
  const [explanation, setExplanation] = useState(question.explanation || '');
  const [marks, setMarks] = useState(question.marks);
  const [difficulty, setDifficulty] = useState(question.difficulty || '');
  const [topic, setTopic] = useState(question.topic || '');
  const [microTopic, setMicroTopic] = useState(question.micro_topic || '');
  const [subjectId, setSubjectId] = useState(question.subject_id || '');
  const [saving, setSaving] = useState(false);

  const updateOption = (idx: number, field: keyof QuestionOption, value: string | boolean) => {
    setOptions(prev => prev.map((o, i) => i === idx ? { ...o, [field]: value } : o));
  };

  const addOption = () => {
    setOptions(prev => [...prev, { text: '', is_correct: false }]);
  };

  const removeOption = (idx: number) => {
    setOptions(prev => prev.filter((_, i) => i !== idx));
  };

  const setCorrectOption = (idx: number) => {
    setOptions(prev => prev.map((o, i) => ({ ...o, is_correct: i === idx })));
  };

  const handleSave = async () => {
    if (!questionText.trim()) {
      toast.error('Question text is required');
      return;
    }
    setSaving(true);

    const updateData: Record<string, any> = {
      question_text: questionText.trim(),
      question_type: questionType,
      explanation: explanation.trim() || null,
      marks,
      difficulty: difficulty || null,
      topic: topic || null,
      micro_topic: microTopic || null,
      subject_id: subjectId || null,
    };

    if (questionType === 'mcq') {
      updateData.options = options;
      updateData.correct_answer = null;
    } else {
      updateData.correct_answer = correctAnswer.trim() || null;
      updateData.options = null;
    }

    const { error } = await supabase
      .from('question_bank')
      .update(updateData)
      .eq('id', question.id);

    if (error) {
      toast.error('Failed to update question');
    } else {
      toast.success('Question updated');
      onSaved();
      onOpenChange(false);
    }
    setSaving(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Question</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Question Text *</Label>
            <Textarea value={questionText} onChange={e => setQuestionText(e.target.value)} rows={3} className="bg-muted/50" />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={questionType} onValueChange={(v: 'mcq' | 'descriptive') => setQuestionType(v)}>
                <SelectTrigger className="bg-muted/50"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="mcq">MCQ</SelectItem>
                  <SelectItem value="descriptive">Descriptive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Marks</Label>
              <Input type="number" min={1} value={marks} onChange={e => setMarks(Number(e.target.value))} className="bg-muted/50" />
            </div>
            <div className="space-y-2">
              <Label>Difficulty</Label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger className="bg-muted/50"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Topic</Label>
              <Input value={topic} onChange={e => setTopic(e.target.value)} className="bg-muted/50" />
            </div>
            <div className="space-y-2">
              <Label>Micro Topic</Label>
              <Input value={microTopic} onChange={e => setMicroTopic(e.target.value)} className="bg-muted/50" />
            </div>
          </div>

          {questionType === 'mcq' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Options</Label>
                <Button size="sm" variant="outline" onClick={addOption}>
                  <Plus className="h-3 w-3 mr-1" />Add Option
                </Button>
              </div>
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <button
                    type="button"
                    className={`h-5 w-5 rounded-full border-2 shrink-0 ${opt.is_correct ? 'bg-primary border-primary' : 'border-muted-foreground'}`}
                    onClick={() => setCorrectOption(idx)}
                    title="Mark as correct"
                  />
                  <Input
                    value={opt.text}
                    onChange={e => updateOption(idx, 'text', e.target.value)}
                    placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                    className="bg-muted/50 flex-1"
                  />
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => removeOption(idx)}>
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              <Label>Model Answer</Label>
              <Textarea value={correctAnswer} onChange={e => setCorrectAnswer(e.target.value)} rows={3} className="bg-muted/50" />
            </div>
          )}

          <div className="space-y-2">
            <Label>Explanation</Label>
            <Textarea value={explanation} onChange={e => setExplanation(e.target.value)} rows={2} className="bg-muted/50" />
          </div>

          <Button className="w-full" onClick={handleSave} disabled={saving}>
            {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</> : 'Save Changes'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
