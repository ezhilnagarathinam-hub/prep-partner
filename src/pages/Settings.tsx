import { Link } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { GraduationCap, ArrowRight } from 'lucide-react';

export default function Settings() {
  return (
    <MainLayout>
      <div className="max-w-4xl space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Settings</h1>
          <p className="mt-1 text-muted-foreground">Manage exam configuration and platform preferences.</p>
        </div>

        <Tabs defaultValue="exams" className="space-y-6">
          <TabsList>
            <TabsTrigger value="exams">Exams & Syllabus</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
          </TabsList>

          <TabsContent value="exams" className="space-y-6">
            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="font-semibold text-foreground flex items-center gap-2">
                <GraduationCap className="h-5 w-5" />
                Exam Configuration
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                The exam syllabus is centrally managed by the admin and shared across all Preparation Managers.
                You can propose changes that go through admin approval.
              </p>
              <Separator className="my-4" />
              <Link to="/settings/exam-config">
                <Button>
                  Open Exam Configuration
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </TabsContent>

          <TabsContent value="profile">
            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="font-semibold text-foreground">Profile Settings</h2>
              <Separator className="my-4" />
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input placeholder="Enter your name" className="bg-muted/50" />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input type="email" placeholder="Enter your email" className="bg-muted/50" />
                  </div>
                </div>
                <Button onClick={() => toast.success('Profile updated')}>Save Changes</Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="notifications">
            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="font-semibold text-foreground">Notifications</h2>
              <Separator className="my-4" />
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">Email Notifications</p>
                    <p className="text-sm text-muted-foreground">Receive email updates about student progress.</p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">Task Reminders</p>
                    <p className="text-sm text-muted-foreground">Get notified about upcoming deadlines.</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
