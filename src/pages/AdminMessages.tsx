import { AdminLayout } from '@/components/layout/AdminLayout';
import { ChatPanel } from '@/components/chat/ChatPanel';

export default function AdminMessages() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Messages</h1>
          <p className="text-muted-foreground">Chat with preparation managers — send text, images, files or voice notes.</p>
        </div>
        <ChatPanel />
      </div>
    </AdminLayout>
  );
}
