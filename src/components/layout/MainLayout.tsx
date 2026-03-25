import { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { NotificationBell } from '@/components/notifications/NotificationBell';

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 min-h-screen">
        <div className="flex justify-end items-center px-6 pt-4">
          <NotificationBell />
        </div>
        <div className="p-6 pt-2">
          {children}
        </div>
      </main>
    </div>
  );
}
