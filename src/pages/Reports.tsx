import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Download, Eye, CheckCircle, Clock, Search } from 'lucide-react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useAppStore } from '@/stores/appStore';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export default function Reports() {
  const { students, tasks, monitoringEntries, reports, addReport, updateReport } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [ppmReview, setPpmReview] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const filteredStudents = students.filter(
    (student) =>
      student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedStudent = students.find((s) => s.id === selectedStudentId);
  const studentReport = reports.find((r) => r.studentId === selectedStudentId);
  const studentTasks = tasks.filter((t) => t.studentId === selectedStudentId);
  const studentMonitoring = monitoringEntries.filter((e) => e.studentId === selectedStudentId);

  const getCompletionRate = (studentId: string) => {
    const studentTasks = tasks.filter((t) => t.studentId === studentId);
    if (studentTasks.length === 0) return 0;
    const completed = studentTasks.filter((t) => t.status === 'completed').length;
    return Math.round((completed / studentTasks.length) * 100);
  };

  const generateAIAnalysis = () => {
    setIsGenerating(true);
    
    // Simulate AI analysis generation
    setTimeout(() => {
      const completionRate = getCompletionRate(selectedStudentId!);
      const totalTasks = studentTasks.length;
      const completedTasks = studentTasks.filter((t) => t.status === 'completed').length;
      const moodEntries = studentMonitoring.filter((e) => e.mood);
      const lastMood = moodEntries[moodEntries.length - 1]?.mood || 'neutral';

      const analysis = `## Performance Analysis for ${selectedStudent?.name}

### Overall Progress
- **Completion Rate:** ${completionRate}%
- **Tasks Completed:** ${completedTasks} out of ${totalTasks}
- **Current Status:** ${selectedStudent?.status}

### Key Observations
${completionRate >= 80 
  ? '✅ Excellent progress! The student is on track and meeting deadlines consistently.'
  : completionRate >= 50
  ? '⚠️ Moderate progress. The student shows potential but needs more consistent effort.'
  : '❌ Needs attention. The student is falling behind on scheduled tasks.'}

### Mood & Engagement Analysis
Based on ${moodEntries.length} mood check-ins, the student's current emotional state appears to be "${lastMood}".
${lastMood === 'excellent' || lastMood === 'good'
  ? 'The positive mood indicates good engagement and motivation.'
  : lastMood === 'struggling' || lastMood === 'critical'
  ? 'Consider scheduling a one-on-one session to address any concerns.'
  : 'Mood appears stable, but regular check-ins are recommended.'}

### Recommendations
1. ${completionRate < 70 ? 'Review task scheduling and adjust deadlines if needed' : 'Maintain current pace and introduce additional challenges'}
2. ${moodEntries.length < 5 ? 'Increase frequency of mood tracking for better insights' : 'Continue regular mood monitoring'}
3. Schedule a progress review meeting to discuss goals

### Monitoring Summary
- Total monitoring entries: ${studentMonitoring.length}
- Last activity: ${studentMonitoring.length > 0 ? new Date(studentMonitoring[studentMonitoring.length - 1].timestamp).toLocaleDateString() : 'No activity recorded'}`;

      setAiAnalysis(analysis);
      setIsGenerating(false);
    }, 1500);
  };

  const handleSaveReport = (status: 'draft' | 'pending-approval' | 'approved') => {
    if (!selectedStudentId) return;

    const reportData = {
      id: studentReport?.id || crypto.randomUUID(),
      studentId: selectedStudentId,
      generatedAt: new Date().toISOString(),
      completionRate: getCompletionRate(selectedStudentId),
      aiAnalysis,
      ppmReview,
      status,
    };

    if (studentReport) {
      updateReport(studentReport.id, reportData);
    } else {
      addReport(reportData);
    }

    toast.success(status === 'approved' ? 'Report approved!' : 'Report saved');
  };

  const handleDownload = () => {
    const content = `
STUDENT PROGRESS REPORT
=======================

Student: ${selectedStudent?.name}
Email: ${selectedStudent?.email}
Generated: ${new Date().toLocaleString()}

AI ANALYSIS
-----------
${aiAnalysis}

PPM REVIEW
----------
${ppmReview || 'No additional review provided.'}

Completion Rate: ${getCompletionRate(selectedStudentId!)}%
Status: ${studentReport?.status || 'Draft'}
    `;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedStudent?.name.replace(/\s+/g, '_')}_report.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Report downloaded');
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Reports</h1>
          <p className="mt-1 text-muted-foreground">
            Generate and manage student progress reports with AI analysis.
          </p>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search students..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-muted/50 pl-9"
          />
        </div>

        {/* Students List */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredStudents.map((student) => {
            const report = reports.find((r) => r.studentId === student.id);
            const completionRate = getCompletionRate(student.id);

            return (
              <div
                key={student.id}
                className="rounded-xl border border-border bg-card p-5 transition-all hover:border-primary/50 hover:shadow-lg"
              >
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
                  {report && (
                    <span className={cn(
                      'rounded-full px-2 py-0.5 text-xs font-medium',
                      report.status === 'approved' && 'bg-success/20 text-success',
                      report.status === 'pending-approval' && 'bg-warning/20 text-warning',
                      report.status === 'draft' && 'bg-muted text-muted-foreground'
                    )}>
                      {report.status === 'approved' && <CheckCircle className="mr-1 inline h-3 w-3" />}
                      {report.status === 'pending-approval' && <Clock className="mr-1 inline h-3 w-3" />}
                      {report.status.replace('-', ' ')}
                    </span>
                  )}
                </div>

                <div className="mt-4 flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setSelectedStudentId(student.id);
                      if (report) {
                        setAiAnalysis(report.aiAnalysis);
                        setPpmReview(report.ppmReview);
                      } else {
                        setAiAnalysis('');
                        setPpmReview('');
                      }
                    }}
                  >
                    <Eye className="mr-1 h-4 w-4" />
                    View Report
                  </Button>
                </div>
              </div>
            );
          })}

          {filteredStudents.length === 0 && (
            <div className="col-span-full flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 py-16">
              <FileText className="h-12 w-12 text-muted-foreground/50" />
              <h3 className="mt-4 font-semibold text-foreground">No students found</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {searchQuery ? 'Try a different search' : 'Enroll students to generate reports'}
              </p>
            </div>
          )}
        </div>

        {/* Report Dialog */}
        <Dialog open={!!selectedStudentId} onOpenChange={() => setSelectedStudentId(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-display text-xl">
                Report: {selectedStudent?.name}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-6">
              {/* AI Analysis Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-foreground">AI Analysis</h3>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={generateAIAnalysis}
                    disabled={isGenerating}
                  >
                    {isGenerating ? 'Generating...' : 'Generate Analysis'}
                  </Button>
                </div>
                <Textarea
                  value={aiAnalysis}
                  onChange={(e) => setAiAnalysis(e.target.value)}
                  placeholder="Click 'Generate Analysis' to create AI-powered insights..."
                  className="min-h-[200px] bg-muted/50 font-mono text-sm"
                />
              </div>

              {/* PPM Review Section */}
              <div className="space-y-3">
                <h3 className="font-semibold text-foreground">PPM Review & Notes</h3>
                <Textarea
                  value={ppmReview}
                  onChange={(e) => setPpmReview(e.target.value)}
                  placeholder="Add your personal review and recommendations..."
                  className="min-h-[120px] bg-muted/50"
                />
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                <Button
                  variant="outline"
                  onClick={() => handleSaveReport('draft')}
                >
                  Save as Draft
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => handleSaveReport('pending-approval')}
                >
                  Submit for Review
                </Button>
                <Button
                  variant="success"
                  onClick={() => handleSaveReport('approved')}
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Approve Report
                </Button>
                <Button
                  variant="outline"
                  onClick={handleDownload}
                  disabled={!aiAnalysis}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}
