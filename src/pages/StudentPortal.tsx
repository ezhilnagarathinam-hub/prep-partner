import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Plus, 
  Calendar,
  FileText,
  Clock,
  Edit,
  Trash2,
  Pencil,
  ExternalLink,
  Image as ImageIcon,
  FileIcon
} from 'lucide-react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StreakCalculator } from '@/components/student/StreakCalculator';
import { MoodTracker } from '@/components/student/MoodTracker';
import { TaskCompletionChart } from '@/components/student/TaskCompletionChart';
import { SyllabusProgress } from '@/components/student/SyllabusProgress';
import { TestMarksChart } from '@/components/student/TestMarksChart';
import { TaskForm } from '@/components/forms/TaskForm';
import { MonitoringEntryForm } from '@/components/forms/MonitoringEntryForm';
import { useAppStore } from '@/stores/appStore';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

export default function StudentPortal() {
  const { id } = useParams<{ id: string }>();
  const { 
    students, 
    tasks, 
    monitoringEntries, 
    testResults, 
    syllabusItems,
    updateTask,
    removeTask
  } = useAppStore();
  
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false);
  const [isMonitoringDialogOpen, setIsMonitoringDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);

  const student = students.find((s) => s.id === id);
  const studentTasks = tasks.filter((t) => t.studentId === id);
  const studentMonitoring = monitoringEntries.filter((e) => e.studentId === id);
  const studentTests = testResults.filter((t) => t.studentId === id);
  const studentSyllabus = syllabusItems.filter((s) => s.studentId === id);

  if (!student) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center py-20">
          <h2 className="text-xl font-semibold">Student not found</h2>
          <Link to="/" className="mt-4 text-primary hover:underline">
            Return to Dashboard
          </Link>
        </div>
      </MainLayout>
    );
  }

  const handleStatusChange = (taskId: string, status: string) => {
    updateTask(taskId, { 
      status: status as 'pending' | 'in-progress' | 'completed' | 'overdue',
      completedAt: status === 'completed' ? new Date().toISOString() : undefined
    });
    toast.success('Task status updated');
  };

  const priorityColors = {
    low: 'bg-muted text-muted-foreground',
    medium: 'bg-warning/20 text-warning',
    high: 'bg-destructive/20 text-destructive',
  };

  const statusColors = {
    pending: 'bg-muted text-muted-foreground',
    'in-progress': 'bg-primary/20 text-primary',
    completed: 'bg-success/20 text-success',
    overdue: 'bg-destructive/20 text-destructive',
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link to="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 font-display text-xl font-bold text-primary">
                {student.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold text-foreground">{student.name}</h1>
                <p className="text-sm text-muted-foreground">{student.email}</p>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Dialog open={isMonitoringDialogOpen} onOpenChange={setIsMonitoringDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Edit className="mr-2 h-4 w-4" />
                  Add Entry
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Monitoring Entry</DialogTitle>
                </DialogHeader>
                <MonitoringEntryForm 
                  studentId={student.id} 
                  onSuccess={() => setIsMonitoringDialogOpen(false)} 
                />
              </DialogContent>
            </Dialog>
            <Dialog open={isTaskDialogOpen} onOpenChange={setIsTaskDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="glow">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Task
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingTask ? 'Edit Task' : 'Create New Task'}</DialogTitle>
                </DialogHeader>
                <TaskForm 
                  studentId={student.id} 
                  onSuccess={() => { setIsTaskDialogOpen(false); setEditingTask(null); }} 
                  editTask={editingTask}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StreakCalculator entries={studentMonitoring} />
          <TaskCompletionChart tasks={studentTasks} />
          <MoodTracker entries={studentMonitoring} />
          <TestMarksChart results={studentTests} />
        </div>

        {/* Syllabus Progress */}
        <SyllabusProgress items={studentSyllabus} />

        {/* Tabs */}
        <Tabs defaultValue="tasks" className="space-y-4">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="tasks">Tasks & Timeline</TabsTrigger>
            <TabsTrigger value="monitoring">Monitoring Log</TabsTrigger>
            <TabsTrigger value="details">Student Details</TabsTrigger>
          </TabsList>

          <TabsContent value="tasks" className="space-y-4">
            {studentTasks.length > 0 ? (
              <div className="space-y-3">
                {studentTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex flex-col gap-1">
                        <h3 className="font-medium text-foreground">{task.title}</h3>
                        {task.description && (
                          <p className="text-sm text-muted-foreground line-clamp-1">{task.description}</p>
                        )}
                        {/* Show reference links */}
                        {(task as any).referenceLinks && (task as any).referenceLinks.length > 0 && (
                          <div className="flex items-center gap-2 flex-wrap">
                            {((task as any).referenceLinks as any[]).map((link: any, i: number) => (
                              <a
                                key={i}
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                              >
                                {link.type === 'image' ? <ImageIcon className="h-3 w-3" /> : link.type === 'file' ? <FileIcon className="h-3 w-3" /> : <ExternalLink className="h-3 w-3" />}
                                {link.label || 'Reference'}
                              </a>
                            ))}
                          </div>
                        )}
                        <div className="flex items-center gap-2 mt-1">
                          <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', priorityColors[task.priority])}>
                            {task.priority}
                          </span>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            <span>Due {new Date(task.deadline).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Select
                        value={task.status}
                        onValueChange={(value) => handleStatusChange(task.id, value)}
                      >
                        <SelectTrigger className={cn('w-32 text-xs', statusColors[task.status])}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="in-progress">In Progress</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="overdue">Overdue</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingTask({
                            id: task.id,
                            title: task.title,
                            description: task.description,
                            deadline: task.deadline,
                            priority: task.priority,
                            scheduleDate: task.scheduleDate,
                            estimatedTime: task.estimatedTime,
                            subjectId: task.subjectId,
                            topicId: task.topicId,
                            microTopicId: task.microTopicId,
                            status: task.status,
                            referenceLinks: (task as any).referenceLinks || [],
                          });
                          setIsTaskDialogOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4 text-muted-foreground" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => {
                          removeTask(task.id);
                          toast.success('Task deleted');
                        }}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 py-12">
                <Clock className="h-10 w-10 text-muted-foreground/50" />
                <h3 className="mt-3 font-medium text-foreground">No tasks yet</h3>
                <p className="text-sm text-muted-foreground">Create a task to get started</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="monitoring" className="space-y-4">
            {studentMonitoring.length > 0 ? (
              <div className="space-y-3">
                {[...studentMonitoring].reverse().map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-xl border border-border bg-card p-4"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-primary/20 px-2 py-0.5 text-xs font-medium text-primary">
                            {entry.status}
                          </span>
                          {entry.mood && (
                            <span className="text-lg">
                              {entry.mood === 'excellent' && '😄'}
                              {entry.mood === 'good' && '🙂'}
                              {entry.mood === 'neutral' && '😐'}
                              {entry.mood === 'struggling' && '😟'}
                              {entry.mood === 'critical' && '😰'}
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-sm text-foreground">{entry.notes}</p>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {new Date(entry.timestamp).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 py-12">
                <FileText className="h-10 w-10 text-muted-foreground/50" />
                <h3 className="mt-3 font-medium text-foreground">No monitoring entries</h3>
                <p className="text-sm text-muted-foreground">Add an entry to track progress</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="details">
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="font-semibold text-foreground mb-4">Student Information</h3>
              <div className="grid gap-4 md:grid-cols-2">
                {Object.entries(student.formData).map(([key, value]) => (
                  <div key={key} className="space-y-1">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Field {key}
                    </p>
                    <p className="text-foreground">{value || '-'}</p>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
