import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { OwnerProvider } from '@/hooks/useOwnerId';
import StudentPortal from './StudentPortal';
import { Loader2 } from 'lucide-react';

export default function AdminStudentView() {
  const { id } = useParams<{ id: string }>();
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    supabase.from('students').select('user_id').eq('id', id).maybeSingle().then(({ data, error }) => {
      if (error || !data) setError(error?.message || 'Student not found');
      else setOwnerId(data.user_id);
    });
  }, [id]);

  if (error) {
    return <div className="flex min-h-screen items-center justify-center text-muted-foreground">{error}</div>;
  }
  if (!ownerId) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <OwnerProvider ownerId={ownerId} studentScopeId={id}>
      <StudentPortal />
    </OwnerProvider>
  );
}
