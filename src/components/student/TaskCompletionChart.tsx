import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Task } from '@/types';

interface TaskCompletionChartProps {
  tasks: Task[];
}

export function TaskCompletionChart({ tasks }: TaskCompletionChartProps) {
  const statusCounts = tasks.reduce((acc, task) => {
    acc[task.status] = (acc[task.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const data = [
    { name: 'Completed', value: statusCounts.completed || 0, color: 'hsl(142, 76%, 36%)' },
    { name: 'In Progress', value: statusCounts['in-progress'] || 0, color: 'hsl(173, 80%, 40%)' },
    { name: 'Pending', value: statusCounts.pending || 0, color: 'hsl(38, 92%, 50%)' },
    { name: 'Overdue', value: statusCounts.overdue || 0, color: 'hsl(0, 84%, 60%)' },
  ].filter(d => d.value > 0);

  const completionRate = tasks.length > 0
    ? Math.round(((statusCounts.completed || 0) / tasks.length) * 100)
    : 0;

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Task Completion</p>
          <p className="mt-1 font-display text-2xl font-bold text-foreground">{completionRate}%</p>
        </div>
        <p className="text-sm text-muted-foreground">{tasks.length} total tasks</p>
      </div>

      {tasks.length > 0 ? (
        <>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={65}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(222, 47%, 14%)',
                    border: '1px solid hsl(222, 30%, 22%)',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: 'hsl(210, 40%, 98%)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {data.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <div
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-xs text-muted-foreground">
                  {item.name}: {item.value}
                </span>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="flex h-40 items-center justify-center text-muted-foreground">
          No tasks yet
        </div>
      )}
    </div>
  );
}
