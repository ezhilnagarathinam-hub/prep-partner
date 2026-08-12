# Plan: WhatsApp panel with local send history

## What you get

A new **WhatsApp** tab in each student portal that:
- Shows the student's WhatsApp number (defaults to their saved phone, editable per send).
- Lets you pick what to send: a specific task, the day's task plan, a monitoring update, or free text.
- Opens WhatsApp (wa.me deep link) pre-filled with that message.
- Records the send locally so the portal keeps a dated history of everything sent.

No Meta API, no tokens — outgoing deep links only. Replies from the student are not visible.

## Message builders

- **Task**: student name, task title, description, deadline, priority, and reference links.
- **Day plan**: all tasks scheduled for a chosen date, numbered "Task 1 ...", references listed at the end (same format as the existing consolidated copy).
- **Monitoring**: a chosen monitoring entry's status, note and mood.
- **Custom**: free text.

Every builder fills one editable textarea before sending, so you can tweak wording.

## Send history

Below the composer: a dated list (dd/mm/yyyy hh:mm) of every send with recipient number, message type, message preview (expandable) and the task/entry it came from. Newest first. A record is created the moment the WhatsApp link is opened.

## Technical details

**New table `whatsapp_send_log`**
- `id`, `user_id`, `student_id`, `recipient_number`, `message`, `message_type` ('task' | 'day_plan' | 'monitoring' | 'custom'), `source_id` (nullable task/entry id), `sent_at`, `created_at`.
- GRANTs for `authenticated` and `service_role`; RLS scoped to `user_id = auth.uid()`, plus admin access via `has_role`.

**New file `src/components/student/WhatsAppPanel.tsx`**
- Props: `studentId`. Reads student, tasks and monitoring entries from the existing store/hooks.
- Uses `useOwnerId()` so admin drill-down attributes writes to the owning prep manager.
- Number normalisation: strip spaces/dashes, default country code +91 when missing; link `https://wa.me/<digits>?text=<encoded>` opened with `window.open(url, '_blank')`.
- Insert the log row first, then open the link; toast on failure.

**Edited `src/pages/StudentPortal.tsx`**
- Add a `whatsapp` tab trigger next to the existing tabs and a matching tab panel rendering the component.

Dates render dd/mm/yyyy throughout, per the project convention.