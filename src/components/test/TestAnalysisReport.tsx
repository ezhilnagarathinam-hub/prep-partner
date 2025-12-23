import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useAppStore } from '@/stores/appStore';
import { Test, StudentTestAttempt } from '@/types';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface TestAnalysisReportProps {
  test: Test;
}

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

export function TestAnalysisReport({ test }: TestAnalysisReportProps) {
  const { testAttempts, students } = useAppStore();
  
  const attempts = testAttempts.filter(a => a.testId === test.id);
  
  if (attempts.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No attempts recorded for this test yet.
      </div>
    );
  }

  // Calculate overall stats
  const avgScore = attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length;
  const avgPercentage = (avgScore / test.totalMarks) * 100;
  const highestScore = Math.max(...attempts.map(a => a.score));
  const lowestScore = Math.min(...attempts.map(a => a.score));
  const avgTime = attempts.reduce((sum, a) => sum + a.timeTaken, 0) / attempts.length;

  // Accuracy distribution
  const accuracyData = [
    { name: '90-100%', value: attempts.filter(a => (a.score / a.maxScore) >= 0.9).length },
    { name: '70-89%', value: attempts.filter(a => (a.score / a.maxScore) >= 0.7 && (a.score / a.maxScore) < 0.9).length },
    { name: '50-69%', value: attempts.filter(a => (a.score / a.maxScore) >= 0.5 && (a.score / a.maxScore) < 0.7).length },
    { name: 'Below 50%', value: attempts.filter(a => (a.score / a.maxScore) < 0.5).length },
  ].filter(d => d.value > 0);

  // Subject-wise analysis aggregated
  const subjectAggregated: Record<string, { correct: number; total: number }> = {};
  attempts.forEach(attempt => {
    if (attempt.subjectWiseAnalysis) {
      Object.entries(attempt.subjectWiseAnalysis).forEach(([subject, data]) => {
        if (!subjectAggregated[subject]) {
          subjectAggregated[subject] = { correct: 0, total: 0 };
        }
        subjectAggregated[subject].correct += data.correct;
        subjectAggregated[subject].total += data.total;
      });
    }
  });

  const subjectData = Object.entries(subjectAggregated).map(([subject, data]) => ({
    subject,
    percentage: data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0,
  }));

  // Student-wise results
  const studentResults = attempts.map(attempt => {
    const student = students.find(s => s.id === attempt.studentId);
    return {
      name: student?.name || 'Unknown',
      score: attempt.score,
      maxScore: attempt.maxScore,
      percentage: Math.round((attempt.score / attempt.maxScore) * 100),
      timeTaken: attempt.timeTaken,
    };
  }).sort((a, b) => b.percentage - a.percentage);

  return (
    <div className="space-y-6">
      {/* Overall Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="bg-card/50">
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Avg Score</p>
            <p className="text-2xl font-bold">{avgScore.toFixed(1)}/{test.totalMarks}</p>
          </CardContent>
        </Card>
        <Card className="bg-card/50">
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Avg Accuracy</p>
            <p className="text-2xl font-bold">{avgPercentage.toFixed(1)}%</p>
          </CardContent>
        </Card>
        <Card className="bg-card/50">
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Highest/Lowest</p>
            <p className="text-2xl font-bold">{highestScore}/{lowestScore}</p>
          </CardContent>
        </Card>
        <Card className="bg-card/50">
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Avg Time</p>
            <p className="text-2xl font-bold">{avgTime.toFixed(0)} min</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Accuracy Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Accuracy Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={accuracyData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {accuracyData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Subject-wise Performance */}
        {subjectData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Subject-wise Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subjectData} layout="vertical">
                    <XAxis type="number" domain={[0, 100]} />
                    <YAxis dataKey="subject" type="category" width={80} />
                    <Tooltip formatter={(value) => `${value}%`} />
                    <Bar dataKey="percentage" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Student Results Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Student Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {studentResults.map((result, index) => (
              <div key={index} className="flex items-center gap-4 p-3 rounded-lg bg-card/50">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold">
                  {index + 1}
                </div>
                <div className="flex-1">
                  <p className="font-medium">{result.name}</p>
                  <div className="flex items-center gap-4 mt-1">
                    <Progress value={result.percentage} className="flex-1 h-2" />
                    <span className="text-sm font-medium w-16 text-right">
                      {result.score}/{result.maxScore}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-primary">{result.percentage}%</p>
                  <p className="text-xs text-muted-foreground">{result.timeTaken} min</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
