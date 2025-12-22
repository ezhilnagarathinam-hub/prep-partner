import { Flame } from 'lucide-react';
import { MonitoringEntry } from '@/types';
import { cn } from '@/lib/utils';

interface StreakCalculatorProps {
  entries: MonitoringEntry[];
}

export function StreakCalculator({ entries }: StreakCalculatorProps) {
  const calculateStreak = () => {
    if (entries.length === 0) return 0;
    
    const sortedEntries = [...entries].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    
    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    
    for (const entry of sortedEntries) {
      const entryDate = new Date(entry.timestamp);
      entryDate.setHours(0, 0, 0, 0);
      
      const diffDays = Math.floor(
        (currentDate.getTime() - entryDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      
      if (diffDays <= 1) {
        streak++;
        currentDate = entryDate;
      } else {
        break;
      }
    }
    
    return streak;
  };

  const streak = calculateStreak();
  const streakLevel = streak >= 30 ? 'legendary' : streak >= 14 ? 'hot' : streak >= 7 ? 'warm' : 'starting';

  const levelStyles = {
    legendary: 'from-amber-500 to-orange-600',
    hot: 'from-orange-500 to-red-500',
    warm: 'from-yellow-500 to-orange-500',
    starting: 'from-primary to-primary/70',
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Current Streak</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-4xl font-bold text-foreground">{streak}</span>
            <span className="text-lg text-muted-foreground">days</span>
          </div>
        </div>
        <div className={cn(
          'flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br',
          levelStyles[streakLevel]
        )}>
          <Flame className="h-8 w-8 text-white" />
        </div>
      </div>
      
      <div className="mt-4">
        <div className="flex gap-1">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className={cn(
                'h-2 flex-1 rounded-full',
                i < Math.min(streak, 7)
                  ? `bg-gradient-to-r ${levelStyles[streakLevel]}`
                  : 'bg-muted'
              )}
            />
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {streak === 0
            ? 'Start your streak today!'
            : streak >= 30
            ? '🔥 Legendary streak!'
            : streak >= 14
            ? '🌟 Amazing consistency!'
            : streak >= 7
            ? '💪 Keep it up!'
            : `${7 - streak} more days to reach a week!`}
        </p>
      </div>
    </div>
  );
}
