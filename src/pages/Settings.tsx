import { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { toast } from 'sonner';
import { useAppStore } from '@/stores/appStore';
import { Plus, Trash2, BookOpen, GraduationCap } from 'lucide-react';

export default function Settings() {
  const { exams, addExam, removeExam, addSubject, removeSubject, addTopic, removeTopic, addMicroTopic, removeMicroTopic } = useAppStore();
  
  const [newExamName, setNewExamName] = useState('');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newTopicName, setNewTopicName] = useState('');
  const [newMicroTopicName, setNewMicroTopicName] = useState('');
  const [selectedExam, setSelectedExam] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedTopic, setSelectedTopic] = useState<string>('');

  const handleAddExam = () => {
    if (!newExamName.trim()) return;
    addExam({
      id: crypto.randomUUID(),
      name: newExamName,
      subjects: []
    });
    setNewExamName('');
    toast.success('Exam added');
  };

  const handleAddSubject = (examId: string) => {
    if (!newSubjectName.trim()) return;
    addSubject(examId, {
      id: crypto.randomUUID(),
      name: newSubjectName,
      examId,
      topics: []
    });
    setNewSubjectName('');
    toast.success('Subject added');
  };

  const handleAddTopic = (examId: string, subjectId: string) => {
    if (!newTopicName.trim()) return;
    addTopic(examId, subjectId, {
      id: crypto.randomUUID(),
      name: newTopicName,
      subjectId,
      microTopics: []
    });
    setNewTopicName('');
    toast.success('Topic added');
  };

  const handleAddMicroTopic = (examId: string, subjectId: string, topicId: string) => {
    if (!newMicroTopicName.trim()) return;
    addMicroTopic(examId, subjectId, topicId, {
      id: crypto.randomUUID(),
      name: newMicroTopicName,
      topicId
    });
    setNewMicroTopicName('');
    toast.success('Micro topic added');
  };

  return (
    <MainLayout>
      <div className="max-w-4xl space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Settings</h1>
          <p className="mt-1 text-muted-foreground">
            Manage exams, subjects, topics and platform preferences.
          </p>
        </div>

        <Tabs defaultValue="exams" className="space-y-6">
          <TabsList>
            <TabsTrigger value="exams">Exams & Syllabus</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
          </TabsList>

          <TabsContent value="exams" className="space-y-6">
            {/* Add New Exam */}
            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="font-semibold text-foreground flex items-center gap-2">
                <GraduationCap className="h-5 w-5" />
                Exam Configuration
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Add exams, subjects, topics, and micro-topics. Students will inherit syllabus based on their exam.
              </p>
              <Separator className="my-4" />
              
              <div className="flex gap-2 mb-6">
                <Input
                  placeholder="New exam name (e.g., UPSC, SSC)"
                  value={newExamName}
                  onChange={(e) => setNewExamName(e.target.value)}
                  className="bg-muted/50"
                />
                <Button onClick={handleAddExam}>
                  <Plus className="h-4 w-4 mr-1" />
                  Add Exam
                </Button>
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
                      {/* Add Subject */}
                      <div className="flex gap-2">
                        <Input
                          placeholder="Add subject"
                          value={selectedExam === exam.id ? newSubjectName : ''}
                          onChange={(e) => { setSelectedExam(exam.id); setNewSubjectName(e.target.value); }}
                          className="bg-muted/50"
                        />
                        <Button size="sm" onClick={() => handleAddSubject(exam.id)}>
                          <Plus className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => removeExam(exam.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      {/* Subjects List */}
                      {exam.subjects.map((subject) => (
                        <div key={subject.id} className="ml-4 border-l-2 border-primary/30 pl-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-sm flex items-center gap-2">
                              <BookOpen className="h-4 w-4 text-primary" />
                              {subject.name}
                            </span>
                            <Button size="sm" variant="ghost" onClick={() => removeSubject(exam.id, subject.id)}>
                              <Trash2 className="h-3 w-3 text-destructive" />
                            </Button>
                          </div>
                          
                          {/* Add Topic */}
                          <div className="flex gap-2">
                            <Input
                              placeholder="Add topic"
                              value={selectedSubject === subject.id ? newTopicName : ''}
                              onChange={(e) => { setSelectedSubject(subject.id); setNewTopicName(e.target.value); }}
                              className="bg-muted/50 h-8 text-sm"
                            />
                            <Button size="sm" variant="outline" onClick={() => handleAddTopic(exam.id, subject.id)}>
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>

                          {/* Topics */}
                          {subject.topics.map((topic) => (
                            <div key={topic.id} className="ml-4 space-y-1">
                              <div className="flex items-center justify-between text-sm">
                                <span>{topic.name}</span>
                                <Button size="sm" variant="ghost" className="h-6" onClick={() => removeTopic(exam.id, subject.id, topic.id)}>
                                  <Trash2 className="h-3 w-3 text-destructive" />
                                </Button>
                              </div>
                              
                              {/* Add Micro Topic */}
                              <div className="flex gap-2">
                                <Input
                                  placeholder="Add micro-topic"
                                  value={selectedTopic === topic.id ? newMicroTopicName : ''}
                                  onChange={(e) => { setSelectedTopic(topic.id); setNewMicroTopicName(e.target.value); }}
                                  className="bg-muted/50 h-7 text-xs"
                                />
                                <Button size="sm" variant="outline" className="h-7" onClick={() => handleAddMicroTopic(exam.id, subject.id, topic.id)}>
                                  <Plus className="h-3 w-3" />
                                </Button>
                              </div>
                              
                              {/* Micro Topics */}
                              <div className="flex flex-wrap gap-1 ml-2">
                                {topic.microTopics.map((mt) => (
                                  <span key={mt.id} className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs">
                                    {mt.name}
                                    <button onClick={() => removeMicroTopic(exam.id, subject.id, topic.id, mt.id)}>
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
          </TabsContent>

          <TabsContent value="profile">
            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="font-semibold text-foreground">Profile Settings</h2>
              <Separator className="my-4" />
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input placeholder="Enter your name" className="bg-muted/50" />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input type="email" placeholder="Enter your email" className="bg-muted/50" />
                  </div>
                </div>
                <Button onClick={() => toast.success('Profile updated')}>Save Changes</Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="notifications">
            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="font-semibold text-foreground">Notifications</h2>
              <Separator className="my-4" />
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">Email Notifications</p>
                    <p className="text-sm text-muted-foreground">Receive email updates about student progress.</p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">Task Reminders</p>
                    <p className="text-sm text-muted-foreground">Get notified about upcoming deadlines.</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
