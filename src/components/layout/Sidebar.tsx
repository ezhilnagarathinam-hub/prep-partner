import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  ClipboardList, 
  FileText, 
  Settings,
  GraduationCap,
  LogOut,
  Bell,
  CalendarDays,
  MessageSquare
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { ReminderDialog } from '@/components/reminders/ReminderDialog';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Students', href: '/students', icon: Users },
  { name: 'Calendar', href: '/calendar', icon: CalendarDays },
  { name: 'Test Platform', href: '/test-platform', icon: ClipboardList },
  { name: 'Reports', href: '/reports', icon: FileText },
  { name: 'Messages', href: '/messages', icon: MessageSquare },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export function SidebarContent({ onNavigate }: { onNavigate?: () => void } = {}) {
  const location = useLocation();
  const { user, signOut } = useAuth();
  const [isReminderOpen, setIsReminderOpen] = useState(false);

  return (
    <>
      <div className="flex h-full flex-col bg-sidebar">
        {/* Logo */}
        <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <GraduationCap className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold text-sidebar-foreground">PrepManager</h1>
            <p className="text-xs text-muted-foreground">PPM Portal</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-3 py-4">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.name}
                to={item.href}
                onClick={onNavigate}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-primary shadow-sm'
                    : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
                )}
              >
                <item.icon className={cn('h-5 w-5', isActive && 'text-primary')} />
                {item.name}
              </Link>
            );
          })}
          
          {/* Quick Reminder Button */}
          <button
            onClick={() => { setIsReminderOpen(true); onNavigate?.(); }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-all duration-200"
          >
            <Bell className="h-5 w-5" />
            Add Reminder
          </button>
        </nav>

        {/* User Info & Logout */}
        <div className="border-t border-sidebar-border p-4 space-y-3">
          {user && (
            <div className="rounded-lg bg-sidebar-accent/50 p-3">
              <p className="text-xs font-medium text-sidebar-foreground truncate">
                {user.email}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Preparation Manager
              </p>
            </div>
          )}
          <Button
            variant="ghost"
            className="w-full justify-start text-muted-foreground hover:text-foreground"
            onClick={signOut}
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </div>

      <ReminderDialog
        open={isReminderOpen}
        onOpenChange={setIsReminderOpen}
      />
    </>
  );
}

export function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 z-40 hidden h-screen w-64 border-r border-sidebar-border bg-sidebar md:block">
      <SidebarContent />
    </aside>
  );
}
