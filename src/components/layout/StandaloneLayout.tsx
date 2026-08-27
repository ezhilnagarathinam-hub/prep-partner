import { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

interface StandaloneLayoutProps {
  children: ReactNode;
  title?: string;
}

/**
 * Chrome-free shell used when an admin drills into a single student.
 * No prep-manager sidebar — just a back button so several students can be
 * reviewed one after another.
 */
export function StandaloneLayout({ children, title }: StandaloneLayoutProps) {
  const navigate = useNavigate();
  const { signOut } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border bg-background/95 px-4 py-3 backdrop-blur md:px-6">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back
        </Button>
        {title && <p className="truncate text-sm font-medium text-muted-foreground">{title}</p>}
        <Button variant="ghost" size="sm" onClick={signOut} className="text-muted-foreground hover:text-foreground">
          <LogOut className="mr-1 h-4 w-4" />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </header>
      <main className="p-4 md:p-6">{children}</main>
    </div>
  );
}
