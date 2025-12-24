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

    console.log(`Processing PDF: ${fileName}, Type: ${uploadType}`);

    // Determine the prompt based on upload type
    let systemPrompt = '';
    let userPrompt = '';

    if (uploadType === 'question_paper') {
      systemPrompt = `You are an expert at extracting questions from exam papers. Extract each question with its options (if MCQ) and identify the question type.`;
      userPrompt = `Extract all questions from this exam paper. For each question provide:
- question_text: The full question text
- question_type: "mcq" for multiple choice or "descriptive" for essay/long answer
- options: Array of options (for MCQ only), each with {text: string, is_correct: false}
- marks: Estimated marks for the question (default 1 for MCQ)

Return a JSON array of questions. Example:
[
  {
    "question_text": "What is the capital of India?",
    "question_type": "mcq",
    "options": [
      {"text": "Mumbai", "is_correct": false},
      {"text": "New Delhi", "is_correct": false},
      {"text": "Kolkata", "is_correct": false},
      {"text": "Chennai", "is_correct": false}
    ],
    "marks": 1
  }
]`;
    } else if (uploadType === 'answer_key') {
      systemPrompt = `You are an expert at extracting answer keys from exam papers.`;
      userPrompt = `Extract the answer key from this document. For each question, provide:
- question_number: The question number
- correct_answer: The correct option letter (A, B, C, D) or text
- explanation: Any explanation provided (optional)

Return a JSON array. Example:
[
  {"question_number": 1, "correct_answer": "B", "explanation": "New Delhi is the capital of India"}
]`;
    } else if (uploadType === 'question_with_answers') {
      systemPrompt = `You are an expert at extracting questions with their answers from exam materials.`;
      userPrompt = `Extract all questions with their answers from this document. For each question provide:
- question_text: The full question text
- question_type: "mcq" for multiple choice or "descriptive" for essay/long answer
- options: Array of options (for MCQ), each with {text: string, is_correct: boolean}
- correct_answer: The correct answer text (for descriptive)
- explanation: Any explanation provided
- marks: Marks for the question

Return a JSON array of complete questions with answers marked.`;
    } else if (uploadType === 'student_answer_sheet') {
      systemPrompt = `You are an expert at reading student answer sheets using OCR.`;
      userPrompt = `Extract the student's answers from this answer sheet. For each question, provide:
- question_number: The question number
- student_answer: The answer written/marked by the student (option letter for MCQ, text for descriptive)

Return a JSON array. Example:
[
  {"question_number": 1, "student_answer": "B"},
  {"question_number": 2, "student_answer": "The capital of India is New Delhi..."}
]`;
    }

    // Call Lovable AI with the PDF image
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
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
        response_format: { type: "json_object" }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ success: false, error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ success: false, error: "AI credits exhausted. Please add credits." }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      throw new Error(`AI processing failed: ${errorText}`);
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content;
    
    if (!content) {
      throw new Error("No content returned from AI");
    }

    console.log("AI response received, parsing...");
    
    // Parse the response
    let extractedData;
    try {
      extractedData = JSON.parse(content);
    } catch (parseError) {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        extractedData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("Failed to parse AI response as JSON");
      }
    }

    console.log(`Extracted ${Array.isArray(extractedData) ? extractedData.length : 0} items`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        data: extractedData,
        uploadType,
        fileName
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