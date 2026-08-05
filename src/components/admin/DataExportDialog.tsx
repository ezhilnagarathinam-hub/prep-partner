import { useState } from 'react';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, Download } from 'lucide-react';
import { toast } from 'sonner';

type Format = 'pdf' | 'word';
type RangeMode = 'full' | 'month' | 'custom';

export interface ExportOptions {
  format: Format;
  studentId: string; // 'all' or a student id
  rangeMode: RangeMode;
  month: string; // yyyy-MM
  from: string;
  to: string;
  watermark: string;
  includeAi: boolean;
}

const dd = (v?: string | null) => {
  if (!v) return '-';
  const d = new Date(v);
  if (isNaN(d.getTime())) return String(v);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};
const esc = (v: unknown) => String(v ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string));

function resolveRange(o: ExportOptions): { from?: string; to?: string; label: string } {
  if (o.rangeMode === 'month' && o.month) {
    const [y, m] = o.month.split('-').map(Number);
    const from = `${o.month}-01`;
    const to = new Date(y, m, 0).toISOString().slice(0, 10);
    return { from, to, label: `${dd(from)} – ${dd(to)}` };
  }
  if (o.rangeMode === 'custom' && (o.from || o.to)) {
    return { from: o.from || undefined, to: o.to || undefined, label: `${o.from ? dd(o.from) : 'start'} – ${o.to ? dd(o.to) : 'today'}` };
  }
  return { label: 'All available data' };
}

const inRange = (date: string | null | undefined, from?: string, to?: string) => {
  if (!date) return !from && !to;
  const d = String(date).slice(0, 10);
  if (from && d < from) return false;
  if (to && d > to) return false;
  return true;
};

function table(headers: string[], rows: (string | number)[][]) {
  if (rows.length === 0) return '<p class="muted">No records for this selection.</p>';
  return `<table><thead><tr>${headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${
    rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')
  }</tbody></table>`;
}

export function buildReportHtml(archive: any, o: ExportOptions, managerName: string) {
  const { from, to, label } = resolveRange(o);
  const students: any[] = (archive.students || []).filter((s: any) => o.studentId === 'all' || s.id === o.studentId);
  const analytics: any[] = archive.analytics?.per_student || [];

  const sections = students.map((s: any) => {
    const tasks = (archive.tasks || []).filter((t: any) => t.student_id === s.id && inRange(t.schedule_date || t.created_at, from, to));
    const monitoring = (archive.monitoring || []).filter((m: any) => m.student_id === s.id && inRange(m.entry_date, from, to));
    const reports = (archive.reports || []).filter((r: any) => r.student_id === s.id && inRange(r.generated_at, from, to));
    const progress = (archive.syllabus_progress || []).filter((p: any) => p.student_id === s.id);
    const a = analytics.find((x: any) => x.student?.id === s.id);
    const done = tasks.filter((t: any) => t.status === 'completed').length;
    const rescheduled = tasks.filter((t: any) => t.original_schedule_date && t.original_schedule_date !== t.schedule_date);

    return `
  <h2>${esc(s.name)}</h2>
  <p class="muted">${esc(s.email || s.phone || '')} · enrolled ${dd(s.enrollment_date)} · status ${esc(s.status)}</p>
  <div class="cards">
    <div class="card"><b>${tasks.length}</b><span>Tasks in range</span></div>
    <div class="card"><b>${done}</b><span>Completed</span></div>
    <div class="card"><b>${tasks.length ? Math.round((done / tasks.length) * 100) : 0}%</b><span>Task completion</span></div>
    <div class="card"><b>${a?.coverage_percentage ?? 0}%</b><span>Syllabus coverage</span></div>
  </div>

  <h3>Daily schedule</h3>
  ${table(['Date', 'Task', 'Subject / Topic', 'Priority', 'Status', 'Est. mins'],
    tasks.sort((x: any, y: any) => String(x.schedule_date).localeCompare(String(y.schedule_date)))
      .map((t: any) => [dd(t.schedule_date), t.title, [t.subject_id, t.topic_id, t.micro_topic_id].filter(Boolean).join(' › ') || '-', t.priority, t.status, t.estimated_time ?? 0]))}

  <h3>Rescheduled topics (${rescheduled.length})</h3>
  ${table(['Task', 'Originally on', 'Moved to'], rescheduled.map((t: any) => [t.title, dd(t.original_schedule_date), dd(t.schedule_date)]))}

  <h3>Topics completed</h3>
  ${table(['Subject', 'Topic', 'Micro topic', 'Completed on'],
    progress.filter((p: any) => p.is_completed).map((p: any) => [p.subject_name, p.topic_name || '-', p.micro_topic_name || '-', dd(p.completed_at)]))}

  <h3>Topics pending</h3>
  ${table(['Subject', 'Topic', 'Micro topic'],
    progress.filter((p: any) => !p.is_completed).map((p: any) => [p.subject_name, p.topic_name || '-', p.micro_topic_name || '-']))}

  <h3>Monitoring &amp; mood log</h3>
  ${table(['Date', 'Time', 'Status', 'Mood', 'Hours', 'Notes'],
    monitoring.sort((x: any, y: any) => String(x.entry_date).localeCompare(String(y.entry_date)))
      .map((m: any) => [dd(m.entry_date), m.entry_time || '-', m.status, m.mood || '-', m.hours_worked ?? '-', m.notes]))}

  <h3>Reports generated</h3>
  ${reports.length === 0 ? '<p class="muted">No reports for this selection.</p>' : reports.map((r: any) => `
    <div class="report"><p class="muted">${dd(r.generated_at)} · ${r.completion_rate ?? 0}% · ${esc(r.status)}</p>
    <pre>${esc((r.ai_analysis || '').replace(/[#*]/g, ''))}</pre>
    ${r.ppm_review ? `<pre><b>Manager review:</b> ${esc(r.ppm_review)}</pre>` : ''}</div>`).join('')}
  `;
  }).join('<div class="pagebreak"></div>');

  const perf = archive.analytics?.manager_performance || {};

  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><title>${esc(managerName)} — data report</title>
<style>
  @page { size: A4; margin: 18mm; }
  body { font-family: Arial, Helvetica, sans-serif; color: #1f2937; font-size: 12px; position: relative; }
  h1 { color: #4338ca; margin-bottom: 4px; }
  h2 { color: #4338ca; border-bottom: 2px solid #e0e7ff; padding-bottom: 4px; margin-top: 26px; }
  h3 { margin: 16px 0 6px; font-size: 13px; color: #374151; }
  .muted { color: #6b7280; font-size: 11px; }
  table { border-collapse: collapse; width: 100%; margin-bottom: 8px; }
  th, td { border: 1px solid #d1d5db; padding: 5px 7px; text-align: left; vertical-align: top; }
  th { background: #eef2ff; }
  pre { white-space: pre-wrap; font-family: Arial, sans-serif; background: #f9fafb; padding: 8px; border-left: 3px solid #6366f1; }
  .cards { display: flex; gap: 10px; margin: 8px 0; }
  .card { border: 1px solid #e5e7eb; border-radius: 6px; padding: 8px 12px; }
  .card b { display: block; font-size: 16px; color: #4338ca; }
  .card span { font-size: 10px; color: #6b7280; }
  .pagebreak { page-break-after: always; }
  .wm { position: fixed; top: 40%; left: 0; width: 100%; text-align: center; font-size: 72px; color: rgba(99,102,241,0.12);
        transform: rotate(-30deg); z-index: 0; font-weight: bold; letter-spacing: 6px; }
</style></head><body>
${o.watermark ? `<div class="wm">${esc(o.watermark)}</div>` : ''}
<h1>Preparation data report</h1>
<p class="muted">Manager: <b>${esc(managerName)}</b> · Scope: ${o.studentId === 'all' ? 'All aspirants' : esc(students[0]?.name || 'Student')} · Period: ${esc(label)} · Generated ${dd(new Date().toISOString())}</p>
<h2>Manager performance</h2>
${table(['Metric', 'Value'], Object.entries(perf).map(([k, v]) => [k.replace(/_/g, ' '), String(v)]))}
${o.includeAi && archive.ai_overall_suggestion ? `<h3>AI overview &amp; suggestions</h3><pre>${esc(archive.ai_overall_suggestion)}</pre>` : ''}
${sections}
</body></html>`;
}

export function DataExportDialog({
  open, onOpenChange, managerName, students, fetchArchive,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  managerName: string;
  students: { id: string; name: string }[];
  fetchArchive: (includeAi: boolean) => Promise<any>;
}) {
  const [busy, setBusy] = useState(false);
  const [opts, setOpts] = useState<ExportOptions>({
    format: 'pdf', studentId: 'all', rangeMode: 'full',
    month: new Date().toISOString().slice(0, 7), from: '', to: '',
    watermark: 'EA DREAMSS', includeAi: true,
  });
  const set = (patch: Partial<ExportOptions>) => setOpts(p => ({ ...p, ...patch }));

  const run = async () => {
    setBusy(true);
    try {
      toast.info('Collecting the data — this can take a few seconds');
      const archive = await fetchArchive(opts.includeAi);
      const html = buildReportHtml(archive, opts, managerName);
      const who = opts.studentId === 'all' ? 'all-aspirants' : (students.find(s => s.id === opts.studentId)?.name || 'student');
      const base = `${managerName}-${who}`.replace(/[^a-zA-Z0-9-]+/g, '-').toLowerCase();

      if (opts.format === 'word') {
        const blob = new Blob([`\ufeff${html}`], { type: 'application/msword' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${base}-report.doc`;
        a.click();
        URL.revokeObjectURL(a.href);
        toast.success('Word document downloaded');
      } else {
        const w = window.open('', '_blank');
        if (!w) { toast.error('Allow pop-ups to export the PDF'); return; }
        w.document.write(html);
        w.document.close();
        w.focus();
        setTimeout(() => w.print(), 400);
        toast.success('PDF print dialog opened — choose "Save as PDF"');
      }
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message || 'Export failed');
    } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Download data report</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Format</Label>
              <Select value={opts.format} onValueChange={(v: Format) => set({ format: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="word">Word (.doc)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Aspirants</Label>
              <Select value={opts.studentId} onValueChange={v => set({ studentId: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All aspirants</SelectItem>
                  {students.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Period</Label>
            <Select value={opts.rangeMode} onValueChange={(v: RangeMode) => set({ rangeMode: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="full">Full data (everything)</SelectItem>
                <SelectItem value="month">Specific month</SelectItem>
                <SelectItem value="custom">Custom date range</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {opts.rangeMode === 'month' && (
            <div className="space-y-1.5">
              <Label>Month</Label>
              <Input type="month" value={opts.month} onChange={e => set({ month: e.target.value })} />
            </div>
          )}
          {opts.rangeMode === 'custom' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>From</Label><Input type="date" value={opts.from} onChange={e => set({ from: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>To</Label><Input type="date" value={opts.to} onChange={e => set({ to: e.target.value })} /></div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Watermark text (leave blank for none)</Label>
            <Input value={opts.watermark} onChange={e => set({ watermark: e.target.value })} placeholder="e.g. CONFIDENTIAL" />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={opts.includeAi} onCheckedChange={c => set({ includeAi: !!c })} />
            Include the AI overview and suggestions
          </label>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={run} disabled={busy}>
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            Download
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}