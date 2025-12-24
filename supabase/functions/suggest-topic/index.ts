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
    const { questionText, examType } = await req.json();
    
    if (!questionText) {
      return new Response(
        JSON.stringify({ success: false, error: 'Question text is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    console.log("Suggesting topic for question...");

    const examContext = examType ? `This question is from ${examType} exam preparation.` : '';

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
            content: `You are an expert at categorizing exam questions for Indian competitive exams (UPSC, TNPSC, SSC, Banking, etc.). Analyze questions and suggest appropriate subject, topic, and micro-topic classifications.`
          },
          { 
            role: "user", 
            content: `Analyze this question and suggest the appropriate categorization:

**Question:** ${questionText}

${examContext}

Return a JSON response with:
{
  "subject": "<main subject like History, Geography, Polity, Economics, Science, Current Affairs, etc.>",
  "topic": "<specific topic within the subject>",
  "micro_topic": "<very specific sub-topic if applicable>",
  "difficulty": "<easy/medium/hard>",
  "reasoning": "<brief explanation for this categorization>"
}`
          }
        ],
        response_format: { type: "json_object" }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI suggestion failed: ${errorText}`);
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content;
    
    if (!content) {
      throw new Error("No suggestion returned from AI");
    }

    const suggestion = JSON.parse(content);
    console.log("Topic suggestion:", suggestion.subject, ">", suggestion.topic);

    return new Response(
      JSON.stringify({ 
        success: true, 
        suggestion
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error("Error suggesting topic:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});