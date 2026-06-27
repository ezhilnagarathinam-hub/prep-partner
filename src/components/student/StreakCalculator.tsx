import { Flame } from 'lucide-react';
import { MonitoringEntry } from '@/types';
import { cn } from '@/lib/utils';

interface StreakCalculatorProps {
  entries: MonitoringEntry[];
}

export function StreakCalculator({ entries }: StreakCalculatorProps) {
  // Streak resets daily — count only TODAY's entries
  const today = new Date().toDateString();
  const todayEntries = entries.filter(
    (e) => new Date(e.timestamp).toDateString() === today
  );
  const streak = todayEntries.length > 0 ? 1 : 0;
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
          <p className="text-sm font-medium text-muted-foreground">Today's Activity</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-4xl font-bold text-foreground">{todayEntries.length}</span>
            <span className="text-lg text-muted-foreground">entries today</span>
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
            ? 'No activity logged today yet — add your first entry!'
            : `✅ ${todayEntries.length} monitoring update(s) captured today. Resets at midnight.`}
        </p>
      </div>
    </div>
  );
}
