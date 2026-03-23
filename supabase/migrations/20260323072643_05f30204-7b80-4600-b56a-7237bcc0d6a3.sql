
-- Reports table to persist reports to DB
CREATE TABLE public.reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  generated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completion_rate INTEGER DEFAULT 0,
  ai_analysis TEXT DEFAULT '',
  ppm_review TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own reports" ON public.reports FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create reports" ON public.reports FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own reports" ON public.reports FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own reports" ON public.reports FOR DELETE USING (auth.uid() = user_id);

-- Admin messages table for announcements + two-way chat
CREATE TABLE public.admin_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_id UUID NOT NULL,
  recipient_id UUID,
  message TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'announcement',
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view messages" ON public.admin_messages FOR SELECT TO authenticated USING (
  sender_id = auth.uid() OR recipient_id = auth.uid() OR recipient_id IS NULL
);
CREATE POLICY "Authenticated users can create messages" ON public.admin_messages FOR INSERT TO authenticated WITH CHECK (sender_id = auth.uid());
CREATE POLICY "Authenticated users can update messages" ON public.admin_messages FOR UPDATE TO authenticated USING (recipient_id = auth.uid());

-- Centralized exam config table
CREATE TABLE public.exam_config (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  exam_data JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.exam_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone authenticated can view exam config" ON public.exam_config FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can manage exam config" ON public.exam_config FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Allow prep managers to insert exam config too (for initial setup)
CREATE POLICY "PMs can insert exam config" ON public.exam_config FOR INSERT TO authenticated WITH CHECK (true);

-- Enable realtime for admin messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.admin_messages;
