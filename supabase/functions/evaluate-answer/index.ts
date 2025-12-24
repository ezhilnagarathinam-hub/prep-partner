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
    const { questionText, modelAnswer, studentAnswer, maxMarks } = await req.json();
    
    if (!questionText || !modelAnswer || !studentAnswer) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    console.log("Evaluating student answer...");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { 
            role: "system", 
            content: `You are an expert exam evaluator. Evaluate student answers against model answers for descriptive/essay questions. Be fair but thorough in your assessment. Consider content accuracy, structure, completeness, and clarity.`
          },
          { 
            role: "user", 
            content: `Evaluate this student answer:

**Question:** ${questionText}

**Model Answer (Reference):** ${modelAnswer}

**Student's Answer:** ${studentAnswer}

**Maximum Marks:** ${maxMarks}

Please evaluate and return a JSON response with:
{
  "marks_awarded": <number between 0 and ${maxMarks}>,
  "percentage": <percentage score>,
  "feedback": "<detailed feedback for the student>",
  "strengths": ["<list of what the student did well>"],
  "improvements": ["<list of areas to improve>"],
  "key_points_covered": ["<key points from model answer that were covered>"],
  "key_points_missed": ["<key points that were missed>"]
}`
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
      
      throw new Error(`AI evaluation failed: ${errorText}`);
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content;
    
    if (!content) {
      throw new Error("No evaluation returned from AI");
    }

    const evaluation = JSON.parse(content);
    console.log("Evaluation complete:", evaluation.marks_awarded, "/", maxMarks);

    return new Response(
      JSON.stringify({ 
        success: true, 
        evaluation
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error("Error evaluating answer:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});