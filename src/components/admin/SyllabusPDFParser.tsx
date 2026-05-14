import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Sparkles, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  onImport: (exam: any, mode: "merge" | "replace") => void;
}

export function SyllabusPDFParser({ onImport }: Props) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [examName, setExamName] = useState("");
  const [loading, setLoading] = useState(false);
  const [parsed, setParsed] = useState<any | null>(null);

  const handleParse = async () => {
    if (!file) { toast.error("Choose a PDF first"); return; }
    setLoading(true);
    try {
      // Upload to storage
      const path = `syllabus/${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from("pdf_uploads").upload(path, file);
      if (upErr) throw upErr;

      const { data, error } = await supabase.functions.invoke("parse-syllabus-pdf", {
        body: { filePath: path, examName },
      });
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

  const reset = () => { setFile(null); setExamName(""); setParsed(null); };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
      <DialogTrigger asChild>
        <Button variant="outline"><Sparkles className="mr-2 h-4 w-4" />Parse Syllabus PDF (AI)</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>AI Syllabus Parser</DialogTitle>
        </DialogHeader>
        {!parsed ? (
          <div className="space-y-3">
            <Input placeholder="Exam name (optional, e.g. UPSC CSE)" value={examName} onChange={(e) => setExamName(e.target.value)} />
            <Input type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            <p className="text-xs text-muted-foreground">AI splits the PDF into Subjects → Topics → Microtopics by paper/tier. You can edit anything afterwards.</p>
            <Button onClick={handleParse} disabled={loading || !file} className="w-full">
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
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => { onImport(parsed, "merge"); setOpen(false); reset(); }}>Merge into list</Button>
              <Button className="flex-1" onClick={() => { onImport(parsed, "replace"); setOpen(false); reset(); }}>Add as new exam</Button>
            </div>
            <Button variant="ghost" size="sm" className="w-full" onClick={() => setParsed(null)}>Re-parse</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
