import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';
import { TestResult } from '@/types';

interface TestMarksChartProps {
  results: TestResult[];
}

export function TestMarksChart({ results }: TestMarksChartProps) {
  const sortedResults = [...results].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const data = sortedResults.map((result) => ({
    date: new Date(result.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    score: Math.round((result.score / result.maxScore) * 100),
    subject: result.subject,
    actual: result.score,
    max: result.maxScore,
  }));

  const averageScore = results.length > 0
    ? Math.round(results.reduce((sum, r) => sum + (r.score / r.maxScore) * 100, 0) / results.length)
    : 0;

  const latestScore = data.length > 0 ? data[data.length - 1].score : 0;
  const previousScore = data.length > 1 ? data[data.length - 2].score : latestScore;
  const trend = latestScore - previousScore;

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Test Performance</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-foreground">{averageScore}%</span>
            {results.length > 1 && (
              <span className={`text-sm font-medium ${trend >= 0 ? 'text-success' : 'text-destructive'}`}>
                {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
              </span>
            )}
          </div>
        </div>
        <p className="text-sm text-muted-foreground">{results.length} tests</p>
      </div>

      {results.length > 0 ? (
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 30%, 18%)" />
              <XAxis
                dataKey="date"
                tick={{ fill: 'hsl(215, 20%, 65%)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: 'hsl(215, 20%, 65%)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(222, 47%, 14%)',
                  border: '1px solid hsl(222, 30%, 22%)',
                  borderRadius: '8px',
                }}
                formatter={(value: number, name: string, props: any) => [
                  `${props.payload.actual}/${props.payload.max} (${value}%)`,
                  props.payload.subject,
                ]}
              />
              <Line
                type="monotone"
                dataKey="score"
                stroke="hsl(173, 80%, 40%)"
                strokeWidth={2}
                dot={{ fill: 'hsl(173, 80%, 40%)', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: 'hsl(173, 80%, 40%)', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex h-48 items-center justify-center text-muted-foreground">
          No test results yet
        </div>
      )}
    </div>
  );
}
