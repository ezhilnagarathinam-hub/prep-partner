# AI Syllabus Parser + AI Auto-Scheduler

Two new AI-powered capabilities, reusing existing patterns (Lovable AI Gateway, exam_config table, tasks table).

## 1. Syllabus PDF → AI Parsed Tree (Admin Exam Config + PM)

**New edge function: `parse-syllabus-pdf`**
- Accepts uploaded PDF (storage path or base64).
- Uses `google/gemini-2.5-pro` (large context + PDF understanding) via Lovable AI Gateway.
- Prompt instructs the model to classify by paper/tier (e.g., Prelims/Mains, Paper I/II) and produce a strict JSON tree:
  ```
  exam → papers/tiers → subjects → topics → microtopics (with estimated_time)
  ```
- Returns parsed tree; nothing is auto-saved.

**UI changes in `AdminExamConfig.tsx` (and mirrored access in PM exam config view):**
- Add "Upload Syllabus PDF" button → dialog with file input + "Parse with AI" action.
- Loading state while edge function runs.
- After parse: show preview of generated tree side-by-side with current config.
- "Merge into Exam" / "Replace Exam" buttons.
- After import, the existing tree editor lets admin/PM rename, add, delete, set estimated time and reference links — full manual adjustment.

## 2. AI Auto-Schedule for Student (Student Portal)

**New edge function: `auto-schedule-student`**
- Input: `studentId`, optional `daysAhead` (default 7), optional `startDate`.
- Server fetches:
  - Student profile (category, potential_level, available hours, wake/sleep/work times, weak/priority/favorite subjects, exam_id).
  - Exam config (subjects → topics → microtopics with estimated time).
  - `student_syllabus_progress` (skip already-completed microtopics).
  - Existing tasks in window (avoid double-booking).
- Calls `google/gemini-2.5-pro` with structured output (Zod schema) returning an array of tasks per date:
  ```
  [{ schedule_date, tasks: [{ title, description, subject_id, topic_id, micro_topic_id, estimated_time, priority }] }]
  ```
- Heuristics in prompt:
  - Beginner → 2–3 tasks/day, prefer favorite subjects first.
  - Intermediate → 3–5, balance weak + priority subjects.
  - Advanced → 4–6, heavier weak-subject load + revision blocks.
  - Total per day ≤ student's `default_available_hours * 60` minutes.
  - Working professionals → shorter morning/evening blocks.
- Server inserts generated tasks into `tasks` table for the PM (auth.uid()).

**UI changes in `StudentPortal.tsx`:**
- New "Automate Schedule" button (PM only) near top of student detail.
- Dialog: pick days ahead (3/7/14) + start date.
- Shows preview of generated schedule before confirming insert.
- On confirm → tasks appear immediately in existing schedule UI.

## Technical notes

- Both edge functions use `corsHeaders`, `verify_jwt = false` pattern matching existing functions, and read `LOVABLE_API_KEY`.
- PDF upload reuses existing `pdf-uploads` bucket.
- All AI output validated via `Output.object` (Zod) before persisting.
- No DB schema changes required — `exam_config.exam_data` (jsonb) and `tasks` already support the shape.

## Files

**Created:**
- `supabase/functions/parse-syllabus-pdf/index.ts`
- `supabase/functions/auto-schedule-student/index.ts`
- `src/components/admin/SyllabusPDFParser.tsx`
- `src/components/student/AutoScheduleDialog.tsx`

**Edited:**
- `src/pages/AdminExamConfig.tsx` — add parser entry point + merge UI
- `src/pages/StudentPortal.tsx` — add Automate Schedule button
- `supabase/config.toml` — register new functions with `verify_jwt = false`
