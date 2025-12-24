import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Trash2, GripVertical } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { TestQuestion } from '@/types';
import { useToast } from '@/hooks/use-toast';

interface CreateTestFormProps {
  onClose: () => void;
}

export function CreateTestForm({ onClose }: CreateTestFormProps) {
  const { exams, addTest } = useAppStore();
  const { toast } = useToast();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [examId, setExamId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [duration, setDuration] = useState(60);
  const [questions, setQuestions] = useState<Omit<TestQuestion, 'id'>[]>([
    { questionText: '', options: ['', '', '', ''], correctAnswer: 0, explanation: '', marks: 1 }
  ]);

  const selectedExam = exams.find(e => e.id === examId);
  const subjects = selectedExam?.subjects || [];

  const addQuestion = () => {
    setQuestions([...questions, { 
      questionText: '', 
      options: ['', '', '', ''], 
      correctAnswer: 0, 
      explanation: '', 
      marks: 1 
    }]);
  };

  const removeQuestion = (index: number) => {
    if (questions.length > 1) {
      setQuestions(questions.filter((_, i) => i !== index));
    }
  };

  const updateQuestion = (index: number, field: keyof Omit<TestQuestion, 'id'>, value: any) => {
    const updated = [...questions];
    updated[index] = { ...updated[index], [field]: value };
    setQuestions(updated);
  };

  const updateOption = (qIndex: number, optIndex: number, value: string) => {
    const updated = [...questions];
    updated[qIndex].options[optIndex] = value;
    setQuestions(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim()) {
      toast({ title: 'Error', description: 'Please enter a test title', variant: 'destructive' });
      return;
    }

    const testQuestions: TestQuestion[] = questions.map((q, i) => ({
      ...q,
      id: crypto.randomUUID(),
      subjectId: subjectId || undefined,
    }));

    const totalMarks = testQuestions.reduce((sum, q) => sum + q.marks, 0);

    addTest({
      id: crypto.randomUUID(),
      title,
      description,
      examId: examId || undefined,
      subjectId: subjectId || undefined,
      questions: testQuestions,
      totalMarks,
      duration,
      createdAt: new Date().toISOString(),
      answerKeyReleased: false,
    });

    toast({ title: 'Success', description: 'Test created successfully' });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Test Title</Label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter test title"
            required
          />
        </div>
        <div className="space-y-2">
          <Label>Duration (minutes)</Label>
          <Input
            type="number"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            min={1}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Test description (optional)"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Exam (Optional)</Label>
          <Select value={examId || "none"} onValueChange={(val) => setExamId(val === "none" ? "" : val)}>
            <SelectTrigger>
              <SelectValue placeholder="Select exam" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              {exams.map(exam => (
                <SelectItem key={exam.id} value={exam.id}>{exam.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Subject (Optional)</Label>
          <Select value={subjectId || "none"} onValueChange={(val) => setSubjectId(val === "none" ? "" : val)} disabled={!examId}>
            <SelectTrigger>
              <SelectValue placeholder="Select subject" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              {subjects.map(subject => (
                <SelectItem key={subject.id} value={subject.id}>{subject.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label className="text-lg">Questions</Label>
          <Button type="button" variant="outline" size="sm" onClick={addQuestion}>
            <Plus className="h-4 w-4 mr-1" /> Add Question
          </Button>
        </div>

        <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
          {questions.map((question, qIndex) => (
            <Card key={qIndex} className="bg-card/50">
              <CardHeader className="py-3 px-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <GripVertical className="h-4 w-4 text-muted-foreground" />
                    <CardTitle className="text-sm">Question {qIndex + 1}</CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      value={question.marks}
                      onChange={(e) => updateQuestion(qIndex, 'marks', Number(e.target.value))}
                      className="w-20 h-8"
                      min={1}
                      placeholder="Marks"
                    />
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="sm"
                      onClick={() => removeQuestion(qIndex)}
                      disabled={questions.length === 1}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="py-3 px-4 space-y-3">
                <Textarea
                  value={question.questionText}
                  onChange={(e) => updateQuestion(qIndex, 'questionText', e.target.value)}
                  placeholder="Enter question"
                  className="min-h-[60px]"
                />
                
                <div className="grid grid-cols-2 gap-2">
                  {question.options.map((option, optIndex) => (
                    <div key={optIndex} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${qIndex}`}
                        checked={question.correctAnswer === optIndex}
                        onChange={() => updateQuestion(qIndex, 'correctAnswer', optIndex)}
                        className="h-4 w-4 text-primary"
                      />
                      <Input
                        value={option}
                        onChange={(e) => updateOption(qIndex, optIndex, e.target.value)}
                        placeholder={`Option ${String.fromCharCode(65 + optIndex)}`}
                        className="flex-1"
                      />
                    </div>
                  ))}
                </div>

                <Textarea
                  value={question.explanation}
                  onChange={(e) => updateQuestion(qIndex, 'explanation', e.target.value)}
                  placeholder="Explanation (shown after answer key release)"
                  className="min-h-[40px] text-sm"
                />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit">Create Test</Button>
      </div>
    </form>
  );
}
