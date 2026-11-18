import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const authHeader = req.headers.get("Authorization") ?? "";
    const accessToken = authHeader.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY || !accessToken) {
      return new Response(JSON.stringify({ success: false, error: "Authentication required" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const caller = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await caller.auth.getUser(accessToken);
    if (authError || !authData.user) {
      return new Response(JSON.stringify({ success: false, error: "Authentication required" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { data: isAdmin } = await adminClient.rpc("has_role", {
      _user_id: authData.user.id,
      _role: "admin",
    });

    const { filePath, pdfBase64, rawText, examName } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY missing");

    if (filePath && (typeof filePath !== "string" || filePath.split("/").includes("..") ||
      (!filePath.startsWith(`${authData.user.id}/`) && !isAdmin))) {
      return new Response(JSON.stringify({ success: false, error: "File access denied" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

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

    const systemPrompt = `You are an expert exam syllabus parser. You analyze official exam syllabi (UPSC, TNPSC, SSC, Banking, State PSC, etc.) and return ONE strict JSON object — no markdown, no prose.

HARD RULES:
1. ONLY include subjects/topics/microtopics that are explicitly present in the provided source. Do NOT invent, infer, or pad with general knowledge.
2. If something is unclear or partially listed, include just what is stated and leave the rest out (admin will fill the gaps later).
3. If the syllabus has Papers/Tiers/Stages, model each as a Subject (e.g. "Prelims Paper I", "Mains GS-II"). Otherwise use one Subject per academic subject named in the source.
4. Topics = the major numbered/bulleted sections inside a subject as written. Microtopics = the items listed under each topic.
5. Preserve the source's original wording.
6. estimated_time in minutes (20-120) is a rough guess only.
7. Output JSON only.`;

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

    const callModel = async (model: string) => {
      const body: any = {
        model,
        messages: [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: usingText
              ? userPrompt
              : [
                  { type: "text", text: userPrompt },
                  { type: "file", file: { filename: "syllabus.pdf", file_data: `data:application/pdf;base64,${pdfData}` } },
                ],
          },
        ],
        max_tokens: 8000,
      };
      return await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    };

    let aiResp = await callModel("google/gemini-2.5-flash");

    if (!aiResp.ok) {
      const txt = await aiResp.text();
      console.error("AI error (flash)", aiResp.status, txt);
      if (aiResp.status === 429 || aiResp.status >= 500) {
        return new Response(JSON.stringify({ success: false, error: `AI rate-limited or upstream error: ${txt}` }),
          { status: aiResp.status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      throw new Error(`AI parse failed: ${txt}`);
    }

    let aiJson = await aiResp.json();
    console.log("AI finish (flash):", aiJson.choices?.[0]?.finish_reason, "usage:", aiJson.usage);
    let content = aiJson.choices?.[0]?.message?.content;
    if (!content || !content.trim()) {
      console.log("Flash returned empty, retrying with gemini-2.5-pro");
      const retry = await callModel("google/gemini-2.5-pro");
      if (!retry.ok) {
        const t = await retry.text();
        throw new Error(`AI parse failed (pro retry): ${t}`);
      }
      aiJson = await retry.json();
      console.log("AI finish (pro):", aiJson.choices?.[0]?.finish_reason, "usage:", aiJson.usage);
      content = aiJson.choices?.[0]?.message?.content;
    }
    if (!content || !content.trim()) {
      throw new Error(`AI returned no content. Try pasting a shorter section, or check that the PDF has selectable text.`);
    }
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
