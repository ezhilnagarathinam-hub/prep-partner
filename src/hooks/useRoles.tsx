import { useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { supabase } from '@/integrations/supabase/client';

export type AppRole = 'admin' | 'preparation_manager' | 'exam_editor';

/** Loads the current user's roles from the database. */
export function useRoles() {
  const { user, loading: authLoading } = useAuth();
  const [roles, setRoles] = useState<AppRole[] | null>(null);

  useEffect(() => {
    let active = true;
    if (!user) {
      setRoles(null);
      return;
    }
    supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .then(({ data }) => {
        if (active) setRoles(((data || []) as any[]).map((r) => r.role as AppRole));
      });
    return () => {
      active = false;
    };
  }, [user]);

  return {
    roles: roles ?? [],
    loading: authLoading || (!!user && roles === null),
    isAdmin: (roles ?? []).includes('admin'),
    isExamEditor: (roles ?? []).includes('exam_editor'),
    isPrepManager: (roles ?? []).includes('preparation_manager'),
  };
}
