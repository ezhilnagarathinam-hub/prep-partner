import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';

export default function Settings() {
  return (
    <MainLayout>
      <div className="max-w-2xl space-y-8">
        {/* Header */}
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Settings</h1>
          <p className="mt-1 text-muted-foreground">
            Manage your account and platform preferences.
          </p>
        </div>

        {/* Profile Section */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="font-semibold text-foreground">Profile Settings</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Update your personal information.
          </p>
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
            <div className="space-y-2">
              <Label>Organization</Label>
              <Input placeholder="Enter organization name" className="bg-muted/50" />
            </div>
            <Button onClick={() => toast.success('Profile updated')}>Save Changes</Button>
          </div>
        </div>

        {/* Notifications */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="font-semibold text-foreground">Notifications</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Configure how you receive notifications.
          </p>
          <Separator className="my-4" />
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-foreground">Email Notifications</p>
                <p className="text-sm text-muted-foreground">
                  Receive email updates about student progress.
                </p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-foreground">Task Reminders</p>
                <p className="text-sm text-muted-foreground">
                  Get notified about upcoming deadlines.
                </p>
              </div>
              <Switch defaultChecked />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-foreground">Report Alerts</p>
                <p className="text-sm text-muted-foreground">
                  Notifications when reports are generated.
                </p>
              </div>
              <Switch />
            </div>
          </div>
        </div>

        {/* Data Management */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="font-semibold text-foreground">Data Management</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your data and export options.
          </p>
          <Separator className="my-4" />
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-foreground">Export All Data</p>
                <p className="text-sm text-muted-foreground">
                  Download all student data and reports.
                </p>
              </div>
              <Button variant="outline" onClick={() => toast.success('Export started')}>
                Export
              </Button>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-foreground">Clear All Data</p>
                <p className="text-sm text-muted-foreground">
                  Permanently delete all stored data.
                </p>
              </div>
              <Button variant="destructive" onClick={() => toast.error('This action is disabled')}>
                Clear Data
              </Button>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
