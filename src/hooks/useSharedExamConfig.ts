import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAppStore } from '@/stores/appStore';
import { useAuth } from '@/hooks/useAuth';

/** Keeps shared exam settings available to every page that uses the app store. */
export function useSharedExamConfig() {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading || !user) return;
    let active = true;

    const sync = async () => {
      const { data, error } = await supabase
        .from('exam_config')
        .select('exam_data')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Could not load the shared exam configuration:', error.message);
        return;
      }
      if (active && data?.exam_data) {
        useAppStore.setState({ exams: data.exam_data as any });
      }
    };

    void sync();
    const channel = supabase
      .channel(`shared-exam-config-${crypto.randomUUID()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'exam_config' }, () => void sync())
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [loading, user]);
}