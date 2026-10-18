import { supabase } from '@/integrations/supabase/client';

/**
 * Persists an updated exam configuration.
 * Admins and exam editors write straight to the shared config; preparation managers submit a
 * proposal that becomes visible everywhere once an admin approves it.
 * Returns 'saved' | 'proposed'.
 */
export async function persistExamConfig(exams: any[], userId: string): Promise<'saved' | 'proposed'> {
  const { data: roles, error: rolesError } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId);

  if (rolesError) throw rolesError;
  const canPublish = (roles || []).some((r: any) => r.role === 'admin' || r.role === 'exam_editor');

  if (canPublish) {
    const { data: existing, error: readError } = await supabase
      .from('exam_config')
      .select('id')
      .order('updated_at', { ascending: false })
      .limit(1);
    if (readError) throw readError;

    if (existing && existing.length > 0) {
      const { error } = await supabase.from('exam_config')
        .update({ exam_data: exams as any, updated_by: userId } as any)
        .eq('id', existing[0].id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('exam_config')
        .insert({ exam_data: exams as any, updated_by: userId } as any);
      if (error) throw error;
    }
    return 'saved';
  }

  const { error } = await supabase.from('exam_config_proposals').insert({
    proposed_by: userId,
    exam_data: exams as any,
    status: 'pending',
  } as any);
  if (error) throw error;
  return 'proposed';
}