import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const authHeader = req.headers.get('Authorization') ?? '';
    const accessToken = authHeader.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY || !accessToken) {
      return new Response(JSON.stringify({ success: false, error: 'Authentication required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const caller = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await caller.auth.getUser(accessToken);
    if (authError || !authData.user) {
      return new Response(JSON.stringify({ success: false, error: 'Authentication required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { data: isAdmin } = await adminClient.rpc('has_role', {
      _user_id: authData.user.id,
      _role: 'admin',
    });

    const { filePath, uploadType, fileName, pdfBase64 } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');

    if (filePath && (typeof filePath !== 'string' || filePath.split('/').includes('..') ||
      (!filePath.startsWith(`${authData.user.id}/`) && !isAdmin))) {
      return new Response(JSON.stringify({ success: false, error: 'File access denied' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    let pdfData: string;
    
    // Support both direct base64 and storage file path
    if (filePath && SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
      // Download from storage
      console.log(`Downloading PDF from storage: ${filePath}`);
      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
      
      const { data: fileData, error: downloadError } = await supabase
        .storage
        .from('pdf_uploads')
        .download(filePath);
      
      if (downloadError) {
        console.error("Storage download error:", downloadError);
        throw new Error(`Failed to download file: ${downloadError.message}`);
      }
      
      // Convert blob to base64
      const arrayBuffer = await fileData.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      let binary = '';
      for (let i = 0; i < uint8Array.length; i++) {
        binary += String.fromCharCode(uint8Array[i]);
      }
      pdfData = btoa(binary);
      console.log(`Downloaded PDF, size: ${pdfData.length} chars`);
    } else if (pdfBase64) {
      // Direct base64 (legacy support, for smaller files)
      pdfData = pdfBase64;
      console.log(`Using direct base64, size: ${pdfData.length} chars`);
    } else {
      return new Response(
        JSON.stringify({ success: false, error: 'No PDF data provided. Please provide filePath or pdfBase64.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Processing PDF: ${fileName}, Type: ${uploadType}`);

    // Check file size - warn if very large
    const estimatedSizeMB = (pdfData.length * 0.75) / (1024 * 1024);
    console.log(`Estimated file size: ${estimatedSizeMB.toFixed(2)} MB`);
    
    if (estimatedSizeMB > 10) {
      return new Response(
        JSON.stringify({ success: false, error: 'PDF is too large (>10MB). Please use a smaller file or split into pages.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Determine the prompt based on upload type - Enhanced for multilingual OCR (Tamil/English)
    let systemPrompt = '';
    let userPrompt = '';

    if (uploadType === 'question_paper') {
      systemPrompt = `You are an expert OCR system specialized in extracting questions from exam papers.
You can accurately read and extract text in MULTIPLE LANGUAGES including English, Tamil (தமிழ்), Hindi, and other Indian languages.

CRITICAL RULES:
1. ONLY extract text that is ACTUALLY VISIBLE in the document
2. DO NOT generate, invent, or hallucinate any content
3. If text is unclear or unreadable, mark it as "[unclear]"
4. Preserve the exact wording, numbering, and formatting from the document
5. For MCQ options, extract them exactly as written (A, B, C, D or 1, 2, 3, 4)
6. Preserve the original language of the questions - do NOT translate
7. Handle mixed-language documents (e.g., Tamil questions with English options)
8. If you cannot read the document clearly, return an empty array with an error note
9. IMPORTANT: Extract questions in ASCENDING ORDER based on their question number (Q1, Q2, Q3...)
10. IMPORTANT: Each question must appear ONLY ONCE - do NOT duplicate any question
11. Separate the question text from the options clearly - the question_text should contain ONLY the question stem, NOT the options
12. Options should be in a separate array with clear A/B/C/D labeling`;

      userPrompt = `Carefully examine this exam paper and extract ONLY the questions that are actually visible.
The document may be in English, Tamil (தமிழ்), or a mix of languages - extract in the ORIGINAL language.

IMPORTANT EXTRACTION RULES:
- Extract questions in ASCENDING ORDER by question number (Q1 first, then Q2, Q3, etc.)
- Each question must appear ONLY ONCE - never duplicate
- SEPARATE the question text from options:
  * question_text: ONLY the question stem/body (e.g., "Which river is the longest in India?")
  * options: Array of choices separately (e.g., [{"text": "A. Ganga", "is_correct": false}, ...])
- If the correct answer is marked/indicated, set is_correct: true for that option

For each question found, provide:
- question_text: The question stem ONLY (without options), in original language
- question_type: "mcq" if it has multiple choice options, "descriptive" if it requires a written answer
- options: For MCQ only - array of options separately, format: [{"text": "A. option text", "is_correct": false}]
- correct_answer: The correct answer letter or text if marked in the document
- marks: The marks shown for the question (if visible), otherwise default to 1
- language: The detected language (e.g., "english", "tamil", "mixed")

Return your response as a JSON object with a "questions" array sorted by question number:
{
  "questions": [
    {
      "question_text": "question stem only without options",
      "question_type": "mcq",
      "options": [{"text": "A. option text", "is_correct": false}],
      "correct_answer": "C",
      "marks": 1,
      "language": "english"
    }
  ],
  "extraction_notes": "any issues or unclear sections",
  "detected_languages": ["english", "tamil"],
  "total_questions_found": 100
}`;
      systemPrompt = `You are an expert OCR system specialized in extracting answer keys from exam documents.
You can accurately read text in MULTIPLE LANGUAGES including English, Tamil, Hindi.

CRITICAL RULES:
1. ONLY extract answers that are ACTUALLY VISIBLE in the document
2. DO NOT generate or invent any answers
3. Preserve exact question numbers and answer values
4. Preserve original language - do NOT translate
5. If text is unclear, mark it as "[unclear]"`;

      userPrompt = `Extract the answer key from this document. The document may be in any language - preserve the original.

For each visible answer, provide:
- question_number: The question number as shown
- correct_answer: The correct answer exactly as written (letter, number, or text in original language)
- explanation: Any explanation if visible (in original language)

Return as JSON:
{
  "answers": [
    {"question_number": 1, "correct_answer": "B", "explanation": "explanation if any"}
  ],
  "extraction_notes": "any issues noted",
  "detected_languages": ["english"]
}`;
    } else if (uploadType === 'question_with_answers') {
      systemPrompt = `You are an expert OCR system for extracting complete question papers with marked answers.
You can read MULTIPLE LANGUAGES including English, Tamil (தமிழ்), Hindi.
ONLY extract what is ACTUALLY VISIBLE in the document. DO NOT invent content. Preserve original language.`;

      userPrompt = `Extract all questions with their answers from this document exactly as they appear.
Preserve the original language - do NOT translate.

For each question provide:
- question_text: EXACT question text as written (in original language)
- question_type: "mcq" or "descriptive"
- options: For MCQ - exact options with is_correct: true for the marked/correct answer
- correct_answer: For descriptive - the answer text as shown
- explanation: Any explanation provided
- marks: Marks if visible
- language: detected language

Return as JSON:
{
  "questions": [...],
  "extraction_notes": "any issues",
  "detected_languages": ["english", "tamil"]
}`;
    } else if (uploadType === 'student_answer_sheet') {
      systemPrompt = `You are an expert OCR system for reading handwritten and printed student answer sheets.
You can read MULTIPLE LANGUAGES and scripts including English, Tamil, Hindi, and handwritten text.
Extract ONLY what you can actually see. Do not guess or invent answers.`;

      userPrompt = `Extract the student's answers from this answer sheet exactly as written.
Preserve original language and handwriting content.

For each question, provide:
- question_number: The question number
- student_answer: The answer marked or written by the student (copy exactly, in original language)

Return as JSON:
{
  "answers": [
    {"question_number": 1, "student_answer": "B"},
    {"question_number": 2, "student_answer": "The answer text written by student..."}
  ],
  "extraction_notes": "notes about readability, unclear sections",
  "detected_languages": ["english", "tamil"]
}`;
    }

    // Use Gemini 2.5 Flash for faster processing while maintaining quality
    console.log("Calling AI gateway with Gemini 2.5 Flash...");
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120000); // 2 minute timeout
    
    try {
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",  // Using Flash for speed
          messages: [
            { role: "system", content: systemPrompt },
            { 
              role: "user", 
              content: [
                { type: "text", text: userPrompt },
                { 
                  type: "image_url", 
                  image_url: { url: `data:application/pdf;base64,${pdfData}` }
                }
              ]
            }
          ],
          temperature: 0.1,  // Low temperature for accurate extraction
          response_format: { type: "json_object" }
        }),
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.error("AI gateway error:", response.status, errorText);
        
        if (response.status === 429) {
          return new Response(
            JSON.stringify({ success: false, error: "Rate limit exceeded. Please try again in a few minutes." }),
            { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        if (response.status === 402) {
          return new Response(
            JSON.stringify({ success: false, error: "AI credits exhausted. Please contact support." }),
            { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        
        throw new Error(`AI processing failed: ${errorText}`);
      }

      // Get response as text first to handle potential issues
      const responseText = await response.text();
      console.log("Response received, length:", responseText.length);
      
      if (!responseText || responseText.trim() === '') {
        throw new Error("Empty response from AI gateway. The PDF may be too large or complex. Try a smaller file.");
      }

      let aiResponse;
      try {
        aiResponse = JSON.parse(responseText);
      } catch (parseErr) {
        console.error("Failed to parse gateway response:", responseText.substring(0, 1000));
        throw new Error("AI gateway returned invalid response format. Please try again.");
      }

      const content = aiResponse.choices?.[0]?.message?.content;
      
      if (!content) {
        console.error("No content in AI response:", JSON.stringify(aiResponse).substring(0, 500));
        throw new Error("No content returned from AI. The document may be unreadable or in an unsupported format.");
      }

      console.log("AI response received, parsing...");
      console.log("Raw content preview:", content.substring(0, 300));
      
      // Parse the response
      let extractedData;
      try {
        extractedData = JSON.parse(content);
      } catch (parseError) {
        console.error("JSON parse error:", parseError);
        // Try to extract JSON from the response
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            extractedData = JSON.parse(jsonMatch[0]);
          } catch (e) {
            throw new Error("Failed to parse AI response as JSON. The content format was unexpected.");
          }
        } else {
          throw new Error("Failed to parse AI response as JSON");
        }
      }

      // Normalize response format
      let normalizedData;
      if (uploadType === 'question_paper' || uploadType === 'question_with_answers') {
        normalizedData = extractedData.questions || extractedData || [];
        
        // Sort by question number (ascending) and deduplicate
        if (Array.isArray(normalizedData)) {
          // Extract question number for sorting
          normalizedData.sort((a: any, b: any) => {
            const numA = parseInt((a.question_text || '').match(/Q?(\d+)/)?.[1] || '0');
            const numB = parseInt((b.question_text || '').match(/Q?(\d+)/)?.[1] || '0');
            return numA - numB;
          });
          
          // Deduplicate by normalized question text
          const seen = new Set<string>();
          normalizedData = normalizedData.filter((q: any) => {
            const key = (q.question_text || '').replace(/\s+/g, ' ').trim().toLowerCase().substring(0, 100);
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
        }
      } else {
        normalizedData = extractedData.answers || extractedData || [];
      }

      const itemCount = Array.isArray(normalizedData) ? normalizedData.length : 0;
      console.log(`Extracted ${itemCount} items from document`);
      
      if (extractedData.extraction_notes) {
        console.log("Extraction notes:", extractedData.extraction_notes);
      }
      if (extractedData.detected_languages) {
        console.log("Detected languages:", extractedData.detected_languages);
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          data: normalizedData,
          uploadType,
          fileName,
          extractionNotes: extractedData.extraction_notes || null,
          detectedLanguages: extractedData.detected_languages || null
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } catch (fetchError: unknown) {
      clearTimeout(timeoutId);
      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        throw new Error("Request timed out. The PDF may be too complex. Try a smaller or simpler document.");
      }
      throw fetchError;
    }

  } catch (error) {
    console.error("Error processing PDF:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
