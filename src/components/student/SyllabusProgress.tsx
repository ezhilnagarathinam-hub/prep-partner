import { useMemo } from 'react';
import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import { Exam, Task } from '@/types';
import { buildSyllabusUnits, getCompletionPercentage, isSyllabusUnitComplete } from '@/lib/syllabusProgress';
import { supabase } from '@/integrations/supabase/client';

interface SyllabusProgressProps {
  studentId: string;
  exams: Exam[];
  examIds: string[];
  tasks: Task[];
}

export function SyllabusProgress({ studentId, exams, examIds, tasks }: SyllabusProgressProps) {
  const [manuallyCompleted, setManuallyCompleted] = useState<Set<string>>(new Set());
  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data, error } = await supabase.from('student_syllabus_progress')
        .select('subject_name,topic_name,micro_topic_name,is_completed')
        .eq('student_id', studentId);
      if (error) {
        console.error('Could not load saved syllabus completion:', error.message);
        return;
      }
      if (!active) return;
      setManuallyCompleted(new Set((data || []).filter((row) => row.is_completed).map((row) =>
        `${(row.subject_name || '').trim().toLowerCase().replace(/\s+/g, ' ')}|${(row.topic_name || '').trim().toLowerCase().replace(/\s+/g, ' ')}|${(row.micro_topic_name || '').trim().toLowerCase().replace(/\s+/g, ' ')}`
      )));
    };
    void load();
    return () => { active = false; };
  }, [studentId]);
  const units = useMemo(() => buildSyllabusUnits(exams, examIds), [exams, examIds]);
  const data = useMemo(() => {
    const subjects = new Map<string, typeof units>();
    units.forEach((unit) => {
      const subjectUnits = subjects.get(unit.subjectName) || [];
      subjectUnits.push(unit);
      subjects.set(unit.subjectName, subjectUnits);
    });
    return Array.from(subjects, ([subject, subjectUnits]) => ({
      subject,
      completion: getCompletionPercentage(
        subjectUnits.filter((unit) => isSyllabusUnitComplete(unit, tasks, manuallyCompleted.has(unit.key))).length,
        subjectUnits.length,
      ),
    }));
  }, [manuallyCompleted, tasks, units]);
  const overallCompletion = getCompletionPercentage(
    units.filter((unit) => isSyllabusUnitComplete(unit, tasks, manuallyCompleted.has(unit.key))).length,
    units.length,
  );

  const getBarColor = (value: number) => {
    if (value >= 80) return 'hsl(var(--success))';
    if (value >= 50) return 'hsl(var(--primary))';
    if (value >= 25) return 'hsl(var(--warning))';
    return 'hsl(var(--destructive))';
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Syllabus Progress</p>
          <p className="mt-1 font-display text-2xl font-bold text-foreground">{overallCompletion}%</p>
        </div>
        <p className="text-sm text-muted-foreground">{units.length} topics</p>
      </div>

      {units.length > 0 ? (
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ left: 0, right: 20 }}>
              <XAxis type="number" domain={[0, 100]} hide />
              <YAxis
                type="category"
                dataKey="subject"
                width={80}
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--popover))',
                  color: 'hsl(var(--popover-foreground))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
                formatter={(value: number) => [`${value}%`, 'Completion']}
              />
              <Bar dataKey="completion" radius={[0, 4, 4, 0]}>
                {data.map((entry) => <Cell key={entry.subject} fill={getBarColor(entry.completion)} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex h-48 items-center justify-center text-muted-foreground">
          No syllabus items yet
        </div>
      )}

      <div className="mt-4">
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-gradient-to-r from-primary to-success transition-all duration-500" style={{ width: `${overallCompletion}%` }} />
        </div>
        <p className="mt-2 text-center text-xs text-muted-foreground">Overall syllabus completion</p>
      </div>
    </div>
  );
}