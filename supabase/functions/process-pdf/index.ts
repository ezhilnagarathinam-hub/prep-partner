import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { pdfBase64, uploadType, fileName } = await req.json();
    
    if (!pdfBase64) {
      return new Response(
        JSON.stringify({ success: false, error: 'No PDF data provided' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    console.log(`Processing PDF: ${fileName}, Type: ${uploadType}, Size: ${pdfBase64.length} chars`);

    // Determine the prompt based on upload type - Enhanced for better OCR accuracy
    let systemPrompt = '';
    let userPrompt = '';

    if (uploadType === 'question_paper') {
      systemPrompt = `You are an expert OCR system specialized in extracting questions from exam papers. 
Your task is to perform ACCURATE TEXT EXTRACTION from the provided document image.

CRITICAL RULES:
1. ONLY extract text that is ACTUALLY VISIBLE in the document
2. DO NOT generate, invent, or hallucinate any content
3. If text is unclear or unreadable, mark it as "[unclear]"
4. Preserve the exact wording, numbering, and formatting from the document
5. For MCQ options, extract them exactly as written (A, B, C, D or 1, 2, 3, 4)
6. If you cannot read the document clearly, return an empty array with an error note`;

      userPrompt = `Carefully examine this exam paper image and extract ONLY the questions that are actually visible.

For each question found, provide:
- question_text: The EXACT text of the question as written in the document
- question_type: "mcq" if it has multiple choice options, "descriptive" if it requires a written answer
- options: For MCQ only - array of the EXACT options as written, format: [{"text": "option text", "is_correct": false}]
- marks: The marks shown for the question (if visible), otherwise default to 1

IMPORTANT: 
- Only include questions you can actually see in the document
- Copy the text EXACTLY as it appears
- Do not paraphrase or modify the questions
- If an option letter/number is visible (A, B, C, D), include it in the text

Return your response as a JSON object with a "questions" array:
{
  "questions": [
    {
      "question_text": "exact question text from document",
      "question_type": "mcq",
      "options": [{"text": "A) exact option text", "is_correct": false}],
      "marks": 1
    }
  ],
  "extraction_notes": "any issues or unclear sections"
}`;
    } else if (uploadType === 'answer_key') {
      systemPrompt = `You are an expert OCR system specialized in extracting answer keys from exam documents.
Your task is to perform ACCURATE TEXT EXTRACTION.

CRITICAL RULES:
1. ONLY extract answers that are ACTUALLY VISIBLE in the document
2. DO NOT generate or invent any answers
3. Preserve exact question numbers and answer values
4. If text is unclear, mark it as "[unclear]"`;

      userPrompt = `Extract the answer key from this document. For each visible answer, provide:
- question_number: The question number as shown
- correct_answer: The correct answer exactly as written (letter, number, or text)
- explanation: Any explanation if visible

Return as JSON:
{
  "answers": [
    {"question_number": 1, "correct_answer": "B", "explanation": "explanation if any"}
  ],
  "extraction_notes": "any issues noted"
}`;
    } else if (uploadType === 'question_with_answers') {
      systemPrompt = `You are an expert OCR system for extracting complete question papers with marked answers.
ONLY extract what is ACTUALLY VISIBLE in the document. DO NOT invent content.`;

      userPrompt = `Extract all questions with their answers from this document exactly as they appear.

For each question provide:
- question_text: EXACT question text as written
- question_type: "mcq" or "descriptive"
- options: For MCQ - exact options with is_correct: true for the marked/correct answer
- correct_answer: For descriptive - the answer text as shown
- explanation: Any explanation provided
- marks: Marks if visible

Return as JSON:
{
  "questions": [...],
  "extraction_notes": "any issues"
}`;
    } else if (uploadType === 'student_answer_sheet') {
      systemPrompt = `You are an expert OCR system for reading handwritten and printed student answer sheets.
Extract ONLY what you can actually see. Do not guess or invent answers.`;

      userPrompt = `Extract the student's answers from this answer sheet exactly as written.

For each question, provide:
- question_number: The question number
- student_answer: The answer marked or written by the student (copy exactly)

Return as JSON:
{
  "answers": [
    {"question_number": 1, "student_answer": "B"},
    {"question_number": 2, "student_answer": "The answer text written by student..."}
  ],
  "extraction_notes": "notes about readability, unclear sections"
}`;
    }

    // Use Gemini 2.5 Pro for better OCR accuracy with complex documents
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",  // Using Pro for better accuracy
        messages: [
          { role: "system", content: systemPrompt },
          { 
            role: "user", 
            content: [
              { type: "text", text: userPrompt },
              { 
                type: "image_url", 
                image_url: { url: `data:application/pdf;base64,${pdfBase64}` }
              }
            ]
          }
        ],
        temperature: 0.1,  // Low temperature for more accurate extraction
        response_format: { type: "json_object" }
      }),
    });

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
    console.log("Response length:", responseText.length);
    
    if (!responseText || responseText.trim() === '') {
      throw new Error("Empty response from AI gateway. The PDF may be too large or complex.");
    }

    let aiResponse;
    try {
      aiResponse = JSON.parse(responseText);
    } catch (parseErr) {
      console.error("Failed to parse gateway response:", responseText.substring(0, 500));
      throw new Error("AI gateway returned invalid response format");
    }

    const content = aiResponse.choices?.[0]?.message?.content;
    
    if (!content) {
      console.error("No content in AI response:", JSON.stringify(aiResponse).substring(0, 500));
      throw new Error("No content returned from AI. The document may be unreadable.");
    }

    console.log("AI response received, parsing...");
    console.log("Raw content preview:", content.substring(0, 500));
    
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
          throw new Error("Failed to parse AI response as JSON");
        }
      } else {
        throw new Error("Failed to parse AI response as JSON");
      }
    }

    // Normalize response format
    let normalizedData;
    if (uploadType === 'question_paper' || uploadType === 'question_with_answers') {
      normalizedData = extractedData.questions || extractedData || [];
    } else {
      normalizedData = extractedData.answers || extractedData || [];
    }

    const itemCount = Array.isArray(normalizedData) ? normalizedData.length : 0;
    console.log(`Extracted ${itemCount} items from document`);
    
    if (extractedData.extraction_notes) {
      console.log("Extraction notes:", extractedData.extraction_notes);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        data: normalizedData,
        uploadType,
        fileName,
        extractionNotes: extractedData.extraction_notes || null
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error("Error processing PDF:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
