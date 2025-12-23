import { useState } from 'react';
import { Plus, GripVertical, Trash2, Edit2, Save, X } from 'lucide-react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useAppStore } from '@/stores/appStore';
import { FormField } from '@/types';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function FormBuilder() {
  const { formFields, addFormField, updateFormField, removeFormField } = useAppStore();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newField, setNewField] = useState<Partial<FormField>>({
    label: '',
    type: 'text',
    required: false,
    placeholder: '',
    options: [],
  });
  const [optionsText, setOptionsText] = useState('');

  const handleAddField = () => {
    if (!newField.label) {
      toast.error('Please enter a field label');
      return;
    }

    const field: FormField = {
      id: crypto.randomUUID(),
      label: newField.label,
      type: newField.type as FormField['type'],
      required: newField.required || false,
      placeholder: newField.placeholder,
      options: newField.type === 'select' ? optionsText.split('\n').filter(Boolean) : undefined,
    };

    addFormField(field);
    toast.success('Field added successfully');
    setNewField({ label: '', type: 'text', required: false, placeholder: '', options: [] });
    setOptionsText('');
    setIsAddDialogOpen(false);
  };

  const handleUpdateField = (id: string, updates: Partial<FormField>) => {
    updateFormField(id, updates);
    setEditingId(null);
    toast.success('Field updated');
  };

  const handleDeleteField = (id: string) => {
    removeFormField(id);
    toast.success('Field removed');
  };

  const fieldTypeLabels: Record<FormField['type'], string> = {
    text: 'Text',
    email: 'Email',
    phone: 'Phone',
    date: 'Date',
    select: 'Dropdown',
    textarea: 'Text Area',
    number: 'Number',
    time: 'Time',
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Form Builder</h1>
            <p className="mt-1 text-muted-foreground">
              Customize the enrollment form. Changes apply to all students.
            </p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="glow">
                <Plus className="mr-2 h-4 w-4" />
                Add Field
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Field</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Field Label</Label>
                  <Input
                    placeholder="Enter field label"
                    value={newField.label || ''}
                    onChange={(e) => setNewField((prev) => ({ ...prev, label: e.target.value }))}
                    className="bg-muted/50"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Field Type</Label>
                  <Select
                    value={newField.type}
                    onValueChange={(value) => setNewField((prev) => ({ ...prev, type: value as FormField['type'] }))}
                  >
                    <SelectTrigger className="bg-muted/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text">Text</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="phone">Phone</SelectItem>
                      <SelectItem value="date">Date</SelectItem>
                      <SelectItem value="select">Dropdown</SelectItem>
                      <SelectItem value="textarea">Text Area</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {newField.type === 'select' && (
                  <div className="space-y-2">
                    <Label>Options (one per line)</Label>
                    <textarea
                      className="w-full rounded-lg border border-border bg-muted/50 p-3 text-sm"
                      rows={4}
                      placeholder="Option 1&#10;Option 2&#10;Option 3"
                      value={optionsText}
                      onChange={(e) => setOptionsText(e.target.value)}
                    />
                  </div>
                )}

                {(newField.type === 'text' || newField.type === 'textarea') && (
                  <div className="space-y-2">
                    <Label>Placeholder</Label>
                    <Input
                      placeholder="Enter placeholder text"
                      value={newField.placeholder || ''}
                      onChange={(e) => setNewField((prev) => ({ ...prev, placeholder: e.target.value }))}
                      className="bg-muted/50"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <Label>Required Field</Label>
                  <Switch
                    checked={newField.required}
                    onCheckedChange={(checked) => setNewField((prev) => ({ ...prev, required: checked }))}
                  />
                </div>

                <Button onClick={handleAddField} className="w-full">
                  Add Field
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Form Preview */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 font-semibold text-foreground">Form Fields</h2>
          <div className="space-y-3">
            {formFields.map((field) => (
              <div
                key={field.id}
                className={cn(
                  'flex items-center gap-4 rounded-lg border border-border bg-muted/30 p-4 transition-colors',
                  editingId === field.id && 'border-primary'
                )}
              >
                <GripVertical className="h-5 w-5 cursor-grab text-muted-foreground" />
                
                <div className="flex-1">
                  {editingId === field.id ? (
                    <Input
                      value={field.label}
                      onChange={(e) => updateFormField(field.id, { label: e.target.value })}
                      className="bg-background"
                    />
                  ) : (
                    <div>
                      <span className="font-medium text-foreground">{field.label}</span>
                      {field.required && <span className="ml-1 text-destructive">*</span>}
                    </div>
                  )}
                </div>

                <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                  {fieldTypeLabels[field.type]}
                </span>

                <div className="flex items-center gap-1">
                  {editingId === field.id ? (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditingId(null)}
                      >
                        <Save className="h-4 w-4 text-success" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditingId(null)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditingId(field.id)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteField(field.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}

            {formFields.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <p className="text-muted-foreground">No fields added yet</p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => setIsAddDialogOpen(true)}
                >
                  Add your first field
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Info Card */}
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm text-foreground">
            <strong>Note:</strong> Changes to the form structure will apply to all new student enrollments.
            Existing student data will be preserved.
          </p>
        </div>
      </div>
    </MainLayout>
  );
}
