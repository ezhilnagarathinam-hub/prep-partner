import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { useAppStore } from '@/stores/appStore';
import { Test } from '@/types';
import { useToast } from '@/hooks/use-toast';

interface TestAssignmentFormProps {
  test: Test;
  onClose: () => void;
}

export function TestAssignmentForm({ test, onClose }: TestAssignmentFormProps) {
  const { students, addTestAssignment } = useAppStore();
  const { toast } = useToast();
  
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [deadline, setDeadline] = useState('');

  const toggleStudent = (studentId: string) => {
    setSelectedStudents(prev => 
      prev.includes(studentId) 
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  const selectAll = () => {
    if (selectedStudents.length === students.length) {
      setSelectedStudents([]);
    } else {
      setSelectedStudents(students.map(s => s.id));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (selectedStudents.length === 0) {
      toast({ title: 'Error', description: 'Please select at least one student', variant: 'destructive' });
      return;
    }

    addTestAssignment({
      id: crypto.randomUUID(),
      testId: test.id,
      studentIds: selectedStudents,
      assignedAt: new Date().toISOString(),
      deadline: deadline || undefined,
      answerKeySent: false,
    });

    toast({ 
      title: 'Success', 
      description: `Test assigned to ${selectedStudents.length} student(s)` 
    });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Test: {test.title}</Label>
        <p className="text-sm text-muted-foreground">
          {test.questions.length} questions • {test.totalMarks} marks • {test.duration} min
        </p>
      </div>

      <div className="space-y-2">
        <Label>Deadline (Optional)</Label>
        <Input
          type="datetime-local"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>Select Students</Label>
          <Button type="button" variant="ghost" size="sm" onClick={selectAll}>
            {selectedStudents.length === students.length ? 'Deselect All' : 'Select All'}
          </Button>
        </div>
        
        <div className="max-h-[300px] overflow-y-auto space-y-2 rounded-lg border p-3">
          {students.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No students enrolled yet
            </p>
          ) : (
            students.map(student => (
              <div 
                key={student.id} 
                className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent/50 cursor-pointer"
                onClick={() => toggleStudent(student.id)}
              >
                <Checkbox 
                  checked={selectedStudents.includes(student.id)}
                  onCheckedChange={() => toggleStudent(student.id)}
                />
                <div className="flex-1">
                  <p className="text-sm font-medium">{student.name}</p>
                  <p className="text-xs text-muted-foreground">{student.email}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={selectedStudents.length === 0}>
          Assign to {selectedStudents.length} Student(s)
        </Button>
      </div>
    </form>
  );
}
