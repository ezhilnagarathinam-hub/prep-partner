import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { text, syllabus } = await req.json();
    if (!text || typeof text !== "string" || !text.trim()) {
      return new Response(JSON.stringify({ success: false, error: "Task text is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const syllabusHint = syllabus
      ? `Available syllabus (match names EXACTLY when a task clearly belongs to one; otherwise leave blank):\n${JSON.stringify(syllabus).slice(0, 12000)}`
      : "No syllabus provided.";

    const system = `You split a pasted study-plan text into individual structured tasks.
Rules:
- Extract ONLY what is written. Never invent tasks, topics or references.
- If a detail is not stated, leave it empty / null (do not guess), except estimated_time which may default to 30.
- URLs in the text belong to the task they are listed under, as reference links.
- priority must be one of low, medium, high (default medium).
- subject_name / topic_name / micro_topic_name must be copied verbatim from the provided syllabus when there is an obvious match, otherwise empty string.`;

    const user = `${syllabusHint}

Pasted tasks:
"""
${text}
"""

Return JSON exactly as:
{"tasks":[{"title":"","description":"","estimated_time":30,"priority":"medium","subject_name":"","topic_name":"","micro_topic_name":"","references":[{"url":"","label":"","type":"link"}]}]}`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        response_format: { type: "json_object" },
        max_tokens: 8000,
      }),
    });

    if (res.status === 429) {
      return new Response(JSON.stringify({ success: false, error: "Rate limit reached, please retry shortly." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (res.status === 402) {
      return new Response(JSON.stringify({ success: false, error: "AI credits exhausted. Please add credits." }), {
        status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!res.ok) {
      const t = await res.text();
      console.error("AI gateway error", res.status, t);
      throw new Error(`AI request failed: ${t.slice(0, 300)}`);
    }

    const json = await res.json();
    let content: string = json.choices?.[0]?.message?.content ?? "";
    content = content.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    if (!content) throw new Error("Empty AI response");

    const parsed = JSON.parse(content);
    const tasks = Array.isArray(parsed.tasks) ? parsed.tasks : [];

    return new Response(JSON.stringify({ success: true, tasks }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("parse-tasks error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});