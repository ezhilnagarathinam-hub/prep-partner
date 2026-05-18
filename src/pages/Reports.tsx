import { useState, useEffect, useCallback } from 'react';
import { FileText, Download, Eye, CheckCircle, Clock, Search, Loader2, Tag, History } from 'lucide-react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useAppStore } from '@/stores/appStore';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { formatDateDDMMYYYY } from '@/lib/dateUtils';

interface DBReport {
  id: string;
  student_id: string;
  user_id: string;
  generated_at: string;
  completion_rate: number;
  ai_analysis: string;
  ppm_review: string;
  status: string;
}

export default function Reports() {
  const { user } = useAuth();
  const { students, tasks, monitoringEntries } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [ppmReview, setPpmReview] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [dbReports, setDbReports] = useState<DBReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentReportId, setCurrentReportId] = useState<string | null>(null);

  const fetchReports = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase.from('reports').select('*').eq('user_id', user.id).order('generated_at', { ascending: false });
    setDbReports((data || []) as DBReport[]);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const filteredStudents = students.filter(
    (student) =>
      student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedStudent = students.find((s) => s.id === selectedStudentId);
  const studentTasks = tasks.filter((t) => t.studentId === selectedStudentId);
  const studentMonitoring = monitoringEntries.filter((e) => e.studentId === selectedStudentId);

  const getCompletionRate = (studentId: string) => {
    const sTasks = tasks.filter((t) => t.studentId === studentId);
    if (sTasks.length === 0) return 0;
    return Math.round((sTasks.filter((t) => t.status === 'completed').length / sTasks.length) * 100);
  };

  const generateAIAnalysis = () => {
    setIsGenerating(true);
    setTimeout(() => {
      const completionRate = getCompletionRate(selectedStudentId!);
      const totalTasks = studentTasks.length;
      const completedTasks = studentTasks.filter((t) => t.status === 'completed').length;
      const moodEntries = studentMonitoring.filter((e) => e.mood);
      const lastMood = moodEntries[moodEntries.length - 1]?.mood || 'neutral';

      const analysis = `## Performance Analysis for ${selectedStudent?.name}\n\n### Overall Progress\n- **Completion Rate:** ${completionRate}%\n- **Tasks Completed:** ${completedTasks} out of ${totalTasks}\n- **Current Status:** ${selectedStudent?.status}\n\n### Key Observations\n${completionRate >= 80 ? '✅ Excellent progress!' : completionRate >= 50 ? '⚠️ Moderate progress.' : '❌ Needs attention.'}\n\n### Mood & Engagement\nBased on ${moodEntries.length} entries, current mood: "${lastMood}"\n\n### Monitoring Summary\n- Total entries: ${studentMonitoring.length}\n- Last activity: ${studentMonitoring.length > 0 ? formatDateDDMMYYYY(studentMonitoring[studentMonitoring.length - 1].timestamp.split('T')[0]) : 'None'}`;

      setAiAnalysis(analysis);
      setIsGenerating(false);
    }, 1500);
  };

  const handleSaveReport = async (status: 'draft' | 'pending-approval' | 'approved') => {
    if (!selectedStudentId || !user) return;
    try {
      const reportData = {
        student_id: selectedStudentId,
        user_id: user.id,
        completion_rate: getCompletionRate(selectedStudentId),
        ai_analysis: aiAnalysis,
        ppm_review: ppmReview,
        status,
      };

      if (currentReportId) {
        const { error } = await supabase.from('reports').update(reportData).eq('id', currentReportId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from('reports').insert(reportData).select().single();
        if (error) throw error;
        setCurrentReportId((data as any).id);
      }

      toast.success(status === 'approved' ? 'Report approved!' : status === 'pending-approval' ? 'Submitted for review!' : 'Saved as draft');
      fetchReports();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save report');
    }
  };

  const handleDownloadPDF = async () => {
    if (!aiAnalysis || !selectedStudent) return;
    
    // Generate a styled HTML and print to PDF
    const content = `
<!DOCTYPE html>
<html>
<head>
<style>
  body { font-family: Arial, sans-serif; padding: 40px; color: #333; }
  h1 { color: #1a56db; border-bottom: 2px solid #1a56db; padding-bottom: 10px; }
  h2 { color: #374151; margin-top: 24px; }
  .meta { color: #6b7280; font-size: 14px; margin-bottom: 20px; }
  .section { margin-bottom: 24px; padding: 16px; background: #f9fafb; border-radius: 8px; border-left: 4px solid #1a56db; }
  .section h3 { margin-top: 0; color: #1a56db; }
  pre { white-space: pre-wrap; font-family: Arial, sans-serif; line-height: 1.6; }
  .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e5e7eb; color: #9ca3af; font-size: 12px; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: 600; }
  .badge-draft { background: #f3f4f6; color: #6b7280; }
  .badge-review { background: #fef3c7; color: #d97706; }
  .badge-approved { background: #d1fae5; color: #059669; }
</style>
</head>
<body>
  <h1>📊 Student Progress Report</h1>
  <div class="meta">
    <strong>Student:</strong> ${selectedStudent.name} | 
    <strong>Email:</strong> ${selectedStudent.email} | 
    <strong>Generated:</strong> ${new Date().toLocaleDateString('en-GB')} |
    <strong>Completion:</strong> ${getCompletionRate(selectedStudentId!)}%
  </div>
  
  <div class="section">
    <h3>AI Analysis</h3>
    <pre>${aiAnalysis.replace(/[#*]/g, '').trim()}</pre>
  </div>
  
  <div class="section">
    <h3>PPM Review & Notes</h3>
    <pre>${ppmReview || 'No additional review provided.'}</pre>
  </div>
  
  <div class="footer">
    Generated by PrepManager | ${new Date().toLocaleString('en-GB')}
  </div>
</body>
</html>`;

    const blob = new Blob([content], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const printWindow = window.open(url, '_blank');
    if (printWindow) {
      printWindow.onload = () => {
        printWindow.print();
      };
    }
    toast.success('PDF print dialog opened');
  };

  const statusConfig: Record<string, { label: string; icon: any; class: string }> = {
    'draft': { label: 'Draft', icon: Tag, class: 'bg-muted text-muted-foreground' },
    'pending-approval': { label: 'Under Review', icon: Clock, class: 'bg-warning/20 text-warning' },
    'approved': { label: 'Approved', icon: CheckCircle, class: 'bg-success/20 text-success' },
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Reports</h1>
          <p className="mt-1 text-muted-foreground">Generate and manage student progress reports with AI analysis.</p>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search students..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="bg-muted/50 pl-9" />
        </div>

        {/* Per-student report history (permanent, expand/contract) */}
        {dbReports.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-semibold text-lg flex items-center gap-2"><History className="h-5 w-5" />Report History</h2>
            <p className="text-xs text-muted-foreground">Past reports are permanent and cannot be deleted. Expand a student to see every historical entry by date.</p>
            <Accordion type="multiple" className="space-y-2">
              {Array.from(new Set(dbReports.map(r => r.student_id))).map(sid => {
                const student = students.find(s => s.id === sid);
                const reports = dbReports.filter(r => r.student_id === sid)
                  .sort((a, b) => new Date(b.generated_at).getTime() - new Date(a.generated_at).getTime());
                return (
                  <AccordionItem key={sid} value={sid} className="border border-border rounded-lg px-4 bg-card">
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex items-center justify-between w-full pr-4">
                        <span className="font-medium">{student?.name || 'Unknown Student'}</span>
                        <span className="text-xs text-muted-foreground">{reports.length} report{reports.length !== 1 ? 's' : ''}</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-2 pb-2">
                        {reports.map(report => {
                          const cfg = statusConfig[report.status] || statusConfig['draft'];
                          return (
                            <div key={report.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                              <div className="flex items-center gap-3">
                                <Badge className={cn('text-xs', cfg.class)}>
                                  <cfg.icon className="mr-1 h-3 w-3" />{cfg.label}
                                </Badge>
                                <span className="text-sm font-medium">{formatDateDDMMYYYY(report.generated_at.split('T')[0])}</span>
                                <span className="text-xs text-muted-foreground">{report.completion_rate}% complete</span>
                              </div>
                              <Button size="sm" variant="outline" onClick={() => {
                                setSelectedStudentId(report.student_id);
                                setAiAnalysis(report.ai_analysis);
                                setPpmReview(report.ppm_review);
                                setCurrentReportId(report.id);
                              }}>
                                <Eye className="h-3 w-3 mr-1" />View
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </div>
        )}

        {/* Students List */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredStudents.map((student) => {
            const reports = dbReports.filter(r => r.student_id === student.id);
            const latestReport = reports[0];
            const completionRate = getCompletionRate(student.id);
            const cfg = latestReport ? (statusConfig[latestReport.status] || statusConfig['draft']) : null;

            return (
              <div key={student.id} className="rounded-xl border border-border bg-card p-5 transition-all hover:border-primary/50 hover:shadow-lg">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 font-display font-bold text-primary">
                      {student.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{student.name}</h3>
                      <p className="text-sm text-muted-foreground">{completionRate}% complete</p>
                    </div>
                  </div>
                  {cfg && (
                    <Badge className={cn('text-xs', cfg.class)}>
                      <cfg.icon className="mr-1 h-3 w-3" />
                      {cfg.label}
                    </Badge>
                  )}
                </div>
                <div className="mt-4 flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1"
                    onClick={() => {
                      setSelectedStudentId(student.id);
                      if (latestReport) {
                        setAiAnalysis(latestReport.ai_analysis);
                        setPpmReview(latestReport.ppm_review);
                        setCurrentReportId(latestReport.id);
                      } else {
                        setAiAnalysis('');
                        setPpmReview('');
                        setCurrentReportId(null);
                      }
                    }}>
                    <Eye className="mr-1 h-4 w-4" />
                    {latestReport ? 'View Report' : 'Create Report'}
                  </Button>
                </div>
              </div>
            );
          })}
          {filteredStudents.length === 0 && (
            <div className="col-span-full flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 py-16">
              <FileText className="h-12 w-12 text-muted-foreground/50" />
              <h3 className="mt-4 font-semibold text-foreground">No students found</h3>
            </div>
          )}
        </div>

        {/* Report Dialog */}
        <Dialog open={!!selectedStudentId} onOpenChange={() => setSelectedStudentId(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display text-xl">Report: {selectedStudent?.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-foreground">AI Analysis</h3>
                  <Button variant="outline" size="sm" onClick={generateAIAnalysis} disabled={isGenerating}>
                    {isGenerating ? 'Generating...' : 'Generate Analysis'}
                  </Button>
                </div>
                <Textarea value={aiAnalysis} onChange={(e) => setAiAnalysis(e.target.value)}
                  placeholder="Click 'Generate Analysis' to create AI-powered insights..."
                  className="min-h-[200px] bg-muted/50 font-mono text-sm" />
              </div>
              <div className="space-y-3">
                <h3 className="font-semibold text-foreground">PPM Review & Notes</h3>
                <Textarea value={ppmReview} onChange={(e) => setPpmReview(e.target.value)}
                  placeholder="Add your personal review and recommendations..."
                  className="min-h-[120px] bg-muted/50" />
              </div>
              <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                <Button variant="outline" onClick={() => handleSaveReport('draft')}>Save as Draft</Button>
                <Button variant="secondary" onClick={() => handleSaveReport('pending-approval')}>Submit for Review</Button>
                <Button variant="default" className="bg-success hover:bg-success/90" onClick={() => handleSaveReport('approved')}>
                  <CheckCircle className="mr-2 h-4 w-4" />Approve Report
                </Button>
                <Button variant="outline" onClick={handleDownloadPDF} disabled={!aiAnalysis}>
                  <Download className="mr-2 h-4 w-4" />Download PDF
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}
