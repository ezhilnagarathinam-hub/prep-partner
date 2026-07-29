import { supabase } from '@/integrations/supabase/client';

/**
 * Persists an updated exam configuration.
 * Admins write straight to the shared config; preparation managers submit a
 * proposal that becomes visible everywhere once an admin approves it.
 * Returns 'saved' | 'proposed'.
 */
export async function persistExamConfig(exams: any[], userId: string): Promise<'saved' | 'proposed'> {
  const { data: roles } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId);

  const isAdmin = (roles || []).some((r: any) => r.role === 'admin');

  if (isAdmin) {
    const { data: existing } = await supabase.from('exam_config').select('id').limit(1);
    if (existing && existing.length > 0) {
      await supabase.from('exam_config').update({ exam_data: exams as any, updated_by: userId } as any).eq('id', existing[0].id);
    } else {
      await supabase.from('exam_config').insert({ exam_data: exams as any, updated_by: userId } as any);
    }
    return 'saved';
  }

  await supabase.from('exam_config_proposals').insert({
    proposed_by: userId,
    exam_data: exams as any,
    status: 'pending',
  } as any);
  return 'proposed';
}