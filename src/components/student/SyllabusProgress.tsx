import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import { SyllabusItem } from '@/types';

interface SyllabusProgressProps {
  items: SyllabusItem[];
}

export function SyllabusProgress({ items }: SyllabusProgressProps) {
  const subjectProgress = items.reduce((acc, item) => {
    if (!acc[item.subject]) {
      acc[item.subject] = { total: 0, completed: 0 };
    }
    acc[item.subject].total++;
    acc[item.subject].completed += item.completionPercentage / 100;
    return acc;
  }, {} as Record<string, { total: number; completed: number }>);

  const data = Object.entries(subjectProgress).map(([subject, progress]) => ({
    subject,
    completion: Math.round((progress.completed / progress.total) * 100),
  }));

  const overallCompletion = items.length > 0
    ? Math.round(items.reduce((sum, item) => sum + item.completionPercentage, 0) / items.length)
    : 0;

  const getBarColor = (value: number) => {
    if (value >= 80) return 'hsl(142, 76%, 36%)';
    if (value >= 50) return 'hsl(173, 80%, 40%)';
    if (value >= 25) return 'hsl(38, 92%, 50%)';
    return 'hsl(0, 84%, 60%)';
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Syllabus Progress</p>
          <p className="mt-1 font-display text-2xl font-bold text-foreground">{overallCompletion}%</p>
        </div>
        <p className="text-sm text-muted-foreground">{items.length} topics</p>
      </div>

      {items.length > 0 ? (
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ left: 0, right: 20 }}>
              <XAxis type="number" domain={[0, 100]} hide />
              <YAxis 
                type="category" 
                dataKey="subject" 
                width={80}
                tick={{ fill: 'hsl(215, 20%, 65%)', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(222, 47%, 14%)',
                  border: '1px solid hsl(222, 30%, 22%)',
                  borderRadius: '8px',
                }}
                formatter={(value: number) => [`${value}%`, 'Completion']}
              />
              <Bar dataKey="completion" radius={[0, 4, 4, 0]}>
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={getBarColor(entry.completion)} />
                ))}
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
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary to-success transition-all duration-500"
            style={{ width: `${overallCompletion}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground text-center">
          Overall syllabus completion
        </p>
      </div>
    </div>
  );
}
