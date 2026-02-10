
-- Create monitoring_entries table
CREATE TABLE public.monitoring_entries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  user_id UUID NOT NULL,
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  status TEXT NOT NULL,
  notes TEXT NOT NULL,
  mood TEXT,
  hours_worked NUMERIC,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.monitoring_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own monitoring entries"
  ON public.monitoring_entries FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create monitoring entries"
  ON public.monitoring_entries FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own monitoring entries"
  ON public.monitoring_entries FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own monitoring entries"
  ON public.monitoring_entries FOR DELETE
  USING (auth.uid() = user_id);

-- Add original_schedule_date to tasks for reschedule tracking
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS original_schedule_date TEXT;

-- Trigger for updated_at
CREATE TRIGGER update_monitoring_entries_updated_at
  BEFORE UPDATE ON public.monitoring_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
