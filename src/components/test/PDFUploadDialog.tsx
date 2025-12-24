import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Progress } from '@/components/ui/progress';
import { Upload, FileText, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface PDFUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onQuestionsExtracted: (questions: any[], uploadType: string) => void;
}

export function PDFUploadDialog({ open, onOpenChange, onQuestionsExtracted }: PDFUploadDialogProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [uploadType, setUploadType] = useState<string>('question_paper');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        toast({
          title: 'Invalid file',
          description: 'Please upload a PDF file',
          variant: 'destructive'
        });
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast({
        title: 'No file selected',
        description: 'Please select a PDF file to upload',
        variant: 'destructive'
      });
      return;
    }

    setIsProcessing(true);
    setProgress(10);

    try {
      // Convert file to base64
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const base64 = (reader.result as string).split(',')[1];
          resolve(base64);
        };
        reader.onerror = reject;
      });
      reader.readAsDataURL(selectedFile);
      
      setProgress(30);
      const pdfBase64 = await base64Promise;
      
      setProgress(50);
      
      // Call the edge function to process PDF
      const { data, error } = await supabase.functions.invoke('process-pdf', {
        body: {
          pdfBase64,
          uploadType,
          fileName: selectedFile.name
        }
      });

      setProgress(90);

      if (error) {
        throw error;
      }

      if (!data.success) {
        throw new Error(data.error || 'Failed to process PDF');
      }

      setProgress(100);
      
      toast({
        title: 'PDF Processed',
        description: `Extracted ${data.data?.length || 0} items from the PDF`
      });

      onQuestionsExtracted(data.data || [], uploadType);
      onOpenChange(false);
      
      // Reset state
      setSelectedFile(null);
      setUploadType('question_paper');
      
    } catch (error: any) {
      console.error('PDF processing error:', error);
      toast({
        title: 'Processing Failed',
        description: error.message || 'Failed to process the PDF',
        variant: 'destructive'
      });
    } finally {
      setIsProcessing(false);
      setProgress(0);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Upload PDF</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Upload Type Selection */}
          <div className="space-y-3">
            <Label>What type of PDF is this?</Label>
            <RadioGroup value={uploadType} onValueChange={setUploadType}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="question_paper" id="question_paper" />
                <Label htmlFor="question_paper" className="font-normal cursor-pointer">
                  Question Paper (without answers)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="answer_key" id="answer_key" />
                <Label htmlFor="answer_key" className="font-normal cursor-pointer">
                  Answer Key Only
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="question_with_answers" id="question_with_answers" />
                <Label htmlFor="question_with_answers" className="font-normal cursor-pointer">
                  Question Paper with Answers
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* File Upload */}
          <div className="space-y-3">
            <Label>Select PDF File</Label>
            <div 
              className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              {selectedFile ? (
                <div className="flex items-center justify-center gap-2">
                  <FileText className="h-8 w-8 text-primary" />
                  <div className="text-left">
                    <p className="font-medium">{selectedFile.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Click to upload or drag and drop
                  </p>
                  <p className="text-xs text-muted-foreground">PDF files only</p>
                </>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={handleFileSelect}
            />
          </div>

          {/* Progress */}
          {isProcessing && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Processing PDF with AI...</span>
              </div>
              <Progress value={progress} />
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isProcessing}>
              Cancel
            </Button>
            <Button onClick={handleUpload} disabled={!selectedFile || isProcessing}>
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                'Process PDF'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}