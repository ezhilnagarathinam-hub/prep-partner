import { createContext, useContext, ReactNode } from 'react';
import { useAuth } from './useAuth';

const OwnerContext = createContext<string | null>(null);
/** When set, the portal is limited to a single student (admin drill-down). */
const StudentScopeContext = createContext<string | null>(null);

/**
 * Wraps a subtree so that data reads/writes are attributed to another
 * user (used when an admin works inside a prep manager's student portal).
 */
export function OwnerProvider({ ownerId, studentScopeId, children }: { ownerId: string; studentScopeId?: string; children: ReactNode }) {
  return (
    <OwnerContext.Provider value={ownerId}>
      <StudentScopeContext.Provider value={studentScopeId ?? null}>{children}</StudentScopeContext.Provider>
    </OwnerContext.Provider>
  );
}

export function useOwnerId(): string | null {
  const override = useContext(OwnerContext);
  const { user } = useAuth();
  return override ?? user?.id ?? null;
}

export function useIsImpersonating(): boolean {
  return useContext(OwnerContext) !== null;
}

export function useStudentScope(): string | null {
  return useContext(StudentScopeContext);
}
