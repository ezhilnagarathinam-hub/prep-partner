export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_messages: {
        Row: {
          created_at: string
          id: string
          is_read: boolean | null
          message: string
          message_type: string
          recipient_id: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean | null
          message: string
          message_type?: string
          recipient_id?: string | null
          sender_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean | null
          message?: string
          message_type?: string
          recipient_id?: string | null
          sender_id?: string
        }
        Relationships: []
      }
      calendar_events: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          event_date: string
          event_time: string | null
          event_type: string
          id: string
          is_all_day: boolean | null
          is_completed: boolean | null
          is_dismissed: boolean | null
          priority: string | null
          student_id: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          event_date: string
          event_time?: string | null
          event_type?: string
          id?: string
          is_all_day?: boolean | null
          is_completed?: boolean | null
          is_dismissed?: boolean | null
          priority?: string | null
          student_id?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          event_date?: string
          event_time?: string | null
          event_type?: string
          id?: string
          is_all_day?: boolean | null
          is_completed?: boolean | null
          is_dismissed?: boolean | null
          priority?: string | null
          student_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          attachment_name: string | null
          attachment_path: string | null
          attachment_type: string | null
          created_at: string
          id: string
          is_read: boolean | null
          message: string
          recipient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_name?: string | null
          attachment_path?: string | null
          attachment_type?: string | null
          created_at?: string
          id?: string
          is_read?: boolean | null
          message: string
          recipient_id: string
          sender_id: string
        }
        Update: {
          attachment_name?: string | null
          attachment_path?: string | null
          attachment_type?: string | null
          created_at?: string
          id?: string
          is_read?: boolean | null
          message?: string
          recipient_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      exam_config: {
        Row: {
          created_at: string
          exam_data: NonNullable<Json>
          id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_data?: NonNullable<Json>
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          exam_data?: NonNullable<Json>
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      exam_config_proposals: {
        Row: {
          admin_note: string | null
          created_at: string
          exam_data: NonNullable<Json>
          id: string
          proposed_by: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          created_at?: string
          exam_data?: NonNullable<Json>
          id?: string
          proposed_by: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          created_at?: string
          exam_data?: NonNullable<Json>
          id?: string
          proposed_by?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      languages: {
        Row: {
          code: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      manual_test_scores: {
        Row: {
          created_at: string
          id: string
          max_score: number
          review: string | null
          score: number
          student_id: string
          syllabus: string | null
          test_date: string
          test_name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          max_score?: number
          review?: string | null
          score: number
          student_id: string
          syllabus?: string | null
          test_date: string
          test_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          max_score?: number
          review?: string | null
          score?: number
          student_id?: string
          syllabus?: string | null
          test_date?: string
          test_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "manual_test_scores_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      monitoring_entries: {
        Row: {
          created_at: string
          entry_date: string
          entry_time: string | null
          hours_worked: number | null
          id: string
          mood: string | null
          notes: string
          status: string
          student_id: string
          task_id: string | null
          timestamp: string
          update_history: Json | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entry_date?: string
          entry_time?: string | null
          hours_worked?: number | null
          id?: string
          mood?: string | null
          notes: string
          status: string
          student_id: string
          task_id?: string | null
          timestamp?: string
          update_history?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          entry_date?: string
          entry_time?: string | null
          hours_worked?: number | null
          id?: string
          mood?: string | null
          notes?: string
          status?: string
          student_id?: string
          task_id?: string | null
          timestamp?: string
          update_history?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "monitoring_entries_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monitoring_entries_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      offline_corrections: {
        Row: {
          accuracy_percentage: number | null
          answer_sheet_url: string | null
          comparison_results: Json | null
          created_at: string
          extracted_answers: Json | null
          id: string
          marks_obtained: number | null
          processing_status: string | null
          student_id: string
          test_paper_id: string | null
        }
        ComputedFields: never
        Insert: {
          accuracy_percentage?: number | null
          answer_sheet_url?: string | null
          comparison_results?: Json | null
          created_at?: string
          extracted_answers?: Json | null
          id?: string
          marks_obtained?: number | null
          processing_status?: string | null
          student_id: string
          test_paper_id?: string | null
        }
        Update: {
          accuracy_percentage?: number | null
          answer_sheet_url?: string | null
          comparison_results?: Json | null
          created_at?: string
          extracted_answers?: Json | null
          id?: string
          marks_obtained?: number | null
          processing_status?: string | null
          student_id?: string
          test_paper_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "offline_corrections_test_paper_id_fkey"
            columns: ["test_paper_id"]
            isOneToOne: false
            referencedRelation: "test_papers"
            referencedColumns: ["id"]
          },
        ]
      }
      pdf_uploads: {
        Row: {
          created_at: string
          created_by: string | null
          error_message: string | null
          extracted_questions: Json | null
          file_name: string
          file_url: string | null
          id: string
          processing_status: string | null
          updated_at: string
          upload_type: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          extracted_questions?: Json | null
          file_name: string
          file_url?: string | null
          id?: string
          processing_status?: string | null
          updated_at?: string
          upload_type?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          extracted_questions?: Json | null
          file_name?: string
          file_url?: string | null
          id?: string
          processing_status?: string | null
          updated_at?: string
          upload_type?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          contact_email: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          contact_email?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          contact_email?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      question_bank: {
        Row: {
          approval_status: Database["public"]["Enums"]["approval_status"]
          approved_at: string | null
          approved_by: string | null
          correct_answer: string | null
          created_at: string
          created_by: string | null
          difficulty: string | null
          exam_id: string | null
          explanation: string | null
          explanation_secondary: string | null
          id: string
          marks: number
          micro_topic: string | null
          negative_marks: number | null
          options: Json | null
          primary_language_id: string | null
          question_text: string
          question_text_secondary: string | null
          question_type: Database["public"]["Enums"]["question_type"]
          rejection_reason: string | null
          secondary_language_id: string | null
          source: string | null
          source_reference: string | null
          subject_id: string | null
          topic: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approval_status?: Database["public"]["Enums"]["approval_status"]
          approved_at?: string | null
          approved_by?: string | null
          correct_answer?: string | null
          created_at?: string
          created_by?: string | null
          difficulty?: string | null
          exam_id?: string | null
          explanation?: string | null
          explanation_secondary?: string | null
          id?: string
          marks?: number
          micro_topic?: string | null
          negative_marks?: number | null
          options?: Json | null
          primary_language_id?: string | null
          question_text: string
          question_text_secondary?: string | null
          question_type?: Database["public"]["Enums"]["question_type"]
          rejection_reason?: string | null
          secondary_language_id?: string | null
          source?: string | null
          source_reference?: string | null
          subject_id?: string | null
          topic?: string | null
          updated_at?: string
        }
        Update: {
          approval_status?: Database["public"]["Enums"]["approval_status"]
          approved_at?: string | null
          approved_by?: string | null
          correct_answer?: string | null
          created_at?: string
          created_by?: string | null
          difficulty?: string | null
          exam_id?: string | null
          explanation?: string | null
          explanation_secondary?: string | null
          id?: string
          marks?: number
          micro_topic?: string | null
          negative_marks?: number | null
          options?: Json | null
          primary_language_id?: string | null
          question_text?: string
          question_text_secondary?: string | null
          question_type?: Database["public"]["Enums"]["question_type"]
          rejection_reason?: string | null
          secondary_language_id?: string | null
          source?: string | null
          source_reference?: string | null
          subject_id?: string | null
          topic?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_bank_primary_language_id_fkey"
            columns: ["primary_language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_bank_secondary_language_id_fkey"
            columns: ["secondary_language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
        ]
      }
      reminders: {
        Row: {
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          priority: string
          resolved_at: string | null
          status: string
          student_id: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          resolved_at?: string | null
          status?: string
          student_id?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          resolved_at?: string | null
          status?: string
          student_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminders_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          ai_analysis: string | null
          completion_rate: number | null
          created_at: string
          generated_at: string
          id: string
          ppm_review: string | null
          status: string
          student_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_analysis?: string | null
          completion_rate?: number | null
          created_at?: string
          generated_at?: string
          id?: string
          ppm_review?: string | null
          status?: string
          student_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_analysis?: string | null
          completion_rate?: number | null
          created_at?: string
          generated_at?: string
          id?: string
          ppm_review?: string | null
          status?: string
          student_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_syllabus_progress: {
        Row: {
          completed_at: string | null
          created_at: string | null
          exam_id: string
          id: string
          is_completed: boolean | null
          micro_topic_id: string | null
          micro_topic_name: string | null
          student_id: string
          subject_id: string
          subject_name: string
          topic_id: string | null
          topic_name: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          exam_id: string
          id?: string
          is_completed?: boolean | null
          micro_topic_id?: string | null
          micro_topic_name?: string | null
          student_id: string
          subject_id: string
          subject_name: string
          topic_id?: string | null
          topic_name?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          exam_id?: string
          id?: string
          is_completed?: boolean | null
          micro_topic_id?: string | null
          micro_topic_name?: string | null
          student_id?: string
          subject_id?: string
          subject_name?: string
          topic_id?: string | null
          topic_name?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_syllabus_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          birthday_message: string | null
          category: string | null
          created_at: string
          default_available_hours: number | null
          dob: string | null
          email: string | null
          enrollment_date: string
          exam_id: string | null
          exam_ids: NonNullable<Json>
          favorite_subjects: Json | null
          form_data: Json | null
          free_time_hours: number | null
          id: string
          is_old_student: boolean | null
          name: string
          optional_subject: string | null
          phone: string | null
          potential_level: string | null
          priority_subjects: Json | null
          sleep_time: string | null
          status: string
          updated_at: string
          user_id: string
          wake_up_time: string | null
          weak_subjects: Json | null
          work_end_time: string | null
          work_start_time: string | null
        }
        ComputedFields: never
        Insert: {
          birthday_message?: string | null
          category?: string | null
          created_at?: string
          default_available_hours?: number | null
          dob?: string | null
          email?: string | null
          enrollment_date?: string
          exam_id?: string | null
          exam_ids?: NonNullable<Json>
          favorite_subjects?: Json | null
          form_data?: Json | null
          free_time_hours?: number | null
          id?: string
          is_old_student?: boolean | null
          name: string
          optional_subject?: string | null
          phone?: string | null
          potential_level?: string | null
          priority_subjects?: Json | null
          sleep_time?: string | null
          status?: string
          updated_at?: string
          user_id: string
          wake_up_time?: string | null
          weak_subjects?: Json | null
          work_end_time?: string | null
          work_start_time?: string | null
        }
        Update: {
          birthday_message?: string | null
          category?: string | null
          created_at?: string
          default_available_hours?: number | null
          dob?: string | null
          email?: string | null
          enrollment_date?: string
          exam_id?: string | null
          exam_ids?: NonNullable<Json>
          favorite_subjects?: Json | null
          form_data?: Json | null
          free_time_hours?: number | null
          id?: string
          is_old_student?: boolean | null
          name?: string
          optional_subject?: string | null
          phone?: string | null
          potential_level?: string | null
          priority_subjects?: Json | null
          sleep_time?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          wake_up_time?: string | null
          weak_subjects?: Json | null
          work_end_time?: string | null
          work_start_time?: string | null
        }
        Relationships: []
      }
      tasks: {
        Row: {
          actual_time: number | null
          completed_at: string | null
          created_at: string
          deadline: string | null
          description: string | null
          estimated_time: number | null
          exam_id: string | null
          id: string
          is_pinned: boolean | null
          micro_topic_id: string | null
          original_schedule_date: string | null
          pinned_note: string | null
          priority: string
          reference_links: Json | null
          schedule_date: string | null
          schedule_group_id: string | null
          status: string
          student_id: string | null
          subject_id: string | null
          title: string
          topic_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actual_time?: number | null
          completed_at?: string | null
          created_at?: string
          deadline?: string | null
          description?: string | null
          estimated_time?: number | null
          exam_id?: string | null
          id?: string
          is_pinned?: boolean | null
          micro_topic_id?: string | null
          original_schedule_date?: string | null
          pinned_note?: string | null
          priority?: string
          reference_links?: Json | null
          schedule_date?: string | null
          schedule_group_id?: string | null
          status?: string
          student_id?: string | null
          subject_id?: string | null
          title: string
          topic_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          actual_time?: number | null
          completed_at?: string | null
          created_at?: string
          deadline?: string | null
          description?: string | null
          estimated_time?: number | null
          exam_id?: string | null
          id?: string
          is_pinned?: boolean | null
          micro_topic_id?: string | null
          original_schedule_date?: string | null
          pinned_note?: string | null
          priority?: string
          reference_links?: Json | null
          schedule_date?: string | null
          schedule_group_id?: string | null
          status?: string
          student_id?: string | null
          subject_id?: string | null
          title?: string
          topic_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      test_assignments: {
        Row: {
          access_token: string | null
          assigned_at: string
          completed_at: string | null
          deadline: string | null
          id: string
          is_online: boolean | null
          is_submitted: boolean | null
          started_at: string | null
          student_id: string
          test_paper_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          assigned_at?: string
          completed_at?: string | null
          deadline?: string | null
          id?: string
          is_online?: boolean | null
          is_submitted?: boolean | null
          started_at?: string | null
          student_id: string
          test_paper_id?: string | null
        }
        Update: {
          access_token?: string | null
          assigned_at?: string
          completed_at?: string | null
          deadline?: string | null
          id?: string
          is_online?: boolean | null
          is_submitted?: boolean | null
          started_at?: string | null
          student_id?: string
          test_paper_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "test_assignments_test_paper_id_fkey"
            columns: ["test_paper_id"]
            isOneToOne: false
            referencedRelation: "test_papers"
            referencedColumns: ["id"]
          },
        ]
      }
      test_papers: {
        Row: {
          answer_key_released: boolean | null
          created_at: string
          created_by: string | null
          description: string | null
          duration_minutes: number | null
          exam_id: string | null
          footer_text: string | null
          header_text: string | null
          id: string
          is_bilingual: boolean | null
          logo_url: string | null
          primary_color: string | null
          primary_language_id: string | null
          question_ids: string[]
          secondary_language_id: string | null
          subject_id: string | null
          test_mode: Database["public"]["Enums"]["test_mode"]
          title: string
          topic_filter: Json | null
          total_marks: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer_key_released?: boolean | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_minutes?: number | null
          exam_id?: string | null
          footer_text?: string | null
          header_text?: string | null
          id?: string
          is_bilingual?: boolean | null
          logo_url?: string | null
          primary_color?: string | null
          primary_language_id?: string | null
          question_ids: string[]
          secondary_language_id?: string | null
          subject_id?: string | null
          test_mode?: Database["public"]["Enums"]["test_mode"]
          title: string
          topic_filter?: Json | null
          total_marks?: number | null
          updated_at?: string
        }
        Update: {
          answer_key_released?: boolean | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_minutes?: number | null
          exam_id?: string | null
          footer_text?: string | null
          header_text?: string | null
          id?: string
          is_bilingual?: boolean | null
          logo_url?: string | null
          primary_color?: string | null
          primary_language_id?: string | null
          question_ids?: string[]
          secondary_language_id?: string | null
          subject_id?: string | null
          test_mode?: Database["public"]["Enums"]["test_mode"]
          title?: string
          topic_filter?: Json | null
          total_marks?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "test_papers_primary_language_id_fkey"
            columns: ["primary_language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "test_papers_secondary_language_id_fkey"
            columns: ["secondary_language_id"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["id"]
          },
        ]
      }
      test_responses: {
        Row: {
          ai_evaluation: Json | null
          answer_text: string | null
          assignment_id: string | null
          created_at: string
          id: string
          is_correct: boolean | null
          manual_evaluation: Json | null
          marks_obtained: number | null
          question_id: string | null
          selected_option: number | null
          time_taken_seconds: number | null
        }
        ComputedFields: never
        Insert: {
          ai_evaluation?: Json | null
          answer_text?: string | null
          assignment_id?: string | null
          created_at?: string
          id?: string
          is_correct?: boolean | null
          manual_evaluation?: Json | null
          marks_obtained?: number | null
          question_id?: string | null
          selected_option?: number | null
          time_taken_seconds?: number | null
        }
        Update: {
          ai_evaluation?: Json | null
          answer_text?: string | null
          assignment_id?: string | null
          created_at?: string
          id?: string
          is_correct?: boolean | null
          manual_evaluation?: Json | null
          marks_obtained?: number | null
          question_id?: string | null
          selected_option?: number | null
          time_taken_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "test_responses_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "test_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "test_responses_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "question_bank"
            referencedColumns: ["id"]
          },
        ]
      }
      test_results: {
        Row: {
          accuracy_percentage: number | null
          assignment_id: string | null
          correct_count: number | null
          created_at: string
          id: string
          is_approved: boolean | null
          marks_obtained: number
          subject_wise_analysis: Json | null
          time_taken_seconds: number | null
          topic_wise_analysis: Json | null
          total_marks: number
          unattempted_count: number | null
          updated_at: string
          wrong_count: number | null
        }
        ComputedFields: never
        Insert: {
          accuracy_percentage?: number | null
          assignment_id?: string | null
          correct_count?: number | null
          created_at?: string
          id?: string
          is_approved?: boolean | null
          marks_obtained?: number
          subject_wise_analysis?: Json | null
          time_taken_seconds?: number | null
          topic_wise_analysis?: Json | null
          total_marks?: number
          unattempted_count?: number | null
          updated_at?: string
          wrong_count?: number | null
        }
        Update: {
          accuracy_percentage?: number | null
          assignment_id?: string | null
          correct_count?: number | null
          created_at?: string
          id?: string
          is_approved?: boolean | null
          marks_obtained?: number
          subject_wise_analysis?: Json | null
          time_taken_seconds?: number | null
          topic_wise_analysis?: Json | null
          total_marks?: number
          unattempted_count?: number | null
          updated_at?: string
          wrong_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "test_results_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: true
            referencedRelation: "test_assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_send_log: {
        Row: {
          created_at: string
          id: string
          message: string
          message_type: string
          recipient_number: string
          sent_at: string
          source_id: string | null
          student_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          message_type?: string
          recipient_number: string
          sent_at?: string
          source_id?: string | null
          student_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          message_type?: string
          recipient_number?: string
          sent_at?: string
          source_id?: string | null
          student_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_send_log_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      list_chat_contacts: {
        Args: Record<PropertyKey, never>
        Returns: {
          contact_email: string
          contact_name: string
          contact_role: Database["public"]["Enums"]["app_role"]
          profile_id: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "preparation_manager" | "exam_editor"
      approval_status: "pending" | "approved" | "rejected"
      question_type: "mcq" | "descriptive"
      test_mode: "prelims" | "mains"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "preparation_manager", "exam_editor"],
      approval_status: ["pending", "approved", "rejected"],
      question_type: ["mcq", "descriptive"],
      test_mode: ["prelims", "mains"],
    },
  },
} as const
