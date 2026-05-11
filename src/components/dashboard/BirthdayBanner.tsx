import { Cake } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Student } from '@/types';

interface Props { students: Student[]; }

export function BirthdayBanner({ students }: Props) {
  const today = new Date();
  const mmdd = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const birthdayStudents = students.filter(s => (s as any).dob && ((s as any).dob as string).slice(5, 10) === mmdd);
  if (birthdayStudents.length === 0) return null;

  return (
    <div className="rounded-xl border border-primary/30 bg-gradient-to-r from-primary/10 via-accent/10 to-primary/5 p-4 flex items-center gap-3 animate-pulse">
      <Cake className="h-6 w-6 text-primary shrink-0" />
      <div className="flex-1">
        <p className="font-semibold text-foreground">🎂 Happy Birthday today!</p>
        <div className="text-sm text-muted-foreground flex flex-wrap gap-x-3">
          {birthdayStudents.map(s => (
            <Link key={s.id} to={`/students/${s.id}`} className="hover:text-primary hover:underline">
              {s.name}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}