import { MainLayout } from '@/components/layout/MainLayout';
import { ChatPanel } from '@/components/chat/ChatPanel';

export default function Messages() {
  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Messages</h1>
          <p className="text-muted-foreground">Chat with the Admin and other Preparation Managers — send text, images, files or voice notes.</p>
        </div>
        <ChatPanel />
      </div>
    </MainLayout>
  );
}
