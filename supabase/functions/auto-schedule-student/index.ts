import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function addDays(iso: string, n: number) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { studentId, daysAhead = 7, startDate } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!LOVABLE_API_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error("Missing env");
    if (!studentId) throw new Error("studentId required");

    const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { data: student, error: sErr } = await sb.from("students").select("*").eq("id", studentId).maybeSingle();
    if (sErr || !student) throw new Error("Student not found");

    const { data: cfgRow } = await sb.from("exam_config").select("exam_data").order("created_at", { ascending: false }).limit(1).maybeSingle();
    const exams: any[] = (cfgRow?.exam_data as any) || [];
    const exam = exams.find((e: any) => e.id === student.exam_id) || exams[0];
    if (!exam) throw new Error("No exam configuration found");

    const { data: progress } = await sb.from("student_syllabus_progress").select("*").eq("student_id", studentId).eq("is_completed", true);
    const completedMicroIds = new Set((progress || []).map((p: any) => p.micro_topic_id).filter(Boolean));

    const start = startDate || new Date().toISOString().slice(0, 10);
    const dateRange = Array.from({ length: daysAhead }, (_, i) => addDays(start, i));

    const { data: existingTasks } = await sb.from("tasks").select("schedule_date,estimated_time").eq("student_id", studentId).in("schedule_date", dateRange);
    const existingByDate: Record<string, number> = {};
    (existingTasks || []).forEach((t: any) => {
      existingByDate[t.schedule_date] = (existingByDate[t.schedule_date] || 0) + (t.estimated_time || 0);
    });

    // Compact syllabus payload (skip completed)
    const syllabus = exam.subjects.map((s: any) => ({
      subject_id: s.id,
      subject: s.name,
      topics: s.topics.map((t: any) => ({
        topic_id: t.id,
        topic: t.name,
        microTopics: t.microTopics.filter((m: any) => !completedMicroIds.has(m.id)).map((m: any) => ({
          micro_topic_id: m.id,
          name: m.name,
          estimated_time: m.estimatedTime || 30,
          description: m.description || "",
        })),
      })).filter((t: any) => t.microTopics.length > 0),
    })).filter((s: any) => s.topics.length > 0);

    const potential = student.potential_level || "intermediate";
    const tasksPerDay = potential === "beginner" ? "2-3" : potential === "advanced" ? "4-6" : "3-5";
    const dailyMinutes = (student.default_available_hours || 6) * 60;

    const systemPrompt = `You are an expert exam-prep schedule planner. Build a balanced day-by-day schedule for a student preparing for a competitive exam.

RULES:
- Generate ${tasksPerDay} tasks per day.
- Total estimated time per day MUST stay <= ${dailyMinutes} minutes.
- Use only microtopics from the provided syllabus list (use their micro_topic_id, topic_id, subject_id verbatim).
- Spread weak subjects across more days; mix priority subjects daily; sprinkle favourite subjects to keep motivation.
- Working professionals: shorter morning + evening blocks (smaller estimated_time).
- Beginners: easier microtopics first, lower priority distribution.
- Advanced: heavier load with revision blocks (mark as priority "high").
- Do NOT repeat a microtopic across the schedule.
- Output STRICT JSON only.`;

    const userPrompt = `Student profile:
- name: ${student.name}
- category: ${student.category}
- potential_level: ${potential}
- daily_hours: ${student.default_available_hours}
- wake/sleep: ${student.wake_up_time}-${student.sleep_time}
- work_hours: ${student.work_start_time || "-"} to ${student.work_end_time || "-"}
- favourite_subjects: ${JSON.stringify(student.favorite_subjects)}
- weak_subjects: ${JSON.stringify(student.weak_subjects)}
- priority_subjects: ${JSON.stringify(student.priority_subjects)}
- existing_minutes_already_scheduled_per_date: ${JSON.stringify(existingByDate)}

Schedule window (dates, ascending): ${JSON.stringify(dateRange)}

Available syllabus (skip-completed already removed):
${JSON.stringify(syllabus).slice(0, 60000)}

Return JSON:
{
  "schedule": [
    {
      "schedule_date": "YYYY-MM-DD",
      "tasks": [
        {
          "title": "<short>",
          "description": "<one line>",
          "subject_id": "<id from syllabus>",
          "topic_id": "<id from syllabus>",
          "micro_topic_id": "<id from syllabus>",
          "estimated_time": <minutes>,
          "priority": "low|medium|high"
        }
      ]
    }
  ]
}`;

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!aiResp.ok) {
      const txt = await aiResp.text();
      throw new Error(`AI failed: ${txt}`);
    }
    const aiJson = await aiResp.json();
    const content = aiJson.choices?.[0]?.message?.content;
    if (!content) throw new Error("Empty AI response");
    const parsed = JSON.parse(content);
    const schedule = parsed.schedule || [];

    return new Response(JSON.stringify({ success: true, schedule, examId: exam.id }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("auto-schedule-student error", e);
    const msg = e instanceof Error ? e.message : "Unknown error";
    return new Response(JSON.stringify({ success: false, error: msg }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
