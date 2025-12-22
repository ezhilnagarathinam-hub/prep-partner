import { useState } from 'react';
import { useAppStore } from '@/stores/appStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

interface EnrollmentFormProps {
  onSuccess?: () => void;
}

export function EnrollmentForm({ onSuccess }: EnrollmentFormProps) {
  const { formFields, addStudent } = useAppStore();
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Validate required fields
    const missingFields = formFields
      .filter((field) => field.required && !formData[field.id])
      .map((field) => field.label);

    if (missingFields.length > 0) {
      toast.error(`Please fill in: ${missingFields.join(', ')}`);
      setIsSubmitting(false);
      return;
    }

    const newStudent = {
      id: crypto.randomUUID(),
      name: formData['1'] || 'Unknown',
      email: formData['2'] || '',
      phone: formData['3'] || '',
      enrollmentDate: new Date().toISOString(),
      status: 'active' as const,
      formData,
    };

    addStudent(newStudent);
    toast.success('Student enrolled successfully!');
    setFormData({});
    setIsSubmitting(false);
    onSuccess?.();
  };

  const handleChange = (fieldId: string, value: string) => {
    setFormData((prev) => ({ ...prev, [fieldId]: value }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {formFields.map((field) => (
        <div key={field.id} className="space-y-2">
          <Label htmlFor={field.id} className="text-sm font-medium">
            {field.label}
            {field.required && <span className="ml-1 text-destructive">*</span>}
          </Label>

          {field.type === 'text' || field.type === 'email' || field.type === 'phone' ? (
            <Input
              id={field.id}
              type={field.type === 'phone' ? 'tel' : field.type}
              placeholder={field.placeholder}
              value={formData[field.id] || ''}
              onChange={(e) => handleChange(field.id, e.target.value)}
              className="bg-muted/50"
            />
          ) : field.type === 'date' ? (
            <Input
              id={field.id}
              type="date"
              value={formData[field.id] || ''}
              onChange={(e) => handleChange(field.id, e.target.value)}
              className="bg-muted/50"
            />
          ) : field.type === 'select' ? (
            <Select
              value={formData[field.id] || ''}
              onValueChange={(value) => handleChange(field.id, value)}
            >
              <SelectTrigger className="bg-muted/50">
                <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
              </SelectTrigger>
              <SelectContent>
                {field.options?.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : field.type === 'textarea' ? (
            <Textarea
              id={field.id}
              placeholder={field.placeholder}
              value={formData[field.id] || ''}
              onChange={(e) => handleChange(field.id, e.target.value)}
              className="bg-muted/50"
              rows={3}
            />
          ) : null}
        </div>
      ))}

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? 'Enrolling...' : 'Enroll Student'}
      </Button>
    </form>
  );
}
