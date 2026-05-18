
# Plan: Syllabus paste parsing, PM exam-config approval, report retention, multi-party chat

## 1. AI Parsing — paste text option

In `SyllabusPDFParser.tsx`:
- Add tabs: **PDF Upload** | **Paste Text**.
- Paste mode: a `Textarea` for raw syllabus text + same "Parse with AI" button.
- Edge function `parse-syllabus-pdf` extended to also accept `{ rawText }`. When `rawText` is present, skip storage upload and feed the text directly to Gemini with the same JSON-tree prompt.

## 2. PM Exam Config with Admin Approval Workflow

**New table `exam_config_proposals`** (jsonb proposal + status):
- `id, proposed_by (uuid), exam_data (jsonb), status ('pending'|'approved'|'rejected'), admin_note, created_at, reviewed_at, reviewed_by`.
- RLS: PMs can insert + view own proposals; admins can view/update all.

**PM side** — Settings → Exam Configuration:
- New page `PMExamConfig.tsx` (route `/settings/exam-config`) reuses the same tree editor used by Admin.
- Shows the **current approved admin config** (read-only baseline from `exam_config`).
- PM can click "Propose Changes" → fork to an editable copy → "Submit for Approval".
- Their pending proposal shows a yellow **"Approval Waiting"** banner; rejected shows the admin note.
- Once approved, admin's `exam_config` is updated and PM view reflects it.

**Admin side** — new tab in `AdminExamConfig.tsx`:
- "Pending Approvals" listing all `exam_config_proposals` with status `pending`.
- Each entry: diff/preview, Approve / Reject (+ note).
- Approve → merges proposal into `exam_config.exam_data` and marks proposal `approved`.

## 3. Mirror Admin Exam Config in every PM's Settings

The PM Settings → Exam Configuration page reads the global `exam_config` row (already shared) so any admin change is immediately visible to every PM. No duplication needed — just surface it in `Settings.tsx` with a link/tab.

## 4. Reports — prevent deletion, date-wise expand/collapse history

- Remove all `delete` buttons/handlers for reports in `Reports.tsx`.
- DB: drop the "Users can delete own reports" RLS policy (migration).
- Group reports per student → collapsible card per student → inside, list every historical report by `generated_at DESC` with expand/contract (Accordion) showing AI analysis + PPM review (read-only for old, edit only for current draft).

## 5. PM ↔ Admin / PM ↔ PM chat with history

**New table `chat_messages`**:
- `id, sender_id, recipient_id, message, created_at, is_read`.
- RLS: sender or recipient can select; sender inserts; recipient can update `is_read`.

**UI** in `Messages.tsx`:
- Left sidebar: contact list = Admin + all other PMs (queried from `profiles` joined with `user_roles`).
- Right pane: threaded chat with selected contact, ordered by `created_at`, infinite history retained.
- Realtime subscription on `chat_messages` filtered by `recipient_id=eq.{me}` OR `sender_id=eq.{me}`.
- Unread badge in sidebar + `NotificationBell`.

Admin's existing `admin_messages` flow stays for announcements; new `chat_messages` table handles direct 2-way history.

## Files

**Created**
- `src/pages/PMExamConfig.tsx`
- `src/components/admin/ExamConfigApprovals.tsx`
- `supabase/migrations/<ts>_exam_proposals_chat_reports.sql`

**Edited**
- `src/components/admin/SyllabusPDFParser.tsx` (paste tab)
- `supabase/functions/parse-syllabus-pdf/index.ts` (accept rawText)
- `src/pages/AdminExamConfig.tsx` (approvals tab)
- `src/pages/Settings.tsx` (link to PM Exam Config)
- `src/App.tsx` (new route)
- `src/pages/Reports.tsx` (no delete, accordion history)
- `src/pages/Messages.tsx` (direct chat threads)
- `src/components/layout/Sidebar.tsx` (Settings sub-link if needed)

## Technical notes

- Approval merge strategy: full replace of `exam_config.exam_data` with proposal's tree on approve (admin can re-edit anytime). Simpler than per-node diff and matches existing "exam_data jsonb" shape.
- Chat realtime: `ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages`.
- Reports deletion: also delete RLS policy AND remove client-side `.delete()` calls to avoid UI errors.

Approve to proceed, or tell me to drop/adjust any item.
