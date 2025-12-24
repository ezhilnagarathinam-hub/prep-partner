-- Create enum for question types
CREATE TYPE public.question_type AS ENUM ('mcq', 'descriptive');

-- Create enum for approval status
CREATE TYPE public.approval_status AS ENUM ('pending', 'approved', 'rejected');

-- Create enum for test mode
CREATE TYPE public.test_mode AS ENUM ('prelims', 'mains');

-- Create languages table
CREATE TABLE public.languages (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Insert default languages
INSERT INTO public.languages (code, name) VALUES 
    ('en', 'English'),
    ('ta', 'Tamil'),
    ('hi', 'Hindi'),
    ('te', 'Telugu'),
    ('kn', 'Kannada'),
    ('ml', 'Malayalam');

-- Create question_bank table for storing all questions
CREATE TABLE public.question_bank (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    question_text TEXT NOT NULL,
    question_text_secondary TEXT, -- For bilingual support
    question_type question_type NOT NULL DEFAULT 'mcq',
    options JSONB, -- For MCQ: array of {text, text_secondary, is_correct}
    correct_answer TEXT, -- For descriptive: model answer
    explanation TEXT,
    explanation_secondary TEXT, -- For bilingual support
    marks INTEGER NOT NULL DEFAULT 1,
    negative_marks NUMERIC(3,2) DEFAULT 0,
    difficulty TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')),
    exam_id TEXT,
    subject_id TEXT,
    topic TEXT,
    micro_topic TEXT,
    primary_language_id UUID REFERENCES public.languages(id),
    secondary_language_id UUID REFERENCES public.languages(id),
    source TEXT, -- 'manual', 'pdf_upload', 'imported'
    source_reference TEXT, -- PDF name, book name, etc.
    approval_status approval_status NOT NULL DEFAULT 'pending',
    approved_by UUID,
    approved_at TIMESTAMP WITH TIME ZONE,
    rejection_reason TEXT,
    created_by UUID,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create test_papers table (for generated question papers)
CREATE TABLE public.test_papers (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    test_mode test_mode NOT NULL DEFAULT 'prelims',
    exam_id TEXT,
    subject_id TEXT,
    topic_filter JSONB, -- topics/micro-topics selected
    primary_language_id UUID REFERENCES public.languages(id),
    secondary_language_id UUID REFERENCES public.languages(id),
    is_bilingual BOOLEAN DEFAULT false,
    duration_minutes INTEGER,
    total_marks INTEGER,
    question_ids UUID[] NOT NULL, -- Array of question_bank IDs
    header_text TEXT,
    footer_text TEXT,
    logo_url TEXT,
    primary_color TEXT,
    answer_key_released BOOLEAN DEFAULT false,
    created_by UUID,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create test_assignments table
CREATE TABLE public.test_assignments (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    test_paper_id UUID REFERENCES public.test_papers(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL,
    assigned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    deadline TIMESTAMP WITH TIME ZONE,
    is_online BOOLEAN DEFAULT true, -- true for online test, false for offline/PDF
    access_token TEXT UNIQUE, -- Unique token for student access
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    is_submitted BOOLEAN DEFAULT false
);

-- Create test_responses table (for online tests)
CREATE TABLE public.test_responses (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    assignment_id UUID REFERENCES public.test_assignments(id) ON DELETE CASCADE,
    question_id UUID REFERENCES public.question_bank(id),
    selected_option INTEGER, -- For MCQ
    answer_text TEXT, -- For descriptive
    is_correct BOOLEAN,
    marks_obtained NUMERIC(5,2) DEFAULT 0,
    ai_evaluation JSONB, -- For descriptive: AI feedback
    manual_evaluation JSONB, -- Preparation manager override
    time_taken_seconds INTEGER,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create test_results table (aggregated results)
CREATE TABLE public.test_results (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    assignment_id UUID REFERENCES public.test_assignments(id) ON DELETE CASCADE UNIQUE,
    total_marks NUMERIC(6,2) NOT NULL DEFAULT 0,
    marks_obtained NUMERIC(6,2) NOT NULL DEFAULT 0,
    correct_count INTEGER DEFAULT 0,
    wrong_count INTEGER DEFAULT 0,
    unattempted_count INTEGER DEFAULT 0,
    time_taken_seconds INTEGER,
    accuracy_percentage NUMERIC(5,2),
    subject_wise_analysis JSONB,
    topic_wise_analysis JSONB,
    is_approved BOOLEAN DEFAULT false, -- For mains: PM approval after AI evaluation
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create pdf_uploads table (for tracking PDF processing)
CREATE TABLE public.pdf_uploads (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    file_name TEXT NOT NULL,
    file_url TEXT,
    upload_type TEXT CHECK (upload_type IN ('question_paper', 'answer_key', 'question_with_answers')),
    processing_status TEXT CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
    extracted_questions JSONB,
    error_message TEXT,
    created_by UUID,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create offline_corrections table (for offline test corrections via OCR)
CREATE TABLE public.offline_corrections (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    test_paper_id UUID REFERENCES public.test_papers(id),
    student_id TEXT NOT NULL,
    answer_sheet_url TEXT,
    processing_status TEXT CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
    extracted_answers JSONB,
    comparison_results JSONB,
    marks_obtained NUMERIC(6,2),
    accuracy_percentage NUMERIC(5,2),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.languages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_bank ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_papers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdf_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offline_corrections ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Languages (public read)
CREATE POLICY "Languages are viewable by everyone" ON public.languages FOR SELECT USING (true);

-- RLS Policies - Question Bank (authenticated users can manage)
CREATE POLICY "Authenticated users can view all questions" ON public.question_bank FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can create questions" ON public.question_bank FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update questions" ON public.question_bank FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete questions" ON public.question_bank FOR DELETE TO authenticated USING (true);

-- RLS Policies - Test Papers
CREATE POLICY "Authenticated users can view test papers" ON public.test_papers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can create test papers" ON public.test_papers FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update test papers" ON public.test_papers FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated users can delete test papers" ON public.test_papers FOR DELETE TO authenticated USING (true);

-- RLS Policies - Test Assignments (allow student access via token)
CREATE POLICY "Authenticated users can view assignments" ON public.test_assignments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can create assignments" ON public.test_assignments FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update assignments" ON public.test_assignments FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Anonymous can view via token" ON public.test_assignments FOR SELECT TO anon USING (access_token IS NOT NULL);

-- RLS Policies - Test Responses
CREATE POLICY "Authenticated users can manage responses" ON public.test_responses FOR ALL TO authenticated USING (true);
CREATE POLICY "Anonymous can insert responses" ON public.test_responses FOR INSERT TO anon WITH CHECK (true);

-- RLS Policies - Test Results
CREATE POLICY "Authenticated users can view results" ON public.test_results FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can create results" ON public.test_results FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update results" ON public.test_results FOR UPDATE TO authenticated USING (true);

-- RLS Policies - PDF Uploads
CREATE POLICY "Authenticated users can manage pdf uploads" ON public.pdf_uploads FOR ALL TO authenticated USING (true);

-- RLS Policies - Offline Corrections
CREATE POLICY "Authenticated users can manage offline corrections" ON public.offline_corrections FOR ALL TO authenticated USING (true);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Add triggers for updated_at
CREATE TRIGGER update_question_bank_updated_at BEFORE UPDATE ON public.question_bank FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_test_papers_updated_at BEFORE UPDATE ON public.test_papers FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_test_results_updated_at BEFORE UPDATE ON public.test_results FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_pdf_uploads_updated_at BEFORE UPDATE ON public.pdf_uploads FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();