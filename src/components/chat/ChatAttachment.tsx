import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Paperclip, ImageIcon, Mic, Square, X, FileIcon, Loader2, Download } from 'lucide-react';
import { toast } from 'sonner';

export interface PendingAttachment {
  file: Blob;
  name: string;
  type: 'image' | 'audio' | 'file';
  previewUrl?: string;
}

const BUCKET = 'chat-attachments';

export async function uploadAttachment(userId: string, att: PendingAttachment) {
  const ext = att.name.includes('.') ? att.name.split('.').pop() : 'bin';
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, att.file, {
    contentType: (att.file as File).type || 'application/octet-stream',
  });
  if (error) throw error;
  return { attachment_path: path, attachment_type: att.type, attachment_name: att.name };
}

/** Renders an attachment bubble; resolves a short-lived signed URL for the private bucket. */
export function AttachmentBubble({ path, type, name }: { path: string; type?: string | null; name?: string | null }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60).then(({ data }) => {
      if (active) setUrl(data?.signedUrl ?? null);
    });
    return () => { active = false; };
  }, [path]);

  if (!url) return <div className="mt-1 text-xs opacity-70">Loading attachment…</div>;

  if (type === 'image') {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="mt-1 block">
        <img src={url} alt={name || 'Shared image'} className="max-h-56 rounded-lg border border-border object-cover" />
      </a>
    );
  }
  if (type === 'audio') {
    return <audio controls src={url} className="mt-1 h-9 w-56 max-w-full" />;
  }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer"
      className="mt-1 inline-flex items-center gap-2 rounded-md border border-border/60 px-2 py-1 text-xs underline-offset-2 hover:underline">
      <FileIcon className="h-3.5 w-3.5" />{name || 'Attachment'}<Download className="h-3 w-3" />
    </a>
  );
}

/** Attach buttons (image / file / voice) plus a preview strip. */
export function AttachmentPicker({
  pending, onChange, disabled,
}: { pending: PendingAttachment | null; onChange: (a: PendingAttachment | null) => void; disabled?: boolean }) {
  const imageRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);

  const pick = (file: File, type: PendingAttachment['type']) => {
    if (file.size > 20 * 1024 * 1024) { toast.error('Files must be under 20 MB'); return; }
    onChange({ file, name: file.name, type, previewUrl: type === 'image' ? URL.createObjectURL(file) : undefined });
  };

  const startRecording = async () => {
    try {
      setBusy(true);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        const ext = (rec.mimeType || 'audio/webm').includes('mp4') ? 'm4a' : 'webm';
        onChange({ file: blob, name: `voice-note-${Date.now()}.${ext}`, type: 'audio' });
        stream.getTracks().forEach(t => t.stop());
      };
      rec.start();
      recorderRef.current = rec;
      setRecording(true);
    } catch {
      toast.error('Microphone access was blocked');
    } finally { setBusy(false); }
  };

  const stopRecording = () => {
    recorderRef.current?.stop();
    recorderRef.current = null;
    setRecording(false);
  };

  return (
    <div className="flex flex-col gap-2">
      {pending && (
        <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-2 py-1 text-xs">
          {pending.type === 'image' && pending.previewUrl
            ? <img src={pending.previewUrl} alt="Attachment preview" className="h-8 w-8 rounded object-cover" />
            : pending.type === 'audio' ? <Mic className="h-3.5 w-3.5" /> : <FileIcon className="h-3.5 w-3.5" />}
          <span className="truncate max-w-[180px]">{pending.name}</span>
          <button type="button" onClick={() => onChange(null)} aria-label="Remove attachment">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      <div className="flex items-center gap-1">
        <input ref={imageRef} type="file" accept="image/*" hidden
          onChange={e => { const f = e.target.files?.[0]; if (f) pick(f, 'image'); e.target.value = ''; }} />
        <input ref={fileRef} type="file" hidden
          onChange={e => { const f = e.target.files?.[0]; if (f) pick(f, 'file'); e.target.value = ''; }} />
        <Button type="button" variant="ghost" size="icon" title="Attach image" disabled={disabled}
          onClick={() => imageRef.current?.click()}><ImageIcon className="h-4 w-4" /></Button>
        <Button type="button" variant="ghost" size="icon" title="Attach file" disabled={disabled}
          onClick={() => fileRef.current?.click()}><Paperclip className="h-4 w-4" /></Button>
        <Button type="button" variant={recording ? 'destructive' : 'ghost'} size="icon"
          title={recording ? 'Stop recording' : 'Record voice note'} disabled={disabled || busy}
          onClick={recording ? stopRecording : startRecording}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </Button>
        {recording && <span className="text-xs text-destructive animate-pulse">Recording…</span>}
      </div>
    </div>
  );
}