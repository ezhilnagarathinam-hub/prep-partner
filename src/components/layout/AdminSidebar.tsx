import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Settings, LogOut, Shield, MessageSquare, GraduationCap, Users
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';

const navigation = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { name: 'Prep Managers', href: '/admin/ppm-overview', icon: Users },
  { name: 'Exam Config', href: '/admin/exam-config', icon: GraduationCap },
  { name: 'Messages', href: '/admin/messages', icon: MessageSquare },
];

export function AdminSidebarContent({ onNavigate }: { onNavigate?: () => void } = {}) {
  const location = useLocation();
  const { user, signOut } = useAuth();

  return (
    <div className="flex h-full flex-col bg-sidebar">
        <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-destructive/10">
            <Shield className="h-6 w-6 text-destructive" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-sidebar-foreground">Admin Panel</h1>
            <p className="text-xs text-muted-foreground">System Administrator</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link key={item.name} to={item.href} onClick={onNavigate}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200',
                  isActive ? 'bg-sidebar-accent text-sidebar-primary shadow-sm' : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                )}>
                <item.icon className={cn('h-5 w-5', isActive && 'text-primary')} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-sidebar-border p-4 space-y-3">
          {user && (
            <div className="rounded-lg bg-sidebar-accent/50 p-3">
              <p className="text-xs font-medium text-sidebar-foreground truncate">{user.email}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Administrator</p>
            </div>
          )}
          <Button variant="ghost" className="w-full justify-start text-muted-foreground hover:text-foreground" onClick={signOut}>
            <LogOut className="mr-2 h-4 w-4" />Sign Out
          </Button>
        </div>
    </div>
  );
}

export function AdminSidebar() {
  return (
    <aside className="fixed left-0 top-0 z-40 hidden h-screen w-64 border-r border-sidebar-border bg-sidebar md:block">
      <AdminSidebarContent />
    </aside>
  );
}
