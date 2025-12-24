import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { useAppStore } from '@/stores/appStore';
import { Test } from '@/types';
import { useToast } from '@/hooks/use-toast';

interface TestResultEntryProps {
  test: Test;
  onClose: () => void;
}

export function TestResultEntry({ test, onClose }: TestResultEntryProps) {
  const { students, testAssignments, addTestAttempt, exams } = useAppStore();
  const { toast } = useToast();
  
  const [studentId, setStudentId] = useState('');
  const [score, setScore] = useState(0);
  const [timeTaken, setTimeTaken] = useState(test.duration);
  const [questionScores, setQuestionScores] = useState<Record<string, number>>({});

  // Get students assigned to this test
  const assignment = testAssignments.find(a => a.testId === test.id);
  const assignedStudentIds = assignment?.studentIds || [];
  const assignedStudents = students.filter(s => assignedStudentIds.includes(s.id));

  const handleQuestionScore = (questionId: string, correct: boolean) => {
    const question = test.questions.find(q => q.id === questionId);
    if (question) {
      setQuestionScores(prev => ({
        ...prev,
        [questionId]: correct ? question.marks : 0
      }));
    }
  };

  const calculateSubjectWiseAnalysis = () => {
    const analysis: Record<string, { correct: number; total: number; percentage: number }> = {};
    
    test.questions.forEach(q => {
      const subjectName = q.subjectId 
        ? exams.flatMap(e => e.subjects).find(s => s.id === q.subjectId)?.name || 'General'
        : 'General';
      
      if (!analysis[subjectName]) {
        analysis[subjectName] = { correct: 0, total: 0, percentage: 0 };
      }
      
      analysis[subjectName].total += q.marks;
      analysis[subjectName].correct += questionScores[q.id] || 0;
    });

    Object.keys(analysis).forEach(subject => {
      analysis[subject].percentage = analysis[subject].total > 0 
        ? Math.round((analysis[subject].correct / analysis[subject].total) * 100)
        : 0;
    });

    return analysis;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!studentId) {
      toast({ title: 'Error', description: 'Please select a student', variant: 'destructive' });
      return;
    }

    const totalScore = Object.values(questionScores).reduce((sum, s) => sum + s, 0);
    const subjectWiseAnalysis = calculateSubjectWiseAnalysis();

    addTestAttempt({
      id: crypto.randomUUID(),
      testId: test.id,
      studentId,
      answers: {},
      score: totalScore,
      maxScore: test.totalMarks,
      timeTaken,
      attemptedAt: new Date().toISOString(),
      isEvaluated: true,
      subjectWiseAnalysis,
    });

    toast({ 
      title: 'Success', 
      description: `Test result recorded: ${totalScore}/${test.totalMarks}` 
    });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Student</Label>
          <Select value={studentId} onValueChange={setStudentId}>
            <SelectTrigger>
              <SelectValue placeholder="Select student" />
            </SelectTrigger>
            <SelectContent>
              {assignedStudents.length === 0 ? (
                <div className="px-2 py-1.5 text-sm text-muted-foreground">No students assigned</div>
              ) : (
                assignedStudents.map(student => (
                  <SelectItem key={student.id} value={student.id}>
                    {student.name}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Time Taken (minutes)</Label>
          <Input
            type="number"
            value={timeTaken}
            onChange={(e) => setTimeTaken(Number(e.target.value))}
            min={1}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Mark Questions</Label>
        <div className="max-h-[300px] overflow-y-auto space-y-2">
          {test.questions.map((question, index) => (
            <Card key={question.id} className="bg-card/50">
              <CardContent className="py-3 px-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <p className="text-sm font-medium">Q{index + 1}: {question.questionText}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Correct: {String.fromCharCode(65 + question.correctAnswer)} • {question.marks} mark(s)
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={questionScores[question.id] === question.marks ? 'success' : 'outline'}
                      onClick={() => handleQuestionScore(question.id, true)}
                    >
                      Correct
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={questionScores[question.id] === 0 ? 'destructive' : 'outline'}
                      onClick={() => handleQuestionScore(question.id, false)}
                    >
                      Wrong
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="p-3 rounded-lg bg-primary/10 text-center">
        <p className="text-lg font-bold">
          Score: {Object.values(questionScores).reduce((sum, s) => sum + s, 0)} / {test.totalMarks}
        </p>
      </div>

      <div className="flex justify-end gap-2 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={!studentId}>Save Result</Button>
      </div>
    </form>
  );
}
