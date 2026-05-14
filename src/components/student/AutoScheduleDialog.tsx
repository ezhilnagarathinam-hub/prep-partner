import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { formatDateDDMMYYYY } from "@/lib/dateUtils";

interface Props {
  studentId: string;
  studentName: string;
  onCreated: () => void;
}

export function AutoScheduleDialog({ studentId, studentName, onCreated }: Props) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState("7");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<any[] | null>(null);
  const [examIdRef, setExamIdRef] = useState<string | null>(null);

  const generate = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("auto-schedule-student", {
        body: { studentId, daysAhead: Number(days), startDate },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "Failed");
      setPreview(data.schedule || []);
      setExamIdRef(data.examId || null);
      if ((data.schedule || []).length === 0) toast.message("AI returned no tasks. Check syllabus configuration.");
    } catch (e: any) {
      toast.error(e.message || "Auto-schedule failed");
    } finally {
      setLoading(false);
    }
  };

  const confirm = async () => {
    if (!user || !preview) return;
    setSaving(true);
    try {
      const rows: any[] = [];
      preview.forEach((day: any) => {
        const groupId = crypto.randomUUID();
        (day.tasks || []).forEach((t: any) => {
          rows.push({
            user_id: user.id,
            student_id: studentId,
            title: t.title,
            description: t.description || "",
            schedule_date: day.schedule_date,
            estimated_time: t.estimated_time || 30,
            priority: t.priority || "medium",
            status: "pending",
            exam_id: examIdRef,
            subject_id: t.subject_id,
            topic_id: t.topic_id,
            micro_topic_id: t.micro_topic_id,
            schedule_group_id: groupId,
          });
        });
      });
      if (rows.length === 0) { toast.error("Nothing to insert"); return; }
      const { error } = await supabase.from("tasks").insert(rows);
      if (error) throw error;
      toast.success(`Created ${rows.length} tasks across ${preview.length} days`);
      setOpen(false);
      setPreview(null);
      onCreated();
    } catch (e: any) {
      toast.error(e.message || "Failed to save schedule");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setPreview(null); }}>
      <DialogTrigger asChild>
        <Button variant="outline"><Wand2 className="mr-2 h-4 w-4" />Automate</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Auto-schedule for {studentName}</DialogTitle>
        </DialogHeader>
        {!preview ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Start date</Label>
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div>
                <Label>Days ahead</Label>
                <Select value={days} onValueChange={setDays}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3">3 days</SelectItem>
                    <SelectItem value="7">7 days</SelectItem>
                    <SelectItem value="14">14 days</SelectItem>
                    <SelectItem value="30">30 days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">AI uses the student's available hours, potential level, and weak/priority subjects to balance the plan. Already-completed microtopics are skipped.</p>
            <Button onClick={generate} disabled={loading} className="w-full">
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
              Generate schedule
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-3 max-h-[55vh] overflow-y-auto">
              {preview.map((day: any) => (
                <div key={day.schedule_date} className="rounded-lg border border-border p-3">
                  <div className="font-semibold text-sm mb-2">📅 {formatDateDDMMYYYY(day.schedule_date)} · {day.tasks.length} tasks</div>
                  <ul className="space-y-1">
                    {(day.tasks || []).map((t: any, i: number) => (
                      <li key={i} className="text-xs text-muted-foreground flex justify-between gap-2">
                        <span>• {t.title}</span>
                        <span>{t.estimated_time}m · {t.priority}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setPreview(null)}>Re-generate</Button>
              <Button className="flex-1" disabled={saving} onClick={confirm}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Confirm & save
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
