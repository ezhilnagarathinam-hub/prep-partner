import { useState, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/appStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Copy, Plus, Trash2, Loader2, Link as LinkIcon, Image as ImageIcon, X, Upload, FileIcon } from 'lucide-react';

interface ReferenceLink {
  url: string;
  label: string;
  type: 'link' | 'image' | 'file';
}

interface TaskFormProps {
  studentId: string;
  onSuccess?: () => void;
  editTask?: {
    id: string;
    title: string;
    description: string;
    deadline: string;
    priority: 'low' | 'medium' | 'high';
    scheduleDate: string;
    estimatedTime: number;
    subjectId?: string;
    topicId?: string;
    microTopicId?: string;
    status?: string;
    referenceLinks?: ReferenceLink[];
  };
}

interface TaskItem {
  id: string;
  title: string;
  description: string;
  estimatedTime: number;
  subjectId: string;
  topicId: string;
  microTopicId: string;
  referenceLinks: ReferenceLink[];
}

export function TaskForm({ studentId, onSuccess, editTask }: TaskFormProps) {
  const { user } = useAuth();
  const { addTask, updateTask, students, exams } = useAppStore();
  const student = students.find(s => s.id === studentId);
  const exam = exams.find(e => e.id === student?.examId);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [scheduleDate, setScheduleDate] = useState(editTask?.scheduleDate || '');
  const [deadline, setDeadline] = useState(editTask?.deadline || '');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>(editTask?.priority || 'medium');
  const [tasks, setTasks] = useState<TaskItem[]>(
    editTask
      ? [{
          id: editTask.id,
          title: editTask.title,
          description: editTask.description,
          estimatedTime: editTask.estimatedTime,
          subjectId: editTask.subjectId || '',
          topicId: editTask.topicId || '',
          microTopicId: editTask.microTopicId || '',
          referenceLinks: editTask.referenceLinks || [],
        }]
      : [{
          id: crypto.randomUUID(),
          title: '',
          description: '',
          estimatedTime: 30,
          subjectId: '',
          topicId: '',
          microTopicId: '',
          referenceLinks: [],
        }]
  );

  const addTaskItem = () => {
    setTasks([...tasks, {
      id: crypto.randomUUID(),
      title: '',
      description: '',
      estimatedTime: 30,
      subjectId: '',
      topicId: '',
      microTopicId: '',
      referenceLinks: [],
    }]);
  };

  const addReferenceLink = (taskId: string, type: 'link' | 'image' | 'file') => {
    setTasks(tasks.map(t => t.id === taskId ? {
      ...t,
      referenceLinks: [...t.referenceLinks, { url: '', label: '', type }]
    } : t));
  };

  const handleImageUpload = async (taskId: string, file: File) => {
    if (file.size > 20 * 1024 * 1024) {
      toast.error('File must be under 20MB');
      return;
    }
    const filePath = `${crypto.randomUUID()}-${file.name}`;
    toast.loading('Uploading image...', { id: 'img-upload' });
    const { data, error } = await supabase.storage
      .from('task-references')
      .upload(filePath, file);
    if (error) {
      toast.error('Upload failed: ' + error.message, { id: 'img-upload' });
      return;
    }
    const { data: urlData } = supabase.storage
      .from('task-references')
      .getPublicUrl(data.path);
    setTasks(prev => prev.map(t => t.id === taskId ? {
      ...t,
      referenceLinks: [...t.referenceLinks, { url: urlData.publicUrl, label: file.name, type: 'image' as const }]
    } : t));
    toast.success('Image uploaded!', { id: 'img-upload' });
  };

  const updateReferenceLink = (taskId: string, index: number, field: keyof ReferenceLink, value: string) => {
    setTasks(tasks.map(t => {
      if (t.id !== taskId) return t;
      const links = [...t.referenceLinks];
      links[index] = { ...links[index], [field]: value };
      return { ...t, referenceLinks: links };
    }));
  };

  const removeReferenceLink = (taskId: string, index: number) => {
    setTasks(tasks.map(t => {
      if (t.id !== taskId) return t;
      return { ...t, referenceLinks: t.referenceLinks.filter((_, i) => i !== index) };
    }));
  };

  const removeTaskItem = (id: string) => {
    if (tasks.length > 1) {
      setTasks(tasks.filter(t => t.id !== id));
    }
  };

  const updateTaskItem = (id: string, field: keyof TaskItem, value: string | number) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, [field]: value } : t));
  };

  const getSubjects = () => exam?.subjects || [];
  
  const getTopics = (subjectId: string) => {
    const subject = exam?.subjects.find(s => s.id === subjectId);
    return subject?.topics || [];
  };

  const getMicroTopics = (subjectId: string, topicId: string) => {
    const subject = exam?.subjects.find(s => s.id === subjectId);
    const topic = subject?.topics.find(t => t.id === topicId);
    return topic?.microTopics || [];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast.error('You must be logged in');
      return;
    }

    if (!scheduleDate || !deadline) {
      toast.error('Please fill in schedule date and deadline');
      return;
    }

    const validTasks = tasks.filter(t => t.title.trim());
    if (validTasks.length === 0) {
      toast.error('Please add at least one task with a title');
      return;
    }

    setIsSubmitting(true);

    try {
      if (editTask) {
        // Update existing task in Supabase
        const task = validTasks[0];
        const cleanLinks = task.referenceLinks.filter(l => l.url.trim());
        const { error } = await supabase
          .from('tasks')
          .update({
            title: task.title,
            description: task.description || null,
            deadline,
            priority,
            schedule_date: scheduleDate,
            estimated_time: task.estimatedTime,
            subject_id: task.subjectId || null,
            topic_id: task.topicId || null,
            micro_topic_id: task.microTopicId || null,
            reference_links: cleanLinks,
          } as any)
          .eq('id', editTask.id);

        if (error) throw error;

        // Update local store
        updateTask(editTask.id, {
          title: task.title,
          description: task.description,
          deadline,
          priority,
          scheduleDate,
          estimatedTime: task.estimatedTime,
          subjectId: task.subjectId || undefined,
          topicId: task.topicId || undefined,
          microTopicId: task.microTopicId || undefined,
        });

        toast.success('Task updated successfully!');
      } else {
        const scheduleGroupId = crypto.randomUUID();

        // Insert all tasks into Supabase
        const tasksToInsert = validTasks.map(task => ({
          user_id: user.id,
          student_id: studentId,
          title: task.title,
          description: task.description || null,
          deadline,
          status: 'pending',
          priority,
          exam_id: student?.examId || null,
          subject_id: task.subjectId || null,
          topic_id: task.topicId || null,
          micro_topic_id: task.microTopicId || null,
          schedule_date: scheduleDate,
          estimated_time: task.estimatedTime,
          is_pinned: false,
          schedule_group_id: scheduleGroupId,
          reference_links: task.referenceLinks.filter(l => l.url.trim()),
        } as any));

        const { data, error } = await supabase
          .from('tasks')
          .insert(tasksToInsert)
          .select();

        if (error) throw error;

        // Also add to local store for immediate UI update
        (data || []).forEach((dbTask: any, idx: number) => {
          addTask({
            id: dbTask.id,
            studentId,
            title: validTasks[idx].title,
            description: validTasks[idx].description,
            deadline,
            status: 'pending',
            priority,
            createdAt: dbTask.created_at,
            examId: student?.examId,
            subjectId: validTasks[idx].subjectId || undefined,
            topicId: validTasks[idx].topicId || undefined,
            microTopicId: validTasks[idx].microTopicId || undefined,
            scheduleDate,
            estimatedTime: validTasks[idx].estimatedTime,
            isPinned: false,
            scheduleGroupId,
          });
        });

        toast.success(`${validTasks.length} task(s) created successfully!`);
      }

      onSuccess?.();
    } catch (err: any) {
      console.error('Error saving task:', err);
      toast.error(err.message || 'Failed to save task');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyToWhatsApp = () => {
    const scheduleText = generateScheduleText();
    navigator.clipboard.writeText(scheduleText);
    toast.success('Schedule copied! Paste in WhatsApp');
  };

  const generateScheduleText = () => {
    let text = `📅 *Schedule for ${new Date(scheduleDate).toLocaleDateString()}*\n`;
    text += `Student: ${student?.name}\n\n`;
    
    tasks.forEach((task, index) => {
      if (task.title) {
        text += `${index + 1}. ${task.title}\n`;
        if (task.description) text += `   📝 ${task.description}\n`;
        text += `   ⏱️ ${task.estimatedTime} mins\n`;
        const subject = exam?.subjects.find(s => s.id === task.subjectId);
        if (subject) text += `   📚 ${subject.name}\n`;
        const validLinks = task.referenceLinks.filter(l => l.url.trim());
        if (validLinks.length > 0) {
          text += `   🔗 References:\n`;
          validLinks.forEach(link => {
            text += `      ${link.type === 'image' ? '🖼️' : '🔗'} ${link.label || link.url}: ${link.url}\n`;
          });
        }
        text += '\n';
      }
    });

    text += `\n⏰ Deadline: ${new Date(deadline).toLocaleDateString()}`;
    text += `\n🎯 Priority: ${priority.toUpperCase()}`;
    
    return text;
  };

  const totalTime = tasks.reduce((acc, t) => acc + t.estimatedTime, 0);

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="scheduleDate">Schedule Date *</Label>
          <Input
            id="scheduleDate"
            type="date"
            value={scheduleDate}
            onChange={(e) => setScheduleDate(e.target.value)}
            className="bg-muted/50"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="deadline">Deadline *</Label>
          <Input
            id="deadline"
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="bg-muted/50"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="priority">Priority</Label>
        <Select
          value={priority}
          onValueChange={(value: 'low' | 'medium' | 'high') => setPriority(value)}
        >
          <SelectTrigger className="bg-muted/50">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="high">High</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-base font-semibold">
            {editTask ? 'Edit Task' : `Tasks (${tasks.length})`}
          </Label>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Total: {totalTime} mins</span>
          </div>
        </div>

        {tasks.map((task, index) => (
          <div key={task.id} className="rounded-lg border border-border bg-muted/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">Task {index + 1}</span>
              {!editTask && tasks.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => removeTaskItem(task.id)}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              )}
            </div>

            <Input
              placeholder="Task title *"
              value={task.title}
              onChange={(e) => updateTaskItem(task.id, 'title', e.target.value)}
              className="bg-background"
            />

            <Textarea
              placeholder="Description (optional)"
              value={task.description}
              onChange={(e) => updateTaskItem(task.id, 'description', e.target.value)}
              className="bg-background"
              rows={2}
            />

            {/* Reference Links */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label className="text-xs">References</Label>
                <Button type="button" variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => addReferenceLink(task.id, 'link')}>
                  <LinkIcon className="h-3 w-3 mr-1" /> Link
                </Button>
                <label className="inline-flex items-center gap-1 cursor-pointer text-xs px-2 h-6 rounded-md hover:bg-secondary text-muted-foreground hover:text-secondary-foreground transition-colors">
                  <ImageIcon className="h-3 w-3" /> Image
                  <input
                    type="file"
                    className="hidden"
                    accept=".jpg,.jpeg,.png,.gif,.webp,.svg"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) await handleImageUpload(task.id, file);
                      e.target.value = '';
                    }}
                  />
                </label>
                <Button type="button" variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => addReferenceLink(task.id, 'image')}>
                  <LinkIcon className="h-3 w-3 mr-1" /> Image URL
                </Button>
                <label className="inline-flex items-center gap-1 cursor-pointer text-xs px-2 h-6 rounded-md hover:bg-secondary text-muted-foreground hover:text-secondary-foreground transition-colors">
                  <Upload className="h-3 w-3" /> File
                  <input
                    type="file"
                    className="hidden"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.jpg,.jpeg,.png,.gif,.webp"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.size > 20 * 1024 * 1024) {
                        toast.error('File must be under 20MB');
                        return;
                      }
                      const filePath = `${crypto.randomUUID()}-${file.name}`;
                      toast.loading('Uploading file...', { id: 'file-upload' });
                      const { data, error } = await supabase.storage
                        .from('task-references')
                        .upload(filePath, file);
                      if (error) {
                        toast.error('Upload failed: ' + error.message, { id: 'file-upload' });
                        return;
                      }
                      const { data: urlData } = supabase.storage
                        .from('task-references')
                        .getPublicUrl(data.path);
                      setTasks(prev => prev.map(t => t.id === task.id ? {
                        ...t,
                        referenceLinks: [...t.referenceLinks, { url: urlData.publicUrl, label: file.name, type: 'file' as const }]
                      } : t));
                      toast.success('File uploaded!', { id: 'file-upload' });
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              {task.referenceLinks.map((link, linkIdx) => (
                <div key={linkIdx} className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground w-6">
                    {link.type === 'image' ? <ImageIcon className="h-3 w-3" /> : link.type === 'file' ? <FileIcon className="h-3 w-3" /> : <LinkIcon className="h-3 w-3" />}
                  </span>
                  <Input
                    placeholder="Label (optional)"
                    value={link.label}
                    onChange={(e) => updateReferenceLink(task.id, linkIdx, 'label', e.target.value)}
                    className="bg-background h-8 text-xs flex-[1]"
                  />
                  {link.type === 'file' ? (
                    <a href={link.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline truncate flex-[2]">
                      {link.label || 'Uploaded file'}
                    </a>
                  ) : (
                    <Input
                      placeholder={link.type === 'image' ? 'Image URL' : 'Link URL'}
                      value={link.url}
                      onChange={(e) => updateReferenceLink(task.id, linkIdx, 'url', e.target.value)}
                      className="bg-background h-8 text-xs flex-[2]"
                    />
                  )}
                  <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeReferenceLink(task.id, linkIdx)}>
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Subject</Label>
                <Select
                  value={task.subjectId}
                  onValueChange={(v) => {
                    updateTaskItem(task.id, 'subjectId', v);
                    updateTaskItem(task.id, 'topicId', '');
                    updateTaskItem(task.id, 'microTopicId', '');
                  }}
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {getSubjects().map((subject) => (
                      <SelectItem key={subject.id} value={subject.id}>{subject.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Estimated Time (mins)</Label>
                <Input
                  type="number"
                  min={5}
                  step={5}
                  value={task.estimatedTime}
                  onChange={(e) => updateTaskItem(task.id, 'estimatedTime', Number(e.target.value))}
                  className="bg-background"
                />
              </div>
            </div>

            {task.subjectId && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Topic</Label>
                  <Select
                    value={task.topicId}
                    onValueChange={(v) => {
                      updateTaskItem(task.id, 'topicId', v);
                      updateTaskItem(task.id, 'microTopicId', '');
                    }}
                  >
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      {getTopics(task.subjectId).map((topic) => (
                        <SelectItem key={topic.id} value={topic.id}>{topic.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {task.topicId && getMicroTopics(task.subjectId, task.topicId).length > 0 && (
                  <div className="space-y-1">
                    <Label className="text-xs">Micro Topic</Label>
                    <Select
                      value={task.microTopicId}
                      onValueChange={(v) => updateTaskItem(task.id, 'microTopicId', v)}
                    >
                      <SelectTrigger className="bg-background">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {getMicroTopics(task.subjectId, task.topicId).map((mt) => (
                          <SelectItem key={mt.id} value={mt.id}>{mt.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {!editTask && (
          <Button type="button" variant="outline" className="w-full" onClick={addTaskItem}>
            <Plus className="mr-2 h-4 w-4" />
            Add Another Task
          </Button>
        )}
      </div>

      <div className="flex gap-2 pt-2">
        <Button type="submit" className="flex-1" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              {editTask ? 'Updating...' : 'Creating...'}
            </>
          ) : (
            editTask ? 'Update Task' : 'Create Schedule'
          )}
        </Button>
        {!editTask && (
          <Button type="button" variant="outline" onClick={copyToWhatsApp}>
            <Copy className="h-4 w-4" />
          </Button>
        )}
      </div>
    </form>
  );
}
