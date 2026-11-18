import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  Edit, 
  Trash2, 
  Sparkles,
  Search,
  Filter,
  Plus,
  AlertTriangle,
  Copy
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { QuestionEditDialog } from './QuestionEditDialog';
import { useRoles } from '@/hooks/useRoles';

interface QuestionBankItem {
  id: string;
  question_text: string;
  question_text_secondary?: string;
  question_type: 'mcq' | 'descriptive';
  options?: { text: string; text_secondary?: string; is_correct: boolean }[];
  correct_answer?: string;
  explanation?: string;
  marks: number;
  difficulty?: string;
  topic?: string;
  micro_topic?: string;
  subject_id?: string;
  exam_id?: string;
  approval_status: 'pending' | 'approved' | 'rejected';
  source?: string;
  created_at: string;
}

interface QuestionBankViewProps {
  testMode: 'prelims' | 'mains';
  onSelectQuestions?: (questionIds: string[]) => void;
  selectionMode?: boolean;
}

export function QuestionBankView({ testMode, onSelectQuestions, selectionMode = false }: QuestionBankViewProps) {
  const { toast } = useToast();
  const { isAdmin, isExamEditor } = useRoles();
  const canManageQuestions = isAdmin || isExamEditor;
  const [questions, setQuestions] = useState<QuestionBankItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTopic, setFilterTopic] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [selectedQuestions, setSelectedQuestions] = useState<Set<string>>(new Set());
  const [editingQuestion, setEditingQuestion] = useState<QuestionBankItem | null>(null);
  const [suggestingTopic, setSuggestingTopic] = useState<string | null>(null);
  const [showDuplicates, setShowDuplicates] = useState(false);

  useEffect(() => {
    fetchQuestions();
  }, [testMode]);

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('question_bank')
        .select('*')
        .eq('question_type', testMode === 'prelims' ? 'mcq' : 'descriptive')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Transform the data to match our interface
      const transformedData = (data || []).map(item => ({
        ...item,
        question_type: item.question_type as 'mcq' | 'descriptive',
        approval_status: item.approval_status as 'pending' | 'approved' | 'rejected',
        options: item.options as { text: string; text_secondary?: string; is_correct: boolean }[] | undefined
      }));
      
      setQuestions(transformedData);
    } catch (error: any) {
      console.error('Error fetching questions:', error);
      toast({
        title: 'Error',
        description: 'Failed to load questions',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      const { error } = await supabase
        .from('question_bank')
        .update({ 
          approval_status: 'approved',
          approved_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) throw error;
      
      setQuestions(prev => prev.map(q => 
        q.id === id ? { ...q, approval_status: 'approved' as const } : q
      ));
      
      toast({ title: 'Approved', description: 'Question approved and added to bank' });
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleReject = async (id: string, reason?: string) => {
    try {
      const { error } = await supabase
        .from('question_bank')
        .update({ 
          approval_status: 'rejected',
          rejection_reason: reason
        })
        .eq('id', id);

      if (error) throw error;
      
      setQuestions(prev => prev.map(q => 
        q.id === id ? { ...q, approval_status: 'rejected' as const } : q
      ));
      
      toast({ title: 'Rejected', description: 'Question marked as rejected' });
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('question_bank')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      setQuestions(prev => prev.filter(q => q.id !== id));
      toast({ title: 'Deleted', description: 'Question removed from bank' });
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleSuggestTopic = async (question: QuestionBankItem) => {
    setSuggestingTopic(question.id);
    try {
      const { data, error } = await supabase.functions.invoke('suggest-topic', {
        body: {
          questionText: question.question_text,
          examType: question.exam_id
        }
      });

      if (error) throw error;
      
      if (data.success && data.suggestion) {
        // Update question with suggested topic
        const { error: updateError } = await supabase
          .from('question_bank')
          .update({
            topic: data.suggestion.topic,
            micro_topic: data.suggestion.micro_topic,
            difficulty: data.suggestion.difficulty,
            subject_id: data.suggestion.subject
          })
          .eq('id', question.id);

        if (updateError) throw updateError;

        setQuestions(prev => prev.map(q => 
          q.id === question.id 
            ? { 
                ...q, 
                topic: data.suggestion.topic,
                micro_topic: data.suggestion.micro_topic,
                difficulty: data.suggestion.difficulty,
                subject_id: data.suggestion.subject
              } 
            : q
        ));

        toast({
          title: 'Topic Suggested',
          description: `Subject: ${data.suggestion.subject}, Topic: ${data.suggestion.topic}`
        });
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setSuggestingTopic(null);
    }
  };

  const toggleQuestionSelection = (id: string) => {
    const newSelection = new Set(selectedQuestions);
    if (newSelection.has(id)) {
      newSelection.delete(id);
    } else {
      newSelection.add(id);
    }
    setSelectedQuestions(newSelection);
    onSelectQuestions?.(Array.from(newSelection));
  };

  const filteredQuestions = questions.filter(q => {
    const matchesSearch = q.question_text.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTopic = !filterTopic || q.topic?.toLowerCase().includes(filterTopic.toLowerCase());
    const matchesSubject = !filterSubject || q.subject_id?.toLowerCase().includes(filterSubject.toLowerCase());
    return matchesSearch && matchesTopic && matchesSubject;
  });

  // Detect duplicates based on question text similarity
  const getDuplicateGroups = () => {
    const groups: Map<string, QuestionBankItem[]> = new Map();
    filteredQuestions.forEach(q => {
      // Normalize text for comparison
      const normalized = q.question_text.replace(/\s+/g, ' ').trim().toLowerCase().substring(0, 100);
      if (!groups.has(normalized)) {
        groups.set(normalized, []);
      }
      groups.get(normalized)!.push(q);
    });
    return Array.from(groups.entries()).filter(([_, items]) => items.length > 1);
  };

  const duplicateGroups = getDuplicateGroups();

  const pendingQuestions = filteredQuestions.filter(q => q.approval_status === 'pending');
  const approvedQuestions = filteredQuestions.filter(q => q.approval_status === 'approved');
  const rejectedQuestions = filteredQuestions.filter(q => q.approval_status === 'rejected');

  const QuestionCard = ({ question }: { question: QuestionBankItem }) => (
    <Card className="mb-3">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {selectionMode && question.approval_status === 'approved' && (
            <Checkbox
              checked={selectedQuestions.has(question.id)}
              onCheckedChange={() => toggleQuestionSelection(question.id)}
              className="mt-1"
            />
          )}
          <div className="flex-1">
            <div className="flex items-start justify-between mb-2">
              <p className="font-medium">{question.question_text}</p>
              <div className="flex items-center gap-1">
                <Badge variant={
                  question.approval_status === 'approved' ? 'default' :
                  question.approval_status === 'rejected' ? 'destructive' : 'secondary'
                }>
                  {question.approval_status}
                </Badge>
                <Badge variant="outline">{question.marks} marks</Badge>
                {question.difficulty && (
                  <Badge variant="outline">{question.difficulty}</Badge>
                )}
              </div>
            </div>
            
            {question.question_type === 'mcq' && question.options && (
              <div className="grid grid-cols-2 gap-2 mb-2">
                {question.options.map((opt, idx) => (
                  <div 
                    key={idx}
                    className={`text-sm p-2 rounded ${
                      opt.is_correct ? 'bg-green-100 dark:bg-green-900/30' : 'bg-muted'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}) {opt.text}
                  </div>
                ))}
              </div>
            )}

            {question.question_type === 'descriptive' && question.correct_answer && (
              <div className="text-sm bg-muted p-2 rounded mb-2">
                <strong>Model Answer:</strong> {question.correct_answer.substring(0, 200)}...
              </div>
            )}

            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
              {question.topic && <span>Topic: {question.topic}</span>}
              {question.micro_topic && <span>• {question.micro_topic}</span>}
              {question.source && <span>• Source: {question.source}</span>}
            </div>

            <div className="flex items-center gap-2">
              {canManageQuestions && question.approval_status === 'pending' && (
                <>
                  <Button size="sm" variant="default" onClick={() => handleApprove(question.id)}>
                    <CheckCircle className="h-3 w-3 mr-1" /> Approve
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => handleReject(question.id)}>
                    <XCircle className="h-3 w-3 mr-1" /> Reject
                  </Button>
                </>
              )}
              {canManageQuestions && !question.topic && (
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => handleSuggestTopic(question)}
                  disabled={suggestingTopic === question.id}
                >
                  <Sparkles className="h-3 w-3 mr-1" />
                  {suggestingTopic === question.id ? 'Suggesting...' : 'Suggest Topic'}
                </Button>
              )}
              {canManageQuestions && (
                <>
                  <Button size="sm" variant="ghost" onClick={() => setEditingQuestion(question)}>
                    <Edit className="h-3 w-3" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(question.id)}>
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search questions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Input
          placeholder="Filter by topic"
          value={filterTopic}
          onChange={(e) => setFilterTopic(e.target.value)}
          className="w-48"
        />
        <Input
          placeholder="Filter by subject"
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className="w-48"
        />
      </div>

      {selectionMode && selectedQuestions.size > 0 && (
        <div className="bg-primary/10 p-3 rounded-lg flex items-center justify-between">
          <span>{selectedQuestions.size} questions selected</span>
          <Button size="sm" onClick={() => {
            setSelectedQuestions(new Set());
            onSelectQuestions?.([]);
          }}>
            Clear Selection
          </Button>
        </div>
      )}

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">
            <Clock className="h-4 w-4 mr-1" />
            Pending ({pendingQuestions.length})
          </TabsTrigger>
          <TabsTrigger value="approved">
            <CheckCircle className="h-4 w-4 mr-1" />
            Approved ({approvedQuestions.length})
          </TabsTrigger>
          <TabsTrigger value="rejected">
            <XCircle className="h-4 w-4 mr-1" />
            Rejected ({rejectedQuestions.length})
          </TabsTrigger>
          {duplicateGroups.length > 0 && (
            <TabsTrigger value="duplicates">
              <Copy className="h-4 w-4 mr-1" />
              Duplicates ({duplicateGroups.length})
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="pending">
          <ScrollArea className="h-[500px]">
            {pendingQuestions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No pending questions for review
              </div>
            ) : (
              pendingQuestions.map(q => <QuestionCard key={q.id} question={q} />)
            )}
          </ScrollArea>
        </TabsContent>

        <TabsContent value="approved">
          <ScrollArea className="h-[500px]">
            {approvedQuestions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No approved questions yet
              </div>
            ) : (
              approvedQuestions.map(q => <QuestionCard key={q.id} question={q} />)
            )}
          </ScrollArea>
        </TabsContent>

        <TabsContent value="rejected">
          <ScrollArea className="h-[500px]">
            {rejectedQuestions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No rejected questions
              </div>
            ) : (
              rejectedQuestions.map(q => <QuestionCard key={q.id} question={q} />)
            )}
          </ScrollArea>
        </TabsContent>

        {duplicateGroups.length > 0 && (
          <TabsContent value="duplicates">
            <ScrollArea className="h-[500px]">
              <div className="space-y-4">
                {duplicateGroups.map(([key, items], groupIdx) => (
                  <Card key={groupIdx} className="border-warning/50">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2 text-warning">
                        <AlertTriangle className="h-4 w-4" />
                        Duplicate Group ({items.length} copies)
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {items.map(q => <QuestionCard key={q.id} question={q} />)}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          </TabsContent>
        )}
      </Tabs>

      {/* Edit Question Dialog */}
      {editingQuestion && (
        <QuestionEditDialog
          open={!!editingQuestion}
          onOpenChange={(open) => { if (!open) setEditingQuestion(null); }}
          question={editingQuestion}
          onSaved={fetchQuestions}
        />
      )}
    </div>
  );
}