ALTER TABLE public.monitoring_entries ADD COLUMN IF NOT EXISTS entry_time time;
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS dob date, ADD COLUMN IF NOT EXISTS birthday_message text;
ALTER TABLE public.calendar_events ADD COLUMN IF NOT EXISTS is_completed boolean DEFAULT false, ADD COLUMN IF NOT EXISTS is_dismissed boolean DEFAULT false;