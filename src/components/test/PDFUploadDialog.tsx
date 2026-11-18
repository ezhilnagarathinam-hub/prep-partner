import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Progress } from '@/components/ui/progress';
import { Upload, FileText, Loader2, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useOwnerId } from '@/hooks/useOwnerId';

interface PDFUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onQuestionsExtracted: (questions: any[], uploadType: string) => void;
}

const MAX_FILE_SIZE_MB = 10;
const MAX_BASE64_SIZE = 500000; // 500KB for direct base64, larger files use storage

export function PDFUploadDialog({ open, onOpenChange, onQuestionsExtracted }: PDFUploadDialogProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const ownerId = useOwnerId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [uploadType, setUploadType] = useState<string>('question_paper');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState('');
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
      
      const sizeMB = file.size / (1024 * 1024);
      if (sizeMB > MAX_FILE_SIZE_MB) {
        toast({
          title: 'File too large',
          description: `Maximum file size is ${MAX_FILE_SIZE_MB}MB. Your file is ${sizeMB.toFixed(1)}MB.`,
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

    if (!user) {
      toast({
        title: 'Not authenticated',
        description: 'Please log in to upload files',
        variant: 'destructive'
      });
      return;
    }

    setIsProcessing(true);
    setProgress(10);
    setProgressText('Preparing file...');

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
      
      setProgress(20);
      setProgressText('Reading file...');
      const pdfBase64 = await base64Promise;
      
      let requestBody: { uploadType: string; fileName: string; filePath?: string; pdfBase64?: string };
      
      // For larger files, upload to storage first
      if (pdfBase64.length > MAX_BASE64_SIZE) {
        setProgress(30);
        setProgressText('Uploading to storage...');
        
        // Upload to Supabase storage
        const filePath = `${ownerId || user.id}/${Date.now()}_${selectedFile.name}`;
        const { error: uploadError } = await supabase
          .storage
          .from('pdf_uploads')
          .upload(filePath, selectedFile, {
            contentType: 'application/pdf',
            upsert: false
          });
        
        if (uploadError) {
          console.error('Storage upload error:', uploadError);
          throw new Error(`Failed to upload file: ${uploadError.message}`);
        }
        
        setProgress(50);
        setProgressText('Processing with AI (this may take 30-60 seconds)...');
        
        requestBody = {
          filePath,
          uploadType,
          fileName: selectedFile.name
        };
      } else {
        // Small files can use direct base64
        setProgress(40);
        setProgressText('Processing with AI...');
        
        requestBody = {
          pdfBase64,
          uploadType,
          fileName: selectedFile.name
        };
      }
      
      // Call the edge function to process PDF
      const { data, error } = await supabase.functions.invoke('process-pdf', {
        body: requestBody
      });

      setProgress(90);
      setProgressText('Finalizing...');

      if (error) {
        console.error('Edge function error:', error);
        throw new Error(error.message || 'Failed to process PDF');
      }

      if (!data.success) {
        throw new Error(data.error || 'Failed to process PDF');
      }

      setProgress(100);
      setProgressText('Complete!');
      
      const itemCount = data.data?.length || 0;
      const languageInfo = data.detectedLanguages?.length > 0 
        ? ` (${data.detectedLanguages.join(', ')})` 
        : '';
      
      toast({
        title: 'PDF Processed Successfully',
        description: `Extracted ${itemCount} items${languageInfo}`
      });

      if (data.extractionNotes) {
        console.log('Extraction notes:', data.extractionNotes);
      }

      onQuestionsExtracted(data.data || [], uploadType);
      onOpenChange(false);
      
      // Reset state
      setSelectedFile(null);
      setUploadType('question_paper');
      
    } catch (error: any) {
      console.error('PDF processing error:', error);
      toast({
        title: 'Processing Failed',
        description: error.message || 'Failed to process the PDF. Please try a smaller or clearer file.',
        variant: 'destructive'
      });
    } finally {
      setIsProcessing(false);
      setProgress(0);
      setProgressText('');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Upload PDF</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Language Support Note */}
          <div className="flex items-start gap-2 p-3 bg-muted rounded-lg text-sm">
            <AlertCircle className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
            <p className="text-muted-foreground">
              Supports multiple languages including <strong>English</strong>, <strong>Tamil (தமிழ்)</strong>, and mixed-language documents. Max file size: {MAX_FILE_SIZE_MB}MB.
            </p>
          </div>
          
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
                  <p className="text-xs text-muted-foreground">PDF files only (max {MAX_FILE_SIZE_MB}MB)</p>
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
                <span className="text-sm">{progressText || 'Processing...'}</span>
              </div>
              <Progress value={progress} />
              <p className="text-xs text-muted-foreground">
                Large files may take 30-60 seconds to process
              </p>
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
