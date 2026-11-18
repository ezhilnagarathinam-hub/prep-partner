import { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { 
  Plus, 
  FileText, 
  Upload, 
  MoreVertical, 
  Users, 
  Key, 
  BarChart3, 
  ClipboardEdit,
  Copy,
  Trash2,
  Clock,
  CheckCircle,
  BookOpen,
  PenTool,
  Library
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { CreateTestForm } from '@/components/test/CreateTestForm';
import { TestAssignmentForm } from '@/components/test/TestAssignmentForm';
import { TestResultEntry } from '@/components/test/TestResultEntry';
import { TestAnalysisReport } from '@/components/test/TestAnalysisReport';
import { PDFUploadDialog } from '@/components/test/PDFUploadDialog';
import { QuestionBankView } from '@/components/test/QuestionBankView';
import { Test } from '@/types';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export default function TestPlatform() {
  const { user } = useAuth();
  const { tests, testAssignments, testAttempts, releaseAnswerKey, sendAnswerKeyToAssignment, removeTest } = useAppStore();
  const { toast } = useToast();
  
  const [testMode, setTestMode] = useState<'prelims' | 'mains'>('prelims');
  const [activeTab, setActiveTab] = useState<'tests' | 'question-bank'>('tests');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedTest, setSelectedTest] = useState<Test | null>(null);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [resultDialogOpen, setResultDialogOpen] = useState(false);
  const [analysisDialogOpen, setAnalysisDialogOpen] = useState(false);
  const [pdfUploadOpen, setPdfUploadOpen] = useState(false);
  const [questionBankOpen, setQuestionBankOpen] = useState(false);

  const handleReleaseAnswerKey = (testId: string) => {
    releaseAnswerKey(testId);
    toast({ title: 'Success', description: 'Answer key released for this test' });
  };

  const handleSendAnswerKey = (assignmentId: string) => {
    sendAnswerKeyToAssignment(assignmentId);
    toast({ title: 'Success', description: 'Answer key sent to assigned students' });
  };

  const handleCopyTest = (test: Test) => {
    const testText = `📝 ${test.title}\n` +
      `Duration: ${test.duration} min | Total Marks: ${test.totalMarks}\n\n` +
      test.questions.map((q, i) => 
        `Q${i + 1}. ${q.questionText}\n` +
        q.options.map((opt, j) => `   ${String.fromCharCode(65 + j)}) ${opt}`).join('\n')
      ).join('\n\n');
    
    navigator.clipboard.writeText(testText);
    toast({ title: 'Copied', description: 'Test questions copied to clipboard for WhatsApp' });
  };

  const handleCopyAnswerKey = (test: Test) => {
    const answerText = `🔑 Answer Key: ${test.title}\n\n` +
      test.questions.map((q, i) => 
        `Q${i + 1}: ${String.fromCharCode(65 + q.correctAnswer)}\n` +
        (q.explanation ? `   📖 ${q.explanation}` : '')
      ).join('\n\n');
    
    navigator.clipboard.writeText(answerText);
    toast({ title: 'Copied', description: 'Answer key copied to clipboard' });
  };

  const handleQuestionsExtracted = async (questions: any[], uploadType: string) => {
    try {
      // Save extracted questions to question_bank
      const questionsToInsert = questions.map(q => ({
        question_text: q.question_text || q.questionText,
        question_type: testMode === 'prelims' ? 'mcq' as const : 'descriptive' as const,
        options: q.options,
        correct_answer: q.correct_answer || q.correctAnswer,
        explanation: q.explanation,
        marks: q.marks || 1,
        source: 'pdf_upload',
        approval_status: 'pending' as const,
        created_by: user?.id,
      }));

      const { error } = await supabase
        .from('question_bank')
        .insert(questionsToInsert);

      if (error) throw error;

      toast({
        title: 'Questions Added',
        description: `${questions.length} questions added to Question Bank for review`
      });
    } catch (error: any) {
      console.error('Error saving questions:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to save questions',
        variant: 'destructive'
      });
    }
  };

  const getTestStats = (testId: string) => {
    const assignment = testAssignments.find(a => a.testId === testId);
    const attempts = testAttempts.filter(a => a.testId === testId);
    return {
      assigned: assignment?.studentIds.length || 0,
      attempted: attempts.length,
      avgScore: attempts.length > 0 
        ? Math.round(attempts.reduce((sum, a) => sum + (a.score / a.maxScore) * 100, 0) / attempts.length)
        : 0
    };
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold">Test Platform</h1>
            <p className="text-muted-foreground mt-1">Create, assign, and analyze tests for competitive exams</p>
          </div>
        </div>

        {/* Mode Selector - Prelims vs Mains */}
        <div className="flex items-center gap-4">
          <div className="flex bg-muted rounded-lg p-1">
            <Button
              variant={testMode === 'prelims' ? 'default' : 'ghost'}
              className="gap-2"
              onClick={() => setTestMode('prelims')}
            >
              <BookOpen className="h-4 w-4" />
              Prelims (MCQ)
            </Button>
            <Button
              variant={testMode === 'mains' ? 'default' : 'ghost'}
              className="gap-2"
              onClick={() => setTestMode('mains')}
            >
              <PenTool className="h-4 w-4" />
              Mains (Descriptive)
            </Button>
          </div>
          
          <div className="flex-1" />
          
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setPdfUploadOpen(true)}>
              <Upload className="h-4 w-4 mr-2" /> Upload PDF
            </Button>
            <Button variant="outline" onClick={() => setQuestionBankOpen(true)}>
              <Library className="h-4 w-4 mr-2" /> Question Bank
            </Button>
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" /> Create Test
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>
                    Create New {testMode === 'prelims' ? 'Prelims (MCQ)' : 'Mains (Descriptive)'} Test
                  </DialogTitle>
                </DialogHeader>
                <CreateTestForm onClose={() => setCreateDialogOpen(false)} />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'tests' | 'question-bank')}>
          <TabsList>
            <TabsTrigger value="tests">Tests</TabsTrigger>
            <TabsTrigger value="question-bank">Question Bank</TabsTrigger>
          </TabsList>

          <TabsContent value="tests">
            {/* Tests Sub-tabs */}
            <Tabs defaultValue="all" className="space-y-4">
              <TabsList>
                <TabsTrigger value="all">All Tests ({tests.length})</TabsTrigger>
                <TabsTrigger value="assigned">
                  Assigned ({testAssignments.length})
                </TabsTrigger>
                <TabsTrigger value="results">
                  With Results ({testAttempts.length > 0 ? new Set(testAttempts.map(a => a.testId)).size : 0})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="all" className="space-y-4">
                {tests.length === 0 ? (
                  <Card className="bg-card/50">
                    <CardContent className="py-12 text-center">
                      <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <h3 className="text-lg font-medium mb-2">No tests created yet</h3>
                      <p className="text-muted-foreground mb-4">
                        Create your first {testMode === 'prelims' ? 'MCQ' : 'descriptive'} test to get started
                      </p>
                      <div className="flex justify-center gap-2">
                        <Button variant="outline" onClick={() => setPdfUploadOpen(true)}>
                          <Upload className="h-4 w-4 mr-2" /> Upload PDF
                        </Button>
                        <Button onClick={() => setCreateDialogOpen(true)}>
                          <Plus className="h-4 w-4 mr-2" /> Create Test
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid gap-4">
                    {tests.map(test => {
                      const stats = getTestStats(test.id);
                      const assignment = testAssignments.find(a => a.testId === test.id);
                      
                      return (
                        <Card key={test.id} className="bg-card/50 hover:shadow-lg transition-shadow">
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <h3 className="font-semibold text-lg">{test.title}</h3>
                                  {test.answerKeyReleased && (
                                    <Badge variant="outline" className="text-xs">
                                      <Key className="h-3 w-3 mr-1" /> Key Released
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-sm text-muted-foreground mb-3">
                                  {test.description || 'No description'}
                                </p>
                                
                                <div className="flex items-center gap-4 text-sm">
                                  <span className="flex items-center gap-1">
                                    <FileText className="h-4 w-4 text-muted-foreground" />
                                    {test.questions.length} questions
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-4 w-4 text-muted-foreground" />
                                    {test.duration} min
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <CheckCircle className="h-4 w-4 text-muted-foreground" />
                                    {test.totalMarks} marks
                                  </span>
                                  <span className="text-muted-foreground">
                                    Created: {format(new Date(test.createdAt), 'MMM dd, yyyy')}
                                  </span>
                                </div>

                                {stats.assigned > 0 && (
                                  <div className="flex items-center gap-4 mt-2 pt-2 border-t text-sm">
                                    <span className="text-primary">
                                      <Users className="h-4 w-4 inline mr-1" />
                                      {stats.assigned} assigned
                                    </span>
                                    <span className="text-green-500">
                                      {stats.attempted} attempted
                                    </span>
                                    {stats.attempted > 0 && (
                                      <span className="text-blue-500">
                                        Avg: {stats.avgScore}%
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedTest(test);
                                    setAssignDialogOpen(true);
                                  }}
                                >
                                  <Users className="h-4 w-4 mr-1" /> Assign
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedTest(test);
                                    setResultDialogOpen(true);
                                  }}
                                >
                                  <ClipboardEdit className="h-4 w-4 mr-1" /> Enter Result
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedTest(test);
                                    setAnalysisDialogOpen(true);
                                  }}
                                >
                                  <BarChart3 className="h-4 w-4 mr-1" /> Analysis
                                </Button>
                                
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => handleCopyTest(test)}>
                                      <Copy className="h-4 w-4 mr-2" /> Copy to WhatsApp
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleCopyAnswerKey(test)}>
                                      <Key className="h-4 w-4 mr-2" /> Copy Answer Key
                                    </DropdownMenuItem>
                                    {!test.answerKeyReleased && (
                                      <DropdownMenuItem onClick={() => handleReleaseAnswerKey(test.id)}>
                                        <Key className="h-4 w-4 mr-2" /> Release Answer Key
                                      </DropdownMenuItem>
                                    )}
                                    {assignment && !assignment.answerKeySent && test.answerKeyReleased && (
                                      <DropdownMenuItem onClick={() => handleSendAnswerKey(assignment.id)}>
                                        <Users className="h-4 w-4 mr-2" /> Send Key to Students
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem 
                                      className="text-destructive"
                                      onClick={() => {
                                        removeTest(test.id);
                                        toast({ title: 'Deleted', description: 'Test removed' });
                                      }}
                                    >
                                      <Trash2 className="h-4 w-4 mr-2" /> Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="assigned">
                <div className="grid gap-4">
                  {testAssignments.map(assignment => {
                    const test = tests.find(t => t.id === assignment.testId);
                    if (!test) return null;
                    
                    return (
                      <Card key={assignment.id} className="bg-card/50">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="font-semibold">{test.title}</h3>
                              <p className="text-sm text-muted-foreground">
                                Assigned to {assignment.studentIds.length} students on {format(new Date(assignment.assignedAt), 'MMM dd, yyyy')}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              {assignment.answerKeySent ? (
                                <Badge variant="outline" className="text-green-500">Answer Key Sent</Badge>
                              ) : test.answerKeyReleased ? (
                                <Button size="sm" variant="outline" onClick={() => handleSendAnswerKey(assignment.id)}>
                                  Send Answer Key
                                </Button>
                              ) : (
                                <Badge variant="outline">Awaiting Key Release</Badge>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                  {testAssignments.length === 0 && (
                    <Card className="bg-card/50">
                      <CardContent className="py-8 text-center text-muted-foreground">
                        No tests assigned yet
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="results">
                <div className="grid gap-4">
                  {Array.from(new Set(testAttempts.map(a => a.testId))).map(testId => {
                    const test = tests.find(t => t.id === testId);
                    if (!test) return null;
                    const attempts = testAttempts.filter(a => a.testId === testId);
                    
                    return (
                      <Card key={testId} className="bg-card/50 cursor-pointer hover:shadow-lg transition-shadow"
                        onClick={() => {
                          setSelectedTest(test);
                          setAnalysisDialogOpen(true);
                        }}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="font-semibold">{test.title}</h3>
                              <p className="text-sm text-muted-foreground">
                                {attempts.length} attempt(s) • Avg: {Math.round(attempts.reduce((sum, a) => sum + (a.score / a.maxScore) * 100, 0) / attempts.length)}%
                              </p>
                            </div>
                            <Button variant="outline" size="sm">
                              <BarChart3 className="h-4 w-4 mr-1" /> View Analysis
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                  {testAttempts.length === 0 && (
                    <Card className="bg-card/50">
                      <CardContent className="py-8 text-center text-muted-foreground">
                        No test results recorded yet
                      </CardContent>
                    </Card>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </TabsContent>

          <TabsContent value="question-bank">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Library className="h-5 w-5" />
                  Question Bank - {testMode === 'prelims' ? 'MCQ Questions' : 'Descriptive Questions'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <QuestionBankView testMode={testMode} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* PDF Upload Dialog */}
        <PDFUploadDialog
          open={pdfUploadOpen}
          onOpenChange={setPdfUploadOpen}
          onQuestionsExtracted={handleQuestionsExtracted}
        />

        {/* Question Bank Full Dialog */}
        <Dialog open={questionBankOpen} onOpenChange={setQuestionBankOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Question Bank - {testMode === 'prelims' ? 'Prelims' : 'Mains'}</DialogTitle>
            </DialogHeader>
            <QuestionBankView testMode={testMode} />
          </DialogContent>
        </Dialog>

        {/* Assignment Dialog */}
        <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Assign Test to Students</DialogTitle>
            </DialogHeader>
            {selectedTest && (
              <TestAssignmentForm test={selectedTest} onClose={() => setAssignDialogOpen(false)} />
            )}
          </DialogContent>
        </Dialog>

        {/* Result Entry Dialog */}
        <Dialog open={resultDialogOpen} onOpenChange={setResultDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Enter Test Result</DialogTitle>
            </DialogHeader>
            {selectedTest && (
              <TestResultEntry test={selectedTest} onClose={() => setResultDialogOpen(false)} />
            )}
          </DialogContent>
        </Dialog>

        {/* Analysis Dialog */}
        <Dialog open={analysisDialogOpen} onOpenChange={setAnalysisDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
            <DialogTitle>Test Analysis Report</DialogTitle>
            </DialogHeader>
            {selectedTest && (
              <TestAnalysisReport test={selectedTest} />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}