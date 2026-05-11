## Plan: 8 Feature Enhancements

### 1. Monitoring Entries — Date/Time + Consolidated Day View
- Add `entry_time` (time) input to `MonitoringEntryForm`; keep `entry_date`. Allow multiple entries/day per student.
- On Dashboard, group monitoring entries by `student_id + entry_date` and render a single **consolidated card** per student/day (collapsed by default) showing: count of entries, combined hours, mood trend, merged notes.
- Collapsible accordion per student in monitoring log so the list stays compact.

### 2. Birthday Greeting
- Add `dob` (date) and `birthday_message` (text, optional admin custom) to `students` table.
- Capture DOB in `EnrollmentForm`.
- On Dashboard: if today == student's DOB → show **"🎂 Happy Birthday, {name}!"** banner at top of their card.
- Inject birthday line into `ConsolidatedTaskCopy` output **only on the student's birthday** (use custom message if set, else default "Wishing you a very Happy Birthday! 🎂").

### 3. Rescheduled Tasks — Pinned Top + Separate Tab
- In student portal task list: tasks where `original_schedule_date` is set and != `schedule_date` → render in a pinned "Rescheduled" section at top.
- Add a dedicated **"Rescheduled"** tab alongside existing tabs.

### 4. Per-Task Priority (already in schema)
- Remove any "overall priority" UI; ensure `TaskForm` and bulk-create flows ask priority for **each** task individually.

### 5. Late Copy of Past Schedules
- In student portal, allow `ConsolidatedTaskCopy` date picker to select **any past date** (already supports this) — add explicit "Copy past schedule" affordance + a small "Not copied yet" flag stored in localStorage per (student, date) so PM can see what was missed. Surface uncopied past dates as a quick list.

### 6. Calendar Events → Dashboard Blinking Banner
- New Dashboard component `CalendarDueBanner`: shows events whose `event_date <= today` and not marked done.
- Blink animation (CSS `animate-pulse` + custom keyframe) on due date.
- "Mark Completed" / "Dismiss" buttons → store dismissed/completed in `calendar_events` (add `is_completed` column).
- If >3 active alerts, auto-collapse into a single "{n} alerts" toggle.

### 7. Old-Student Topic Selection + Task-from-List
- In `EnrollmentForm` for old students: after basic details, render exam syllabus tree (Subject → Topic → Microtopic) from `exam_config`; let PM tick already-completed topics → write to `student_syllabus_progress`.
- In `TaskForm`: add toggle **"Manual / From Syllabus"**. "From Syllabus" mode lets PM pick subject/topic/microtopic from `exam_config`; auto-fills title, description, estimated time, reference links.
- Update `ConsolidatedTaskCopy` format to: `{Student Name}` header → `Task 1: …details…`, `Task 2: …` → then a `References` section listing `Task 1: link/image/file`, `Task 2: …`.

### 8. Exam Configuration UI Overhaul
- Redesign `AdminExamConfig.tsx`: tree-style editor (Exam → Subject → Topic → Microtopic) with inline add/edit/delete.
- Each microtopic captures: name, **estimated time (mins)**, **reference links** (url, image, file).
- Persist into existing `exam_config.exam_data` JSONB with extended schema.
- Data feeds directly into TaskForm "From Syllabus" mode (item 7).

---

### Technical Section

**Migrations**
- `ALTER TABLE monitoring_entries ADD COLUMN entry_time time;`
- `ALTER TABLE students ADD COLUMN dob date, ADD COLUMN birthday_message text;`
- `ALTER TABLE calendar_events ADD COLUMN is_completed boolean DEFAULT false, ADD COLUMN is_dismissed boolean DEFAULT false;`

**New components**
- `src/components/dashboard/BirthdayBanner.tsx`
- `src/components/dashboard/CalendarDueBanner.tsx`
- `src/components/dashboard/ConsolidatedMonitoringLog.tsx`
- `src/components/forms/SyllabusTreePicker.tsx` (reused by EnrollmentForm + TaskForm)
- `src/components/admin/ExamConfigTreeEditor.tsx`

**Edited files**
- `src/components/forms/MonitoringEntryForm.tsx`, `src/pages/Dashboard.tsx`,
  `src/components/forms/EnrollmentForm.tsx`, `src/components/forms/TaskForm.tsx`,
  `src/components/dashboard/ConsolidatedTaskCopy.tsx`, `src/pages/AdminExamConfig.tsx`,
  `src/pages/StudentPortal.tsx` (rescheduled tab), `src/types/index.ts`.

**Format for copy (item 7)**
```
{Student Name} — {dd/mm/yyyy}
Task 1: {title} — {description} ({mins})
Task 2: ...
References:
Task 1: 🔗 {url} / 🖼️ {image} / 📎 {file}
Task 2: ...
```

---

### Order of execution
1. Migrations (all 3 in one call)
2. Item 8 (exam config) — foundation for items 7
3. Item 7 (syllabus picker in enrollment + task form + new copy format)
4. Item 1 (monitoring date/time + consolidated)
5. Item 2 (birthday)
6. Item 3 (rescheduled tab)
7. Item 4 (per-task priority cleanup)
8. Item 5 (late copy)
9. Item 6 (calendar dashboard banner)

This is a large change set (~10 files + 5 new). Confirm to proceed.
