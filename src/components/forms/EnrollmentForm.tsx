import { useState } from 'react';
import { useAppStore } from '@/stores/appStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';

interface EnrollmentFormProps {
  onSuccess?: () => void;
}

export function EnrollmentForm({ onSuccess }: EnrollmentFormProps) {
  const { formFields, addStudent, exams, initializeSyllabusForStudent } = useAppStore();
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Enhanced student fields
  const [category, setCategory] = useState<'full-time' | 'coaching' | 'working-professional'>('full-time');
  const [examId, setExamId] = useState<string>('');
  const [potentialLevel, setPotentialLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [defaultAvailableHours, setDefaultAvailableHours] = useState(6);
  const [wakeUpTime, setWakeUpTime] = useState('06:00');
  const [sleepTime, setSleepTime] = useState('22:00');
  const [workStartTime, setWorkStartTime] = useState('09:00');
  const [workEndTime, setWorkEndTime] = useState('18:00');
  const [freeTimeHours, setFreeTimeHours] = useState(2);
  const [favoriteSubjects, setFavoriteSubjects] = useState<string[]>([]);
  const [weakSubjects, setWeakSubjects] = useState<string[]>([]);
  const [prioritySubjects, setPrioritySubjects] = useState<string[]>([]);
  const [optionalSubject, setOptionalSubject] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [materials, setMaterials] = useState<Record<string, string>>({});

  const selectedExam = exams.find(e => e.id === examId);
  const subjectsList = selectedExam?.subjects.map(s => s.name) || [];

  const handleAddSubject = (type: 'favorite' | 'weak' | 'priority', subject: string) => {
    if (!subject) return;
    if (type === 'favorite' && !favoriteSubjects.includes(subject)) {
      setFavoriteSubjects([...favoriteSubjects, subject]);
    } else if (type === 'weak' && !weakSubjects.includes(subject)) {
      setWeakSubjects([...weakSubjects, subject]);
    } else if (type === 'priority' && !prioritySubjects.includes(subject)) {
      setPrioritySubjects([...prioritySubjects, subject]);
    }
    setNewSubject('');
  };

  const handleRemoveSubject = (type: 'favorite' | 'weak' | 'priority', subject: string) => {
    if (type === 'favorite') {
      setFavoriteSubjects(favoriteSubjects.filter(s => s !== subject));
    } else if (type === 'weak') {
      setWeakSubjects(weakSubjects.filter(s => s !== subject));
    } else if (type === 'priority') {
      setPrioritySubjects(prioritySubjects.filter(s => s !== subject));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Validate required fields
    const missingFields = formFields
      .filter((field) => field.required && !formData[field.id])
      .map((field) => field.label);

    if (missingFields.length > 0) {
      toast.error(`Please fill in: ${missingFields.join(', ')}`);
      setIsSubmitting(false);
      return;
    }

    if (!examId) {
      toast.error('Please select an exam');
      setIsSubmitting(false);
      return;
    }

    const studentId = crypto.randomUUID();

    const newStudent = {
      id: studentId,
      name: formData['1'] || 'Unknown',
      email: formData['2'] || '',
      phone: formData['3'] || '',
      enrollmentDate: new Date().toISOString(),
      status: 'active' as const,
      formData,
      category,
      examId,
      potentialLevel,
      defaultAvailableHours,
      wakeUpTime,
      sleepTime,
      workStartTime: category === 'working-professional' ? workStartTime : undefined,
      workEndTime: category === 'working-professional' ? workEndTime : undefined,
      freeTimeHours,
      materials,
      favoriteSubjects,
      weakSubjects,
      prioritySubjects,
      optionalSubject: optionalSubject || undefined,
      timeSlots: [],
    };

    addStudent(newStudent);
    
    // Initialize syllabus based on exam
    if (examId) {
      initializeSyllabusForStudent(studentId, examId);
    }

    toast.success('Student enrolled successfully!');
    setFormData({});
    setIsSubmitting(false);
    onSuccess?.();
  };

  const handleChange = (fieldId: string, value: string) => {
    setFormData((prev) => ({ ...prev, [fieldId]: value }));
  };

  const categoryHoursMap = {
    'full-time': { min: 8, max: 12, default: 10 },
    'coaching': { min: 3, max: 5, default: 4 },
    'working-professional': { min: 1, max: 3, default: 2 },
  };

  const handleCategoryChange = (value: 'full-time' | 'coaching' | 'working-professional') => {
    setCategory(value);
    setDefaultAvailableHours(categoryHoursMap[value].default);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
      <Tabs defaultValue="basic" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="basic">Basic Info</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
          <TabsTrigger value="subjects">Subjects</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-4 mt-4">
          {formFields.map((field) => (
            <div key={field.id} className="space-y-2">
              <Label htmlFor={field.id} className="text-sm font-medium">
                {field.label}
                {field.required && <span className="ml-1 text-destructive">*</span>}
              </Label>

              {field.type === 'text' || field.type === 'email' || field.type === 'phone' ? (
                <Input
                  id={field.id}
                  type={field.type === 'phone' ? 'tel' : field.type}
                  placeholder={field.placeholder}
                  value={formData[field.id] || ''}
                  onChange={(e) => handleChange(field.id, e.target.value)}
                  className="bg-muted/50"
                />
              ) : field.type === 'date' ? (
                <Input
                  id={field.id}
                  type="date"
                  value={formData[field.id] || ''}
                  onChange={(e) => handleChange(field.id, e.target.value)}
                  className="bg-muted/50"
                />
              ) : field.type === 'select' ? (
                <Select
                  value={formData[field.id] || ''}
                  onValueChange={(value) => handleChange(field.id, value)}
                >
                  <SelectTrigger className="bg-muted/50">
                    <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
                  </SelectTrigger>
                  <SelectContent>
                    {field.options?.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : field.type === 'textarea' ? (
                <Textarea
                  id={field.id}
                  placeholder={field.placeholder}
                  value={formData[field.id] || ''}
                  onChange={(e) => handleChange(field.id, e.target.value)}
                  className="bg-muted/50"
                  rows={3}
                />
              ) : null}
            </div>
          ))}

          <div className="space-y-2">
            <Label>Exam *</Label>
            <Select value={examId} onValueChange={setExamId}>
              <SelectTrigger className="bg-muted/50">
                <SelectValue placeholder="Select exam" />
              </SelectTrigger>
              <SelectContent>
                {exams.map((exam) => (
                  <SelectItem key={exam.id} value={exam.id}>
                    {exam.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Student Category *</Label>
            <Select value={category} onValueChange={handleCategoryChange}>
              <SelectTrigger className="bg-muted/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="full-time">Full-time Aspirant (8-12 hrs/day)</SelectItem>
                <SelectItem value="coaching">Coaching Goer (3-5 hrs/day)</SelectItem>
                <SelectItem value="working-professional">Working Professional (1-3 hrs/day)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Potential Level *</Label>
            <Select value={potentialLevel} onValueChange={(v: 'beginner' | 'intermediate' | 'advanced') => setPotentialLevel(v)}>
              <SelectTrigger className="bg-muted/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="beginner">Beginner</SelectItem>
                <SelectItem value="intermediate">Intermediate</SelectItem>
                <SelectItem value="advanced">Advanced</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </TabsContent>

        <TabsContent value="schedule" className="space-y-4 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Wake Up Time</Label>
              <Input
                type="time"
                value={wakeUpTime}
                onChange={(e) => setWakeUpTime(e.target.value)}
                className="bg-muted/50"
              />
            </div>
            <div className="space-y-2">
              <Label>Sleep Time</Label>
              <Input
                type="time"
                value={sleepTime}
                onChange={(e) => setSleepTime(e.target.value)}
                className="bg-muted/50"
              />
            </div>
          </div>

          {category === 'working-professional' && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Work Start Time</Label>
                <Input
                  type="time"
                  value={workStartTime}
                  onChange={(e) => setWorkStartTime(e.target.value)}
                  className="bg-muted/50"
                />
              </div>
              <div className="space-y-2">
                <Label>Work End Time</Label>
                <Input
                  type="time"
                  value={workEndTime}
                  onChange={(e) => setWorkEndTime(e.target.value)}
                  className="bg-muted/50"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Default Available Hours</Label>
              <Input
                type="number"
                min={categoryHoursMap[category].min}
                max={categoryHoursMap[category].max}
                value={defaultAvailableHours}
                onChange={(e) => setDefaultAvailableHours(Number(e.target.value))}
                className="bg-muted/50"
              />
              <p className="text-xs text-muted-foreground">
                Recommended: {categoryHoursMap[category].min}-{categoryHoursMap[category].max} hours
              </p>
            </div>
            <div className="space-y-2">
              <Label>Free Time (hours)</Label>
              <Input
                type="number"
                min={0}
                max={4}
                value={freeTimeHours}
                onChange={(e) => setFreeTimeHours(Number(e.target.value))}
                className="bg-muted/50"
              />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="subjects" className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label>Favorite Subjects</Label>
            <div className="flex gap-2">
              <Select value={newSubject} onValueChange={(v) => handleAddSubject('favorite', v)}>
                <SelectTrigger className="bg-muted/50">
                  <SelectValue placeholder="Add subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjectsList.filter(s => !favoriteSubjects.includes(s)).map((subject) => (
                    <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-wrap gap-2">
              {favoriteSubjects.map((subject) => (
                <Badge key={subject} variant="secondary" className="flex items-center gap-1">
                  {subject}
                  <X className="h-3 w-3 cursor-pointer" onClick={() => handleRemoveSubject('favorite', subject)} />
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Weak Subjects</Label>
            <Select onValueChange={(v) => handleAddSubject('weak', v)}>
              <SelectTrigger className="bg-muted/50">
                <SelectValue placeholder="Add subject" />
              </SelectTrigger>
              <SelectContent>
                {subjectsList.filter(s => !weakSubjects.includes(s)).map((subject) => (
                  <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex flex-wrap gap-2">
              {weakSubjects.map((subject) => (
                <Badge key={subject} variant="destructive" className="flex items-center gap-1">
                  {subject}
                  <X className="h-3 w-3 cursor-pointer" onClick={() => handleRemoveSubject('weak', subject)} />
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Priority Subjects (Complete First)</Label>
            <Select onValueChange={(v) => handleAddSubject('priority', v)}>
              <SelectTrigger className="bg-muted/50">
                <SelectValue placeholder="Add subject" />
              </SelectTrigger>
              <SelectContent>
                {subjectsList.filter(s => !prioritySubjects.includes(s)).map((subject) => (
                  <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex flex-wrap gap-2">
              {prioritySubjects.map((subject) => (
                <Badge key={subject} variant="default" className="flex items-center gap-1">
                  {subject}
                  <X className="h-3 w-3 cursor-pointer" onClick={() => handleRemoveSubject('priority', subject)} />
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Optional Subject</Label>
            <Input
              value={optionalSubject}
              onChange={(e) => setOptionalSubject(e.target.value)}
              placeholder="Enter optional subject if any"
              className="bg-muted/50"
            />
          </div>
        </TabsContent>
      </Tabs>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? 'Enrolling...' : 'Enroll Student'}
      </Button>
    </form>
  );
}
