import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Sparkles, Upload, ClipboardPaste } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

interface Props {
  existingExams?: { id: string; name: string; subjects: any[] }[];
  onImport: (exam: any, mode: "merge" | "replace", targetExamId?: string) => void;
}

export function SyllabusPDFParser({ onImport, existingExams = [] }: Props) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [mode, setMode] = useState<"pdf" | "text">("pdf");
  const [examName, setExamName] = useState("");
  const [loading, setLoading] = useState(false);
  const [parsed, setParsed] = useState<any | null>(null);
  const [showMergePicker, setShowMergePicker] = useState(false);
  const [targetExamId, setTargetExamId] = useState<string>("");

  const handleParse = async () => {
    if (mode === "pdf" && !file) { toast.error("Choose a PDF first"); return; }
    if (mode === "text" && !pastedText.trim()) { toast.error("Paste syllabus text first"); return; }
    setLoading(true);
    try {
      let body: any = { examName };
      if (mode === "pdf" && file) {
        if (!user) throw new Error("Please sign in to upload the syllabus PDF");
        const path = `${user.id}/syllabus/${Date.now()}-${file.name}`;
        const { error: upErr } = await supabase.storage.from("pdf_uploads").upload(path, file);
        if (upErr) throw upErr;
        body.filePath = path;
      } else {
        body.rawText = pastedText;
      }
      const { data, error } = await supabase.functions.invoke("parse-syllabus-pdf", { body });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "Parse failed");
      setParsed(data.exam);
      toast.success("Syllabus parsed! Review and import.");
    } catch (e: any) {
      toast.error(e.message || "Failed to parse syllabus");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => { setFile(null); setPastedText(""); setExamName(""); setParsed(null); setShowMergePicker(false); setTargetExamId(""); };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
      <DialogTrigger asChild>
        <Button variant="outline"><Sparkles className="mr-2 h-4 w-4" />Parse Syllabus (AI)</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>AI Syllabus Parser</DialogTitle>
        </DialogHeader>
        {!parsed ? (
          <div className="space-y-3">
            <Input placeholder="Exam name (optional, e.g. UPSC CSE)" value={examName} onChange={(e) => setExamName(e.target.value)} />
            <Tabs value={mode} onValueChange={(v) => setMode(v as any)}>
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="pdf"><Upload className="mr-2 h-4 w-4" />Upload PDF</TabsTrigger>
                <TabsTrigger value="text"><ClipboardPaste className="mr-2 h-4 w-4" />Paste Text</TabsTrigger>
              </TabsList>
              <TabsContent value="pdf" className="space-y-2 pt-3">
                <Input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                <p className="text-xs text-muted-foreground">Upload a syllabus PDF (≤15MB).</p>
              </TabsContent>
              <TabsContent value="text" className="space-y-2 pt-3">
                <Textarea
                  placeholder="Paste the full syllabus text here..."
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  className="min-h-[220px] font-mono text-xs"
                />
                <p className="text-xs text-muted-foreground">Paste from any source — AI splits it into Subjects → Topics → Microtopics.</p>
              </TabsContent>
            </Tabs>
            <Button onClick={handleParse} disabled={loading} className="w-full">
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
              Parse with AI
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-lg border border-border p-3 max-h-[50vh] overflow-y-auto">
              <h3 className="font-semibold mb-2">{parsed.name}</h3>
              {parsed.subjects.map((s: any) => (
                <div key={s.id} className="ml-2 mb-2">
                  <div className="font-medium text-sm">📚 {s.name} <span className="text-muted-foreground text-xs">({s.topics.length} topics)</span></div>
                  {s.topics.map((t: any) => (
                    <div key={t.id} className="ml-4 text-xs text-muted-foreground">
                      • {t.name} ({t.microTopics.length} microtopics)
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <p className="text-xs text-amber-600 dark:text-amber-400">⚠ Review carefully. AI only extracts what's clearly in the source — fill any gaps manually after import.</p>
            {!showMergePicker ? (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  disabled={existingExams.length === 0}
                  onClick={() => setShowMergePicker(true)}
                >
                  Merge into existing exam
                </Button>
                <Button className="flex-1" onClick={() => {
                  if (confirm("Add this as a new exam in the configuration?")) { onImport(parsed, "replace"); setOpen(false); reset(); }
                }}>Add as new exam</Button>
              </div>
            ) : (
              <div className="space-y-2 rounded-lg border border-border p-3">
                <p className="text-sm font-medium">Merge into which exam?</p>
                <Select value={targetExamId} onValueChange={setTargetExamId}>
                  <SelectTrigger><SelectValue placeholder="Select target exam" /></SelectTrigger>
                  <SelectContent>
                    {existingExams.map(e => (
                      <SelectItem key={e.id} value={e.id}>{e.name} ({e.subjects.length} subjects)</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Subjects from the parsed syllabus will be added under this exam. If a subject with the same name already exists, its topics/microtopics will be merged into it; otherwise it will be added as a new subject.
                </p>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" className="flex-1" onClick={() => setShowMergePicker(false)}>Back</Button>
                  <Button
                    size="sm"
                    className="flex-1"
                    disabled={!targetExamId}
                    onClick={() => {
                      const target = existingExams.find(e => e.id === targetExamId);
                      if (!target) return;
                      if (confirm(`Merge parsed subjects into "${target.name}"?`)) {
                        onImport(parsed, "merge", targetExamId);
                        setOpen(false); reset();
                      }
                    }}
                  >Confirm merge</Button>
                </div>
              </div>
            )}
            <Button variant="ghost" size="sm" className="w-full" onClick={() => setParsed(null)}>Re-parse</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
