import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/appStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { X, Check, Edit2, Loader2, BookOpen } from 'lucide-react';

interface EnrollmentFormProps {
  onSuccess?: () => void;
}

type FormStep = 'student-type' | 'fill' | 'syllabus' | 'confirm';

export function EnrollmentForm({ onSuccess }: EnrollmentFormProps) {
  const { user } = useAuth();
  const { formFields, exams, initializeSyllabusForStudent, addStudent } = useAppStore();
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [step, setStep] = useState<FormStep>('student-type');
  const [isOldStudent, setIsOldStudent] = useState(false);
  // Track completed portions for old students: { subjectId: { topicId: { microTopicId: boolean } } }
  const [completedPortions, setCompletedPortions] = useState<Record<string, Record<string, Record<string, boolean>>>>({});
  
  // Enhanced student fields
  const [category, setCategory] = useState<'full-time' | 'coaching' | 'working-professional'>('full-time');
  const [examId, setExamId] = useState<string>(''); // primary exam
  const [examIds, setExamIds] = useState<string[]>([]); // all selected exams (multi)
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
  const [dob, setDob] = useState('');
  const [birthdayMessage, setBirthdayMessage] = useState('');

  const selectedExam = exams.find(e => e.id === examId);
  const selectedExams = exams.filter(e => examIds.includes(e.id));
  // Union of subject names across selected exams (case-insensitive dedup)
  const subjectsList = Array.from(new Set(
    selectedExams.flatMap(e => e.subjects.map(s => s.name))
  ));

  const toggleExam = (id: string) => {
    setExamIds(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      // Keep primary examId in sync with first selected
      if (!next.includes(examId)) setExamId(next[0] || '');
      else if (!examId && next.length > 0) setExamId(next[0]);
      return next;
    });
  };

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

  const toggleSubjectCompletion = (subjectId: string) => {
    const exam = selectedExam;
    if (!exam) return;
    const subject = exam.subjects.find(s => s.id === subjectId);
    if (!subject) return;
    
    const isAllCompleted = subject.topics.every(t => 
      t.microTopics.length === 0 
        ? completedPortions[subjectId]?.[t.id]?.['_topic'] 
        : t.microTopics.every(mt => completedPortions[subjectId]?.[t.id]?.[mt.id])
    );

    const newPortions = { ...completedPortions };
    if (!newPortions[subjectId]) newPortions[subjectId] = {};
    
    subject.topics.forEach(t => {
      if (!newPortions[subjectId][t.id]) newPortions[subjectId][t.id] = {};
      if (t.microTopics.length === 0) {
        newPortions[subjectId][t.id]['_topic'] = !isAllCompleted;
      } else {
        t.microTopics.forEach(mt => {
          newPortions[subjectId][t.id][mt.id] = !isAllCompleted;
        });
      }
    });
    setCompletedPortions(newPortions);
  };

  const toggleMicroTopicCompletion = (subjectId: string, topicId: string, microTopicId: string) => {
    const newPortions = { ...completedPortions };
    if (!newPortions[subjectId]) newPortions[subjectId] = {};
    if (!newPortions[subjectId][topicId]) newPortions[subjectId][topicId] = {};
    newPortions[subjectId][topicId][microTopicId] = !newPortions[subjectId][topicId][microTopicId];
    setCompletedPortions(newPortions);
  };

  const validateAndShowConfirmation = () => {
    const missingFields = formFields
      .filter((field) => field.required && !formData[field.id])
      .map((field) => field.label);

    if (missingFields.length > 0) {
      toast.error(`Please fill in: ${missingFields.join(', ')}`);
      return;
    }

    if (examIds.length === 0) {
      toast.error('Please select at least one exam');
      return;
    }

    if (isOldStudent) {
      setStep('syllabus');
    } else {
      setStep('confirm');
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      toast.error('You must be logged in to enroll students');
      return;
    }

    setIsSubmitting(true);

    try {
      // Compute syllabus completion % for old students (carry-forward)
      let syllabusCompletionPercentage = 0;
      if (isOldStudent && selectedExams.length > 0) {
        let total = 0;
        let done = 0;
        selectedExams.forEach((ex: any) => ex.subjects.forEach((subject: any) => {
          subject.topics.forEach((topic: any) => {
            if (topic.microTopics.length === 0) {
              total += 1;
              if (completedPortions[subject.id]?.[topic.id]?.['_topic']) done += 1;
            } else {
              topic.microTopics.forEach((mt: any) => {
                total += 1;
                if (completedPortions[subject.id]?.[topic.id]?.[mt.id]) done += 1;
              });
            }
          });
        }));
        syllabusCompletionPercentage = total > 0 ? Math.round((done / total) * 100) : 0;
      }

      const enrichedFormData: any = {
        ...formData,
        syllabusCompletionPercentage,
        isOldStudent,
        examIds,
      };

      // Insert student into Supabase
      const { data: newStudent, error } = await supabase
        .from('students')
        .insert({
          user_id: user.id,
          name: formData['1'] || 'Unknown',
          email: formData['2'] || null,
          phone: formData['3'] || null,
          status: 'active',
          category,
          exam_id: examId || examIds[0] || null,
          exam_ids: examIds,
          potential_level: potentialLevel,
          default_available_hours: defaultAvailableHours,
          wake_up_time: wakeUpTime,
          sleep_time: sleepTime,
          work_start_time: category === 'working-professional' ? workStartTime : null,
          work_end_time: category === 'working-professional' ? workEndTime : null,
          free_time_hours: freeTimeHours,
          favorite_subjects: favoriteSubjects,
          weak_subjects: weakSubjects,
          priority_subjects: prioritySubjects,
          optional_subject: optionalSubject || null,
          form_data: enrichedFormData,
          is_old_student: isOldStudent,
          dob: dob || null,
          birthday_message: birthdayMessage || null,
        } as any)
        .select()
        .single();

      if (error) {
        console.error('Error enrolling student:', error);
        toast.error('Failed to enroll student: ' + error.message);
        setIsSubmitting(false);
        return;
      }

      // Also add to local store for immediate UI update
      addStudent({
        id: newStudent.id,
        name: formData['1'] || 'Unknown',
        email: formData['2'] || '',
        phone: formData['3'] || '',
        enrollmentDate: new Date().toISOString(),
        status: 'active',
        formData: enrichedFormData,
        category,
        examId,
        potentialLevel,
        defaultAvailableHours,
        wakeUpTime,
        sleepTime,
        workStartTime: category === 'working-professional' ? workStartTime : undefined,
        workEndTime: category === 'working-professional' ? workEndTime : undefined,
        freeTimeHours,
        materials: {},
        favoriteSubjects,
        weakSubjects,
        prioritySubjects,
        optionalSubject: optionalSubject || undefined,
        timeSlots: [],
      });

      // Initialize syllabus
      examIds.forEach(eid => initializeSyllabusForStudent(newStudent.id, eid));

      // Save completed portions for old students to Supabase
      if (isOldStudent && selectedExams.length > 0) {
        const syllabusRows: any[] = [];
        selectedExams.forEach(ex => ex.subjects.forEach(subject => {
          subject.topics.forEach(topic => {
            if (topic.microTopics.length === 0) {
              const isCompleted = completedPortions[subject.id]?.[topic.id]?.['_topic'] || false;
              syllabusRows.push({
                student_id: newStudent.id,
                user_id: user.id,
                exam_id: ex.id,
                subject_id: subject.id,
                subject_name: subject.name,
                topic_id: topic.id,
                topic_name: topic.name,
                is_completed: isCompleted,
                completed_at: isCompleted ? new Date().toISOString() : null,
              });
            } else {
              topic.microTopics.forEach(mt => {
                const isCompleted = completedPortions[subject.id]?.[topic.id]?.[mt.id] || false;
                syllabusRows.push({
                  student_id: newStudent.id,
                  user_id: user.id,
                  exam_id: ex.id,
                  subject_id: subject.id,
                  subject_name: subject.name,
                  topic_id: topic.id,
                  topic_name: topic.name,
                  micro_topic_id: mt.id,
                  micro_topic_name: mt.name,
                  is_completed: isCompleted,
                  completed_at: isCompleted ? new Date().toISOString() : null,
                });
              });
            }
          });
        }));

        if (syllabusRows.length > 0) {
          await supabase.from('student_syllabus_progress').insert(syllabusRows);
        }
      }

      toast.success('Student enrolled successfully!');
      onSuccess?.();
    } catch (err) {
      console.error('Error:', err);
      toast.error('An error occurred while enrolling the student');
    }

    setIsSubmitting(false);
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

  const categoryLabels = {
    'full-time': 'Full-time Aspirant',
    'coaching': 'Coaching Goer',
    'working-professional': 'Working Professional',
  };

  // Student Type Selection Step
  if (step === 'student-type') {
    return (
      <div className="space-y-6 py-4">
        <div className="text-center">
          <h3 className="font-semibold text-lg text-foreground">Student Type</h3>
          <p className="text-sm text-muted-foreground mt-1">Is this a new student or a continuing student?</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => { setIsOldStudent(false); setStep('fill'); }}
            className="flex flex-col items-center gap-3 rounded-xl border-2 border-border p-6 hover:border-primary transition-colors"
          >
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-2xl">🆕</span>
            </div>
            <span className="font-medium text-foreground">New Student</span>
            <span className="text-xs text-muted-foreground text-center">Starting fresh preparation</span>
          </button>
          <button
            type="button"
            onClick={() => { setIsOldStudent(true); setStep('fill'); }}
            className="flex flex-col items-center gap-3 rounded-xl border-2 border-border p-6 hover:border-primary transition-colors"
          >
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-2xl">🔄</span>
            </div>
            <span className="font-medium text-foreground">Old Student</span>
            <span className="text-xs text-muted-foreground text-center">Continuing / has completed portions</span>
          </button>
        </div>
      </div>
    );
  }

  // Syllabus Completion Step (for old students)
  if (step === 'syllabus') {
    return (
      <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-lg">Mark Completed Portions</h3>
          <Button variant="ghost" size="sm" onClick={() => setStep('fill')}>
            <Edit2 className="h-4 w-4 mr-1" />Back
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Check the subjects/topics already completed. Remaining topics will be assigned.
        </p>

        {selectedExams.length > 0 ? (
          <Accordion type="multiple" className="space-y-2">
            {selectedExams.flatMap(ex => ex.subjects.map(subject => ({ ...subject, _examName: ex.name }))).map((subject: any) => {
              const allMTs = subject.topics.flatMap(t => 
                t.microTopics.length === 0 
                  ? [{ sId: subject.id, tId: t.id, mtId: '_topic' }]
                  : t.microTopics.map(mt => ({ sId: subject.id, tId: t.id, mtId: mt.id }))
              );
              const completedCount = allMTs.filter(x => completedPortions[x.sId]?.[x.tId]?.[x.mtId]).length;
              const isAllDone = allMTs.length > 0 && completedCount === allMTs.length;

              return (
                <AccordionItem key={subject.id} value={subject.id} className="border border-border rounded-lg px-4">
                  <AccordionTrigger className="hover:no-underline">
                    <div className="flex items-center gap-3 w-full pr-4">
                      <Checkbox
                        checked={isAllDone}
                        onCheckedChange={() => toggleSubjectCompletion(subject.id)}
                        onClick={(e) => e.stopPropagation()}
                      />
                      <BookOpen className="h-4 w-4 text-primary" />
                      <span className="font-medium flex-1 text-left">
                        {subject.name}
                        {examIds.length > 1 && <span className="ml-2 text-xs text-muted-foreground">({subject._examName})</span>}
                      </span>
                      <span className="text-xs text-muted-foreground">{completedCount}/{allMTs.length}</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="space-y-2 pb-4 pl-8">
                    {subject.topics.map((topic) => (
                      <div key={topic.id} className="space-y-1">
                        <div className="font-medium text-sm text-foreground">{topic.name}</div>
                        {topic.microTopics.length === 0 ? (
                          <div className="flex items-center gap-2 ml-2">
                            <Checkbox
                              checked={completedPortions[subject.id]?.[topic.id]?.['_topic'] || false}
                              onCheckedChange={() => toggleMicroTopicCompletion(subject.id, topic.id, '_topic')}
                            />
                            <span className="text-sm text-muted-foreground">Mark as completed</span>
                          </div>
                        ) : (
                          <div className="space-y-1 ml-2">
                            {topic.microTopics.map((mt) => (
                              <div key={mt.id} className="flex items-center gap-2">
                                <Checkbox
                                  checked={completedPortions[subject.id]?.[topic.id]?.[mt.id] || false}
                                  onCheckedChange={() => toggleMicroTopicCompletion(subject.id, topic.id, mt.id)}
                                />
                                <span className="text-sm">{mt.name}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        ) : (
          <p className="text-sm text-muted-foreground">No exam selected</p>
        )}

        <div className="flex gap-3 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setStep('fill')}>Back</Button>
          <Button className="flex-1" onClick={() => setStep('confirm')}>
            Continue to Confirm
          </Button>
        </div>
      </div>
    );
  }

  // Confirmation Step
  if (step === 'confirm') {
    return (
      <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-lg">Confirm Student Details</h3>
          <Button variant="ghost" size="sm" onClick={() => setStep('fill')}>
            <Edit2 className="h-4 w-4 mr-1" />
            Edit
          </Button>
        </div>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {formFields.map((field) => (
              <div key={field.id} className="flex justify-between">
                <span className="text-muted-foreground">{field.label}:</span>
                <span className="font-medium">{formData[field.id] || '-'}</span>
              </div>
            ))}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Exams:</span>
              <span className="font-medium text-right">{selectedExams.map(e => e.name).join(', ') || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Category:</span>
              <span className="font-medium">{categoryLabels[category]}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Potential Level:</span>
              <Badge variant="secondary" className="capitalize">{potentialLevel}</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Schedule</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Wake Up:</span>
              <span className="font-medium">{wakeUpTime}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Sleep:</span>
              <span className="font-medium">{sleepTime}</span>
            </div>
            {category === 'working-professional' && (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Work Start:</span>
                  <span className="font-medium">{workStartTime}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Work End:</span>
                  <span className="font-medium">{workEndTime}</span>
                </div>
              </>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Available Hours:</span>
              <span className="font-medium">{defaultAvailableHours} hrs/day</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Free Time:</span>
              <span className="font-medium">{freeTimeHours} hrs</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Subjects</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {favoriteSubjects.length > 0 && (
              <div>
                <span className="text-xs text-muted-foreground">Favorite:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {favoriteSubjects.map(s => (
                    <Badge key={s} variant="secondary">{s}</Badge>
                  ))}
                </div>
              </div>
            )}
            {weakSubjects.length > 0 && (
              <div>
                <span className="text-xs text-muted-foreground">Weak:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {weakSubjects.map(s => (
                    <Badge key={s} variant="destructive">{s}</Badge>
                  ))}
                </div>
              </div>
            )}
            {prioritySubjects.length > 0 && (
              <div>
                <span className="text-xs text-muted-foreground">Priority:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {prioritySubjects.map(s => (
                    <Badge key={s}>{s}</Badge>
                  ))}
                </div>
              </div>
            )}
            {optionalSubject && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Optional:</span>
                <span>{optionalSubject}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex gap-3 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => setStep('fill')}>
            <Edit2 className="h-4 w-4 mr-2" />
            Edit Details
          </Button>
          <Button className="flex-1" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Enrolling...
              </>
            ) : (
              <>
                <Check className="h-4 w-4 mr-2" />
                Confirm & Enroll
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); validateAndShowConfirmation(); }} className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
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
            <Label>Exams * <span className="text-xs text-muted-foreground">(select one or more)</span></Label>
            <div className="grid grid-cols-2 gap-2 rounded-md border border-border bg-muted/30 p-3">
              {exams.map((exam) => (
                <label key={exam.id} className="flex items-center gap-2 cursor-pointer text-sm">
                  <Checkbox
                    checked={examIds.includes(exam.id)}
                    onCheckedChange={() => toggleExam(exam.id)}
                  />
                  <span>{exam.name}</span>
                </label>
              ))}
              {exams.length === 0 && (
                <p className="text-xs text-muted-foreground col-span-2">No exams configured yet.</p>
              )}
            </div>
            {examIds.length > 1 && (
              <p className="text-xs text-muted-foreground">
                Primary: <span className="font-medium">{exams.find(e => e.id === examId)?.name}</span>. Syllabus and tasks will span all selected exams.
              </p>
            )}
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

          <div className="space-y-2">
            <Label>Date of Birth (for birthday wishes)</Label>
            <Input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="bg-muted/50" />
          </div>

          <div className="space-y-2">
            <Label>Custom Birthday Message (optional)</Label>
            <Textarea
              value={birthdayMessage}
              onChange={(e) => setBirthdayMessage(e.target.value)}
              placeholder="Default: 'Wishing you a very Happy Birthday! 🎂'"
              className="bg-muted/50"
              rows={2}
            />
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

      <Button type="submit" className="w-full">
        Review & Confirm
      </Button>
    </form>
  );
}
