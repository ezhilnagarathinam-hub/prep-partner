
-- 1. Exam config approval proposals
CREATE TABLE public.exam_config_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposed_by uuid NOT NULL,
  exam_data jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'pending',
  admin_note text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.exam_config_proposals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "PMs can create proposals" ON public.exam_config_proposals
  FOR INSERT TO authenticated WITH CHECK (proposed_by = auth.uid());
CREATE POLICY "PMs view own proposals" ON public.exam_config_proposals
  FOR SELECT TO authenticated USING (proposed_by = auth.uid());
CREATE POLICY "PMs can update own pending proposals" ON public.exam_config_proposals
  FOR UPDATE TO authenticated USING (proposed_by = auth.uid() AND status = 'pending');
CREATE POLICY "Admins view all proposals" ON public.exam_config_proposals
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins update all proposals" ON public.exam_config_proposals
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_exam_config_proposals_updated_at
  BEFORE UPDATE ON public.exam_config_proposals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. Chat messages (direct, 2-way, with history)
CREATE TABLE public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL,
  recipient_id uuid NOT NULL,
  message text NOT NULL,
  is_read boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view chat" ON public.chat_messages
  FOR SELECT TO authenticated USING (sender_id = auth.uid() OR recipient_id = auth.uid());
CREATE POLICY "Senders can insert chat" ON public.chat_messages
  FOR INSERT TO authenticated WITH CHECK (sender_id = auth.uid());
CREATE POLICY "Recipients can mark read" ON public.chat_messages
  FOR UPDATE TO authenticated USING (recipient_id = auth.uid());

CREATE INDEX idx_chat_pair ON public.chat_messages(sender_id, recipient_id, created_at);
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
ALTER TABLE public.chat_messages REPLICA IDENTITY FULL;

-- Allow PMs/admins to see all profiles + roles so the chat contact list works
CREATE POLICY "Authenticated can view profiles for chat" ON public.profiles
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can view all roles for chat" ON public.user_roles
  FOR SELECT TO authenticated USING (true);

-- 3. Reports: forbid deletion (drop existing delete policy if present)
DROP POLICY IF EXISTS "Users can delete own reports" ON public.reports;
