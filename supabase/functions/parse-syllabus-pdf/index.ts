import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { filePath, pdfBase64, rawText, examName } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY missing");

    let pdfData = "";
    const usingText = typeof rawText === "string" && rawText.trim().length > 0;
    if (usingText) {
      // skip pdf handling; raw text path
    } else if (filePath && SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY) {
      const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
      const { data, error } = await sb.storage.from("pdf_uploads").download(filePath);
      if (error) throw new Error(`Download failed: ${error.message}`);
      const buf = new Uint8Array(await data.arrayBuffer());
      let bin = "";
      for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
      pdfData = btoa(bin);
    } else if (pdfBase64) {
      pdfData = pdfBase64;
    } else {
      return new Response(JSON.stringify({ success: false, error: "No PDF or text provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const sizeMB = (pdfData.length * 0.75) / (1024 * 1024);
    if (!usingText && sizeMB > 15) {
      return new Response(JSON.stringify({ success: false, error: "PDF too large (>15MB)" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const systemPrompt = `You are an expert exam syllabus parser. You analyze syllabus PDFs (UPSC, TNPSC, SSC, Banking, State PSC, etc.) and produce a STRICTLY structured JSON tree organized by paper / tier / stage when applicable.

RULES:
1. Identify exam papers/tiers/stages (e.g., Prelims Paper I, Prelims Paper II/CSAT, Mains Paper I-VII, Tier 1, Tier 2). If the syllabus has no explicit tiers, use a single subject group.
2. Each Paper/Tier becomes a Subject. If a Paper covers multiple academic subjects (e.g., Mains GS Paper 1 has History + Geography + Society), create a Subject per academic subject and prefix with the paper name (e.g., "Mains GS-I: History").
3. Topics = major sections within a subject. Microtopics = specific items inside each topic.
4. Estimate study time per microtopic in MINUTES (between 20 and 120 based on depth).
5. Do NOT invent content not in the PDF. If a section is unclear, omit it.
6. Preserve original language wording.
7. Output STRICT JSON only - no markdown, no commentary.`;

    const userPrompt = `Parse the ${usingText ? "syllabus text below" : "attached syllabus PDF"}${examName ? ` for the exam "${examName}"` : ""} into the following JSON shape:

{
  "exam_name": "<inferred or provided exam name>",
  "subjects": [
    {
      "name": "<Paper/Tier or academic subject name>",
      "topics": [
        {
          "name": "<topic name>",
          "estimated_time": <minutes>,
          "microTopics": [
            { "name": "<microtopic>", "estimated_time": <minutes>, "description": "<one short line>" }
          ]
        }
      ]
    }
  ]
}

Return ONLY this JSON object.${usingText ? `\n\nSYLLABUS TEXT:\n${rawText}` : ""}`;

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: usingText
            ? userPrompt
            : [
                { type: "text", text: userPrompt },
                { type: "image_url", image_url: { url: `data:application/pdf;base64,${pdfData}` } },
              ] },
        ],
        response_format: { type: "json_object" },
        max_tokens: 16000,
      }),
    });

    if (!aiResp.ok) {
      const txt = await aiResp.text();
      console.error("AI error", aiResp.status, txt);
      throw new Error(`AI parse failed: ${txt}`);
    }

    const aiJson = await aiResp.json();
    console.log("AI finish reason:", aiJson.choices?.[0]?.finish_reason, "usage:", aiJson.usage);
    let content = aiJson.choices?.[0]?.message?.content;
    if (!content) throw new Error(`Empty AI response (finish_reason=${aiJson.choices?.[0]?.finish_reason})`);
    // Strip markdown fences if present
    content = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "");
    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch {
      const m = content.match(/\{[\s\S]*\}/);
      if (!m) throw new Error("AI returned non-JSON content");
      parsed = JSON.parse(m[0]);
    }

    // Normalise into the app's exam tree shape (with ids)
    const examId = crypto.randomUUID();
    const exam = {
      id: examId,
      name: parsed.exam_name || examName || "Imported Exam",
      subjects: (parsed.subjects || []).map((s: any) => {
        const subjectId = crypto.randomUUID();
        return {
          id: subjectId,
          name: s.name,
          examId,
          topics: (s.topics || []).map((t: any) => {
            const topicId = crypto.randomUUID();
            return {
              id: topicId,
              name: t.name,
              subjectId,
              estimatedTime: t.estimated_time ?? 60,
              description: t.description ?? "",
              referenceLinks: [],
              microTopics: (t.microTopics || t.micro_topics || []).map((m: any) => ({
                id: crypto.randomUUID(),
                name: m.name,
                topicId,
                estimatedTime: m.estimated_time ?? 30,
                description: m.description ?? "",
                referenceLinks: [],
              })),
            };
          }),
        };
      }),
    };

    return new Response(JSON.stringify({ success: true, exam }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("parse-syllabus-pdf error", e);
    const msg = e instanceof Error ? e.message : "Unknown error";
    return new Response(JSON.stringify({ success: false, error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
