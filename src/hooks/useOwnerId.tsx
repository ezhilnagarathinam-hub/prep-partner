import { createContext, useContext, ReactNode } from 'react';
import { useAuth } from './useAuth';

const OwnerContext = createContext<string | null>(null);

/**
 * Wraps a subtree so that data reads/writes are attributed to another
 * user (used when an admin works inside a prep manager's student portal).
 */
export function OwnerProvider({ ownerId, children }: { ownerId: string; children: ReactNode }) {
  return <OwnerContext.Provider value={ownerId}>{children}</OwnerContext.Provider>;
}

export function useOwnerId(): string | null {
  const override = useContext(OwnerContext);
  const { user } = useAuth();
  return override ?? user?.id ?? null;
}

export function useIsImpersonating(): boolean {
  return useContext(OwnerContext) !== null;
}
